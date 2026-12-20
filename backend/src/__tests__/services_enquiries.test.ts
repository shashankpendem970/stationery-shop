import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { prisma } from '../lib/prisma';
import { hashPassword } from '../lib/password';

let adminCookie: string;
let adminCsrfToken: string;
let customerCookie: string;
let customerCsrfToken: string;

let testCategoryId: string;
let testServiceId: string;
let testServiceSlug: string;
let newServiceId: string;
let testEnquiryId: string;
const seededServiceIds: string[] = [];
const seededCategoryIds: string[] = [];

const TEST_SERVICE_CATEGORIES = [
  { name: 'Stamps & Seals', slug: 'stamps-seals', description: 'Custom rubber stamps, self-inking stamps, and seals' },
  { name: 'Printing Services', slug: 'printing-services', description: 'Document printing, color xerox, and project printing' },
  { name: 'Binding Services', slug: 'binding-services', description: 'Spiral binding, wire-o, soft cover, and hardbound thesis binding' },
];

const TEST_SERVICES_SPEC: Array<{ slug: string; count: number; firstSpecial?: { name: string; slug: string } }> = [
  { slug: 'stamps-seals', count: 11 },
  { slug: 'printing-services', count: 14 },
  { slug: 'binding-services', count: 5, firstSpecial: { name: 'Spiral Binding (Plastic Coil)', slug: 'spiral-binding-plastic-coil' } },
];

beforeAll(async () => {
  // Ensure admin user exists
  const adminPasswordHash = await hashPassword('AdminStationery@2026');
  await prisma.user.upsert({
    where: { email: 'admin@lekhanistationery.in' },
    update: { passwordHash: adminPasswordHash, role: 'ADMIN', isActive: true },
    create: {
      email: 'admin@lekhanistationery.in',
      name: 'Admin User',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      isActive: true,
    },
  });

  // Ensure customer user exists
  const customerPasswordHash = await hashPassword('Customer@2026');
  await prisma.user.upsert({
    where: { email: 'customer@example.in' },
    update: { passwordHash: customerPasswordHash, role: 'CUSTOMER', isActive: true },
    create: {
      email: 'customer@example.in',
      name: 'Test Customer',
      passwordHash: customerPasswordHash,
      role: 'CUSTOMER',
      isActive: true,
    },
  });

  // Log in as Admin to obtain session cookie & CSRF token
  const adminLoginRes = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'admin@lekhanistationery.in', password: 'AdminStationery@2026' });

  expect(adminLoginRes.status).toBe(200);
  const cookies = adminLoginRes.headers['set-cookie'];
  adminCookie = (Array.isArray(cookies) ? cookies : [cookies]).join('; ');
  adminCsrfToken = adminLoginRes.body.data.csrfToken;

  // Log in as Customer
  const custLoginRes = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'customer@example.in', password: 'Customer@2026' });

  expect(custLoginRes.status).toBe(200);
  const custCookies = custLoginRes.headers['set-cookie'];
  customerCookie = (Array.isArray(custCookies) ? custCookies : [custCookies]).join('; ');
  customerCsrfToken = custLoginRes.body.data.csrfToken;

  // Ensure reproducible 3 service categories and 30 services inside stationery_shop_test
  const categoryMap = new Map<string, string>();
  for (const cat of TEST_SERVICE_CATEGORIES) {
    const existingCat = await prisma.serviceCategory.findUnique({ where: { slug: cat.slug } });
    if (existingCat) {
      categoryMap.set(cat.slug, existingCat.id);
    } else {
      const createdCat = await prisma.serviceCategory.create({ data: cat });
      seededCategoryIds.push(createdCat.id);
      categoryMap.set(cat.slug, createdCat.id);
    }
  }

  for (const spec of TEST_SERVICES_SPEC) {
    const catId = categoryMap.get(spec.slug)!;
    const existingCount = await prisma.service.count({ where: { serviceCategoryId: catId } });
    for (let i = existingCount + 1; i <= spec.count; i++) {
      const useSpecial = i === 1 && spec.firstSpecial;
      const svcSlug = useSpecial ? spec.firstSpecial!.slug : `test-${spec.slug}-${i}`;
      const svcName = useSpecial ? spec.firstSpecial!.name : `Test ${spec.slug} Service ${i}`;
      const existingSvc = await prisma.service.findUnique({ where: { slug: svcSlug } });
      if (!existingSvc) {
        const createdSvc = await prisma.service.create({
          data: {
            name: svcName,
            slug: svcSlug,
            description: `Reproducible test fixture for ${svcName}`,
            serviceCategoryId: catId,
            isActive: true,
          },
        });
        seededServiceIds.push(createdSvc.id);
      }
    }
  }

  // Retrieve an existing service category (e.g. Stamps & Seals)
  const category = await prisma.serviceCategory.findFirst({
    where: { slug: 'stamps-seals' },
  });
  if (category) {
    testCategoryId = category.id;
  }

  // Retrieve an existing service
  const service = await prisma.service.findFirst({
    where: { serviceCategoryId: testCategoryId },
  });
  if (service) {
    testServiceId = service.id;
    testServiceSlug = service.slug;
  }
});

