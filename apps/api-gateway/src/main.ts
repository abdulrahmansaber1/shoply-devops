import './instrumentation';
import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { Logger as PinoLogger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { env } from '@app/shared';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bodyParser: false,
    bufferLogs: true,
  });
  app.useLogger(app.get(PinoLogger));
  app.flushLogs();

  await app.listen(env.ports.gateway);
  Logger.log(`API Gateway listening on ${env.ports.gateway}`, 'Bootstrap');
}
bootstrap();
