import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { comparePassword } from '../lib/password';
import { signSessionToken, generateCsrfToken } from '../lib/token';
import {
  OTP_EXPIRY_MS,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_MS,
  REGISTRATION_TOKEN_EXPIRY_MS,
  normalizeEmail,
  generateNumericOtp,
  hashOtp,
  verifyOtpHash,
  generateRegistrationToken,
  hashRegistrationToken,
} from '../lib/otp';
import { sendEmailOtp } from '../lib/mailer';
import { AppError } from '../middleware/errorHandler';
import {
  LoginInput,
  RequestOtpInput,
  VerifyOtpInput,
  CompleteRegistrationInput,
} from '../validators/auth.validator';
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

function issueAuthenticatedSession(
  res: Response,
  user: { id: string; name: string; email: string; role: Role }
) {
  const token = signSessionToken({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  const csrfToken = generateCsrfToken();

  res.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions);
  res.cookie(CSRF_COOKIE_NAME, csrfToken, csrfCookieOptions);

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token,
    csrfToken,
    redirectTo: user.role === 'ADMIN' ? '/admin' : '/',
  };
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body as LoginInput;
    const normalized = normalizeEmail(email);

    const user = await prisma.user.findUnique({
      where: { email: normalized },
    });

    if (!user || !user.passwordHash) {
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

    const sessionData = issueAuthenticatedSession(res, user);

    return res.status(200).json({
      success: true,
      message: 'Sign in successful.',
      data: sessionData,
    });
  } catch (err) {
    next(err);
  }
}