afterAll(async () => {
  // Clean up only test records created during this run
  if (testEnquiryId) {
    await prisma.serviceEnquiry.deleteMany({ where: { id: testEnquiryId } });
  }
  await prisma.serviceEnquiry.deleteMany({
    where: { customerEmail: { in: ['cust1@example.in', 'cust2@example.in'] } },
  });
  if (newServiceId) {
    await prisma.service.deleteMany({ where: { id: newServiceId } });
  }
  if (seededServiceIds.length > 0) {
    await prisma.service.deleteMany({ where: { id: { in: seededServiceIds } } });
  }
  if (seededCategoryIds.length > 0) {
    await prisma.serviceCategory.deleteMany({ where: { id: { in: seededCategoryIds } } });
  }
  await prisma.$disconnect();
});

describe('Business Services & Quotation Enquiry API Suite', () => {
  describe('1. Public Services & Categories Listing', () => {
    it('GET /api/v1/services/categories should return all 3 service categories', async () => {
      const res = await request(app).get('/api/v1/services/categories');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(3);

      const slugs = res.body.data.map((c: any) => c.slug);
      expect(slugs).toContain('stamps-seals');
      expect(slugs).toContain('printing-services');
      expect(slugs).toContain('binding-services');
    });

    it('GET /api/v1/services should return at least 30 services', async () => {
      const res = await request(app).get('/api/v1/services');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(30);

      // Verify services have NO fixed prices
      for (const service of res.body.data) {
        expect(service.price).toBeUndefined();
        expect(service.sellingPrice).toBeUndefined();
      }
    });

    it('GET /api/v1/services?category=stamps-seals should return 11 services', async () => {
      const res = await request(app).get('/api/v1/services?category=stamps-seals');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(11);
      for (const s of res.body.data) {
        expect(s.categorySlug).toBe('stamps-seals');
      }
    });

    it('GET /api/v1/services?category=printing-services should return 14 services', async () => {
      const res = await request(app).get('/api/v1/services?category=printing-services');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(14);
    });

    it('GET /api/v1/services?category=binding-services should return 5 services', async () => {
      const res = await request(app).get('/api/v1/services?category=binding-services');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBe(5);
    });

    it('GET /api/v1/services?search=Spiral should return spiral binding services', async () => {
      const res = await request(app).get('/api/v1/services?search=Spiral');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].name.toLowerCase()).toContain('spiral');
    });

    it('GET /api/v1/services/:id should fetch service by slug', async () => {
      const res = await request(app).get(`/api/v1/services/${testServiceSlug}`);
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.slug).toBe(testServiceSlug);
      expect(res.body.data.id).toBe(testServiceId);
    });

    it('GET /api/v1/services/non-existent-service should return 404', async () => {
      const res = await request(app).get('/api/v1/services/non-existent-service');
      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('SERVICE_NOT_FOUND');
    });
  });

  describe('2. Customer Service & Stamp Order / Enquiry Submission (Auth Required)', () => {
    it('POST /api/v1/enquiries should reject unauthenticated guest submission with 401', async () => {
      const res = await request(app).post('/api/v1/enquiries').send({
        serviceId: testServiceId,
        customerName: 'Guest User',
        customerEmail: 'guest@example.com',
        customerPhone: '9876543210',
        requirements: 'Round official stamp with firm name.',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('POST /api/v1/enquiries should reject submission with missing requirements', async () => {
      const res = await request(app)
        .post('/api/v1/enquiries')
        .set('Cookie', customerCookie)
        .set('x-csrf-token', customerCsrfToken)
        .send({
          serviceId: testServiceId,
          customerName: 'Ashok Mohanty',
          customerEmail: 'ashok@example.com',
          customerPhone: '9876543210',
          requirements: 'Hi', // Under 5 characters
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('POST /api/v1/enquiries should submit quotation enquiry successfully when authenticated', async () => {
      const res = await request(app)
        .post('/api/v1/enquiries')
        .set('Cookie', customerCookie)
        .set('x-csrf-token', customerCsrfToken)
        .send({
          serviceId: testServiceId,
          customerName: 'Ashok Mohanty',
          customerEmail: 'ashok.mohanty@example.in',
          customerPhone: '+91 94370 12345',
          quantity: 2,
          requirements: 'Round official stamp with firm name and registration number in bilingual English and Odia.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.enquiryNumber).toMatch(/^ENQ-\d{4}-\d+/);
      expect(res.body.data.status).toBe('PENDING');
      expect(res.body.data.quotedPrice).toBeNull();
      expect(res.body.data.customerName).toBe('Ashok Mohanty');
      expect(res.body.data.quantity).toBe(2);

      testEnquiryId = res.body.data.id;
    });

    it('POST /api/v1/enquiries with multipart file attachment should upload successfully when authenticated', async () => {
      const res = await request(app)
        .post('/api/v1/enquiries')
        .set('Cookie', customerCookie)
        .set('x-csrf-token', customerCsrfToken)
        .field('serviceId', testServiceId)
        .field('customerName', 'Priyanka Dash')
        .field('customerEmail', 'priyanka@example.in')
        .field('customerPhone', '9123456789')
        .field('quantity', '5')
        .field('requirements', 'Please print logo from the attached sample file.')
        .attach('attachment', Buffer.from('Mock PDF Content for quotation'), 'sample-spec.pdf');

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.attachmentUrl).toMatch(/^\/uploads\/enquiries\//);
      expect(res.body.data.status).toBe('PENDING');

      // Cleanup
      await prisma.serviceEnquiry.delete({ where: { id: res.body.data.id } });
    });
  });

  describe('3. Admin Service Management', () => {
    it('POST /api/v1/services should reject unauthenticated requests', async () => {
      const res = await request(app).post('/api/v1/services').send({
        name: 'Custom Holographic Printing',
        description: 'Anti-counterfeiting security holographic stamps and labels',
        serviceCategoryId: testCategoryId,
      });

      expect(res.status).toBe(401);
    });

    it('POST /api/v1/services should reject non-admin users', async () => {
      const res = await request(app)
        .post('/api/v1/services')
        .set('Cookie', customerCookie)
        .set('x-csrf-token', customerCsrfToken)
        .send({
          name: 'Custom Holographic Printing',
          description: 'Anti-counterfeiting security holographic stamps and labels',
          serviceCategoryId: testCategoryId,
        });

      expect(res.status).toBe(403);
    });

    it('POST /api/v1/services should allow Admin to create a new service', async () => {
      const res = await request(app)
        .post('/api/v1/services')
        .set('Cookie', adminCookie)
        .set('x-csrf-token', adminCsrfToken)
        .send({
          name: 'Custom Security Holographic Seal',
          description: 'Tamper-evident holographic security seals with sequential numbering',
          serviceCategoryId: testCategoryId,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Custom Security Holographic Seal');
      expect(res.body.data.slug).toContain('custom-security-holographic-seal');

      newServiceId = res.body.data.id;
    });

    it('PATCH /api/v1/services/:id should allow Admin to update service details', async () => {
      const res = await request(app)
        .patch(`/api/v1/services/${newServiceId}`)
        .set('Cookie', adminCookie)
        .set('x-csrf-token', adminCsrfToken)
        .send({
          description: 'Updated: Tamper-evident holographic security seals with QR code tracking',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.description).toContain('with QR code tracking');
    });

    it('DELETE /api/v1/services/:id should allow Admin to delete service without enquiries', async () => {
      const res = await request(app)
        .delete(`/api/v1/services/${newServiceId}`)
        .set('Cookie', adminCookie)
        .set('x-csrf-token', adminCsrfToken);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify service no longer exists
      const check = await prisma.service.findUnique({ where: { id: newServiceId } });
      expect(check).toBeNull();
      newServiceId = '';
    });
  });

  describe('4. Admin Quotation Management', () => {
    it('GET /api/v1/enquiries should return enquiries list to Admin', async () => {
      const res = await request(app)
        .get('/api/v1/enquiries')
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.enquiries)).toBe(true);
      expect(res.body.data.enquiries.length).toBeGreaterThanOrEqual(1);
    });

    it('GET /api/v1/enquiries/:id should fetch specific enquiry details', async () => {
      const res = await request(app)
        .get(`/api/v1/enquiries/${testEnquiryId}`)
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(testEnquiryId);
      expect(res.body.data.customerName).toBe('Ashok Mohanty');
    });

    it('PATCH /api/v1/enquiries/:id should allow Admin to set quotation price and status', async () => {
      const res = await request(app)
        .patch(`/api/v1/enquiries/${testEnquiryId}`)
        .set('Cookie', adminCookie)
        .set('x-csrf-token', adminCsrfToken)
        .send({
          quotedPrice: 450.0,
          status: 'QUOTED',
          adminNotes: 'Includes bilingual engraving and extra ink refill cartridge.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.quotedPrice).toBe(450);
      expect(res.body.data.status).toBe('QUOTED');
      expect(res.body.data.adminNotes).toContain('Includes bilingual engraving');
    });

    it('GET /api/v1/enquiries?status=QUOTED should filter enquiries by status', async () => {
      const res = await request(app)
        .get('/api/v1/enquiries?status=QUOTED')
        .set('Cookie', adminCookie);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const statuses = res.body.data.enquiries.map((e: any) => e.status);
      expect(statuses.every((s: string) => s === 'QUOTED')).toBe(true);
    });
  });
});
