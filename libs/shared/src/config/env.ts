export const env = {
  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_NAME ?? 'shoply',
  },
  jwt: {
    secret: process.env.JWT_SECRET ?? 'shoply-dev-secret',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
  },
  ports: {
    gateway: Number(process.env.GATEWAY_PORT ?? 3000),
    auth: Number(process.env.AUTH_PORT ?? 3001),
    products: Number(process.env.PRODUCTS_PORT ?? 3002),
    orders: Number(process.env.ORDERS_PORT ?? 3003),
  },
};
