import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { comparePassword, hashPassword } from '../lib/password';
import { signSessionToken, generateCsrfToken } from '../lib/token';
import {
  OTP_EXPIRY_MS,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_MS,
  REGISTRATION_TOKEN_EXPIRY_MS,
  RESET_TOKEN_EXPIRY_MS,
  MobileOtpPurpose,
  normalizeEmail,
  normalizePhone,
  generateNumericOtp,
  hashOtp,
  verifyOtpHash,
  hashMobileOtp,
  verifyMobileOtpHash,
  generateRegistrationToken,
  hashRegistrationToken,
  hashResetToken,
} from '../lib/otp';
import { sendEmailOtp } from '../lib/mailer';
import { sendSmsOtp } from '../lib/sms';
import { AppError } from '../middleware/errorHandler';
import {
  LoginInput,
  RequestOtpInput,
  VerifyOtpInput,
  CompleteRegistrationInput,
  AdminRequestOtpInput,
  AdminVerifyOtpInput,
  AdminResetPasswordInput,
  CustomerResetPasswordInput,
  CreateAdminInput,
  AdminResendEmailOtpInput,
} from '../validators/auth.validator';
import { SESSION_COOKIE_NAME, CSRF_COOKIE_NAME } from '../middleware/auth';

const isProd = process.env.NODE_ENV === 'production';

const sessionCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? ('none' as const) : ('lax' as const),
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

const csrfCookieOptions = {
  httpOnly: false, // Must be readable by client JS to attach to state-changing requests
  secure: isProd,
  sameSite: isProd ? ('none' as const) : ('lax' as const),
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
    redirectTo: user.role === 'ADMIN' || user.role === 'CASHIER' ? '/admin/dashboard' : '/',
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
    const { email, mode } = req.body as RequestOtpInput;
    const normalized = normalizeEmail(email);

    if (mode === 'register') {
      const existing = await prisma.user.findUnique({
        where: { email: normalized },
        select: { id: true },
      });
      if (existing) {
        throw new AppError(
          'An account with this email already exists. Please sign in instead.',
          409,
          'EMAIL_ALREADY_REGISTERED'
        );
      }
    }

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
      await sendEmailOtp(normalized, otp, mode === 'register' ? 'REGISTRATION' : 'LOGIN');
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
    const { email, registrationToken, name, password } =
      req.body as CompleteRegistrationInput;
    const normalized = normalizeEmail(email);
    const trimmedName = name.trim();
    const tokenHash = hashRegistrationToken(registrationToken);
    const passwordHash = password ? await hashPassword(password) : null;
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
          passwordHash,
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
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: sessionCookieOptions.httpOnly,
      secure: sessionCookieOptions.secure,
      sameSite: sessionCookieOptions.sameSite,
      path: sessionCookieOptions.path,
    });
    res.clearCookie(CSRF_COOKIE_NAME, {
      httpOnly: csrfCookieOptions.httpOnly,
      secure: csrfCookieOptions.secure,
      sameSite: csrfCookieOptions.sameSite,
      path: csrfCookieOptions.path,
    });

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

