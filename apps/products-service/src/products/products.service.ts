import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Product } from './product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ListProductsDto } from './dto/list-products.dto';
import { ReserveStockDto } from './dto/reserve-stock.dto';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    private readonly dataSource: DataSource,
  ) {}

  async list(dto: ListProductsDto) {
    const qb = this.products.createQueryBuilder('p').where('p.isActive = true');

    if (dto.search) {
      qb.andWhere('(p.name ILIKE :s OR p.sku ILIKE :s)', {
        s: `%${dto.search}%`,
      });
    }
    if (dto.categoryId) {
      qb.andWhere('p.categoryId = :cid', { cid: dto.categoryId });
    }

    const sortColumn =
      dto.sortBy === 'name'
        ? 'p.name'
        : dto.sortBy === 'price'
          ? 'p.price'
          : 'p.createdAt';
    qb.orderBy(sortColumn, dto.sortOrder === 'ASC' ? 'ASC' : 'DESC');

    const [items, total] = await qb
      .skip((dto.page - 1) * dto.limit)
      .take(dto.limit)
      .getManyAndCount();

    return { items, total, page: dto.page, limit: dto.limit };
  }

  async findOne(id: string) {
    const product = await this.products.findOne({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async create(dto: CreateProductDto) {
    const dup = await this.products.findOne({ where: { sku: dto.sku } });
    if (dup) throw new ConflictException('SKU already exists');
    const product = this.products.create({ ...dto, price: String(dto.price) });
    return this.products.save(product);
  }

  async update(id: string, dto: UpdateProductDto) {
    const product = await this.findOne(id);
    Object.assign(product, {
      ...dto,
      price: dto.price !== undefined ? String(dto.price) : product.price,
    });
    return this.products.save(product);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.products.delete(id);
  }

  // Transactional stock reservation — all or nothing
  async reserveStock(dto: ReserveStockDto) {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Product);
      const ids = dto.items.map((i) => i.productId);
      const products = await repo.find({ where: { id: In(ids) } });

      const map = new Map(products.map((p) => [p.id, p]));

      // Validate all first
      for (const item of dto.items) {
        const p = map.get(item.productId);
        if (!p)
          throw new NotFoundException(`Product ${item.productId} not found`);
        if (p.stock < item.quantity) {
          throw new BadRequestException({
            message: 'Insufficient stock',
            productId: p.id,
            requested: item.quantity,
            available: p.stock,
          });
        }
      }

      // Deduct
      for (const item of dto.items) {
        const p = map.get(item.productId)!;
        p.stock -= item.quantity;
        await repo.save(p);
      }

      return { reserved: dto.items, orderId: dto.orderId };
    });
  }

  async releaseStock(dto: ReserveStockDto) {
    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(Product);
      const ids = dto.items.map((i) => i.productId);
      const products = await repo.find({ where: { id: In(ids) } });
      const map = new Map(products.map((p) => [p.id, p]));

      for (const item of dto.items) {
        const p = map.get(item.productId);
        if (!p) continue;
        p.stock += item.quantity;
        await repo.save(p);
      }
      return { released: dto.items, orderId: dto.orderId };
    });
  }
}
