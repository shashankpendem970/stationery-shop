import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import path from 'path';
import fs from 'fs';
import { app } from '../app';
import { prisma } from '../lib/prisma';

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@lekhanistationery.in';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AdminStationery@2026';

describe('Dynamic Product & Category Management API', () => {
  let adminCookies: string[] = [];
  let csrfToken = '';
  let createdCategoryId = '';
  let createdProductId = '';
  let uploadedImagePath = '';

  beforeAll(async () => {
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
    });
    expect(loginRes.status).toBe(200);
    adminCookies = loginRes.headers['set-cookie'] as unknown as string[];
    csrfToken = loginRes.body.data.csrfToken;
  });

  afterAll(async () => {
    if (createdProductId) {
      await prisma.stockMovement.deleteMany({ where: { productId: createdProductId } });
      await prisma.product.deleteMany({ where: { id: createdProductId } });
    }
    if (createdCategoryId) {
      await prisma.category.deleteMany({ where: { id: createdCategoryId } });
    }
    if (uploadedImagePath) {
      const fullPath = path.join(process.cwd(), uploadedImagePath.replace(/^\//, ''));
      if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
      }
    }
  });

  it('1. Blocks unauthenticated category creation', async () => {
    const res = await request(app).post('/api/v1/categories').send({
      name: 'Unauthorized Category',
    });
    expect(res.status).toBe(401);
  });

  it('2. Admin can create, update, and toggle active status of a category', async () => {
    const createRes = await request(app)
      .post('/api/v1/categories')
      .set('Cookie', adminCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        name: 'Vitest Dynamic Category',
        description: 'Temporary test category',
        isActive: true,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    expect(createRes.body.data.name).toBe('Vitest Dynamic Category');
    expect(createRes.body.data.isActive).toBe(true);
    createdCategoryId = createRes.body.data.id;

    const updateRes = await request(app)
      .patch(`/api/v1/categories/${createdCategoryId}`)
      .set('Cookie', adminCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        name: 'Vitest Updated Category',
        isActive: false,
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.name).toBe('Vitest Updated Category');
    expect(updateRes.body.data.isActive).toBe(false);

    // Reactivate for product assignment
    const reactivateRes = await request(app)
      .patch(`/api/v1/categories/${createdCategoryId}`)
      .set('Cookie', adminCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({ isActive: true });

    expect(reactivateRes.status).toBe(200);
    expect(reactivateRes.body.data.isActive).toBe(true);
  });

  it('3. Admin can upload a valid product image via Multer', async () => {
    // Minimal 1x1 PNG buffer
    const pngBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      'base64'
    );

    const res = await request(app)
      .post('/api/v1/products/upload-image')
      .set('Cookie', adminCookies)
      .set('X-CSRF-Token', csrfToken)
      .attach('image', pngBuffer, { filename: 'test-pen.png', contentType: 'image/png' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.imageUrl).toMatch(/^\/uploads\/products\/test-pen-.*\.png$/);
    uploadedImagePath = res.body.data.imageUrl;
  });

  it('4. Rejects product creation when sellingPrice is negative', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .set('Cookie', adminCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        name: 'Invalid Price Product',
        sku: 'VT-BAD-PRICE-01',
        categoryId: createdCategoryId,
        brand: 'TestBrand',
        description: 'Negative selling price should fail',
        sellingPrice: -10,
        stockQuantity: 10,
      });

    expect(res.status).toBe(400);
  });

  it('5. Admin can create a product with only sellingPrice, GST, uploaded image, and stock', async () => {
    const res = await request(app)
      .post('/api/v1/products')
      .set('Cookie', adminCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        name: 'Vitest Premium Gel Pen',
        sku: 'VT-PEN-001',
        categoryId: createdCategoryId,
        brand: 'Classmate',
        description: 'Smooth 0.5mm gel pen for dynamic catalog testing',
        sellingPrice: 40,
        gstRate: 12,
        hsnCode: '9608',
        imageUrl: uploadedImagePath,
        stockQuantity: 100,
        lowStockThreshold: 15,
        isActive: true,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.sellingPrice).toBe(40);
    expect(res.body.data.price).toBe(40);
    expect(res.body.data.originalPrice).toBe(40);
    expect(res.body.data.imageUrl).toBe(uploadedImagePath);
    expect(res.body.data.categoryId).toBe(createdCategoryId);
    createdProductId = res.body.data.id;
  });

  it('6. Newly created active product appears in public storefront listings and search', async () => {
    const listRes = await request(app).get(
      `/api/v1/products?category=${createdCategoryId}&search=Vitest%20Premium`
    );
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.products.length).toBe(1);
    expect(listRes.body.data.products[0].id).toBe(createdProductId);
  });

  it('7. Blocks deleting a category that still has products assigned', async () => {
    const delCatRes = await request(app)
      .delete(`/api/v1/categories/${createdCategoryId}`)
      .set('Cookie', adminCookies)
      .set('X-CSRF-Token', csrfToken);

    expect(delCatRes.status).toBe(409);
    expect(delCatRes.body.error.code).toBe('CATEGORY_IN_USE');
  });

  it('8. Admin can update product stock and price, logging StockMovement', async () => {
    const updateRes = await request(app)
      .patch(`/api/v1/products/${createdProductId}`)
      .set('Cookie', adminCookies)
      .set('X-CSRF-Token', csrfToken)
      .send({
        sellingPrice: 45,
        stockQuantity: 85,
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.sellingPrice).toBe(45);
    expect(updateRes.body.data.stockQuantity).toBe(85);

    const movements = await prisma.stockMovement.findMany({
      where: { productId: createdProductId },
      orderBy: { createdAt: 'desc' },
    });
    expect(movements.some((m) => m.quantityDelta === -15 && m.movementType === 'AUDIT_ADJUSTMENT')).toBe(
      true
    );
  });

  it('9. Deactivating product hides it from public storefront listings', async () => {
    const deactRes = await request(app)
      .delete(`/api/v1/products/${createdProductId}`)
      .set('Cookie', adminCookies)
      .set('X-CSRF-Token', csrfToken);

    expect(deactRes.status).toBe(200);
    expect(deactRes.body.data.isActive).toBe(false);

    const publicRes = await request(app).get(
      `/api/v1/products?category=${createdCategoryId}`
    );
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.data.products.length).toBe(0);
  });

  it('10. Permanently deleting product and then deleting empty category succeeds', async () => {
    const delProdRes = await request(app)
      .delete(`/api/v1/products/${createdProductId}?permanent=true`)
      .set('Cookie', adminCookies)
      .set('X-CSRF-Token', csrfToken);

    expect(delProdRes.status).toBe(200);
    expect(delProdRes.body.data.deleted).toBe(true);
    createdProductId = '';

    const delCatRes = await request(app)
      .delete(`/api/v1/categories/${createdCategoryId}`)
      .set('Cookie', adminCookies)
      .set('X-CSRF-Token', csrfToken);

    expect(delCatRes.status).toBe(200);
    createdCategoryId = '';
  });
});
