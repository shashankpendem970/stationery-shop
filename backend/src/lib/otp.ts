import crypto from 'crypto';
import { env } from '../config/env';

export const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
export const REGISTRATION_TOKEN_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes
export const RESET_TOKEN_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

export type MobileOtpPurpose = 'ADMIN_LOGIN' | 'PASSWORD_RESET';

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Normalizes Indian / E.164 mobile numbers to canonical "+<country><number>" format.
 * 10-digit numbers starting with 6-9 are normalized to "+91<10digits>".
 */
export function normalizePhone(rawPhone: string): string {
  const stripped = rawPhone.replace(/[\s\-().]/g, '');
  if (/^\+[1-9]\d{7,14}$/.test(stripped)) {
    return stripped;
  }
  if (/^0[6-9]\d{9}$/.test(stripped)) {
    return `+91${stripped.slice(1)}`;
  }
  if (/^91[6-9]\d{9}$/.test(stripped)) {
    return `+${stripped}`;
  }
  if (/^[6-9]\d{9}$/.test(stripped)) {
    return `+91${stripped}`;
  }
  return stripped;
}

export function generateNumericOtp(): string {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
}

export function hashOtp(normalizedEmail: string, otp: string): string {
  return crypto
    .createHmac('sha256', env.SESSION_SECRET)
    .update(`email-otp:${normalizedEmail}:${otp}`)
    .digest('hex');
}

export function verifyOtpHash(
  normalizedEmail: string,
  submittedOtp: string,
  storedHash: string
): boolean {
  const candidateHash = hashOtp(normalizedEmail, submittedOtp);
  const candidateBuf = Buffer.from(candidateHash, 'hex');
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (candidateBuf.length !== storedBuf.length || candidateBuf.length === 0) {
    return false;
  }
  return crypto.timingSafeEqual(candidateBuf, storedBuf);
}

export function generateRegistrationToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashRegistrationToken(token: string): string {
  return crypto
    .createHmac('sha256', env.SESSION_SECRET)
    .update(`otp-reg:${token}`)
    .digest('hex');
}

export function hashMobileOtp(
  normalizedPhone: string,
  purpose: MobileOtpPurpose,
  otp: string
): string {
  return crypto
    .createHmac('sha256', env.SESSION_SECRET)
    .update(`mobile-otp:${purpose}:${normalizedPhone}:${otp}`)
    .digest('hex');
}

export function verifyMobileOtpHash(
  normalizedPhone: string,
  purpose: MobileOtpPurpose,
  submittedOtp: string,
  storedHash: string
): boolean {
  const candidateHash = hashMobileOtp(normalizedPhone, purpose, submittedOtp);
  const candidateBuf = Buffer.from(candidateHash, 'hex');
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (candidateBuf.length !== storedBuf.length || candidateBuf.length === 0) {
    return false;
  }
  return crypto.timingSafeEqual(candidateBuf, storedBuf);
}

export function hashResetToken(token: string): string {
  return crypto
    .createHmac('sha256', env.SESSION_SECRET)
    .update(`mobile-reset:${token}`)
    .digest('hex');
}
