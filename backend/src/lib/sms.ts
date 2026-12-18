import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import { MobileOtpPurpose, normalizePhone } from './otp';

// Test-only in-memory capture so integration tests can verify sent SMS OTPs
// without exposing OTP codes in any HTTP response.
const testSentSmsOtps = new Map<string, string>();

function testKey(phone: string, purpose: MobileOtpPurpose): string {
  return `${purpose}:${normalizePhone(phone)}`;
}

export function getTestSmsOtpForPhone(
  phone: string,
  purpose: MobileOtpPurpose = 'ADMIN_LOGIN'
): string | undefined {
  if (env.NODE_ENV !== 'test') return undefined;
  return testSentSmsOtps.get(testKey(phone, purpose));
}

export function clearTestSmsOtps(): void {
  testSentSmsOtps.clear();
}

function hasSmsWebhookConfig(): boolean {
  return Boolean(env.SMS_WEBHOOK_URL && env.SMS_WEBHOOK_URL.trim().length > 0);
}

export async function sendSmsOtp(
  toPhone: string,
  otp: string,
  purpose: MobileOtpPurpose
): Promise<void> {
  const normalized = normalizePhone(toPhone);
  const actionLabel =
    purpose === 'PASSWORD_RESET' ? 'password reset' : 'admin sign-in';

  const message = `Maa Tarini Stationery ERP: Your 6-digit ${actionLabel} OTP is ${otp}. Valid for 5 minutes. Do not share this code.`;

  if (env.NODE_ENV === 'test') {
    testSentSmsOtps.set(testKey(normalized, purpose), otp);
    return;
  }

  if (hasSmsWebhookConfig()) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (env.SMS_WEBHOOK_TOKEN) {
      headers.Authorization = `Bearer ${env.SMS_WEBHOOK_TOKEN}`;
    }

    const res = await fetch(env.SMS_WEBHOOK_URL!, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        to: normalized,
        message,
        purpose,
      }),
    });

    if (!res.ok) {
      throw new AppError(
        'Failed to deliver SMS verification code. Please try again.',
        502,
        'SMS_DELIVERY_FAILED'
      );
    }
    return;
  }

  if (env.NODE_ENV === 'production') {
    throw new AppError(
      'SMS delivery service is not configured.',
      503,
      'SMS_NOT_CONFIGURED'
    );
  }

  // Development console fallback when SMS gateway is not configured locally
  console.info(
    `📱 [DEV SMS OTP] To: ${normalized} | Purpose: ${purpose} | Code: ${otp} (expires in 5 min)`
  );
}
