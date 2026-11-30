import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';
import { SESSION_COOKIE_NAME, CSRF_COOKIE_NAME } from './auth';

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

export function csrfProtection(req: Request, res: Response, next: NextFunction) {
  // Safe read-only HTTP methods do not require CSRF tokens
  if (SAFE_METHODS.includes(req.method)) {
    return next();
  }

  // Auth login endpoint does not have an existing session yet
  if (req.path === '/api/v1/auth/login' || req.path === '/auth/login') {
    return next();
  }

  // If request is authenticated via Bearer token in headers (not ambient browser cookies), CSRF is not applicable
  const hasAuthHeader = req.headers.authorization?.startsWith('Bearer ');
  const hasSessionCookie = Boolean(req.cookies?.[SESSION_COOKIE_NAME]);

  // If session cookie is present, verify CSRF token
  if (hasSessionCookie) {
    const csrfCookie = req.cookies?.[CSRF_COOKIE_NAME];
    const csrfHeader = req.headers['x-csrf-token'] as string | undefined;

    // Valid CSRF token provided
    if (csrfCookie && csrfHeader && csrfCookie === csrfHeader) {
      return next();
    }

    // Explicit valid Authorization Bearer header from authenticated user is immune to CSRF
    if (hasAuthHeader && req.user) {
      return next();
    }

    return next(
      new AppError(
        'Invalid or missing CSRF token. Please refresh the page and try again.',
        403,
        'CSRF_FORBIDDEN'
      )
    );
  }

  // If no session cookie, allow Bearer auth requests
  if (hasAuthHeader) {
    return next();
  }

  next();
}
