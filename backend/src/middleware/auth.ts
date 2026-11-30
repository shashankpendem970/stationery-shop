import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { verifySessionToken, SessionPayload } from '../lib/token';
import { AppError } from './errorHandler';
import { prisma } from '../lib/prisma';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: SessionPayload;
    }
  }
}

export const SESSION_COOKIE_NAME = 'lekhani_session';
export const CSRF_COOKIE_NAME = 'lekhani_csrf';

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  try {
    // 1. Check HttpOnly cookie first, then fallback to Authorization header
    let token = req.cookies?.[SESSION_COOKIE_NAME];

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next();
    }

    const payload = verifySessionToken(token);
    if (!payload) {
      return next();
    }

    // Verify user is still active in the database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, email: true, name: true, role: true, isActive: true },
    });

    if (user && user.isActive) {
      req.user = {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      };
    }

    next();
  } catch (err) {
    next(err);
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return next(
      new AppError('Authentication required. Please sign in to access this resource.', 401, 'UNAUTHORIZED')
    );
  }
  next();
}

export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(
        new AppError('Authentication required. Please sign in to continue.', 401, 'UNAUTHORIZED')
      );
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access forbidden. Required role: ${roles.join(' or ')}. Your role: ${req.user.role}`,
          403,
          'FORBIDDEN'
        )
      );
    }

    next();
  };
}
