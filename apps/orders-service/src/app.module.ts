import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SharedModule, env, RabbitMqModule } from '@app/shared';
import { OrdersModule } from './orders/orders.module';
import { HealthController } from './health.controller';
import { AppLoggerModule } from '@app/shared';

@Module({
  imports: [
    AppLoggerModule,
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: env.db.host,
      port: env.db.port,
      username: env.db.username,
      password: env.db.password,
      database: env.db.database,
      schema: 'orders',
      autoLoadEntities: true,
      synchronize: true,
    }),
    SharedModule,
    RabbitMqModule,
    OrdersModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