export async function getProfile(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const dbUser = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        createdAt: true,
        customer: {
          select: {
            street: true,
            city: true,
            state: true,
            pincode: true,
          },
        },
      },
    });

    if (!dbUser) {
      throw new AppError('Account not found.', 404, 'NOT_FOUND');
    }

    return res.status(200).json({
      success: true,
      data: {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        phone: dbUser.phone || '',
        createdAt: dbUser.createdAt,
        address: {
          street: dbUser.customer?.street || '',
          city: dbUser.customer?.city || '',
          state: dbUser.customer?.state || '',
          pincode: dbUser.customer?.pincode || '',
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const body = req.body as {
      name?: string;
      phone?: string | null;
      street?: string | null;
      city?: string | null;
      state?: string | null;
      pincode?: string | null;
    };

    const userId = req.user.userId;
    const normalizedPhone = body.phone !== undefined ? (body.phone?.trim() || null) : undefined;

    if (normalizedPhone) {
      const existingWithPhone = await prisma.user.findFirst({
        where: { phone: normalizedPhone, NOT: { id: userId } },
        select: { id: true },
      });
      if (existingWithPhone) {
        throw new AppError('This phone number is already linked to another account.', 409, 'CONFLICT');
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({
        where: { id: userId },
        data: {
          ...(body.name !== undefined ? { name: body.name.trim() } : {}),
          ...(normalizedPhone !== undefined ? { phone: normalizedPhone } : {}),
        },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          createdAt: true,
        },
      });

      const hasAddressUpdate =
        body.street !== undefined ||
        body.city !== undefined ||
        body.state !== undefined ||
        body.pincode !== undefined ||
        body.name !== undefined ||
        normalizedPhone !== undefined;

      let address = { street: '', city: '', state: '', pincode: '' };

      if (hasAddressUpdate) {
        const customer = await tx.customer.upsert({
          where: { email: user.email.toLowerCase() },
          update: {
            name: user.name,
            phone: user.phone,
            userId: user.id,
            ...(body.street !== undefined ? { street: body.street?.trim() || null } : {}),
            ...(body.city !== undefined ? { city: body.city?.trim() || null } : {}),
            ...(body.state !== undefined ? { state: body.state?.trim() || null } : {}),
            ...(body.pincode !== undefined ? { pincode: body.pincode?.trim() || null } : {}),
          },
          create: {
            name: user.name,
            email: user.email.toLowerCase(),
            phone: user.phone,
            userId: user.id,
            street: body.street?.trim() || null,
            city: body.city?.trim() || null,
            state: body.state?.trim() || null,
            pincode: body.pincode?.trim() || null,
          },
          select: {
            street: true,
            city: true,
            state: true,
            pincode: true,
          },
        });
        address = {
          street: customer.street || '',
          city: customer.city || '',
          state: customer.state || '',
          pincode: customer.pincode || '',
        };
      }

      return { user, address };
    });

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: {
        id: updated.user.id,
        name: updated.user.name,
        email: updated.user.email,
        phone: updated.user.phone || '',
        createdAt: updated.user.createdAt,
        address: updated.address,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      throw new AppError('Authentication required.', 401, 'UNAUTHORIZED');
    }

    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { id: true, passwordHash: true },
    });

    if (!user || !user.passwordHash) {
      throw new AppError('Password login is not configured for this account.', 400, 'BAD_REQUEST');
    }

    const valid = await comparePassword(currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError('Current password is incorrect.', 401, 'INVALID_CREDENTIALS');
    }

    const newHash = await hashPassword(newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });

    return res.status(200).json({
      success: true,
      message: 'Password updated successfully.',
    });
  } catch (err) {
    next(err);
  }
}

const STAFF_ROLES: Role[] = [Role.ADMIN, Role.CASHIER];

