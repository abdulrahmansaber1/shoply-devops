export const routes = {
  auth: process.env.AUTH_SERVICE_URL ?? 'http://localhost:3001',
  products: process.env.PRODUCTS_SERVICE_URL ?? 'http://localhost:3002',
  orders: process.env.ORDERS_SERVICE_URL ?? 'http://localhost:3003',
};
