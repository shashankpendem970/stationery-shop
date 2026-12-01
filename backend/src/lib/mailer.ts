import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

// Test-only in-memory capture so integration tests can verify sent OTP emails
// without exposing OTP codes in any HTTP response.
const testSentOtps = new Map<string, string>();

export function getTestOtpForEmail(email: string): string | undefined {
  if (env.NODE_ENV !== 'test') return undefined;
  return testSentOtps.get(email.trim().toLowerCase());
}

export function clearTestOtps(): void {
  testSentOtps.clear();
}

function hasSmtpConfig(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

function createTransporter() {
  if (hasSmtpConfig()) {
    return nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    });
  }

  if (env.NODE_ENV === 'production') {
    throw new AppError(
      'Email delivery service is not configured.',
      503,
      'MAILER_NOT_CONFIGURED'
    );
  }

  // Non-production JSON transport fallback when SMTP is not configured locally
  return nodemailer.createTransport({ jsonTransport: true });
}

export async function sendEmailOtp(toEmail: string, otp: string): Promise<void> {
  const transporter = createTransporter();

  const subject = 'Your Maa Tarini Stationery Verification Code';
  const text = [
    'Maa Tarini Stationery & Book House',
    '',
    `Your 6-digit verification code is: ${otp}`,
    '',
    'This code expires in 5 minutes and can be used only once.',
    'If you did not request this code, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;">
      <h2 style="margin:0 0 8px;color:#1e1b4b;font-size:20px;">Maa Tarini Stationery &amp; Book House</h2>
      <p style="margin:0 0 16px;color:#475569;font-size:14px;">Use the 6-digit verification code below to sign in to your account:</p>
      <div style="background:#ffffff;border:1px solid #c7d2fe;border-radius:10px;padding:16px;text-align:center;margin-bottom:16px;">
        <span style="font-family:monospace;font-size:28px;font-weight:700;letter-spacing:6px;color:#4f46e5;">${otp}</span>
      </div>
      <p style="margin:0 0 6px;color:#64748b;font-size:12px;">This code expires in <strong>5 minutes</strong> and can only be used once.</p>
      <p style="margin:0;color:#94a3b8;font-size:12px;">If you did not request this email, you can safely ignore it.</p>
    </div>
  `;

  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: toEmail,
    subject,
    text,
    html,
  });

  if (env.NODE_ENV === 'test') {
    testSentOtps.set(toEmail.trim().toLowerCase(), otp);
  } else if (!hasSmtpConfig() && env.NODE_ENV === 'development') {
    console.info(`📧 [DEV EMAIL OTP] To: ${toEmail} | Code: ${otp} (expires in 5 min)`);
  }
}
