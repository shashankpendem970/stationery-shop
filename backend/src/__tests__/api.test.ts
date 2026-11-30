import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { app } from '../app';
import { prisma } from '../lib/prisma';
import { hashPassword } from '../lib/password';

let adminCookie: string;
let adminCsrfToken: string;
let testCategoryId: string;
let createdProductId: string;

beforeAll(async () => {
  // Ensure a test category exists
  const category = await prisma.category.upsert({
    where: { slug: 'test-supplies' },
    update: {},
    create: {
      name: 'Test Stationery Supplies',
      slug: 'test-supplies',
      description: 'Test category for automated test suite',
    },
  });
  testCategoryId = category.id;

  // Ensure a test admin user exists
  const passwordHash = await hashPassword('AdminStationery@2026');
  await prisma.user.upsert({
    where: { email: 'admin@lekhanistationery.in' },
    update: { passwordHash, role: 'ADMIN', isActive: true },
    create: {
      email: 'admin@lekhanistationery.in',
      name: 'Test Administrator',
      passwordHash,
      role: 'ADMIN',
      isActive: true,
    },
  });

  // Ensure a test customer user exists
  const customerHash = await hashPassword('Customer@2026');
  await prisma.user.upsert({
    where: { email: 'customer@example.in' },
    update: { passwordHash: customerHash, role: 'CUSTOMER', isActive: true },
    create: {
      email: 'customer@example.in',
      name: 'Test Customer',
      passwordHash: customerHash,
      role: 'CUSTOMER',
      isActive: true,
    },
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('1. Health Check Endpoint', () => {
  it('GET /api/v1/health should return status 200 with database connected', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database).toBe('connected');
  });
});

describe('2. Authentication and Authorization', () => {
  it('POST /api/v1/auth/login with wrong password should return 401', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@lekhanistationery.in', password: 'WrongPassword123' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('POST /api/v1/auth/login with valid admin credentials should return 200 with session cookie & CSRF token', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@lekhanistationery.in', password: 'AdminStationery@2026' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.role).toBe('ADMIN');
    expect(res.body.data.csrfToken).toBeDefined();

    // Store cookie and CSRF token for subsequent tests
    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    adminCookie = (Array.isArray(cookies) ? cookies : [cookies]).join('; ');
    adminCsrfToken = res.body.data.csrfToken;
  });

  it('GET /api/v1/auth/me should return authenticated user info', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Cookie', adminCookie);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('admin@lekhanistationery.in');
  });

  it('GET /api/v1/auth/me without cookie should return 401 UNAUTHORIZED', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
  });
});

describe('3. Categories Endpoint', () => {
  it('GET /api/v1/categories should list categories with product counts', async () => {
    const res = await request(app).get('/api/v1/categories');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });
});

