import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppLoggerModule, SharedModule, env } from '@app/shared';
import { ProductsModule } from './products/products.module';
import { HealthController } from './health.controller';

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
      schema: 'products',
      autoLoadEntities: true,
      synchronize: true, // dev only
    }),
    SharedModule,
    ProductsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