async function issueMobileOtpChallenge(
  rawPhone: string,
  purpose: MobileOtpPurpose
): Promise<{ normalizedPhone: string; sent: boolean }> {
  const normalizedPhone = normalizePhone(rawPhone);

  const authorizedUser = await prisma.user.findUnique({
    where: { phone: normalizedPhone },
    select: { id: true, role: true, isActive: true },
  });

  if (
    !authorizedUser ||
    !authorizedUser.isActive ||
    !STAFF_ROLES.includes(authorizedUser.role)
  ) {
    return { normalizedPhone, sent: false };
  }

  const otp = generateNumericOtp();
  const otpHash = hashMobileOtp(normalizedPhone, purpose, otp);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

  type ChallengeOutcome =
    | { ok: false; retryAfterSeconds: number }
    | { ok: true; challengeId: string };

  const outcome = await prisma.$transaction<ChallengeOutcome>(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`mobile-otp:${purpose}:${normalizedPhone}`}))`;

    const latest = await tx.mobileOtpChallenge.findFirst({
      where: { phone: normalizedPhone, purpose },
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

    await tx.mobileOtpChallenge.updateMany({
      where: {
        phone: normalizedPhone,
        purpose,
        consumedAt: null,
      },
      data: { consumedAt: now },
    });

    const created = await tx.mobileOtpChallenge.create({
      data: {
        phone: normalizedPhone,
        purpose,
        otpHash,
        expiresAt,
        attempts: 0,
      },
    });

    return { ok: true, challengeId: created.id };
  });

  if (!outcome.ok) {
    throw new AppError(
      `Please wait ${outcome.retryAfterSeconds} seconds before requesting another OTP.`,
      429,
      'OTP_COOLDOWN',
      { retryAfterSeconds: outcome.retryAfterSeconds }
    );
  }

  try {
    await sendSmsOtp(normalizedPhone, otp, purpose);
  } catch (smsErr) {
    await prisma.mobileOtpChallenge.update({
      where: { id: outcome.challengeId },
      data: { consumedAt: new Date() },
    });
    throw smsErr;
  }

  return { normalizedPhone, sent: true };
}

async function verifyMobileOtpChallenge(
  rawPhone: string,
  submittedOtp: string,
  purpose: MobileOtpPurpose
) {
  const normalizedPhone = normalizePhone(rawPhone);
  const trimmedOtp = submittedOtp.trim();
  const now = new Date();

  type VerifyResult =
    | {
        ok: false;
        statusCode: number;
        code: string;
        message: string;
        details?: Record<string, unknown>;
      }
    | {
        ok: true;
        user: { id: string; name: string; email: string; role: Role };
        resetToken?: string;
      };

  const result = await prisma.$transaction<VerifyResult>(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`mobile-otp:${purpose}:${normalizedPhone}`}))`;

    const challenge = await tx.mobileOtpChallenge.findFirst({
      where: { phone: normalizedPhone, purpose },
      orderBy: { createdAt: 'desc' },
    });

    if (!challenge) {
      return {
        ok: false,
        statusCode: 400,
        code: 'INVALID_OR_EXPIRED_OTP',
        message: 'No active OTP found for this mobile number. Please request a new OTP.',
      };
    }

    if (challenge.consumedAt !== null) {
      return {
        ok: false,
        statusCode: 400,
        code: 'OTP_ALREADY_USED',
        message: 'This OTP has already been used. Please request a new OTP.',
      };
    }

    if (challenge.expiresAt.getTime() <= now.getTime()) {
      return {
        ok: false,
        statusCode: 400,
        code: 'OTP_EXPIRED',
        message: 'This OTP has expired. Please request a new OTP.',
      };
    }

    if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
      return {
        ok: false,
        statusCode: 429,
        code: 'OTP_MAX_ATTEMPTS',
        message: 'Maximum OTP verification attempts exceeded. Please request a new OTP.',
      };
    }

    const isValid = verifyMobileOtpHash(
      normalizedPhone,
      purpose,
      trimmedOtp,
      challenge.otpHash
    );

    if (!isValid) {
      const nextAttempts = challenge.attempts + 1;
      await tx.mobileOtpChallenge.update({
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
            ? 'Maximum OTP verification attempts exceeded. Please request a new OTP.'
            : `Invalid OTP. ${remainingAttempts} attempt${
                remainingAttempts === 1 ? '' : 's'
              } remaining.`,
        details: { remainingAttempts },
      };
    }

    const user = await tx.user.findUnique({
      where: { phone: normalizedPhone },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    if (!user || !user.isActive || !STAFF_ROLES.includes(user.role)) {
      await tx.mobileOtpChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: now },
      });
      return {
        ok: false,
        statusCode: 403,
        code: 'UNAUTHORIZED_ADMIN_ACCESS',
        message: 'This mobile number is not authorized for Admin Dashboard access.',
      };
    }

    if (purpose === 'PASSWORD_RESET') {
      const resetToken = generateRegistrationToken();
      await tx.mobileOtpChallenge.update({
        where: { id: challenge.id },
        data: {
          consumedAt: now,
          resetTokenHash: hashResetToken(resetToken),
          resetTokenExpiresAt: new Date(now.getTime() + RESET_TOKEN_EXPIRY_MS),
        },
      });
      return {
        ok: true,
        user: { id: user.id, name: user.name, email: user.email, role: user.role },
        resetToken,
      };
    }

    await tx.mobileOtpChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: now },
    });

    return {
      ok: true,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  });

  if (!result.ok) {
    throw new AppError(result.message, result.statusCode, result.code, result.details);
  }

  return { normalizedPhone, ...result };
}

