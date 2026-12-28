import { Controller, Logger } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { EVENTS, OrderCreatedEvent } from '@app/shared';

@Controller()
export class EventsController {
  private readonly logger = new Logger(EventsController.name);

  @EventPattern(EVENTS.ORDER_CREATED)
  handleOrderCreated(@Payload() event: any) {
    this.logger.log(
      `Received order.created orderId=${event.orderId} items=${event.items.length} total=${event.total}`,
    );
  }
}
