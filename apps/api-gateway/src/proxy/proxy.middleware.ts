import { Injectable, NestMiddleware } from '@nestjs/common';
import { createProxyMiddleware, Options } from 'http-proxy-middleware';
import { Request, Response, NextFunction } from 'express';
import { routes } from '../config/routes';

@Injectable()
export class AuthProxyMiddleware implements NestMiddleware {
  private proxy = createProxyMiddleware({
    target: routes.auth,
    changeOrigin: true,
    pathRewrite: (_path, req) =>
      (req as Request).originalUrl.replace(/^\/api(?=\/)/, ''),
    on: {
      error: (err, req, res) => {
        (res as Response)
          .status(502)
          .json({ message: 'Auth service unavailable', error: err.message });
      },
    },
  });

  use(req: Request, res: Response, next: NextFunction) {
    this.proxy(req, res, next);
  }
}

@Injectable()
export class ProductsProxyMiddleware implements NestMiddleware {
  private proxy = createProxyMiddleware({
    target: routes.products,
    changeOrigin: true,
    pathRewrite: (_path, req) => {
      const path = (req as Request).originalUrl;
      if (path === '/products/health') return '/health';
      return path.replace(/^\/api(?=\/)/, '');
    },
    on: {
      error: (err, req, res) => {
        (res as Response).status(502).json({
          message: 'Products service unavailable',
          error: err.message,
        });
      },
    },
  });

  use(req: Request, res: Response, next: NextFunction) {
    this.proxy(req, res, next);
  }
}

@Injectable()
export class OrdersProxyMiddleware implements NestMiddleware {
  private proxy = createProxyMiddleware({
    target: routes.orders,
    changeOrigin: true,
    pathRewrite: (_path, req) =>
      (req as Request).originalUrl.replace(/^\/api(?=\/)/, ''),
    on: {
      error: (err, req, res) => {
        (res as Response)
          .status(502)
          .json({ message: 'Orders service unavailable', error: err.message });
      },
    },
  });

  use(req: Request, res: Response, next: NextFunction) {
    this.proxy(req, res, next);
  }
}
