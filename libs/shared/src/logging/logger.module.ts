import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import { trace } from '@opentelemetry/api';

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? 'info',
        formatters: {
          level: (label) => ({ level: label }),
        },
        mixin() {
          const span = trace.getActiveSpan();
          const ctx = span?.spanContext();
          return ctx ? { trace_id: ctx.traceId, span_id: ctx.spanId } : {};
        },
        autoLogging: {
          ignore: (req) => req.url === '/health',
        },
      },
    }),
  ],
  exports: [LoggerModule],
})
export class AppLoggerModule {}
