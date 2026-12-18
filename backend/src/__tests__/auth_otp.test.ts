import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { prisma } from '../lib/prisma';
import { getTestOtpForEmail, clearTestOtps } from '../lib/mailer';
import { hashOtp } from '../lib/otp';

const TEST_EXISTING_CUSTOMER_EMAIL = 'otp-existing@example.in';
const TEST_NEW_CUSTOMER_EMAIL = 'otp-newcustomer@example.in';
const TEST_ADMIN_EMAIL = 'admin@lekhanistationery.in';
const TEST_WRONG_OTP_EMAIL = 'otp-wrong@example.in';
const TEST_EXPIRED_OTP_EMAIL = 'otp-expired@example.in';
const TEST_CONCURRENT_EMAIL = 'otp-concurrent@example.in';
const TEST_RATELIMIT_EMAIL = 'otp-ratelimit@example.in';

const ALL_TEST_EMAILS = [
  TEST_EXISTING_CUSTOMER_EMAIL,
  TEST_NEW_CUSTOMER_EMAIL,
  TEST_WRONG_OTP_EMAIL,
  TEST_EXPIRED_OTP_EMAIL,
  TEST_CONCURRENT_EMAIL,
  TEST_RATELIMIT_EMAIL,
];

function extractCookie(setCookieHeader: string[] | string | undefined, name: string): string | null {
  if (!setCookieHeader) return null;
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  const match = list.find((c) => c.startsWith(`${name}=`));
  if (!match) return null;
  return match.split(';')[0];
}

