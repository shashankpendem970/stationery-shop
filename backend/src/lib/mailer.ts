import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { AppError } from '../middleware/errorHandler';

export type EmailOtpPurpose = 'REGISTRATION' | 'PASSWORD_RESET' | 'LOGIN' | 'ADMIN_CREATION';

const BREVO_EMAIL_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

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

function hasBrevoConfig(): boolean {
  return Boolean(
    env.BREVO_CUSTOMER_API_KEY && env.BREVO_CUSTOMER_API_KEY.trim().length > 0
  );
}

function hasSmtpConfig(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

function parseSender(emailFrom: string): { name: string; email: string } {
  const match = emailFrom.match(/^\s*(.+?)\s*<([^>]+)>\s*$/);
  if (match) {
    return {
      name: match[1].replace(/^["']|["']$/g, '').trim() || 'Maa Tarini Stationery',
      email: match[2].trim(),
    };
  }
  return {
    name: 'Maa Tarini Stationery & Book House',
    email: emailFrom.trim(),
  };
}

function getBrevoSender(): { name: string; email: string } {
  if (env.BREVO_SENDER_EMAIL && env.BREVO_SENDER_EMAIL.trim().length > 0) {
    return {
      name: env.BREVO_SENDER_NAME.trim() || 'Maa Tarini Stationery & Book House',
      email: env.BREVO_SENDER_EMAIL.trim(),
    };
  }
  return parseSender(env.EMAIL_FROM);
}

function buildOtpEmailContent(otp: string, purpose: EmailOtpPurpose) {
  const isReset = purpose === 'PASSWORD_RESET';
  const isAdminCreation = purpose === 'ADMIN_CREATION';
  const subject = isReset
    ? 'Maa Tarini Stationery – Password Reset OTP'
    : isAdminCreation
      ? 'Maa Tarini Stationery – Admin Account Verification Code'
      : 'Your Maa Tarini Stationery Verification Code';

  const headingText = isReset
    ? 'Use the 6-digit verification code below to reset your customer account password:'
    : isAdminCreation
      ? 'Use the 6-digit verification code below to verify and activate your administrator account:'
      : 'Use the 6-digit verification code below to verify your email address:';

  const text = [
    'Maa Tarini Stationery & Book House',
    '',
    headingText,
    `Verification Code: ${otp}`,
    '',
    'This code expires in 5 minutes and can be used only once.',
    'If you did not request this code, you can safely ignore this email.',
  ].join('\n');

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:12px;border:1px solid #e2e8f0;">
      <h2 style="margin:0 0 8px;color:#082B59;font-size:20px;">Maa Tarini Stationery &amp; Book House</h2>
      <p style="margin:0 0 16px;color:#475569;font-size:14px;">${headingText}</p>
      <div style="background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;padding:16px;text-align:center;margin-bottom:16px;">
        <span style="font-family:monospace;font-size:28px;font-weight:700;letter-spacing:6px;color:#082B59;">${otp}</span>
      </div>
      <p style="margin:0 0 6px;color:#64748b;font-size:12px;">This code expires in <strong>5 minutes</strong> and can only be used once.</p>
      <p style="margin:0;color:#94a3b8;font-size:12px;">If you did not request this email, you can safely ignore it.</p>
    </div>
  `;

  return { subject, text, html };
}

export async function sendViaBrevo(payload: {
  toEmail: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  const apiKey = env.BREVO_CUSTOMER_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError(
      'Brevo email service is not configured.',
      503,
      'MAILER_NOT_CONFIGURED'
    );
  }

  const sender = getBrevoSender();
  const res = await fetch(BREVO_EMAIL_ENDPOINT, {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender,
      to: [{ email: payload.toEmail }],
      subject: payload.subject,
      textContent: payload.text,
      htmlContent: payload.html,
    }),
  });

  if (!res.ok) {
    throw new AppError(
      'Failed to deliver verification email. Please try again.',
      502,
      'EMAIL_DELIVERY_FAILED'
    );
  }
}

function createSmtpTransporter() {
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

  // Non-production JSON transport fallback when neither Brevo nor SMTP is configured locally
  return nodemailer.createTransport({ jsonTransport: true });
}

export async function sendEmailOtp(
  toEmail: string,
  otp: string,
  purpose: EmailOtpPurpose = 'LOGIN'
): Promise<void> {
  const normalizedEmail = toEmail.trim().toLowerCase();
  const { subject, text, html } = buildOtpEmailContent(otp, purpose);

  if (env.NODE_ENV === 'test') {
    testSentOtps.set(normalizedEmail, otp);
    return;
  }

  if (hasBrevoConfig()) {
    await sendViaBrevo({
      toEmail: normalizedEmail,
      subject,
      text,
      html,
    });
    return;
  }

  const transporter = createSmtpTransporter();
  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: normalizedEmail,
    subject,
    text,
    html,
  });

  if (!hasSmtpConfig() && env.NODE_ENV === 'development') {
    console.info(
      `📧 [DEV EMAIL OTP] To: ${normalizedEmail} | Purpose: ${purpose} | Code: ${otp} (expires in 5 min)`
    );
  }
}
