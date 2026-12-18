import rateLimit from 'express-rate-limit';
import { normalizePhone } from '../lib/otp';

function emailAwareKey(req: any): string {
  const email =
    typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  return `${req.ip || 'unknown'}:${email}`;
}

function phoneAwareKey(req: any): string {
  const phone =
    typeof req.body?.phone === 'string' ? normalizePhone(req.body.phone) : '';
  return `${req.ip || 'unknown'}:${phone}`;
}

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'test' ? 1000 : 10, // 10 attempts per 15 minutes in dev/prod
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many login attempts. Please try again after 15 minutes.',
    },
  },
});

export const otpRequestRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 6, // Max 6 OTP requests per 15 min per IP + normalized email
  keyGenerator: emailAwareKey,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'OTP_RATE_LIMITED',
      message: 'Too many OTP requests for this email. Please wait 15 minutes before trying again.',
    },
  },
});

export const otpVerifyRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // Max 15 verify calls per 15 min per IP + normalized email
  keyGenerator: emailAwareKey,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'OTP_VERIFY_RATE_LIMITED',
      message: 'Too many verification attempts. Please request a new code later.',
    },
  },
});

export const phoneOtpRequestRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 100 : 6,
  keyGenerator: phoneAwareKey,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'OTP_RATE_LIMITED',
      message: 'Too many OTP requests for this mobile number. Please wait 15 minutes before trying again.',
    },
  },
});

export const phoneOtpVerifyRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 100 : 15,
  keyGenerator: phoneAwareKey,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'OTP_VERIFY_RATE_LIMITED',
      message: 'Too many verification attempts. Please request a new code later.',
    },
  },
});
