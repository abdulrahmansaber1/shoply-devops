import './instrumentation';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { Logger as PinoLogger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { env } from '@app/shared';
import { MicroserviceOptions } from '@nestjs/microservices/interfaces/microservice-configuration.interface.js';
import { Transport } from '@nestjs/microservices';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(PinoLogger));
  app.flushLogs();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: [process.env.RABBITMQ_URL ?? 'amqp://shoply:shoply@localhost:5672'],
      queue: 'shoply.products.events',
      queueOptions: { durable: true },
    },
  });
  await app.startAllMicroservices();
  await app.listen(env.ports.products);
  Logger.log(`Products service is running on port ${env.ports.products}`);
}
void bootstrap();
