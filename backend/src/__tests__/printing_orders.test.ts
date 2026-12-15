import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { PDFDocument } from 'pdf-lib';
import { app } from '../app';
import { prisma } from '../lib/prisma';
import { hashPassword } from '../lib/password';
import { deleteFromPrivateStorage } from '../lib/printingStorage';

let adminCookie: string;
let adminCsrf: string;
let cashierCookie: string;
let cashierCsrf: string;
let customerACookie: string;
let customerACsrf: string;
let customerBCookie: string;
let customerBCsrf: string;

const createdOrderIds: string[] = [];
const createdDocIds: string[] = [];
const createdStoragePaths: string[] = [];

async function buildPdfBuffer(pageCount: number): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  for (let i = 0; i < pageCount; i++) {
    pdf.addPage([595, 842]);
  }
  const bytes = await pdf.save();
  return Buffer.from(bytes);
}

function buildMinimalPngBuffer(): Buffer {
  // Valid 1x1 PNG header + chunks
  return Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
    0xde, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
    0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
}

function buildMinimalZipBuffer(): Buffer {
  return Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00, 0x08, 0x00]);
}

beforeAll(async () => {
  const adminHash = await hashPassword('AdminStationery@2026');
  const cashierHash = await hashPassword('CashierStationery@2026');
  const custHash = await hashPassword('Customer@2026');

  await prisma.user.upsert({
    where: { email: 'admin@lekhanistationery.in' },
    update: { passwordHash: adminHash, role: 'ADMIN', isActive: true },
    create: {
      email: 'admin@lekhanistationery.in',
      name: 'Admin User',
      passwordHash: adminHash,
      role: 'ADMIN',
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'cashier@lekhanistationery.in' },
    update: { passwordHash: cashierHash, role: 'CASHIER', isActive: true },
    create: {
      email: 'cashier@lekhanistationery.in',
      name: 'Cashier User',
      passwordHash: cashierHash,
      role: 'CASHIER',
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'print.cust.a@example.in' },
    update: { passwordHash: custHash, role: 'CUSTOMER', isActive: true },
    create: {
      email: 'print.cust.a@example.in',
      name: 'Print Customer A',
      passwordHash: custHash,
      role: 'CUSTOMER',
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'print.cust.b@example.in' },
    update: { passwordHash: custHash, role: 'CUSTOMER', isActive: true },
    create: {
      email: 'print.cust.b@example.in',
      name: 'Print Customer B',
      passwordHash: custHash,
      role: 'CUSTOMER',
      isActive: true,
    },
  });

  const adminLogin = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'admin@lekhanistationery.in', password: 'AdminStationery@2026' });
  adminCookie = (Array.isArray(adminLogin.headers['set-cookie'])
    ? adminLogin.headers['set-cookie']
    : [adminLogin.headers['set-cookie']]
  ).join('; ');
  adminCsrf = adminLogin.body.data.csrfToken;

  const cashierLogin = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'cashier@lekhanistationery.in', password: 'CashierStationery@2026' });
  cashierCookie = (Array.isArray(cashierLogin.headers['set-cookie'])
    ? cashierLogin.headers['set-cookie']
    : [cashierLogin.headers['set-cookie']]
  ).join('; ');
  cashierCsrf = cashierLogin.body.data.csrfToken;

  const custALogin = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'print.cust.a@example.in', password: 'Customer@2026' });
  customerACookie = (Array.isArray(custALogin.headers['set-cookie'])
    ? custALogin.headers['set-cookie']
    : [custALogin.headers['set-cookie']]
  ).join('; ');
  customerACsrf = custALogin.body.data.csrfToken;

  const custBLogin = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'print.cust.b@example.in', password: 'Customer@2026' });
  customerBCookie = (Array.isArray(custBLogin.headers['set-cookie'])
    ? custBLogin.headers['set-cookie']
    : [custBLogin.headers['set-cookie']]
  ).join('; ');
  customerBCsrf = custBLogin.body.data.csrfToken;
});

afterAll(async () => {
  // Reset pricing defaults if modified during test
  await prisma.printingPricingConfig.updateMany({
    where: { key: 'default' },
    data: { maxFileSizeMb: 50 },
  });

  for (const orderId of createdOrderIds) {
    const docs = await prisma.printingDocument.findMany({ where: { orderId } });
    for (const d of docs) {
      deleteFromPrivateStorage(d.storagePath);
    }
    await prisma.printingOrder.deleteMany({ where: { id: orderId } });
  }

  for (const docId of createdDocIds) {
    const d = await prisma.printingDocument.findUnique({ where: { id: docId } });
    if (d) {
      deleteFromPrivateStorage(d.storagePath);
      await prisma.printingDocument.deleteMany({ where: { id: docId } });
    }
  }

  for (const p of createdStoragePaths) {
    deleteFromPrivateStorage(p);
  }

  await prisma.$disconnect();
});

