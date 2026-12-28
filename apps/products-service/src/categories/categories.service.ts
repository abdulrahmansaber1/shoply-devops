import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from './category.entity';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
  ) {}

  findAll() {
    return this.categories.find({ order: { name: 'ASC' } });
  }

  async findOne(id: string) {
    const cat = await this.categories.findOne({ where: { id } });
    if (!cat) throw new NotFoundException('Category not found');
    return cat;
  }

  async create(input: { name: string; slug: string; description?: string }) {
    const exists = await this.categories.findOne({
      where: [{ name: input.name }, { slug: input.slug }],
    });
    if (exists)
      throw new ConflictException('Category name or slug already exists');
    return this.categories.save(this.categories.create(input));
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.categories.delete(id);
  }
}
