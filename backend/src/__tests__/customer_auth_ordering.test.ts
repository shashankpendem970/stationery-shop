import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { prisma } from '../lib/prisma';
import { getTestOtpForEmail, clearTestOtps, sendViaBrevo } from '../lib/mailer';
import { hashOtp } from '../lib/otp';
import { env } from '../config/env';

const NEW_CUST_EMAIL = 'cust-flow-new@example.in';
const NEW_CUST_PASS = 'CustomerPass@2026';
const NEW_CUST_RESET_PASS = 'CustomerReset@2026';
const ADMIN_EMAIL = 'admin@lekhanistationery.in';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AdminStationery@2026';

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

describe('Guest Browsing & Mandatory Customer Authentication Before Ordering', () => {
  let customerCookie = '';
  let customerCsrfCookie = '';
  let customerCsrfToken = '';
  let uploadedDocId = '';
  let uploadedDocToken = '';

  beforeAll(async () => {
    clearTestOtps();
    await prisma.orderItem.deleteMany({
      where: { order: { customerEmail: NEW_CUST_EMAIL } },
    });
    await prisma.order.deleteMany({
      where: { customerEmail: NEW_CUST_EMAIL },
    });
    await prisma.printingOrder.deleteMany({
      where: { customer: { email: NEW_CUST_EMAIL } },
    });
    await prisma.emailOtpChallenge.deleteMany({
      where: { email: NEW_CUST_EMAIL },
    });
    await prisma.customer.deleteMany({
      where: { email: NEW_CUST_EMAIL },
    });
    await prisma.user.deleteMany({
      where: { email: NEW_CUST_EMAIL },
    });
  });

  afterAll(async () => {
    clearTestOtps();
    await prisma.orderItem.deleteMany({
      where: { order: { customerEmail: NEW_CUST_EMAIL } },
    });
    await prisma.order.deleteMany({
      where: { customerEmail: NEW_CUST_EMAIL },
    });
    await prisma.printingOrder.deleteMany({
      where: { customer: { email: NEW_CUST_EMAIL } },
    });
    await prisma.emailOtpChallenge.deleteMany({
      where: { email: NEW_CUST_EMAIL },
    });
    await prisma.customer.deleteMany({
      where: { email: NEW_CUST_EMAIL },
    });
    await prisma.user.deleteMany({
      where: { email: NEW_CUST_EMAIL },
    });
    await prisma.$disconnect();
  });

  it('1. Guest can browse all products, categories, services, and printing pricing without authentication', async () => {
    const [products, categories, services, pricing] = await Promise.all([
      request(app).get('/api/v1/products'),
      request(app).get('/api/v1/categories'),
      request(app).get('/api/v1/services'),
      request(app).get('/api/v1/printing/pricing'),
    ]);

    expect(products.status).toBe(200);
    expect(categories.status).toBe(200);
    expect(services.status).toBe(200);
    expect(pricing.status).toBe(200);
  });

  it('2 & 11. Backend rejects unauthorized guest order and printing order submissions with 401', async () => {
    const orderRes = await request(app).post('/api/v1/orders').send({
      customerName: 'Guest User',
      customerEmail: 'guest@example.in',
      customerPhone: '9876543210',
      shippingStreet: 'Main Road',
      shippingCity: 'Hyderabad',
      shippingState: 'Telangana',
      shippingPincode: '501401',
      paymentMethod: 'upi',
      items: [{ productId: 'prod-1', name: 'Notebook', price: 60, quantity: 1 }],
    });
    expect(orderRes.status).toBe(401);

    const printOrderRes = await request(app).post('/api/v1/printing/orders').send({
      idempotencyKey: 'guest-attempt-key-12345',
      orderType: 'DOCUMENT_PRINTING',
      copies: 1,
      colorMode: 'BW',
      paperSize: 'A4',
      printingSide: 'SINGLE_SIDED',
      binding: 'NONE',
      lamination: 'NONE',
      stickFile: false,
      urgentPriority: false,
      customerName: 'Guest User',
      customerPhone: '9876543210',
      collectionPreference: 'PICKUP_COUNTER',
      paymentMethod: 'COUNTER_CASH',
      uploadTokens: ['fake-token'],
    });
    expect(printOrderRes.status).toBe(401);
  });

  it('10a. Guest can upload a printing document before logging in and receive an uploadToken', async () => {
    const validPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );
    const uploadRes = await request(app)
      .post('/api/v1/printing/documents/upload')
      .attach('file', validPng, {
        filename: 'guest-notes.png',
        contentType: 'image/png',
      });

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.data.id).toBeTruthy();
    expect(uploadRes.body.data.uploadToken).toBeTruthy();
    uploadedDocId = uploadRes.body.data.id;
    uploadedDocToken = uploadRes.body.data.uploadToken;
  });

  it('3, 4 & 6. New customer registers via 3-step Email OTP + Password creation (rejects invalid OTP first)', async () => {
    // Step 1: Enter Email & send OTP
    const reqRes = await request(app)
      .post('/api/v1/auth/request-otp')
      .send({ email: NEW_CUST_EMAIL, mode: 'register' });
    expect(reqRes.status).toBe(200);

    const realOtp = getTestOtpForEmail(NEW_CUST_EMAIL)!;
    expect(realOtp).toMatch(/^\d{6}$/);

    // Invalid OTP rejected
    const wrongOtp = realOtp === '000000' ? '111111' : '000000';
    const invalidRes = await request(app)
      .post('/api/v1/auth/verify-otp')
      .send({ email: NEW_CUST_EMAIL, otp: wrongOtp });
    expect(invalidRes.status).toBe(401);

    // Step 2: Verify Email OTP
    const verifyRes = await request(app)
      .post('/api/v1/auth/verify-otp')
      .send({ email: NEW_CUST_EMAIL, otp: realOtp });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.status).toBe('REGISTRATION_REQUIRED');
    const registrationToken = verifyRes.body.data.registrationToken as string;

    // Step 3: Create Password & complete registration
    const regRes = await request(app)
      .post('/api/v1/auth/complete-registration')
      .send({
        email: NEW_CUST_EMAIL,
        registrationToken,
        name: 'Test Customer Flow',
        password: NEW_CUST_PASS,
      });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.role).toBe('CUSTOMER');

    // Verify password is stored hashed (never plaintext)
    const dbUser = await prisma.user.findUnique({ where: { email: NEW_CUST_EMAIL } });
    expect(dbUser?.passwordHash).toBeTruthy();
    expect(dbUser?.passwordHash).not.toBe(NEW_CUST_PASS);
  });

  it('5. Existing email cannot create a duplicate account', async () => {
    const dupRes = await request(app)
      .post('/api/v1/auth/request-otp')
      .send({ email: NEW_CUST_EMAIL, mode: 'register' });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error.code).toBe('EMAIL_ALREADY_REGISTERED');
  });

  it('7. Existing customer can log in using email and password', async () => {
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: NEW_CUST_EMAIL,
      password: NEW_CUST_PASS,
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.email).toBe(NEW_CUST_EMAIL);
    expect(loginRes.body.data.user.role).toBe('CUSTOMER');

    customerCookie = extractCookie(loginRes.headers['set-cookie'], 'lekhani_session')!;
    customerCsrfCookie = extractCookie(loginRes.headers['set-cookie'], 'lekhani_csrf')!;
    customerCsrfToken = loginRes.body.data.csrfToken;
  });

  it('9 & 10b. Authenticated customer can place checkout order and submit preserved printing document', async () => {
    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Cookie', [customerCookie, customerCsrfCookie])
      .set('x-csrf-token', customerCsrfToken)
      .send({
        customerName: 'Test Customer Flow',
        customerEmail: NEW_CUST_EMAIL,
        customerPhone: '9876543210',
        shippingStreet: 'Medchal Road',
        shippingCity: 'Hyderabad',
        shippingState: 'Telangana',
        shippingPincode: '501401',
        paymentMethod: 'upi',
        items: [{ productId: 'custom-1', name: 'Classmate Notebook', price: 65, quantity: 2 }],
      });
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.data.orderNumber).toMatch(/^MT-/);

    const myOrdersRes = await request(app)
      .get('/api/v1/orders/my')
      .set('Cookie', [customerCookie]);
    expect(myOrdersRes.status).toBe(200);
    expect(myOrdersRes.body.data.length).toBeGreaterThanOrEqual(1);

    // Submit previously uploaded guest printing document now that customer is authenticated
    const printRes = await request(app)
      .post('/api/v1/printing/orders')
      .set('Cookie', [customerCookie, customerCsrfCookie])
      .set('x-csrf-token', customerCsrfToken)
      .send({
        idempotencyKey: `preserved-doc-${Date.now()}`,
        orderType: 'DOCUMENT_PRINTING',
        copies: 1,
        colorMode: 'BW',
        paperSize: 'A4',
        printingSide: 'SINGLE_SIDED',
        binding: 'NONE',
        lamination: false,
        stickFile: false,
        urgentPriority: false,
        customerName: 'Test Customer Flow',
        customerPhone: '9876543210',
        paymentMethod: 'COUNTER_CASH',
        documents: [{ documentId: uploadedDocId, uploadToken: uploadedDocToken }],
      });
    expect(printRes.status).toBe(201);
  });

  it('8. Forgot Password works through email OTP for customer accounts', async () => {
    await prisma.emailOtpChallenge.deleteMany({ where: { email: NEW_CUST_EMAIL } });

    const reqRes = await request(app)
      .post('/api/v1/auth/forgot-password/request-otp')
      .send({ email: NEW_CUST_EMAIL });
    expect(reqRes.status).toBe(200);

    const otp = getTestOtpForEmail(NEW_CUST_EMAIL)!;
    const verifyRes = await request(app)
      .post('/api/v1/auth/forgot-password/verify-otp')
      .send({ email: NEW_CUST_EMAIL, otp });
    expect(verifyRes.status).toBe(200);
    const resetToken = verifyRes.body.data.resetToken as string;

    const resetRes = await request(app)
      .post('/api/v1/auth/forgot-password/reset')
      .send({
        email: NEW_CUST_EMAIL,
        resetToken,
        newPassword: NEW_CUST_RESET_PASS,
      });
    expect(resetRes.status).toBe(200);

    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      email: NEW_CUST_EMAIL,
      password: NEW_CUST_PASS,
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/v1/auth/login').send({
      email: NEW_CUST_EMAIL,
      password: NEW_CUST_RESET_PASS,
    });
    expect(newLogin.status).toBe(200);
  });

  it('12. Customer cannot access Admin APIs and Admin login/permissions remain intact', async () => {
    const custAdminRes = await request(app)
      .get('/api/v1/enquiries')
      .set('Cookie', [customerCookie]);
    expect(custAdminRes.status).toBe(403);

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.data.user.role).toBe('ADMIN');
  });

  it('13. Forgot Password rejects invalid/expired OTP, enforces resend cooldown, and hides unregistered emails', async () => {
    // Unregistered email still returns generic 200 without revealing registration status
    const unregRes = await request(app)
      .post('/api/v1/auth/forgot-password/request-otp')
      .send({ email: 'not-registered-anywhere@example.in' });
    expect(unregRes.status).toBe(200);
    expect(getTestOtpForEmail('not-registered-anywhere@example.in')).toBeUndefined();

    // Resend cooldown enforced
    await prisma.emailOtpChallenge.deleteMany({ where: { email: NEW_CUST_EMAIL } });
    const first = await request(app)
      .post('/api/v1/auth/forgot-password/request-otp')
      .send({ email: NEW_CUST_EMAIL });
    expect(first.status).toBe(200);

    const second = await request(app)
      .post('/api/v1/auth/forgot-password/request-otp')
      .send({ email: NEW_CUST_EMAIL });
    expect(second.status).toBe(429);
    expect(second.body.error.code).toBe('OTP_COOLDOWN');

    // Invalid OTP rejected
    const wrongVerify = await request(app)
      .post('/api/v1/auth/forgot-password/verify-otp')
      .send({ email: NEW_CUST_EMAIL, otp: '000000' });
    expect([401, 429]).toContain(wrongVerify.status);

    // Expired OTP rejected
    await prisma.emailOtpChallenge.deleteMany({ where: { email: NEW_CUST_EMAIL } });
    await prisma.emailOtpChallenge.create({
      data: {
        email: NEW_CUST_EMAIL,
        otpHash: hashOtp(NEW_CUST_EMAIL, '654321'),
        expiresAt: new Date(Date.now() - 10_000),
        attempts: 0,
      },
    });
    const expVerify = await request(app)
      .post('/api/v1/auth/forgot-password/verify-otp')
      .send({ email: NEW_CUST_EMAIL, otp: '654321' });
    expect(expVerify.status).toBe(400);
    expect(expVerify.body.error.code).toBe('OTP_EXPIRED');
  });

  it('14. Brevo transactional email helper sends expected payload and headers without leaking API key', async () => {
    const prevKey = env.BREVO_CUSTOMER_API_KEY;
    env.BREVO_CUSTOMER_API_KEY = 'test-brevo-key-placeholder';
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ messageId: 'mock-id' }), { status: 201 }));

    try {
      await sendViaBrevo({
        toEmail: 'buyer@example.in',
        subject: 'Test Subject',
        text: 'Test Body',
        html: '<p>Test Body</p>',
      });

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const [url, init] = fetchSpy.mock.calls[0];
      expect(url).toBe('https://api.brevo.com/v3/smtp/email');
      expect((init?.headers as Record<string, string>)['api-key']).toBe(
        'test-brevo-key-placeholder'
      );
    } finally {
      fetchSpy.mockRestore();
      env.BREVO_CUSTOMER_API_KEY = prevKey;
    }
  });
});
