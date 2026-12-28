import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtStrategy } from '@app/shared';
import { Order } from './order.entity';
import { OrderItem } from './order-item.entity';
import { Cart } from '../cart/cart.entity';
import { CartItem } from '../cart/cart-item.entity';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { CartService } from '../cart/cart.service';
import { CartController } from '../cart/cart.controller';
import { ProductsClient } from '../clients/products.client';

@Module({
  imports: [
    HttpModule,
    PassportModule,
    TypeOrmModule.forFeature([Order, OrderItem, Cart, CartItem]),
  ],
  controllers: [OrdersController, CartController],
  providers: [OrdersService, CartService, ProductsClient, JwtStrategy],
})
export class OrdersModule {}
