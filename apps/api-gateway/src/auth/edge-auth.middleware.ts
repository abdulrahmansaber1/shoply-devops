import {
  Injectable,
  NestMiddleware,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request, Response, NextFunction } from 'express';
import { env } from '@app/shared';

// Paths that do NOT require JWT at the edge
const PUBLIC_PATHS = [
  /^\/api\/auth\/register$/,
  /^\/api\/auth\/login$/,
  /^\/api\/products(\/.*)?$/, // browsing products is public
  /^\/api\/categories(\/.*)?$/, // browsing categories is public
  /^\/products\/health$/,
  /^\/health$/,
];

@Injectable()
export class EdgeAuthMiddleware implements NestMiddleware {
  constructor(private readonly jwt: JwtService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const path = req.originalUrl.split('?')[0].replace(/\/+$/, '') || '/';
    const isPublic = PUBLIC_PATHS.some((p) => p.test(path));
    const isWriteMethod = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);

    // Public only if path matches AND method is safe, OR path is explicitly public auth route
    if (isPublic && !isWriteMethod) return next();
    if (/^\/api\/auth\/(register|login)$/.test(path)) return next();

    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing Bearer token');
    }

    try {
      const payload = this.jwt.verify(header.slice(7), {
        secret: env.jwt.secret,
      });
      // Forward identity headers — services can trust these (or re-validate)
      req.headers['x-user-id'] = payload.sub;
      req.headers['x-user-email'] = payload.email;
      req.headers['x-user-role'] = payload.role;
      next();
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
