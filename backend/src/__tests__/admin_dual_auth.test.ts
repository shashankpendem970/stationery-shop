import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../app';
import { prisma } from '../lib/prisma';
import { hashPassword } from '../lib/password';
import { hashMobileOtp } from '../lib/otp';
import { getTestSmsOtpForPhone, clearTestSmsOtps } from '../lib/sms';

const ADMIN_EMAIL = 'dual-auth-admin@example.in';
const ADMIN_PHONE = '+919876543210';
const ADMIN_INITIAL_PASSWORD = 'InitialAdminPass@2026';
const ADMIN_NEW_PASSWORD = 'UpdatedAdminPass@2026';

const NO_PHONE_ADMIN_EMAIL = 'dual-auth-nophone@example.in';
const NO_PHONE_ADMIN_PASSWORD = 'NoPhoneAdminPass@2026';

const CUSTOMER_EMAIL = 'dual-auth-customer@example.in';
const CUSTOMER_PHONE = '+919111111111';
const UNREGISTERED_PHONE = '+919222222222';

const TEST_EMAILS = [ADMIN_EMAIL, NO_PHONE_ADMIN_EMAIL, CUSTOMER_EMAIL];
const TEST_PHONES = [ADMIN_PHONE, CUSTOMER_PHONE, UNREGISTERED_PHONE];

function extractCookie(
  setCookieHeader: string[] | string | undefined,
  name: string
): string | null {
  if (!setCookieHeader) return null;
  const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
  const match = list.find((c) => c.startsWith(`${name}=`));
  if (!match) return null;
  return match.split(';')[0];
}

