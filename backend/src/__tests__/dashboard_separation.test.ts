import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { Role } from '@prisma/client';
import { app } from '../app';
import { prisma } from '../lib/prisma';
import { hashPassword } from '../lib/password';

const TEST_CUSTOMER_EMAIL = 'dash-sep-cust@example.in';
const TEST_CUSTOMER_PASS = 'DashCust@2026';
const TEST_ADMIN_EMAIL = 'admin@lekhanistationery.in';
const TEST_ADMIN_PASS = process.env.ADMIN_PASSWORD || 'AdminStationery@2026';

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

describe('Customer & Admin Dashboard API Separation', () => {
  let custCookie = '';
  let custCsrfCookie = '';
  let custCsrfToken = '';
  let adminCookie = '';

  beforeAll(async () => {
    await prisma.customer.deleteMany({ where: { email: TEST_CUSTOMER_EMAIL } });
    await prisma.user.deleteMany({ where: { email: TEST_CUSTOMER_EMAIL } });

    const passwordHash = await hashPassword(TEST_CUSTOMER_PASS);
    await prisma.user.create({
      data: {
        name: 'Dashboard Test Customer',
        email: TEST_CUSTOMER_EMAIL,
        passwordHash,
        role: Role.CUSTOMER,
        isActive: true,
      },
    });

    const custLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_CUSTOMER_EMAIL, password: TEST_CUSTOMER_PASS });
    expect(custLogin.status).toBe(200);
    custCookie = extractCookie(custLogin.headers['set-cookie'], 'lekhani_session') || '';
    custCsrfCookie = extractCookie(custLogin.headers['set-cookie'], 'lekhani_csrf') || '';
    custCsrfToken = custLogin.body.data.csrfToken;

    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_ADMIN_EMAIL, password: TEST_ADMIN_PASS });
    expect(adminLogin.status).toBe(200);
    adminCookie = extractCookie(adminLogin.headers['set-cookie'], 'lekhani_session') || '';
  });

  afterAll(async () => {
    await prisma.customer.deleteMany({ where: { email: TEST_CUSTOMER_EMAIL } });
    await prisma.user.deleteMany({ where: { email: TEST_CUSTOMER_EMAIL } });
    await prisma.$disconnect();
  });

  it('rejects unauthenticated access to customer and admin endpoints with 401', async () => {
    const responses = await Promise.all([
      request(app).get('/api/v1/auth/profile'),
      request(app).get('/api/v1/orders/my'),
      request(app).get('/api/v1/orders/admin'),
      request(app).get('/api/v1/admin/overview'),
      request(app).get('/api/v1/admin/customers'),
      request(app).get('/api/v1/admin/staff'),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
    }
  });

  it('allows CUSTOMER to read and update own profile & saved address without exposing role', async () => {
    const getRes = await request(app)
      .get('/api/v1/auth/profile')
      .set('Cookie', custCookie);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.email).toBe(TEST_CUSTOMER_EMAIL);
    expect(getRes.body.data.role).toBeUndefined();

    const patchRes = await request(app)
      .patch('/api/v1/auth/profile')
      .set('Cookie', [custCookie, custCsrfCookie].join('; '))
      .set('x-csrf-token', custCsrfToken)
      .send({
        name: 'Updated Customer Name',
        street: '123 Station Road',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '501401',
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.name).toBe('Updated Customer Name');
    expect(patchRes.body.data.address.city).toBe('Hyderabad');
    expect(patchRes.body.data.address.pincode).toBe('501401');
  });

  it('blocks CUSTOMER from all admin API endpoints with 403', async () => {
    const responses = await Promise.all([
      request(app).get('/api/v1/orders/admin').set('Cookie', custCookie),
      request(app).get('/api/v1/admin/overview').set('Cookie', custCookie),
      request(app).get('/api/v1/admin/customers').set('Cookie', custCookie),
      request(app).get('/api/v1/admin/staff').set('Cookie', custCookie),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(403);
    }
  });

  it('allows ADMIN to access overview, orders, customers, and staff endpoints', async () => {
    const responses = await Promise.all([
      request(app).get('/api/v1/orders/admin').set('Cookie', adminCookie),
      request(app).get('/api/v1/admin/overview').set('Cookie', adminCookie),
      request(app).get('/api/v1/admin/customers').set('Cookie', adminCookie),
      request(app).get('/api/v1/admin/staff').set('Cookie', adminCookie),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    }
  });
});
