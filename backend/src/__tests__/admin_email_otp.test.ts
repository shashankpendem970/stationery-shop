import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { prisma } from '../lib/prisma';
import { hashPassword } from '../lib/password';
import { clearTestOtps, getTestOtpForEmail } from '../lib/mailer';

const SUPER_ADMIN_EMAIL = 'superadmin-brevo-test@lekhanistationery.in';
const SUPER_ADMIN_PASSWORD = 'SuperAdmin@2026';
const NEW_ADMIN_EMAIL = 'newadmin-brevo-test@lekhanistationery.in';
const NEW_ADMIN_PASSWORD = 'NewAdmin@2026';
const EXPIRED_ADMIN_EMAIL = 'expiredadmin-brevo-test@lekhanistationery.in';
const CUSTOMER_EMAIL = 'customer-brevo-test@lekhanistationery.in';
const CUSTOMER_PASSWORD = 'Customer@2026';

let adminCookie: string[] = [];
let adminCsrf = '';
let customerCookie: string[] = [];
let customerCsrf = '';

beforeAll(async () => {
  clearTestOtps();
  const testEmails = [
    SUPER_ADMIN_EMAIL,
    NEW_ADMIN_EMAIL,
    EXPIRED_ADMIN_EMAIL,
    CUSTOMER_EMAIL,
  ];
  await prisma.emailOtpChallenge.deleteMany({
    where: { email: { in: testEmails } },
  });
  await prisma.user.deleteMany({
    where: { email: { in: testEmails } },
  });

  const adminHash = await hashPassword(SUPER_ADMIN_PASSWORD);
  await prisma.user.create({
    data: {
      name: 'Super Admin',
      email: SUPER_ADMIN_EMAIL,
      passwordHash: adminHash,
      role: 'ADMIN',
      isActive: true,
    },
  });

  const custHash = await hashPassword(CUSTOMER_PASSWORD);
  await prisma.user.create({
    data: {
      name: 'Test Customer',
      email: CUSTOMER_EMAIL,
      passwordHash: custHash,
      role: 'CUSTOMER',
      isActive: true,
    },
  });

  // Sign in as Super Admin
  const adminLogin = await request(app).post('/api/v1/auth/login').send({
    email: SUPER_ADMIN_EMAIL,
    password: SUPER_ADMIN_PASSWORD,
  });
  expect(adminLogin.status).toBe(200);
  adminCookie = adminLogin.headers['set-cookie'] as unknown as string[];
  adminCsrf = adminLogin.body.data.csrfToken;

  // Sign in as Customer
  const custLogin = await request(app).post('/api/v1/auth/login').send({
    email: CUSTOMER_EMAIL,
    password: CUSTOMER_PASSWORD,
  });
  expect(custLogin.status).toBe(200);
  customerCookie = custLogin.headers['set-cookie'] as unknown as string[];
  customerCsrf = custLogin.body.data.csrfToken;
});

afterAll(async () => {
  clearTestOtps();
  const testEmails = [
    SUPER_ADMIN_EMAIL,
    NEW_ADMIN_EMAIL,
    EXPIRED_ADMIN_EMAIL,
    CUSTOMER_EMAIL,
  ];
  await prisma.emailOtpChallenge.deleteMany({
    where: { email: { in: testEmails } },
  });
  await prisma.user.deleteMany({
    where: { email: { in: testEmails } },
  });
  await prisma.$disconnect();
});

describe('Admin Account Creation & Brevo Email OTP Authentication', () => {
  it('1. Blocks unauthorized (unauthenticated) access to admin creation', async () => {
    const res = await request(app).post('/api/v1/auth/admin/create').send({
      name: 'Unauthorized Admin',
      email: NEW_ADMIN_EMAIL,
      password: NEW_ADMIN_PASSWORD,
    });
    expect(res.status).toBe(401);
  });

  it('2. Blocks CUSTOMER from creating an admin account (prevents privilege escalation)', async () => {
    const res = await request(app)
      .post('/api/v1/auth/admin/create')
      .set('Cookie', customerCookie)
      .set('x-csrf-token', customerCsrf)
      .send({
        name: 'Escalated Customer',
        email: 'escalated@lekhanistationery.in',
        password: NEW_ADMIN_PASSWORD,
      });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('3. Allows authenticated ADMIN to create a new pending admin and sends Email OTP', async () => {
    const res = await request(app)
      .post('/api/v1/auth/admin/create')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrf)
      .send({
        name: 'New Store Admin',
        email: NEW_ADMIN_EMAIL,
        password: NEW_ADMIN_PASSWORD,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.email).toBe(NEW_ADMIN_EMAIL);

    const otp = getTestOtpForEmail(NEW_ADMIN_EMAIL);
    expect(otp).toMatch(/^\d{6}$/);

    // Unverified admin cannot log in yet
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: NEW_ADMIN_EMAIL,
      password: NEW_ADMIN_PASSWORD,
    });
    expect(loginRes.status).toBe(403);
    expect(loginRes.body.error.code).toBe('ACCOUNT_DISABLED');
  });

  it('4. Rejects incorrect OTP and decrements remaining attempts', async () => {
    const res = await request(app)
      .post('/api/v1/auth/admin/verify-email-otp')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrf)
      .send({
        email: NEW_ADMIN_EMAIL,
        otp: '000000',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_OTP');
    expect(res.body.error.message).toContain('4 attempts remaining');
  });

  it('5. Verifies correct OTP, activates admin account, and allows login', async () => {
    const otp = getTestOtpForEmail(NEW_ADMIN_EMAIL);
    expect(otp).toBeDefined();

    const verifyRes = await request(app)
      .post('/api/v1/auth/admin/verify-email-otp')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrf)
      .send({
        email: NEW_ADMIN_EMAIL,
        otp,
      });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.success).toBe(true);
    expect(verifyRes.body.data.user.role).toBe('ADMIN');
    expect(verifyRes.body.data.user.isActive).toBe(true);

    // Now the new admin can log in
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: NEW_ADMIN_EMAIL,
      password: NEW_ADMIN_PASSWORD,
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.role).toBe('ADMIN');
    expect(loginRes.body.data.redirectTo).toBe('/admin/dashboard');
  });

  it('6. Rejects duplicate admin email after activation', async () => {
    const res = await request(app)
      .post('/api/v1/auth/admin/create')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrf)
      .send({
        name: 'Duplicate Admin',
        email: NEW_ADMIN_EMAIL,
        password: NEW_ADMIN_PASSWORD,
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('7. Rejects admin login with incorrect password', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: NEW_ADMIN_EMAIL,
      password: 'WrongPassword@123',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('8. Rejects expired OTP challenge', async () => {
    const createRes = await request(app)
      .post('/api/v1/auth/admin/create')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrf)
      .send({
        name: 'Expired OTP Admin',
        email: EXPIRED_ADMIN_EMAIL,
        password: NEW_ADMIN_PASSWORD,
      });
    expect(createRes.status).toBe(201);

    const otp = getTestOtpForEmail(EXPIRED_ADMIN_EMAIL);
    await prisma.emailOtpChallenge.updateMany({
      where: { email: EXPIRED_ADMIN_EMAIL },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });

    const verifyRes = await request(app)
      .post('/api/v1/auth/admin/verify-email-otp')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrf)
      .send({
        email: EXPIRED_ADMIN_EMAIL,
        otp,
      });

    expect(verifyRes.status).toBe(400);
    expect(verifyRes.body.error.code).toBe('OTP_EXPIRED');
  });
});