describe('Digital Printing Order Management System API Suite', () => {
  let pdfDocId: string;
  let pdfUploadToken: string;
  let docxDocId: string;
  let docxUploadToken: string;
  let createdOrderId: string;
  let createdOrderNumber: string;

  it('1. GET /api/v1/printing/pricing returns shop rate configuration', async () => {
    const res = await request(app).get('/api/v1/printing/pricing');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.bwPerPageA4).toBe(2);
    expect(res.body.data.colourPerPageA4).toBe(5);
    expect(res.body.data.a3ColourPerPage).toBe(10);
    expect(res.body.data.spiralBindingCharge).toBe(20);
    expect(res.body.data.laminationCharge).toBe(40);
    expect(res.body.data.urgentPriorityCharge).toBe(20);
    expect(res.body.data.bulkDiscountThresholdPages).toBe(100);
    expect(res.body.data.bulkDiscountPercent).toBe(10);
  });

  it('2. Rejects invalid file extensions and spoofed PDF content', async () => {
    const badExtRes = await request(app)
      .post('/api/v1/printing/documents/upload')
      .attach('file', Buffer.from('console.log(1)'), {
        filename: 'malware.js',
        contentType: 'application/javascript',
      });
    expect(badExtRes.status).toBe(400);
    expect(badExtRes.body.error.code).toBe('INVALID_FILE_TYPE');

    const spoofedPdfRes = await request(app)
      .post('/api/v1/printing/documents/upload')
      .attach('file', Buffer.from('not really a pdf at all'), {
        filename: 'fake.pdf',
        contentType: 'application/pdf',
      });
    expect(spoofedPdfRes.status).toBe(400);
    expect(spoofedPdfRes.body.error.code).toBe('INVALID_FILE_CONTENT');
  });

  it('3. Enforces configurable max file size limit cleanly', async () => {
    // Admin lowers limit to 1 MB temporarily
    const updateRes = await request(app)
      .patch('/api/v1/printing/pricing')
      .set('Cookie', adminCookie)
      .set('X-CSRF-Token', adminCsrf)
      .send({ maxFileSizeMb: 1 });
    expect(updateRes.status).toBe(200);

    const oversizedBuffer = Buffer.concat([
      Buffer.from('%PDF-1.4\n'),
      Buffer.alloc(1.2 * 1024 * 1024, 0x20),
    ]);
    const uploadRes = await request(app)
      .post('/api/v1/printing/documents/upload')
      .attach('file', oversizedBuffer, {
        filename: 'oversized.pdf',
        contentType: 'application/pdf',
      });
    expect(uploadRes.status).toBe(413);
    expect(uploadRes.body.error.code).toBe('FILE_TOO_LARGE');

    // Restore 50 MB limit
    await request(app)
      .patch('/api/v1/printing/pricing')
      .set('Cookie', adminCookie)
      .set('X-CSRF-Token', adminCsrf)
      .send({ maxFileSizeMb: 50 });
  });

  it('4. Uploads valid 3-page PDF, DOCX, and PNG with auto page detection & private storage', async () => {
    const pdfBuf = await buildPdfBuffer(3);
    const pdfRes = await request(app)
      .post('/api/v1/printing/documents/upload')
      .attach('file', pdfBuf, {
        filename: 'thesis-draft.pdf',
        contentType: 'application/pdf',
      });

    expect(pdfRes.status).toBe(201);
    expect(pdfRes.body.data.detectedPages).toBe(3);
    expect(pdfRes.body.data.pageCount).toBe(3);
    expect(pdfRes.body.data.pageCountSource).toBe('AUTO_PDF');
    expect(pdfRes.body.data.uploadToken).toBeTruthy();
    pdfDocId = pdfRes.body.data.id;
    pdfUploadToken = pdfRes.body.data.uploadToken;
    createdDocIds.push(pdfDocId);

    // Ensure it is NOT exposed publicly via /uploads
    const publicCheck = await request(app).get(`/uploads/${pdfRes.body.data.originalName}`);
    expect(publicCheck.status).toBe(404);

    // Upload DOCX (manual page count required)
    const docxRes = await request(app)
      .post('/api/v1/printing/documents/upload')
      .attach('file', buildMinimalZipBuffer(), {
        filename: 'notes.docx',
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });
    expect(docxRes.status).toBe(201);
    expect(docxRes.body.data.detectedPages).toBeNull();
    expect(docxRes.body.data.pageCountSource).toBe('MANUAL');
    docxDocId = docxRes.body.data.id;
    docxUploadToken = docxRes.body.data.uploadToken;
    createdDocIds.push(docxDocId);

    // Upload & delete staged PNG
    const pngRes = await request(app)
      .post('/api/v1/printing/documents/upload')
      .attach('file', buildMinimalPngBuffer(), {
        filename: 'photo.png',
        contentType: 'image/png',
      });
    expect(pngRes.status).toBe(201);
    expect(pngRes.body.data.pageCount).toBe(1);
    expect(pngRes.body.data.pageCountSource).toBe('IMAGE_SINGLE');

    const delRes = await request(app)
      .delete(`/api/v1/printing/documents/${pngRes.body.data.id}`)
      .set('X-Upload-Token', pngRes.body.data.uploadToken);
    expect(delRes.status).toBe(200);
  });

  it('5. Rejects tampered uploadToken & calculates authoritative server-side pricing', async () => {
    const badTokenRes = await request(app)
      .post('/api/v1/printing/orders')
      .set('Cookie', customerACookie)
      .set('X-CSRF-Token', customerACsrf)
      .send({
        orderType: 'DOCUMENT_PRINTING',
        copies: 2,
        colorMode: 'COLOUR',
        paperSize: 'A4',
        printingSide: 'DOUBLE_SIDED',
        binding: 'SPIRAL',
        lamination: true,
        stickFile: true,
        urgentPriority: true,
        customerName: 'Print Customer A',
        customerPhone: '+91 98480 12345',
        paymentMethod: 'COUNTER_CASH',
        documents: [{ documentId: pdfDocId, uploadToken: 'tampered-token-1234567890' }],
      });
    expect(badTokenRes.status).toBe(403);

    const idempKey = `test-idem-${Date.now()}`;
    const createRes = await request(app)
      .post('/api/v1/printing/orders')
      .set('Cookie', customerACookie)
      .set('X-CSRF-Token', customerACsrf)
      .send({
        idempotencyKey: idempKey,
        orderType: 'DOCUMENT_PRINTING',
        copies: 2,
        colorMode: 'COLOUR',
        paperSize: 'A4',
        printingSide: 'DOUBLE_SIDED',
        binding: 'SPIRAL',
        lamination: true,
        stickFile: true,
        urgentPriority: true,
        customerName: 'Print Customer A',
        customerPhone: '+91 98480 12345',
        instructions: 'Please bind with navy cover',
        paymentMethod: 'COUNTER_CASH',
        // Attempted spoofed pageCount: 1 on 3-page PDF, plus manual 2 pages on DOCX -> totalPages must be 3 + 2 = 5!
        // Also spoofed total: 1 (server ignores it!)
        estimatedTotal: 1,
        documents: [
          { documentId: pdfDocId, uploadToken: pdfUploadToken, pageCount: 1 },
          { documentId: docxDocId, uploadToken: docxUploadToken, pageCount: 2 },
        ],
      });

    expect(createRes.status).toBe(201);
    const order = createRes.body.data;
    createdOrderId = order.id;
    createdOrderNumber = order.orderNumber;
    createdOrderIds.push(createdOrderId);

    // Verify server enforced 3 (auto PDF) + 2 (manual DOCX) = 5 pages
    expect(order.totalPages).toBe(5);
    // 5 * 2 copies = 10 pages * ₹5 colour A4 = ₹50 gross, -10% double sided = ₹45 printing
    expect(order.printingCharges).toBe(45);
    // Additional: Spiral (20*2=40) + Lamination (40*2=80) + StickFile (20*2=40) + Urgent (20) = 180
    expect(order.additionalCharges).toBe(180);
    expect(order.estimatedTotal).toBe(225);
    expect(order.requiresStaffReview).toBe(true); // because DOCX is manual page count
    expect(order.status).toBe('PENDING_REVIEW');

    // Duplicate submission with same idempotencyKey returns existing order without creating a second one
    const dupRes = await request(app)
      .post('/api/v1/printing/orders')
      .set('Cookie', customerACookie)
      .set('X-CSRF-Token', customerACsrf)
      .send({
        idempotencyKey: idempKey,
        orderType: 'DOCUMENT_PRINTING',
        copies: 2,
        colorMode: 'COLOUR',
        paperSize: 'A4',
        printingSide: 'DOUBLE_SIDED',
        binding: 'SPIRAL',
        lamination: true,
        stickFile: true,
        urgentPriority: true,
        customerName: 'Print Customer A',
        customerPhone: '+91 98480 12345',
        paymentMethod: 'COUNTER_CASH',
        documents: [
          { documentId: pdfDocId, uploadToken: pdfUploadToken },
          { documentId: docxDocId, uploadToken: docxUploadToken, pageCount: 2 },
        ],
      });
    expect(dupRes.status).toBe(200);
    expect(dupRes.body.data.orderNumber).toBe(createdOrderNumber);
  });

  it('6. Applies 10% bulk discount automatically for 100+ printed pages', async () => {
    const bulkPdf = await buildPdfBuffer(2);
    const up = await request(app)
      .post('/api/v1/printing/documents/upload')
      .attach('file', bulkPdf, { filename: 'bulk.pdf', contentType: 'application/pdf' });
    expect(up.status).toBe(201);
    createdDocIds.push(up.body.data.id);

    const orderRes = await request(app)
      .post('/api/v1/printing/orders')
      .set('Cookie', customerACookie)
      .set('X-CSRF-Token', customerACsrf)
      .send({
        orderType: 'DOCUMENT_PRINTING',
        copies: 50, // 2 * 50 = 100 printed pages
        colorMode: 'BW',
        paperSize: 'A4',
        printingSide: 'SINGLE_SIDED',
        binding: 'NONE',
        lamination: false,
        stickFile: false,
        urgentPriority: false,
        customerName: 'Bulk Student',
        customerPhone: '+91 98480 99999',
        paymentMethod: 'COUNTER_CASH',
        documents: [{ documentId: up.body.data.id, uploadToken: up.body.data.uploadToken }],
      });
    expect(orderRes.status).toBe(201);
    createdOrderIds.push(orderRes.body.data.id);
    expect(orderRes.body.data.printingCharges).toBe(200); // 100 * ₹2
    expect(orderRes.body.data.bulkDiscountAmount).toBe(20); // 10% off 100+ pages
    expect(orderRes.body.data.estimatedTotal).toBe(180);
  });

  it('7. Enforces document & order ownership (blocks unauthorized users, allows owner & staff)', async () => {
    // Unauthenticated download blocked
    const unauthDl = await request(app).get(`/api/v1/printing/documents/${pdfDocId}/download`);
    expect(unauthDl.status).toBe(401);

    // Customer B blocked from Customer A document & order
    const custBDl = await request(app)
      .get(`/api/v1/printing/documents/${pdfDocId}/download`)
      .set('Cookie', customerBCookie);
    expect(custBDl.status).toBe(403);

    const custBOrder = await request(app)
      .get(`/api/v1/printing/orders/${createdOrderId}`)
      .set('Cookie', customerBCookie);
    expect(custBOrder.status).toBe(403);

    // Customer A can view own orders & download own document
    const myOrders = await request(app)
      .get('/api/v1/printing/orders/my')
      .set('Cookie', customerACookie);
    expect(myOrders.status).toBe(200);
    expect(myOrders.body.data.some((o: any) => o.id === createdOrderId)).toBe(true);

    const custADl = await request(app)
      .get(`/api/v1/printing/documents/${pdfDocId}/download`)
      .set('Cookie', customerACookie);
    expect(custADl.status).toBe(200);
    expect(custADl.headers['x-content-type-options']).toBe('nosniff');

    // Cashier (staff) can view & download
    const staffDl = await request(app)
      .get(`/api/v1/printing/documents/${pdfDocId}/download`)
      .set('Cookie', cashierCookie);
    expect(staffDl.status).toBe(200);
  });

  it('8. Executes full Admin/Staff status workflow, payment verification & transition guards', async () => {
    // Cashier can view admin printing orders queue
    const queueRes = await request(app)
      .get('/api/v1/printing/admin/orders')
      .set('Cookie', cashierCookie);
    expect(queueRes.status).toBe(200);
    expect(queueRes.body.data.orders.some((o: any) => o.id === createdOrderId)).toBe(true);

    // Cashier cannot alter global pricing (Admin only)
    const cashierPricing = await request(app)
      .patch('/api/v1/printing/pricing')
      .set('Cookie', cashierCookie)
      .set('X-CSRF-Token', cashierCsrf)
      .send({ bwPerPageA4: 99 });
    expect(cashierPricing.status).toBe(403);

    // Rejecting without reason fails
    const badReject = await request(app)
      .patch(`/api/v1/printing/admin/orders/${createdOrderId}`)
      .set('Cookie', adminCookie)
      .set('X-CSRF-Token', adminCsrf)
      .send({ status: 'REJECTED' });
    expect(badReject.status).toBe(400);

    // Accept & confirm adjusted final price
    const acceptRes = await request(app)
      .patch(`/api/v1/printing/admin/orders/${createdOrderId}`)
      .set('Cookie', adminCookie)
      .set('X-CSRF-Token', adminCsrf)
      .send({ status: 'ACCEPTED', confirmedTotal: 220, adminNotes: 'Verified 5 pages total' });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.status).toBe('ACCEPTED');
    expect(acceptRes.body.data.confirmedTotal).toBe(220);
    expect(acceptRes.body.data.isPriceConfirmed).toBe(true);

    // Customer submits UPI reference (sets PENDING_VERIFICATION until admin confirms)
    const payRes = await request(app)
      .post(`/api/v1/printing/orders/${createdOrderId}/pay`)
      .set('Cookie', customerACookie)
      .set('X-CSRF-Token', customerACsrf)
      .send({ paymentMethod: 'UPI', paymentProvider: 'Google Pay', paymentReference: 'UTR4321987654' });
    expect(payRes.status).toBe(200);
    expect(payRes.body.data.status).toBe('PAYMENT_PENDING');
    expect(payRes.body.data.paymentStatus).toBe('PENDING_VERIFICATION');
    expect(payRes.body.data.paymentProvider).toBe('Google Pay');

    // Duplicate same UPI ref blocked
    const dupPay = await request(app)
      .post(`/api/v1/printing/orders/${createdOrderId}/pay`)
      .set('Cookie', customerACookie)
      .set('X-CSRF-Token', customerACsrf)
      .send({ paymentMethod: 'UPI', paymentReference: 'UTR4321987654' });
    expect(dupPay.status).toBe(409);

    // Non-admin (cashier) cannot confirm or reject payment
    const cashierConfirm = await request(app)
      .patch(`/api/v1/printing/admin/orders/${createdOrderId}`)
      .set('Cookie', cashierCookie)
      .set('X-CSRF-Token', cashierCsrf)
      .send({ paymentStatus: 'PAID', paymentMethod: 'UPI', paymentReference: 'UTR4321987654' });
    expect(cashierConfirm.status).toBe(403);

    // Admin rejects payment without reason -> 400
    const rejectMissingReason = await request(app)
      .patch(`/api/v1/printing/admin/orders/${createdOrderId}`)
      .set('Cookie', adminCookie)
      .set('X-CSRF-Token', adminCsrf)
      .send({ paymentStatus: 'FAILED', paymentRejectionReason: 'bad' });
    expect(rejectMissingReason.status).toBe(400);

    // Admin rejects payment with reason -> retains UTR & records reason
    const rejectPay = await request(app)
      .patch(`/api/v1/printing/admin/orders/${createdOrderId}`)
      .set('Cookie', adminCookie)
      .set('X-CSRF-Token', adminCsrf)
      .send({
        paymentStatus: 'FAILED',
        paymentRejectionReason: 'UTR not found in bank statement',
      });
    expect(rejectPay.status).toBe(200);
    expect(rejectPay.body.data.paymentStatus).toBe('FAILED');
    expect(rejectPay.body.data.paymentReference).toBe('UTR4321987654');
    expect(rejectPay.body.data.paymentRejectionReason).toBe('UTR not found in bank statement');

    // Cannot mark COMPLETED before payment is PAID
    const prematureComplete = await request(app)
      .patch(`/api/v1/printing/admin/orders/${createdOrderId}`)
      .set('Cookie', cashierCookie)
      .set('X-CSRF-Token', cashierCsrf)
      .send({ status: 'PRINTING_IN_PROGRESS' });
    expect(prematureComplete.status).toBe(200);

    const unpaidComplete = await request(app)
      .patch(`/api/v1/printing/admin/orders/${createdOrderId}`)
      .set('Cookie', cashierCookie)
      .set('X-CSRF-Token', cashierCsrf)
      .send({ status: 'COMPLETED' });
    expect(unpaidComplete.status).toBe(400);
    expect(unpaidComplete.body.error.code).toBe('PAYMENT_REQUIRED_BEFORE_COMPLETION');

    // Admin confirms payment PAID -> records admin identity & timestamp
    const paidRes = await request(app)
      .patch(`/api/v1/printing/admin/orders/${createdOrderId}`)
      .set('Cookie', adminCookie)
      .set('X-CSRF-Token', adminCsrf)
      .send({
        paymentStatus: 'PAID',
        paymentMethod: 'UPI',
        paymentProvider: 'Google Pay',
        paymentReference: 'UTR4321987654',
      });
    expect(paidRes.status).toBe(200);
    expect(paidRes.body.data.paymentStatus).toBe('PAID');
    expect(paidRes.body.data.paymentVerifiedByName).toBeTruthy();
    expect(paidRes.body.data.paidAt).toBeTruthy();

    // Duplicate payment confirmation blocked
    const dupConfirm = await request(app)
      .patch(`/api/v1/printing/admin/orders/${createdOrderId}`)
      .set('Cookie', adminCookie)
      .set('X-CSRF-Token', adminCsrf)
      .send({ paymentStatus: 'PAID', paymentMethod: 'UPI', paymentReference: 'UTR4321987654' });
    expect(dupConfirm.status).toBe(409);
    expect(dupConfirm.body.error.code).toBe('ALREADY_PAID');

    // Price cannot be modified once PAID
    const lockedPrice = await request(app)
      .patch(`/api/v1/printing/admin/orders/${createdOrderId}`)
      .set('Cookie', adminCookie)
      .set('X-CSRF-Token', adminCsrf)
      .send({ confirmedTotal: 10 });
    expect(lockedPrice.status).toBe(400);
    expect(lockedPrice.body.error.code).toBe('PRICE_LOCKED');

    // Mark Ready for Collection -> Completed
    const readyRes = await request(app)
      .patch(`/api/v1/printing/admin/orders/${createdOrderId}`)
      .set('Cookie', cashierCookie)
      .set('X-CSRF-Token', cashierCsrf)
      .send({ status: 'READY_FOR_COLLECTION' });
    expect(readyRes.status).toBe(200);
    expect(readyRes.body.data.status).toBe('READY_FOR_COLLECTION');

    const completeRes = await request(app)
      .patch(`/api/v1/printing/admin/orders/${createdOrderId}`)
      .set('Cookie', cashierCookie)
      .set('X-CSRF-Token', cashierCsrf)
      .send({ status: 'COMPLETED' });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.status).toBe('COMPLETED');
    expect(completeRes.body.data.statusHistory.length).toBeGreaterThanOrEqual(5);

    // Invalid backward transition blocked
    const backwardRes = await request(app)
      .patch(`/api/v1/printing/admin/orders/${createdOrderId}`)
      .set('Cookie', adminCookie)
      .set('X-CSRF-Token', adminCsrf)
      .send({ status: 'PENDING_REVIEW' });
    expect(backwardRes.status).toBe(400);
    expect(backwardRes.body.error.code).toBe('INVALID_STATUS_TRANSITION');
  });

  it('keeps customer identities distinct across different registered customers in admin queue', async () => {
    const pdfBufB = await buildPdfBuffer(2);
    const uploadB = await request(app)
      .post('/api/v1/printing/documents/upload')
      .attach('file', pdfBufB, {
        filename: 'customer-b.pdf',
        contentType: 'application/pdf',
      });
    expect(uploadB.status).toBe(201);
    const docB = uploadB.body.data;
    createdDocIds.push(docB.id);

    const orderBRes = await request(app)
      .post('/api/v1/printing/orders')
      .set('Cookie', customerBCookie)
      .set('X-CSRF-Token', customerBCsrf)
      .send({
        orderType: 'DOCUMENT_PRINTING',
        copies: 1,
        colorMode: 'BW',
        paperSize: 'A4',
        printingSide: 'SINGLE_SIDED',
        binding: 'NONE',
        customerName: 'Print Customer B',
        customerPhone: '9888877777',
        paymentMethod: 'UPI',
        documents: [{ documentId: docB.id, uploadToken: docB.uploadToken, pageCount: 2 }],
      });
    expect(orderBRes.status).toBe(201);
    const orderBId = orderBRes.body.data.id;

    const adminListRes = await request(app)
      .get('/api/v1/printing/admin/orders')
      .set('Cookie', adminCookie);
    expect(adminListRes.status).toBe(200);

    const orderA = adminListRes.body.data.orders.find((o: any) => o.id === createdOrderId);
    const orderB = adminListRes.body.data.orders.find((o: any) => o.id === orderBId);

    expect(orderA).toBeTruthy();
    expect(orderB).toBeTruthy();
    expect(orderA.customerAccountType).toBe('Registered');
    expect(orderB.customerAccountType).toBe('Registered');
    expect(orderA.customerUniqueId).toBeTruthy();
    expect(orderB.customerUniqueId).toBeTruthy();
    expect(orderA.customerUniqueId).not.toBe(orderB.customerUniqueId);
    expect(orderA.customerRegisteredEmail).toBe('print.cust.a@example.in');
    expect(orderB.customerRegisteredEmail).toBe('print.cust.b@example.in');
    expect(orderA.customerRegisteredEmail).not.toBe('print.admin@example.in');
    expect(orderB.customerRegisteredEmail).not.toBe('print.admin@example.in');

    // Filtering by customerUniqueId returns only that customer's orders
    const filteredB = await request(app)
      .get(`/api/v1/printing/admin/orders?search=${encodeURIComponent(orderB.customerUniqueId)}`)
      .set('Cookie', adminCookie);
    expect(filteredB.status).toBe(200);
    expect(filteredB.body.data.orders.length).toBeGreaterThanOrEqual(1);
    for (const ord of filteredB.body.data.orders) {
      expect(ord.customerUniqueId).toBe(orderB.customerUniqueId);
    }
  });

  it('generates sequential unique PRT-YYYY-000001 Order IDs under simultaneous submissions and supports Order ID search', async () => {
    const [buf1, buf2] = await Promise.all([buildPdfBuffer(1), buildPdfBuffer(2)]);
    const [up1, up2] = await Promise.all([
      request(app)
        .post('/api/v1/printing/documents/upload')
        .attach('file', buf1, { filename: 'concurrent-1.pdf', contentType: 'application/pdf' }),
      request(app)
        .post('/api/v1/printing/documents/upload')
        .attach('file', buf2, { filename: 'concurrent-2.pdf', contentType: 'application/pdf' }),
    ]);
    expect(up1.status).toBe(201);
    expect(up2.status).toBe(201);
    createdDocIds.push(up1.body.data.id, up2.body.data.id);

    const [res1, res2] = await Promise.all([
      request(app)
        .post('/api/v1/printing/orders')
        .set('Cookie', customerACookie)
        .set('X-CSRF-Token', customerACsrf)
        .send({
          orderType: 'DOCUMENT_PRINTING',
          copies: 1,
          colorMode: 'BW',
          paperSize: 'A4',
          printingSide: 'SINGLE_SIDED',
          binding: 'NONE',
          customerName: 'Print Customer A',
          customerPhone: '9848012345',
          paymentMethod: 'UPI',
          documents: [{ documentId: up1.body.data.id, uploadToken: up1.body.data.uploadToken, pageCount: 1 }],
        }),
      request(app)
        .post('/api/v1/printing/orders')
        .set('Cookie', customerBCookie)
        .set('X-CSRF-Token', customerBCsrf)
        .send({
          orderType: 'DOCUMENT_PRINTING',
          copies: 1,
          colorMode: 'COLOUR',
          paperSize: 'A4',
          printingSide: 'DOUBLE_SIDED',
          binding: 'NONE',
          customerName: 'Print Customer B',
          customerPhone: '9888877777',
          paymentMethod: 'QR_CODE',
          documents: [{ documentId: up2.body.data.id, uploadToken: up2.body.data.uploadToken, pageCount: 2 }],
        }),
    ]);

    expect(res1.status).toBe(201);
    expect(res2.status).toBe(201);

    const orderNum1: string = res1.body.data.orderNumber;
    const orderNum2: string = res2.body.data.orderNumber;
    const year = new Date().getFullYear();
    const pattern = new RegExp(`^PRT-${year}-\\d{6}$`);

    expect(orderNum1).toMatch(pattern);
    expect(orderNum2).toMatch(pattern);
    expect(orderNum1).not.toBe(orderNum2);
    expect(res1.body.data.paymentStatus).toBe('PENDING_VERIFICATION');
    expect(res2.body.data.paymentStatus).toBe('PENDING_VERIFICATION');

    // Search by exact Order ID in Admin queue
    const searchRes = await request(app)
      .get(`/api/v1/printing/admin/orders?search=${encodeURIComponent(orderNum2)}`)
      .set('Cookie', adminCookie);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.orders.length).toBe(1);
    expect(searchRes.body.data.orders[0].orderNumber).toBe(orderNum2);
    expect(searchRes.body.data.orders[0].customerRegisteredEmail).toBe('print.cust.b@example.in');
    expect(searchRes.body.data.orders[0].documents[0].originalName).toBe('concurrent-2.pdf');
  });

  it('supports Micro Xerox pricing, page range, reductionPercent, order creation, and Mini Xerox alongside Document Print', async () => {
    // 1a. 10 B&W sheets = ₹50
    const calcBw10 = await request(app)
      .post('/api/v1/printing/calculate')
      .send({
        orderType: 'MICRO_XEROX',
        totalPages: 10,
        copies: 1,
        colorMode: 'BW',
        paperSize: 'A4',
        printingSide: 'SINGLE_SIDED',
        reductionPercent: 75,
      });
    expect(calcBw10.status).toBe(200);
    expect(calcBw10.body.data.outputSheets).toBe(10);
    expect(calcBw10.body.data.estimatedTotal).toBe(50);

    // 1b. 10 Colour sheets = ₹100
    const calcCol10 = await request(app)
      .post('/api/v1/printing/calculate')
      .send({
        orderType: 'MICRO_XEROX',
        totalPages: 10,
        copies: 1,
        colorMode: 'COLOUR',
        paperSize: 'A4',
        printingSide: 'SINGLE_SIDED',
        reductionPercent: 75,
      });
    expect(calcCol10.status).toBe(200);
    expect(calcCol10.body.data.outputSheets).toBe(10);
    expect(calcCol10.body.data.estimatedTotal).toBe(100);

    // 1c. Price calculation for Micro Xerox with custom page range & double-sided (4 output sheets × ₹5 = ₹20)
    const calcRes = await request(app)
      .post('/api/v1/printing/calculate')
      .send({
        orderType: 'MICRO_XEROX',
        totalPages: 5,
        copies: 2,
        colorMode: 'BW',
        paperSize: 'A4',
        printingSide: 'DOUBLE_SIDED',
        reductionPercent: 70,
        pageRange: '1-3',
      });
    expect(calcRes.status).toBe(200);
    expect(calcRes.body.data.selectedPages).toBe(3);
    expect(calcRes.body.data.totalPrintedPages).toBe(6);
    expect(calcRes.body.data.outputSheets).toBe(4);
    expect(calcRes.body.data.estimatedTotal).toBe(20);

    // 2. Upload PDF and create a Micro Xerox order
    const pdfBuf = await buildPdfBuffer(3);
    const upRes = await request(app)
      .post('/api/v1/printing/documents/upload')
      .attach('file', pdfBuf, { filename: 'micro-notes.pdf', contentType: 'application/pdf' });
    expect(upRes.status).toBe(201);
    createdDocIds.push(upRes.body.data.id);

    const microOrderRes = await request(app)
      .post('/api/v1/printing/orders')
      .set('Cookie', customerACookie)
      .set('X-CSRF-Token', customerACsrf)
      .send({
        orderType: 'MICRO_XEROX',
        copies: 2,
        colorMode: 'COLOUR',
        paperSize: 'A3',
        printingSide: 'SINGLE_SIDED',
        reductionPercent: 60,
        pageRange: '1-2',
        binding: 'NONE',
        customerName: 'Print Customer A',
        customerPhone: '9848012345',
        paymentMethod: 'UPI',
        documents: [
          {
            documentId: upRes.body.data.id,
            uploadToken: upRes.body.data.uploadToken,
            pageCount: 3,
          },
        ],
      });

    expect(microOrderRes.status).toBe(201);
    const microOrder = microOrderRes.body.data;
    expect(microOrder.orderType).toBe('MICRO_XEROX');
    expect(microOrder.reductionPercent).toBe(60);
    expect(microOrder.pageRange).toBe('1-2');
    expect(microOrder.totalPages).toBe(3);
    expect(microOrder.paymentStatus).toBe('PENDING_VERIFICATION');

    // 3. Verify visible in customer order history & admin queue
    const myRes = await request(app)
      .get('/api/v1/printing/orders/my')
      .set('Cookie', customerACookie);
    expect(myRes.status).toBe(200);
    expect(myRes.body.data.some((o: any) => o.id === microOrder.id && o.orderType === 'MICRO_XEROX')).toBe(true);

    const adminRes = await request(app)
      .get(`/api/v1/printing/admin/orders?search=${encodeURIComponent(microOrder.orderNumber)}`)
      .set('Cookie', adminCookie);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.data.orders[0].orderType).toBe('MICRO_XEROX');
    expect(adminRes.body.data.orders[0].reductionPercent).toBe(60);

    // 4. Verify Mini Xerox (Photos) price calculation still works
    const miniCalc = await request(app)
      .post('/api/v1/printing/calculate')
      .send({
        orderType: 'MINI_XEROX_PHOTOS',
        totalPages: 2,
        copies: 1,
        colorMode: 'COLOUR',
        paperSize: 'A4',
        printingSide: 'SINGLE_SIDED',
      });
    expect(miniCalc.status).toBe(200);
    expect(miniCalc.body.data.estimatedTotal).toBeGreaterThan(0);
  });
});