export async function adminRequestOtp(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { phone } = req.body as AdminRequestOtpInput;
    const { normalizedPhone } = await issueMobileOtpChallenge(phone, 'ADMIN_LOGIN');

    return res.status(200).json({
      success: true,
      message:
        'If this mobile number is registered to an authorized administrator, a 6-digit OTP has been sent.',
      data: {
        phone: normalizedPhone,
        expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
        resendCooldownSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function adminVerifyOtp(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { phone, otp } = req.body as AdminVerifyOtpInput;
    const { user } = await verifyMobileOtpChallenge(phone, otp, 'ADMIN_LOGIN');
    const sessionData = issueAuthenticatedSession(res, user);

    return res.status(200).json({
      success: true,
      message: 'Admin sign in via mobile OTP successful.',
      data: sessionData,
    });
  } catch (err) {
    next(err);
  }
}

export async function adminForgotPasswordRequestOtp(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { phone } = req.body as AdminRequestOtpInput;
    const { normalizedPhone } = await issueMobileOtpChallenge(phone, 'PASSWORD_RESET');

    return res.status(200).json({
      success: true,
      message:
        'If this mobile number is registered to an authorized administrator, a password reset OTP has been sent.',
      data: {
        phone: normalizedPhone,
        expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
        resendCooldownSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function adminForgotPasswordVerifyOtp(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { phone, otp } = req.body as AdminVerifyOtpInput;
    const { normalizedPhone, resetToken } = await verifyMobileOtpChallenge(
      phone,
      otp,
      'PASSWORD_RESET'
    );

    return res.status(200).json({
      success: true,
      message: 'OTP verified. You may now set a new password.',
      data: {
        phone: normalizedPhone,
        resetToken,
        expiresInSeconds: Math.floor(RESET_TOKEN_EXPIRY_MS / 1000),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function adminResetPassword(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { phone, resetToken, newPassword } = req.body as AdminResetPasswordInput;
    const normalizedPhone = normalizePhone(phone);
    const tokenHash = hashResetToken(resetToken.trim());
    const now = new Date();
    const newPasswordHash = await hashPassword(newPassword);

    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`mobile-reset:${normalizedPhone}`}))`;

      const challenge = await tx.mobileOtpChallenge.findFirst({
        where: {
          phone: normalizedPhone,
          purpose: 'PASSWORD_RESET',
          resetTokenHash: tokenHash,
        },
        orderBy: { createdAt: 'desc' },
      });

      if (
        !challenge ||
        !challenge.resetTokenExpiresAt ||
        challenge.resetTokenExpiresAt.getTime() <= now.getTime()
      ) {
        throw new AppError(
          'Your password reset session is invalid or has expired. Please verify OTP again.',
          400,
          'INVALID_OR_EXPIRED_RESET_TOKEN'
        );
      }

      const user = await tx.user.findUnique({
        where: { phone: normalizedPhone },
        select: { id: true, role: true, isActive: true },
      });

      if (!user || !user.isActive || !STAFF_ROLES.includes(user.role)) {
        throw new AppError(
          'This account is not authorized for administrator password reset.',
          403,
          'UNAUTHORIZED_ADMIN_ACCESS'
        );
      }

      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash: newPasswordHash },
      });

      // Invalidate reset token so it cannot be reused
      await tx.mobileOtpChallenge.update({
        where: { id: challenge.id },
        data: {
          resetTokenHash: null,
          resetTokenExpiresAt: null,
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: 'Administrator password has been reset successfully. You can now sign in with your new password.',
    });
  } catch (err) {
    next(err);
  }
}

export async function customerForgotPasswordRequestOtp(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { email } = req.body as RequestOtpInput;
    const normalized = normalizeEmail(email);

    const customerUser = await prisma.user.findUnique({
      where: { email: normalized },
      select: { id: true, role: true, isActive: true },
    });

    // Only allow password reset for active CUSTOMER accounts via email OTP
    if (!customerUser || !customerUser.isActive || customerUser.role !== 'CUSTOMER') {
      return res.status(200).json({
        success: true,
        message:
          'If this email is registered to a customer account, a 6-digit password reset code has been sent.',
        data: {
          email: normalized,
          expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
          resendCooldownSeconds: Math.floor(OTP_RESEND_COOLDOWN_MS / 1000),
        },
      });
    }

    const otp = generateNumericOtp();
    const otpHash = hashOtp(normalized, otp);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

    type ChallengeOutcome =
      | { ok: false; retryAfterSeconds: number }
      | { ok: true; challengeId: string };

    const outcome = await prisma.$transaction<ChallengeOutcome>(async (tx) => {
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

      await tx.emailOtpChallenge.updateMany({
        where: { email: normalized, consumedAt: null },
        data: { consumedAt: now },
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
      await sendEmailOtp(normalized, otp, 'PASSWORD_RESET');
    } catch (mailErr) {
      await prisma.emailOtpChallenge.update({
        where: { id: outcome.challengeId },
        data: { consumedAt: new Date() },
      });
      throw mailErr;
    }

    return res.status(200).json({
      success: true,
      message:
        'If this email is registered to a customer account, a 6-digit password reset code has been sent.',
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

export async function customerForgotPasswordVerifyOtp(
  req: Request,
  res: Response,
  next: NextFunction
) {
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
      | { ok: true; resetToken: string };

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

      const customerUser = await tx.user.findUnique({
        where: { email: normalized },
        select: { id: true, role: true, isActive: true },
      });

      if (!customerUser || !customerUser.isActive || customerUser.role !== 'CUSTOMER') {
        await tx.emailOtpChallenge.update({
          where: { id: challenge.id },
          data: { consumedAt: now },
        });
        return {
          ok: false,
          statusCode: 403,
          code: 'UNAUTHORIZED_PASSWORD_RESET',
          message: 'Password reset is not available for this email address.',
        };
      }

      const resetToken = generateRegistrationToken();
      await tx.emailOtpChallenge.update({
        where: { id: challenge.id },
        data: {
          consumedAt: now,
          registrationTokenHash: hashResetToken(resetToken),
          registrationTokenExpiresAt: new Date(now.getTime() + RESET_TOKEN_EXPIRY_MS),
        },
      });

      return { ok: true, resetToken };
    });

    if (!outcome.ok) {
      throw new AppError(
        outcome.message,
        outcome.statusCode,
        outcome.code,
        outcome.details
      );
    }

    return res.status(200).json({
      success: true,
      message: 'Email verified. You may now set a new password.',
      data: {
        email: normalized,
        resetToken: outcome.resetToken,
        expiresInSeconds: Math.floor(RESET_TOKEN_EXPIRY_MS / 1000),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function customerResetPassword(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { email, resetToken, newPassword } = req.body as CustomerResetPasswordInput;
    const normalized = normalizeEmail(email);
    const tokenHash = hashResetToken(resetToken.trim());
    const now = new Date();
    const newPasswordHash = await hashPassword(newPassword);

    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`otp:${normalized}`}))`;

      const challenge = await tx.emailOtpChallenge.findFirst({
        where: {
          email: normalized,
          consumedAt: { not: null },
          registrationTokenHash: tokenHash,
          registrationTokenExpiresAt: { gt: now },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (!challenge) {
        throw new AppError(
          'Your password reset session is invalid or has expired. Please verify OTP again.',
          400,
          'INVALID_OR_EXPIRED_RESET_TOKEN'
        );
      }

      const customerUser = await tx.user.findUnique({
        where: { email: normalized },
        select: { id: true, role: true, isActive: true },
      });

      if (!customerUser || !customerUser.isActive || customerUser.role !== 'CUSTOMER') {
        throw new AppError(
          'Password reset is not available for this account.',
          403,
          'UNAUTHORIZED_PASSWORD_RESET'
        );
      }

      await tx.user.update({
        where: { id: customerUser.id },
        data: { passwordHash: newPasswordHash },
      });

      await tx.emailOtpChallenge.update({
        where: { id: challenge.id },
        data: {
          registrationTokenHash: null,
          registrationTokenExpiresAt: null,
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: 'Password reset successfully. You can now sign in with your new password.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Create a new ADMIN account (restricted to existing authenticated ADMINs).
 * Account is created with isActive=false until verified via Email OTP sent through Brevo.
 */
export async function createAdminAccount(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, email, password } = req.body as CreateAdminInput;
    const normalized = normalizeEmail(email);
    const trimmedName = name.trim();
    const now = new Date();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalized },
      select: { id: true, role: true, isActive: true },
    });

    if (existingUser) {
      if (existingUser.isActive || existingUser.role !== 'ADMIN') {
        throw new AppError(
          'An account with this email address already exists.',
          409,
          'EMAIL_ALREADY_EXISTS'
        );
      }
      // Pending unverified ADMIN account exists: check cooldown before resending
      const latestChallenge = await prisma.emailOtpChallenge.findFirst({
        where: { email: normalized },
        orderBy: { createdAt: 'desc' },
      });
      if (
        latestChallenge &&
        now.getTime() - latestChallenge.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS
      ) {
        const waitSeconds = Math.ceil(
          (OTP_RESEND_COOLDOWN_MS - (now.getTime() - latestChallenge.createdAt.getTime())) / 1000
        );
        throw new AppError(
          `Please wait ${waitSeconds} seconds before requesting another verification code.`,
          429,
          'OTP_COOLDOWN'
        );
      }
    }

    const passwordHash = await hashPassword(password);
    const otp = generateNumericOtp();
    const otpHash = hashOtp(normalized, otp);
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

    await prisma.$transaction(async (tx) => {
      if (existingUser) {
        await tx.user.update({
          where: { id: existingUser.id },
          data: { name: trimmedName, passwordHash, isActive: false },
        });
      } else {
        await tx.user.create({
          data: {
            name: trimmedName,
            email: normalized,
            passwordHash,
            role: 'ADMIN',
            isActive: false,
          },
        });
      }

      await tx.emailOtpChallenge.create({
        data: {
          email: normalized,
          otpHash,
          expiresAt,
        },
      });
    });

    await sendEmailOtp(normalized, otp, 'ADMIN_CREATION');

    return res.status(201).json({
      success: true,
      message: 'Admin account created. A 6-digit verification code has been sent to the email address.',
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

/**
 * Verify Email OTP for a pending ADMIN account and activate it.
 */
export async function verifyAdminEmailOtp(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, otp } = req.body as VerifyOtpInput;
    const normalized = normalizeEmail(email);
    const now = new Date();

    const adminUser = await prisma.user.findUnique({
      where: { email: normalized },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });

    if (!adminUser || adminUser.role !== 'ADMIN') {
      throw new AppError('Pending admin account not found for this email.', 404, 'ADMIN_NOT_FOUND');
    }

    if (adminUser.isActive) {
      throw new AppError('This admin account is already verified and active.', 400, 'ALREADY_VERIFIED');
    }

    const challenge = await prisma.emailOtpChallenge.findFirst({
      where: {
        email: normalized,
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!challenge) {
      throw new AppError(
        'No active verification code found. Please request a new code.',
        400,
        'OTP_NOT_FOUND'
      );
    }

    if (challenge.expiresAt <= now) {
      throw new AppError(
        'Verification code has expired. Please request a new code.',
        400,
        'OTP_EXPIRED'
      );
    }

    if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
      throw new AppError(
        'Too many incorrect attempts. Please request a new verification code.',
        429,
        'OTP_MAX_ATTEMPTS'
      );
    }

    const isValid = verifyOtpHash(normalized, otp, challenge.otpHash);
    if (!isValid) {
      const updated = await prisma.emailOtpChallenge.update({
        where: { id: challenge.id },
        data: { attempts: { increment: 1 } },
        select: { attempts: true },
      });
      const remaining = Math.max(0, OTP_MAX_ATTEMPTS - updated.attempts);
      throw new AppError(
        remaining > 0
          ? `Invalid verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`
          : 'Too many incorrect attempts. Please request a new verification code.',
        400,
        'INVALID_OTP'
      );
    }

    const activatedAdmin = await prisma.$transaction(async (tx) => {
      await tx.emailOtpChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: now },
      });

      return tx.user.update({
        where: { id: adminUser.id },
        data: { isActive: true },
        select: { id: true, name: true, email: true, role: true, isActive: true },
      });
    });

    return res.status(200).json({
      success: true,
      message: 'Admin email verified and account activated successfully.',
      data: {
        user: activatedAdmin,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Resend Email OTP for a pending unverified ADMIN account with cooldown.
 */
export async function resendAdminEmailOtp(req: Request, res: Response, next: NextFunction) {
  try {
    const { email } = req.body as AdminResendEmailOtpInput;
    const normalized = normalizeEmail(email);
    const now = new Date();

    const adminUser = await prisma.user.findUnique({
      where: { email: normalized },
      select: { id: true, role: true, isActive: true },
    });

    if (!adminUser || adminUser.role !== 'ADMIN') {
      throw new AppError('Pending admin account not found for this email.', 404, 'ADMIN_NOT_FOUND');
    }

    if (adminUser.isActive) {
      throw new AppError('This admin account is already verified and active.', 400, 'ALREADY_VERIFIED');
    }

    const latestChallenge = await prisma.emailOtpChallenge.findFirst({
      where: { email: normalized },
      orderBy: { createdAt: 'desc' },
    });

    if (
      latestChallenge &&
      now.getTime() - latestChallenge.createdAt.getTime() < OTP_RESEND_COOLDOWN_MS
    ) {
      const waitSeconds = Math.ceil(
        (OTP_RESEND_COOLDOWN_MS - (now.getTime() - latestChallenge.createdAt.getTime())) / 1000
      );
      throw new AppError(
        `Please wait ${waitSeconds} seconds before requesting another verification code.`,
        429,
        'OTP_COOLDOWN'
      );
    }

    const otp = generateNumericOtp();
    const otpHash = hashOtp(normalized, otp);
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

    await prisma.emailOtpChallenge.create({
      data: {
        email: normalized,
        otpHash,
        expiresAt,
      },
    });

    await sendEmailOtp(normalized, otp, 'ADMIN_CREATION');

    return res.status(200).json({
      success: true,
      message: 'Verification code resent to admin email.',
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
