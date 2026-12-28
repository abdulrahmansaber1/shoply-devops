import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { ClientProxy } from '@nestjs/microservices';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { CartService } from '../cart/cart.service';
import { ProductsClient } from '../clients/products.client';
import { EVENTS, OrderCreatedEvent, RABBITMQ_SERVICE } from '@app/shared';

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItems: Repository<OrderItem>,
    private readonly carts: CartService,
    private readonly products: ProductsClient,
    private readonly dataSource: DataSource,
    @Inject(RABBITMQ_SERVICE) private readonly rmq: ClientProxy,
  ) {}

  async checkout(userId: string): Promise<Order> {
    const cart = await this.carts.getOrCreate(userId);
    if (cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    // Re-fetch current product data at checkout time
    const items = await Promise.all(
      cart.items.map(async (ci) => {
        const product = await this.products.getProduct(ci.productId);
        if (!product.isActive) {
          throw new BadRequestException(
            `Product ${product.name} is no longer available`,
          );
        }
        return {
          productId: product.id,
          productName: product.name,
          quantity: ci.quantity,
          unitPrice: product.price,
        };
      }),
    );

    const total = items
      .reduce((sum, i) => sum + Number(i.unitPrice) * i.quantity, 0)
      .toFixed(2);
    const orderId = randomUUID();

    // 1. Reserve stock — synchronous HTTP
    try {
      await this.products.reserveStock(
        orderId,
        items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
        })),
      );
    } catch (err: any) {
      const detail =
        err?.response?.data ?? err?.message ?? 'Stock reservation failed';
      throw new BadRequestException({ message: 'Checkout failed', detail });
    }

    // 2. Persist order in a transaction
    let order: Order;
    try {
      order = await this.dataSource.transaction(async (manager) => {
        const orderRepo = manager.getRepository(Order);
        const itemRepo = manager.getRepository(OrderItem);

        const created = orderRepo.create({
          id: orderId,
          userId,
          status: 'confirmed',
          total,
        });
        const saved = await orderRepo.save(created);

        await itemRepo.save(
          items.map((i) => itemRepo.create({ ...i, orderId })),
        );

        return orderRepo.findOneOrFail({ where: { id: saved.id } });
      });
    } catch (err) {
      // 3. Release stock if persistence fails
      this.logger.error(
        'Order persistence failed, releasing stock',
        err as Error,
      );
      await this.products
        .releaseStock(
          orderId,
          items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        )
        .catch((releaseErr) =>
          this.logger.error('Stock release failed', releaseErr),
        );
      throw err;
    }

    // 4. Clear cart
    await this.carts.clear(userId);

    // 5. Publish event (fire-and-forget)
    const event: OrderCreatedEvent = {
      orderId: order.id,
      userId,
      items: items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        unitPrice: Number(i.unitPrice),
      })),
      total: Number(total),
      createdAt: order.createdAt.toISOString(),
    };
    this.rmq.emit(EVENTS.ORDER_CREATED, event);

    return order;
  }

  async listForUser(userId: string, page = 1, limit = 20) {
    const [items, total] = await this.orders.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async findOne(userId: string, orderId: string) {
    const order = await this.orders.findOne({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new NotFoundException('Order not found');
    return order;
  }

  async updateStatus(orderId: string, status: Order['status']) {
    const order = await this.orders.findOne({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');
    order.status = status;
    const saved = await this.orders.save(order);
    this.rmq.emit(EVENTS.ORDER_STATUS_CHANGED, {
      orderId: saved.id,
      status: saved.status,
      updatedAt: saved.updatedAt.toISOString(),
    });
    return saved;
  }
}