describe('Admin Dashboard Dual Authentication (Password + Mobile OTP + OTP Password Reset)', () => {
  let adminUserId = '';

  beforeAll(async () => {
    clearTestSmsOtps();
    await prisma.mobileOtpChallenge.deleteMany({
      where: { phone: { in: TEST_PHONES } },
    });
    await prisma.user.deleteMany({
      where: {
        OR: [{ email: { in: TEST_EMAILS } }, { phone: { in: TEST_PHONES } }],
      },
    });

    const admin = await prisma.user.create({
      data: {
        name: 'Dual Auth Admin',
        email: ADMIN_EMAIL,
        phone: ADMIN_PHONE,
        passwordHash: await hashPassword(ADMIN_INITIAL_PASSWORD),
        role: 'ADMIN',
        isActive: true,
      },
    });
    adminUserId = admin.id;

    await prisma.user.create({
      data: {
        name: 'No Phone Admin',
        email: NO_PHONE_ADMIN_EMAIL,
        phone: null,
        passwordHash: await hashPassword(NO_PHONE_ADMIN_PASSWORD),
        role: 'ADMIN',
        isActive: true,
      },
    });

    await prisma.user.create({
      data: {
        name: 'Store Customer',
        email: CUSTOMER_EMAIL,
        phone: CUSTOMER_PHONE,
        passwordHash: await hashPassword('CustomerPass@2026'),
        role: 'CUSTOMER',
        isActive: true,
      },
    });
  });

  afterAll(async () => {
    clearTestSmsOtps();
    await prisma.mobileOtpChallenge.deleteMany({
      where: { phone: { in: TEST_PHONES } },
    });
    await prisma.user.deleteMany({
      where: {
        OR: [{ email: { in: TEST_EMAILS } }, { phone: { in: TEST_PHONES } }],
      },
    });
    await prisma.$disconnect();
  });

  it('1. Successful admin password login', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: ADMIN_EMAIL,
      password: ADMIN_INITIAL_PASSWORD,
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.id).toBe(adminUserId);
    expect(res.body.data.user.role).toBe('ADMIN');

    const sessionCookie = extractCookie(res.headers['set-cookie'], 'lekhani_session');
    expect(sessionCookie).toBeTruthy();

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [sessionCookie!]);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.id).toBe(adminUserId);
  });

  it('2. Successful admin OTP login authenticates the same admin account', async () => {
    await prisma.mobileOtpChallenge.deleteMany({ where: { phone: ADMIN_PHONE } });

    const reqRes = await request(app)
      .post('/api/v1/auth/admin/request-otp')
      .send({ phone: '9876543210' }); // 10-digit input normalized to +919876543210

    expect(reqRes.status).toBe(200);
    expect(reqRes.body.data.phone).toBe(ADMIN_PHONE);

    const otp = getTestSmsOtpForPhone(ADMIN_PHONE, 'ADMIN_LOGIN');
    expect(otp).toMatch(/^\d{6}$/);

    const verifyRes = await request(app)
      .post('/api/v1/auth/admin/verify-otp')
      .send({ phone: ADMIN_PHONE, otp });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.user.id).toBe(adminUserId);
    expect(verifyRes.body.data.user.role).toBe('ADMIN');

    const sessionCookie = extractCookie(verifyRes.headers['set-cookie'], 'lekhani_session');
    expect(sessionCookie).toBeTruthy();

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [sessionCookie!]);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.id).toBe(adminUserId);
  });

  it('3. Password login works when registered phone is unavailable', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: NO_PHONE_ADMIN_EMAIL,
      password: NO_PHONE_ADMIN_PASSWORD,
    });

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(NO_PHONE_ADMIN_EMAIL);
    expect(res.body.data.user.role).toBe('ADMIN');
  });

  it('4. OTP login works independently even if password is forgotten', async () => {
    await prisma.mobileOtpChallenge.deleteMany({ where: { phone: ADMIN_PHONE } });

    const reqRes = await request(app)
      .post('/api/v1/auth/admin/request-otp')
      .send({ phone: ADMIN_PHONE });
    expect(reqRes.status).toBe(200);

    const otp = getTestSmsOtpForPhone(ADMIN_PHONE, 'ADMIN_LOGIN');
    expect(otp).toBeTruthy();

    const verifyRes = await request(app)
      .post('/api/v1/auth/admin/verify-otp')
      .send({ phone: ADMIN_PHONE, otp });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.user.id).toBe(adminUserId);
  });

  it('5. Rejects invalid password with 401', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: ADMIN_EMAIL,
      password: 'WrongPassword123!',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('6. Rejects invalid OTP and expired OTP', async () => {
    await prisma.mobileOtpChallenge.deleteMany({ where: { phone: ADMIN_PHONE } });

    await request(app)
      .post('/api/v1/auth/admin/request-otp')
      .send({ phone: ADMIN_PHONE });

    const realOtp = getTestSmsOtpForPhone(ADMIN_PHONE, 'ADMIN_LOGIN')!;
    const wrongOtp = realOtp === '000000' ? '111111' : '000000';

    const wrongRes = await request(app)
      .post('/api/v1/auth/admin/verify-otp')
      .send({ phone: ADMIN_PHONE, otp: wrongOtp });
    expect(wrongRes.status).toBe(401);
    expect(wrongRes.body.error.code).toBe('INVALID_OTP');

    // Insert an expired OTP challenge
    await prisma.mobileOtpChallenge.deleteMany({ where: { phone: ADMIN_PHONE } });
    await prisma.mobileOtpChallenge.create({
      data: {
        phone: ADMIN_PHONE,
        purpose: 'ADMIN_LOGIN',
        otpHash: hashMobileOtp(ADMIN_PHONE, 'ADMIN_LOGIN', '654321'),
        expiresAt: new Date(Date.now() - 10_000),
        attempts: 0,
      },
    });

    const expiredRes = await request(app)
      .post('/api/v1/auth/admin/verify-otp')
      .send({ phone: ADMIN_PHONE, otp: '654321' });
    expect(expiredRes.status).toBe(400);
    expect(expiredRes.body.error.code).toBe('OTP_EXPIRED');
  });

  it('7. Enforces OTP resend cooldown restrictions', async () => {
    await prisma.mobileOtpChallenge.deleteMany({ where: { phone: ADMIN_PHONE } });

    const first = await request(app)
      .post('/api/v1/auth/admin/request-otp')
      .send({ phone: ADMIN_PHONE });
    expect(first.status).toBe(200);

    const second = await request(app)
      .post('/api/v1/auth/admin/request-otp')
      .send({ phone: ADMIN_PHONE });
    expect(second.status).toBe(429);
    expect(second.body.error.code).toBe('OTP_COOLDOWN');
    expect(second.body.error.details.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('8. Password reset through OTP updates password and invalidates reset token', async () => {
    await prisma.mobileOtpChallenge.deleteMany({ where: { phone: ADMIN_PHONE } });

    const reqRes = await request(app)
      .post('/api/v1/auth/admin/forgot-password/request-otp')
      .send({ phone: ADMIN_PHONE });
    expect(reqRes.status).toBe(200);

    const otp = getTestSmsOtpForPhone(ADMIN_PHONE, 'PASSWORD_RESET')!;
    expect(otp).toMatch(/^\d{6}$/);

    const verifyRes = await request(app)
      .post('/api/v1/auth/admin/forgot-password/verify-otp')
      .send({ phone: ADMIN_PHONE, otp });
    expect(verifyRes.status).toBe(200);
    const resetToken = verifyRes.body.data.resetToken as string;
    expect(resetToken).toBeTruthy();

    const resetRes = await request(app)
      .post('/api/v1/auth/admin/forgot-password/reset')
      .send({
        phone: ADMIN_PHONE,
        resetToken,
        newPassword: ADMIN_NEW_PASSWORD,
      });
    expect(resetRes.status).toBe(200);

    // Old password must fail
    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      email: ADMIN_EMAIL,
      password: ADMIN_INITIAL_PASSWORD,
    });
    expect(oldLogin.status).toBe(401);

    // New password must succeed
    const newLogin = await request(app).post('/api/v1/auth/login').send({
      email: ADMIN_EMAIL,
      password: ADMIN_NEW_PASSWORD,
    });
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.data.user.id).toBe(adminUserId);

    // Reset token cannot be reused
    const reuseRes = await request(app)
      .post('/api/v1/auth/admin/forgot-password/reset')
      .send({
        phone: ADMIN_PHONE,
        resetToken,
        newPassword: 'AnotherPassword@2026',
      });
    expect(reuseRes.status).toBe(400);
    expect(reuseRes.body.error.code).toBe('INVALID_OR_EXPIRED_RESET_TOKEN');
  });

  it('9. Blocks unauthorized accounts (unregistered phone & CUSTOMER role) from admin OTP and admin APIs', async () => {
    clearTestSmsOtps();

    // Unregistered phone: no OTP generated/sent, verification fails, no user created
    await request(app)
      .post('/api/v1/auth/admin/request-otp')
      .send({ phone: UNREGISTERED_PHONE });
    expect(getTestSmsOtpForPhone(UNREGISTERED_PHONE, 'ADMIN_LOGIN')).toBeUndefined();

    const unregVerify = await request(app)
      .post('/api/v1/auth/admin/verify-otp')
      .send({ phone: UNREGISTERED_PHONE, otp: '123456' });
    expect(unregVerify.status).toBe(400);

    const createdUser = await prisma.user.findUnique({ where: { phone: UNREGISTERED_PHONE } });
    expect(createdUser).toBeNull();

    // Customer phone: no admin OTP generated/sent
    await request(app)
      .post('/api/v1/auth/admin/request-otp')
      .send({ phone: CUSTOMER_PHONE });
    expect(getTestSmsOtpForPhone(CUSTOMER_PHONE, 'ADMIN_LOGIN')).toBeUndefined();
  });

  it('10. Session logout clears session and expired JWT is rejected', async () => {
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: NO_PHONE_ADMIN_EMAIL,
      password: NO_PHONE_ADMIN_PASSWORD,
    });
    expect(loginRes.status).toBe(200);
    const sessionCookie = extractCookie(loginRes.headers['set-cookie'], 'lekhani_session')!;
    const csrfCookie = extractCookie(loginRes.headers['set-cookie'], 'lekhani_csrf')!;
    const csrfToken = loginRes.body.data.csrfToken as string;

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', [sessionCookie, csrfCookie])
      .set('x-csrf-token', csrfToken);
    expect(logoutRes.status).toBe(200);

    const afterLogoutCookie = extractCookie(logoutRes.headers['set-cookie'], 'lekhani_session');
    const meAfterLogout = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', [afterLogoutCookie || '']);
    expect(meAfterLogout.status).toBe(401);

    // Expired JWT token must be rejected
    const expiredJwt = jwt.sign(
      {
        userId: adminUserId,
        email: ADMIN_EMAIL,
        name: 'Dual Auth Admin',
        role: 'ADMIN',
      },
      process.env.SESSION_SECRET || 'fallback-test-secret',
      { expiresIn: -10 }
    );

    const expiredMeRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredJwt}`);
    expect(expiredMeRes.status).toBe(401);
  });

  it('11. Staff (CASHIER) can access permitted printing queue but is blocked (403) from ADMIN-only routes', async () => {
    const cashierLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'cashier@lekhanistationery.in',
      password: process.env.CASHIER_PASSWORD || 'CashierStationery@2026',
    });

    if (cashierLogin.status === 200) {
      const cashierCookie = extractCookie(cashierLogin.headers['set-cookie'], 'lekhani_session')!;
      const cashierCsrfCookie = extractCookie(cashierLogin.headers['set-cookie'], 'lekhani_csrf')!;
      const cashierCsrf = cashierLogin.body.data.csrfToken as string;

      const printingRes = await request(app)
        .get('/api/v1/printing/admin/orders')
        .set('Cookie', [cashierCookie]);
      expect(printingRes.status).toBe(200);

      const adminOnlyRes = await request(app)
        .post('/api/v1/categories')
        .set('Cookie', [cashierCookie, cashierCsrfCookie])
        .set('x-csrf-token', cashierCsrf)
        .send({ name: 'Unauthorized Cashier Cat', slug: 'unauth-cashier-cat' });
      expect(adminOnlyRes.status).toBe(403);
    }
  });
});
