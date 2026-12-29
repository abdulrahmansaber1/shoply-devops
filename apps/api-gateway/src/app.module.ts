import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { SharedModule, env } from '@app/shared';
import { HealthController } from './health.controller';
import { AppLoggerModule } from '@app/shared';
import {
  AuthProxyMiddleware,
  ProductsProxyMiddleware,
  OrdersProxyMiddleware,
} from './proxy/proxy.middleware';
import { EdgeAuthMiddleware } from './auth/edge-auth.middleware';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AppLoggerModule,  
    SharedModule,
    JwtModule.register({ secret: env.jwt.secret }),
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 1000, limit: 20 }, // 20 req/s
      { name: 'long', ttl: 60000, limit: 300 }, // 300 req/min
    ]),
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(EdgeAuthMiddleware).forRoutes('*');
    consumer.apply(AuthProxyMiddleware).forRoutes('api/auth');
    consumer
      .apply(ProductsProxyMiddleware)
      .forRoutes('api/products', 'api/categories', 'products/health');

    consumer.apply(OrdersProxyMiddleware).forRoutes('api/cart', 'api/orders');
  }
}