export async function requestOtp(req: Request, res: Response, next: NextFunction) {
  try {
    const { email } = req.body as RequestOtpInput;
    const normalized = normalizeEmail(email);
    const otp = generateNumericOtp();
    const otpHash = hashOtp(normalized, otp);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

    type RequestOutcome =
      | { ok: false; retryAfterSeconds: number }
      | { ok: true; challengeId: string };

    const outcome = await prisma.$transaction<RequestOutcome>(async (tx) => {
      // Serialize concurrent OTP requests per email address
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`otp:${normalized}`}))`;

      const latest = await tx.emailOtpChallenge.findFirst({
        where: { email: normalized },
        orderBy: { createdAt: 'desc' },
      });

      if (latest) {
        const elapsedMs = now.getTime() - latest.createdAt.getTime();
        if (elapsedMs < OTP_RESEND_COOLDOWN_MS) {
          const retryAfterSeconds = Math.max(
            1,
            Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsedMs) / 1000)
          );
          return { ok: false, retryAfterSeconds };
        }
      }

      // Invalidate any older unconsumed OTP challenges for this email
      await tx.emailOtpChallenge.updateMany({
        where: {
          email: normalized,
          consumedAt: null,
        },
        data: {
          consumedAt: now,
        },
      });

      const created = await tx.emailOtpChallenge.create({
        data: {
          email: normalized,
          otpHash,
          expiresAt,
          attempts: 0,
        },
      });

      return { ok: true, challengeId: created.id };
    });

    if (!outcome.ok) {
      throw new AppError(
        `Please wait ${outcome.retryAfterSeconds} seconds before requesting another verification code.`,
        429,
        'OTP_COOLDOWN',
        { retryAfterSeconds: outcome.retryAfterSeconds }
      );
    }

    try {
      await sendEmailOtp(normalized, otp);
    } catch (mailErr) {
      // Roll back challenge usability if email delivery failed
      await prisma.emailOtpChallenge.update({
        where: { id: outcome.challengeId },
        data: { consumedAt: new Date() },
      });
      throw mailErr;
    }

    return res.status(200).json({
      success: true,
      message:
        'If this email address is valid, a 6-digit verification code has been sent.',
      data: {
        email: normalized,
        expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
        resendCooldownSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyOtp(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, otp } = req.body as VerifyOtpInput;
    const normalized = normalizeEmail(email);
    const trimmedOtp = otp.trim();
    const now = new Date();

    type VerifyOutcome =
      | {
          ok: false;
          statusCode: number;
          code: string;
          message: string;
          details?: Record<string, unknown>;
        }
      | {
          ok: true;
          existingUser: { id: string; name: string; email: string; role: Role };
        }
      | {
          ok: true;
          existingUser: null;
          registrationToken: string;
        };

    const outcome = await prisma.$transaction<VerifyOutcome>(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`otp:${normalized}`}))`;

      const challenge = await tx.emailOtpChallenge.findFirst({
        where: { email: normalized },
        orderBy: { createdAt: 'desc' },
      });

      if (!challenge) {
        return {
          ok: false,
          statusCode: 400,
          code: 'INVALID_OR_EXPIRED_OTP',
          message: 'No active verification code found. Please request a new code.',
        };
      }

      if (challenge.consumedAt !== null) {
        return {
          ok: false,
          statusCode: 400,
          code: 'OTP_ALREADY_USED',
          message: 'This verification code has already been used. Please request a new code.',
        };
      }

      if (challenge.expiresAt.getTime() <= now.getTime()) {
        return {
          ok: false,
          statusCode: 400,
          code: 'OTP_EXPIRED',
          message: 'This verification code has expired. Please request a new code.',
        };
      }

      if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
        return {
          ok: false,
          statusCode: 429,
          code: 'OTP_MAX_ATTEMPTS',
          message: 'Maximum verification attempts exceeded. Please request a new verification code.',
        };
      }

      const isValid = verifyOtpHash(normalized, trimmedOtp, challenge.otpHash);

      if (!isValid) {
        const nextAttempts = challenge.attempts + 1;
        await tx.emailOtpChallenge.update({
          where: { id: challenge.id },
          data: { attempts: nextAttempts },
        });

        const remainingAttempts = Math.max(0, OTP_MAX_ATTEMPTS - nextAttempts);
        return {
          ok: false,
          statusCode: remainingAttempts === 0 ? 429 : 401,
          code: remainingAttempts === 0 ? 'OTP_MAX_ATTEMPTS' : 'INVALID_OTP',
          message:
            remainingAttempts === 0
              ? 'Maximum verification attempts exceeded. Please request a new verification code.'
              : `Invalid verification code. ${remainingAttempts} attempt${
                  remainingAttempts === 1 ? '' : 's'
                } remaining.`,
          details: { remainingAttempts },
        };
      }

      const existingUser = await tx.user.findUnique({
        where: { email: normalized },
        select: { id: true, name: true, email: true, role: true, isActive: true },
      });

      if (existingUser && !existingUser.isActive) {
        await tx.emailOtpChallenge.update({
          where: { id: challenge.id },
          data: { consumedAt: now },
        });
        return {
          ok: false,
          statusCode: 403,
          code: 'ACCOUNT_DISABLED',
          message: 'This account has been deactivated. Please contact support.',
        };
      }

      if (existingUser) {
        await tx.emailOtpChallenge.update({
          where: { id: challenge.id },
          data: { consumedAt: now },
        });

        return {
          ok: true,
          existingUser: {
            id: existingUser.id,
            name: existingUser.name,
            email: existingUser.email,
            role: existingUser.role,
          },
        };
      }

      const registrationToken = generateRegistrationToken();
      await tx.emailOtpChallenge.update({
        where: { id: challenge.id },
        data: {
          consumedAt: now,
          registrationTokenHash: hashRegistrationToken(registrationToken),
          registrationTokenExpiresAt: new Date(
            now.getTime() + REGISTRATION_TOKEN_EXPIRY_MS
          ),
        },
      });

      return {
        ok: true,
        existingUser: null,
        registrationToken,
      };
    });

    if (!outcome.ok) {
      throw new AppError(
        outcome.message,
        outcome.statusCode,
        outcome.code,
        outcome.details
      );
    }

    if (outcome.existingUser) {
      const sessionData = issueAuthenticatedSession(res, outcome.existingUser);
      return res.status(200).json({
        success: true,
        message: 'Email verified. Sign in successful.',
        data: {
          status: 'AUTHENTICATED' as const,
          ...sessionData,
        },
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Email verified. Please complete your customer registration.',
      data: {
        status: 'REGISTRATION_REQUIRED' as const,
        email: normalized,
        registrationToken: outcome.registrationToken,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function completeRegistration(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { email, registrationToken, name } =
      req.body as CompleteRegistrationInput;
    const normalized = normalizeEmail(email);
    const trimmedName = name.trim();
    const tokenHash = hashRegistrationToken(registrationToken);
    const now = new Date();

    type RegOutcome =
      | { ok: false; statusCode: number; code: string; message: string }
      | { ok: true; user: { id: string; name: string; email: string; role: Role } };

    const outcome = await prisma.$transaction<RegOutcome>(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`otp:${normalized}`}))`;

      const verifiedChallenge = await tx.emailOtpChallenge.findFirst({
        where: {
          email: normalized,
          consumedAt: { not: null },
          registrationTokenHash: tokenHash,
          registrationTokenExpiresAt: { gt: now },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (!verifiedChallenge) {
        return {
          ok: false,
          statusCode: 401,
          code: 'INVALID_REGISTRATION_TOKEN',
          message:
            'Your email verification session has expired. Please verify your email again.',
        };
      }

      const existing = await tx.user.findUnique({
        where: { email: normalized },
      });

      if (existing) {
        await tx.emailOtpChallenge.update({
          where: { id: verifiedChallenge.id },
          data: {
            registrationTokenHash: null,
            registrationTokenExpiresAt: null,
          },
        });
        return {
          ok: false,
          statusCode: 409,
          code: 'EMAIL_ALREADY_REGISTERED',
          message: 'An account with this email already exists. Please sign in.',
        };
      }

      // Strictly enforce CUSTOMER role on public registration
      const user = await tx.user.create({
        data: {
          name: trimmedName,
          email: normalized,
          passwordHash: null,
          role: 'CUSTOMER',
          isActive: true,
        },
      });

      await tx.customer.upsert({
        where: { email: normalized },
        update: {
          name: trimmedName,
          userId: user.id,
        },
        create: {
          name: trimmedName,
          email: normalized,
          userId: user.id,
        },
      });

      // Invalidate registration token immediately after account creation
      await tx.emailOtpChallenge.update({
        where: { id: verifiedChallenge.id },
        data: {
          registrationTokenHash: null,
          registrationTokenExpiresAt: null,
        },
      });

      return {
        ok: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      };
    });

    if (!outcome.ok) {
      throw new AppError(outcome.message, outcome.statusCode, outcome.code);
    }

    const sessionData = issueAuthenticatedSession(res, outcome.user);

    return res.status(201).json({
      success: true,
      message: 'Account created and signed in successfully.',
      data: {
        status: 'AUTHENTICATED' as const,
        ...sessionData,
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
