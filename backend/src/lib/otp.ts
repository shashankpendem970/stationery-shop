import crypto from 'crypto';
import { env } from '../config/env';

export const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
export const REGISTRATION_TOKEN_EXPIRY_MS = 15 * 60 * 1000; // 15 minutes

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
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
