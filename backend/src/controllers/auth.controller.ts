import { Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { comparePassword } from '../lib/password';
import { signSessionToken, generateCsrfToken } from '../lib/token';
import { AppError } from '../middleware/errorHandler';
import { LoginInput } from '../validators/auth.validator';
import { SESSION_COOKIE_NAME, CSRF_COOKIE_NAME } from '../middleware/auth';

const isProd = process.env.NODE_ENV === 'production';

const sessionCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

const csrfCookieOptions = {
  httpOnly: false, // Must be readable by client JS to attach to state-changing requests
  secure: isProd,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body as LoginInput;

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    if (!user.isActive) {
      throw new AppError(
        'This account has been deactivated. Please contact support.',
        403,
        'ACCOUNT_DISABLED'
      );
    }

    const isValidPassword = await comparePassword(password, user.passwordHash);
    if (!isValidPassword) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const csrfToken = generateCsrfToken();

    res.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions);
    res.cookie(CSRF_COOKIE_NAME, csrfToken, csrfCookieOptions);

    return res.status(200).json({
      success: true,
      message: 'Sign in successful.',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
        token, // provided for clients or non-browser API testing
        csrfToken,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction) {
  try {
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    res.clearCookie(CSRF_COOKIE_NAME, { path: '/' });

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Not authenticated.', 401, 'UNAUTHORIZED');
    }

    // Refresh or generate a CSRF token for the session
    let csrfToken = req.cookies?.[CSRF_COOKIE_NAME];
    if (!csrfToken) {
      csrfToken = generateCsrfToken();
      res.cookie(CSRF_COOKIE_NAME, csrfToken, csrfCookieOptions);
    }

    return res.status(200).json({
      success: true,
      data: {
        user: {
          id: req.user.userId,
          userId: req.user.userId,
          name: req.user.name,
          email: req.user.email,
          role: req.user.role,
        },
        csrfToken,
      },
    });
  } catch (err) {
    next(err);
  }
}
