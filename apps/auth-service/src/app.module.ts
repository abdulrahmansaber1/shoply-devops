import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SharedModule, env } from '@app/shared';
import { AuthModule } from './auth/auth.module';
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
      schema: 'auth',
      autoLoadEntities: true,
      synchronize: true,
    }),
    SharedModule,
    AuthModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
