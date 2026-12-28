import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart } from './cart.entity';
import { CartItem } from './cart-item.entity';
import { ProductsClient } from '../clients/products.client';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart) private readonly carts: Repository<Cart>,
    @InjectRepository(CartItem) private readonly items: Repository<CartItem>,
    private readonly products: ProductsClient,
  ) {}

  async getOrCreate(userId: string): Promise<Cart> {
    let cart = await this.carts.findOne({ where: { userId } });
    if (!cart) {
      cart = await this.carts.save(this.carts.create({ userId }));
      // reload so items array is present
      cart = await this.carts.findOneOrFail({ where: { id: cart.id } });
    }
    return cart;
  }

  async addItem(userId: string, dto: AddToCartDto) {
    const product = await this.products.getProduct(dto.productId);
    if (!product.isActive)
      throw new BadRequestException('Product is not available');

    const cart = await this.getOrCreate(userId);
    const existing = cart.items.find((i) => i.productId === dto.productId);

    if (existing) {
      existing.quantity += dto.quantity;
      await this.items.save(existing);
    } else {
      await this.items.save(
        this.items.create({
          cartId: cart.id,
          productId: dto.productId,
          quantity: dto.quantity,
          unitPrice: product.price,
        }),
      );
    }
    return this.getOrCreate(userId);
  }

  async updateItem(userId: string, itemId: string, dto: UpdateCartItemDto) {
    const cart = await this.getOrCreate(userId);
    const item = cart.items.find((i) => i.id === itemId);
    if (!item) throw new NotFoundException('Cart item not found');

    if (dto.quantity === 0) {
      await this.items.delete(item.id);
    } else {
      item.quantity = dto.quantity;
      await this.items.save(item);
    }
    return this.getOrCreate(userId);
  }

  async removeItem(userId: string, itemId: string) {
    const cart = await this.getOrCreate(userId);
    const item = cart.items.find((i) => i.id === itemId);
    if (!item) throw new NotFoundException('Cart item not found');
    await this.items.delete(item.id);
    return this.getOrCreate(userId);
  }

  async clear(userId: string) {
    const cart = await this.getOrCreate(userId);
    await this.items.delete({ cartId: cart.id });
  }
}
