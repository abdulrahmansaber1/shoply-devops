import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtStrategy } from '@app/shared';
import { Product } from './product.entity';
import { Category } from '../categories/category.entity';
import { ProductsService } from './products.service';
import { ProductsController } from './products.controller';
import { CategoriesService } from '../categories/categories.service';
import { CategoriesController } from '../categories/categories.controller';
import { EventsController } from '../events/events.controller';

@Module({
  imports: [PassportModule, TypeOrmModule.forFeature([Product, Category])],
  controllers: [ProductsController, CategoriesController, EventsController],
  providers: [ProductsService, CategoriesService, JwtStrategy],
  exports: [ProductsService],
})
export class ProductsModule {}