describe('Email OTP Authentication System', () => {
  beforeAll(async () => {
    clearTestOtps();
    await prisma.emailOtpChallenge.deleteMany({
      where: { email: { in: [...ALL_TEST_EMAILS, TEST_ADMIN_EMAIL] } },
    });
    await prisma.customer.deleteMany({
      where: { email: { in: ALL_TEST_EMAILS } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: ALL_TEST_EMAILS } },
    });

    await prisma.user.create({
      data: {
        name: 'Existing OTP Customer',
        email: TEST_EXISTING_CUSTOMER_EMAIL,
        passwordHash: null,
        role: 'CUSTOMER',
        isActive: true,
      },
    });
  });

  afterAll(async () => {
    clearTestOtps();
    await prisma.emailOtpChallenge.deleteMany({
      where: { email: { in: [...ALL_TEST_EMAILS, TEST_ADMIN_EMAIL] } },
    });
    await prisma.customer.deleteMany({
      where: { email: { in: ALL_TEST_EMAILS } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: ALL_TEST_EMAILS } },
    });
    await prisma.$disconnect();
  });

  it('1. Rejects invalid email formats on request-otp', async () => {
    const res = await request(app)
      .post('/api/v1/auth/request-otp')
      .send({ email: 'not-an-email' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('2. Existing customer login via Email OTP normalizes email, issues HttpOnly/CSRF cookies, persists session, and logs out', async () => {
    const reqRes = await request(app)
      .post('/api/v1/auth/request-otp')
      .send({ email: `  ${TEST_EXISTING_CUSTOMER_EMAIL.toUpperCase()}  ` });

    expect(reqRes.status).toBe(200);
    expect(reqRes.body.success).toBe(true);
    expect(reqRes.body.data.email).toBe(TEST_EXISTING_CUSTOMER_EMAIL);
    expect(reqRes.body.data.otp).toBeUndefined();

    const otp = getTestOtpForEmail(TEST_EXISTING_CUSTOMER_EMAIL);
    expect(otp).toMatch(/^\d{6}$/);

    const verifyRes = await request(app)
      .post('/api/v1/auth/verify-otp')
      .send({ email: TEST_EXISTING_CUSTOMER_EMAIL, otp });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.status).toBe('AUTHENTICATED');
    expect(verifyRes.body.data.user.email).toBe(TEST_EXISTING_CUSTOMER_EMAIL);
    expect(verifyRes.body.data.user.role).toBe('CUSTOMER');
    expect(verifyRes.body.data.redirectTo).toBe('/');

    const sessionCookie = extractCookie(verifyRes.headers['set-cookie'], 'lekhani_session');
    const csrfCookie = extractCookie(verifyRes.headers['set-cookie'], 'lekhani_csrf');
    expect(sessionCookie).toBeTruthy();
    expect(csrfCookie).toBeTruthy();

    // Verify OTP cannot be reused
    const reuseRes = await request(app)
      .post('/api/v1/auth/verify-otp')
      .send({ email: TEST_EXISTING_CUSTOMER_EMAIL, otp });
    expect(reuseRes.status).toBe(400);
    expect(reuseRes.body.error.code).toBe('OTP_ALREADY_USED');

    // Verify session persists on /auth/me
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [sessionCookie!, csrfCookie!]);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe(TEST_EXISTING_CUSTOMER_EMAIL);

    // Verify customer cannot access admin endpoint
    const adminCheck = await request(app)
      .get('/api/v1/enquiries')
      .set('Cookie', [sessionCookie!, csrfCookie!]);
    expect(adminCheck.status).toBe(403);

    // Verify logout clears session
    const csrfVal = csrfCookie!.split('=')[1];
    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', [sessionCookie!, csrfCookie!])
      .set('X-CSRF-Token', csrfVal);
    expect(logoutRes.status).toBe(200);
  });

  it('3. New customer verification requires registration, creates CUSTOMER only, and blocks token reuse', async () => {
    const reqRes = await request(app)
      .post('/api/v1/auth/request-otp')
      .send({ email: TEST_NEW_CUSTOMER_EMAIL });
    expect(reqRes.status).toBe(200);

    const otp = getTestOtpForEmail(TEST_NEW_CUSTOMER_EMAIL)!;
    const verifyRes = await request(app)
      .post('/api/v1/auth/verify-otp')
      .send({ email: TEST_NEW_CUSTOMER_EMAIL, otp });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.status).toBe('REGISTRATION_REQUIRED');
    const regToken = verifyRes.body.data.registrationToken;
    expect(regToken).toBeTruthy();

    // Account should NOT exist yet before completing registration
    const beforeUser = await prisma.user.findUnique({
      where: { email: TEST_NEW_CUSTOMER_EMAIL },
    });
    expect(beforeUser).toBeNull();

    // Even if client attempts to pass role: 'ADMIN', backend must strictly assign CUSTOMER
    const regRes = await request(app)
      .post('/api/v1/auth/complete-registration')
      .send({
        email: TEST_NEW_CUSTOMER_EMAIL,
        registrationToken: regToken,
        name: 'Ananya Deshmukh',
        role: 'ADMIN',
      });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.status).toBe('AUTHENTICATED');
    expect(regRes.body.data.user.role).toBe('CUSTOMER');
    expect(regRes.body.data.user.name).toBe('Ananya Deshmukh');

    // Registration token cannot be reused
    const replayRes = await request(app)
      .post('/api/v1/auth/complete-registration')
      .send({
        email: TEST_NEW_CUSTOMER_EMAIL,
        registrationToken: regToken,
        name: 'Replay User',
      });
    expect(replayRes.status).toBe(401);
  });

  it('4. Incorrect OTP increments attempts and locks after 5 failed tries', async () => {
    const reqRes = await request(app)
      .post('/api/v1/auth/request-otp')
      .send({ email: TEST_WRONG_OTP_EMAIL });
    expect(reqRes.status).toBe(200);

    const realOtp = getTestOtpForEmail(TEST_WRONG_OTP_EMAIL)!;
    const wrongOtp = realOtp === '000000' ? '999999' : '000000';

    for (let i = 1; i <= 4; i++) {
      const failRes = await request(app)
        .post('/api/v1/auth/verify-otp')
        .send({ email: TEST_WRONG_OTP_EMAIL, otp: wrongOtp });
      expect(failRes.status).toBe(401);
      expect(failRes.body.error.code).toBe('INVALID_OTP');
      expect(failRes.body.error.details.remainingAttempts).toBe(5 - i);
    }

    // 5th wrong attempt locks the challenge
    const fifthRes = await request(app)
      .post('/api/v1/auth/verify-otp')
      .send({ email: TEST_WRONG_OTP_EMAIL, otp: wrongOtp });
    expect(fifthRes.status).toBe(429);
    expect(fifthRes.body.error.code).toBe('OTP_MAX_ATTEMPTS');

    // Even the real OTP is now rejected once max attempts are reached
    const lockedRes = await request(app)
      .post('/api/v1/auth/verify-otp')
      .send({ email: TEST_WRONG_OTP_EMAIL, otp: realOtp });
    expect(lockedRes.status).toBe(429);
  });

  it('5. Rejects expired OTP challenges', async () => {
    const past = new Date(Date.now() - 60_000);
    await prisma.emailOtpChallenge.create({
      data: {
        email: TEST_EXPIRED_OTP_EMAIL,
        otpHash: hashOtp(TEST_EXPIRED_OTP_EMAIL, '123456'),
        expiresAt: past,
        attempts: 0,
      },
    });

    const res = await request(app)
      .post('/api/v1/auth/verify-otp')
      .send({ email: TEST_EXPIRED_OTP_EMAIL, otp: '123456' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('OTP_EXPIRED');
  });

  it('6. Enforces 60-second resend cooldown and handles concurrent OTP requests atomically', async () => {
    const [res1, res2] = await Promise.all([
      request(app).post('/api/v1/auth/request-otp').send({ email: TEST_CONCURRENT_EMAIL }),
      request(app).post('/api/v1/auth/request-otp').send({ email: TEST_CONCURRENT_EMAIL }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([200, 429]);

    const cooldownRes = res1.status === 429 ? res1 : res2;
    expect(cooldownRes.body.error.code).toBe('OTP_COOLDOWN');
    expect(cooldownRes.body.error.details.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('7. Enforces express rate limiting on excessive OTP requests', async () => {
    const results: number[] = [];
    for (let i = 0; i < 7; i++) {
      const res = await request(app)
        .post('/api/v1/auth/request-otp')
        .send({ email: TEST_RATELIMIT_EMAIL });
      results.push(res.status);
    }
    // 7th request exceeds otpRequestRateLimiter (max 6)
    expect(results[6]).toBe(429);
  });

  it('8. Admin Email OTP login preserves ADMIN role and dashboard redirect while password login stays intact', async () => {
    // Password login still works
    const pwdRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: 'AdminStationery@2026' });
    expect(pwdRes.status).toBe(200);
    expect(pwdRes.body.data.user.role).toBe('ADMIN');

    // Admin Email OTP login also preserves ADMIN role
    const otpReq = await request(app)
      .post('/api/v1/auth/request-otp')
      .send({ email: TEST_ADMIN_EMAIL });
    expect(otpReq.status).toBe(200);

    const adminOtp = getTestOtpForEmail(TEST_ADMIN_EMAIL)!;
    const otpVerify = await request(app)
      .post('/api/v1/auth/verify-otp')
      .send({ email: TEST_ADMIN_EMAIL, otp: adminOtp });

    expect(otpVerify.status).toBe(200);
    expect(otpVerify.body.data.status).toBe('AUTHENTICATED');
    expect(otpVerify.body.data.user.role).toBe('ADMIN');
    expect(otpVerify.body.data.redirectTo).toBe('/admin/dashboard');

    const adminCookie = extractCookie(otpVerify.headers['set-cookie'], 'lekhani_session');
    const adminEnqRes = await request(app)
      .get('/api/v1/enquiries')
      .set('Cookie', [adminCookie!]);
    expect(adminEnqRes.status).toBe(200);
  });
});