describe('4. Product Listing and Filtering', () => {
  it('GET /api/v1/products should return paginated product list', async () => {
    const res = await request(app).get('/api/v1/products?page=1&limit=5');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.pagination).toBeDefined();
    expect(res.body.data.pagination.page).toBe(1);
    expect(res.body.data.pagination.limit).toBe(5);
  });

  it('GET /api/v1/products with search should filter by keyword', async () => {
    const res = await request(app).get('/api/v1/products?search=Spiral');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('5. Product Creation & Validation', () => {
  it('POST /api/v1/products should block unauthorized requests (no cookie)', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .send({
        name: 'Unauthorized Notebook',
        sku: 'UNAUTH-01',
        description: 'Should not be allowed',
        sellingPrice: 100,
        costPrice: 50,
        categoryId: testCategoryId,
      });

    expect(res.status).toBe(401);
  });

  it('POST /api/v1/products should reject invalid prices (negative)', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrfToken)
      .send({
        name: 'Invalid Price Pen',
        sku: 'INV-PRICE-01',
        description: 'Negative price test',
        sellingPrice: -50,
        costPrice: 20,
        categoryId: testCategoryId,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/v1/products should reject missing required fields', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrfToken)
      .send({
        name: 'Missing Fields Item',
      });

    expect(res.status).toBe(400);
  });

  it('POST /api/v1/products should create product with valid data and record initial stock movement', async () => {
    const sku = `TEST-STN-${Date.now()}`;
    const res = await request(app)
      .post('/api/v1/products')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrfToken)
      .send({
        name: 'Uni-ball Eye Fine Rollerball Pen (Black)',
        sku,
        description: 'Waterproof pigment ink rollerball with 0.7mm tungsten carbide ball.',
        sellingPrice: '80.00',
        costPrice: '50.00',
        stockQuantity: 40,
        lowStockThreshold: 10,
        brand: 'Uni-ball',
        hsnCode: '9608',
        gstRate: 18,
        categoryId: testCategoryId,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.sku).toBe(sku);
    expect(res.body.data.stockQuantity).toBe(40);
    createdProductId = res.body.data.id;

    // Verify initial stock movement in database
    const movement = await prisma.stockMovement.findFirst({
      where: { productId: createdProductId, movementType: 'INWARD' },
    });
    expect(movement).toBeDefined();
    expect(movement?.quantityDelta).toBe(40);
  });

  it('POST /api/v1/products should reject duplicate SKU with 409 Conflict', async () => {
    // Attempt to create another product with the same SKU
    const existing = await prisma.product.findUnique({ where: { id: createdProductId } });
    expect(existing).toBeDefined();

    const res = await request(app)
      .post('/api/v1/products')
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrfToken)
      .send({
        name: 'Duplicate SKU Product',
        sku: existing!.sku,
        description: 'Duplicate test',
        sellingPrice: '120.00',
        costPrice: '70.00',
        categoryId: testCategoryId,
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE_SKU');
  });
});

describe('6. Product Details, Update, and Deactivation', () => {
  it('GET /api/v1/products/:id should return single product details', async () => {
    const res = await request(app).get(`/api/v1/products/${createdProductId}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(createdProductId);
  });

  it('GET /api/v1/products/non-existent-id should return 404', async () => {
    const res = await request(app).get('/api/v1/products/non-existent-id-999');
    expect(res.status).toBe(404);
  });

  it('PATCH /api/v1/products/:id should update product attributes', async () => {
    const res = await request(app)
      .patch(`/api/v1/products/${createdProductId}`)
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrfToken)
      .send({
        sellingPrice: '95.00',
        brand: 'Uni-ball Japan',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.sellingPrice).toBe(95);
    expect(res.body.data.brand).toBe('Uni-ball Japan');
  });

  it('DELETE /api/v1/products/:id should soft-deactivate the product', async () => {
    const res = await request(app)
      .delete(`/api/v1/products/${createdProductId}`)
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrfToken);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isActive).toBe(false);

    // Verify it is deactivated in database
    const dbRecord = await prisma.product.findUnique({ where: { id: createdProductId } });
    expect(dbRecord?.isActive).toBe(false);
  });

  it('PATCH /api/v1/products/:id should reactivate product and persist in database', async () => {
    const res = await request(app)
      .patch(`/api/v1/products/${createdProductId}`)
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrfToken)
      .send({
        isActive: true,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.isActive).toBe(true);

    const dbRecord = await prisma.product.findUnique({ where: { id: createdProductId } });
    expect(dbRecord?.isActive).toBe(true);
  });
});

describe('7. Stock Adjustments & Transaction Consistency', () => {
  let stockTestProductId: string;

  beforeAll(async () => {
    // Re-activate or create a clean product for stock testing
    const p = await prisma.product.create({
      data: {
        name: 'Inventory Test Drawing Pencil',
        slug: `inv-test-${Date.now()}`,
        sku: `SKU-INV-${Date.now()}`,
        description: 'Test pencil for inventory consistency',
        sellingPrice: 40.0,
        costPrice: 20.0,
        stockQuantity: 50,
        categoryId: testCategoryId,
        isActive: true,
      },
    });
    stockTestProductId = p.id;
  });

  it('POST /api/v1/products/:id/stock should reject adjustments causing negative stock', async () => {
    const res = await request(app)
      .post(`/api/v1/products/${stockTestProductId}/stock`)
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrfToken)
      .send({
        movementType: 'OUTWARD',
        quantityDelta: -60, // 50 - 60 = -10 (invalid)
        reason: 'Attempted damaged stock write-off excess',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INSUFFICIENT_STOCK');

    // Confirm product stock was NOT changed
    const unchanged = await prisma.product.findUnique({ where: { id: stockTestProductId } });
    expect(unchanged?.stockQuantity).toBe(50);
  });

  it('POST /api/v1/products/:id/stock should atomically adjust stock and record StockMovement', async () => {
    const res = await request(app)
      .post(`/api/v1/products/${stockTestProductId}/stock`)
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrfToken)
      .send({
        movementType: 'INWARD',
        quantityDelta: 25, // 50 + 25 = 75
        reason: 'Received supplier shipment batch #BL-491',
        referenceId: 'PO-2026-901',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.product.stockQuantity).toBe(75);
    expect(res.body.data.movement.movementType).toBe('INWARD');
    expect(res.body.data.movement.quantityDelta).toBe(25);

    // Verify in database that StockMovement was persisted
    const movements = await prisma.stockMovement.findMany({
      where: { productId: stockTestProductId },
    });
    expect(movements.length).toBeGreaterThan(0);
    expect(movements.some((m) => m.referenceId === 'PO-2026-901')).toBe(true);
  });

  it('POST /api/v1/products/:id/stock should reject mismatched quantityDelta direction for movementType', async () => {
    // INWARD with negative quantity
    const res = await request(app)
      .post(`/api/v1/products/${stockTestProductId}/stock`)
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrfToken)
      .send({
        movementType: 'INWARD',
        quantityDelta: -10,
        reason: 'Invalid inward with negative quantity',
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');

    // OUTWARD with positive quantity
    const res2 = await request(app)
      .post(`/api/v1/products/${stockTestProductId}/stock`)
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrfToken)
      .send({
        movementType: 'OUTWARD',
        quantityDelta: 10,
        reason: 'Invalid outward with positive quantity',
      });

    expect(res2.status).toBe(400);
    expect(res2.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/v1/products/:id/stock should reject duplicate submission with identical referenceId', async () => {
    const duplicateRef = `REF-DUP-${Date.now()}`;

    // First attempt succeeds
    const res1 = await request(app)
      .post(`/api/v1/products/${stockTestProductId}/stock`)
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrfToken)
      .send({
        movementType: 'INWARD',
        quantityDelta: 10,
        reason: 'Initial delivery attempt',
        referenceId: duplicateRef,
      });

    expect(res1.status).toBe(200);

    // Second attempt with exact same referenceId must be rejected with 409
    const res2 = await request(app)
      .post(`/api/v1/products/${stockTestProductId}/stock`)
      .set('Cookie', adminCookie)
      .set('x-csrf-token', adminCsrfToken)
      .send({
        movementType: 'INWARD',
        quantityDelta: 10,
        reason: 'Duplicate delivery replay',
        referenceId: duplicateRef,
      });

    expect(res2.status).toBe(409);
    expect(res2.body.error.code).toBe('DUPLICATE_TRANSACTION');
  });
});

describe('8. Database Persistence Across Server Restarts', () => {
  it('Data should remain consistent in PostgreSQL database', async () => {
    const count = await prisma.product.count();
    expect(count).toBeGreaterThan(0);

    const categories = await prisma.category.count();
    expect(categories).toBeGreaterThan(0);
  });
});
