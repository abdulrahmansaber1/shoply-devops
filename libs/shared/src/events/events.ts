export const EVENTS = {
  ORDER_CREATED: 'order.created',
  ORDER_STATUS_CHANGED: 'order.status_changed',
  STOCK_RESERVED: 'stock.reserved',
  STOCK_RELEASED: 'stock.released',
  STOCK_RESERVATION_FAILED: 'stock.reservation_failed',
} as const;

export type EventName = (typeof EVENTS)[keyof typeof EVENTS];

export interface OrderCreatedEvent {
  orderId: string;
  userId: string;
  items: { productId: string; quantity: number; unitPrice: number }[];
  total: number;
  createdAt: string;
}

export interface StockReservedEvent {
  orderId: string;
  items: { productId: string; quantity: number }[];
}

export interface StockReservationFailedEvent {
  orderId: string;
  productId: string;
  requested: number;
  available: number;
  reason: string;
}
