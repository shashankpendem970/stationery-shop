import { prisma } from '../lib/prisma';

const BASE_URL = 'http://localhost:5001/api/v1';

interface TestResult {
  step: string;
  passed: boolean;
  details: string;
}

const results: TestResult[] = [];

function assert(condition: boolean, step: string, details: string) {
  if (condition) {
    results.push({ step, passed: true, details });
    console.log(`✅ [PASS] ${step}: ${details}`);
  } else {
    results.push({ step, passed: false, details });
    console.error(`❌ [FAIL] ${step}: ${details}`);
    throw new Error(`Assertion failed at "${step}": ${details}`);
  }
}

async function runVerification() {
  console.log('====================================================');
  console.log('STARTING COMPLETE ADMIN WORKFLOW VERIFICATION SUITE');
  console.log('====================================================\n');

  let adminToken = '';
  let adminCsrf = '';
  let testProductId = '';
  const testSku = `TEST-VERIF-${Date.now()}`;

  // ---------------------------------------------------------------
  // 1. CONFIRM UNAUTHENTICATED USERS CANNOT ACCESS PROTECTED APIS (Requirement 7)
  // ---------------------------------------------------------------
  console.log('--- STEP 1: Verifying Unauthenticated Access Rejections ---');
  
  // 1a. GET /auth/me unauthenticated
  const unauthMe = await fetch(`${BASE_URL}/auth/me`);
  assert(unauthMe.status === 401, 'Unauth GET /auth/me', `Status ${unauthMe.status} (expected 401)`);

  // 1b. POST /products unauthenticated
  const unauthCreate = await fetch(`${BASE_URL}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Hacker Pen', sku: 'HACK-01', sellingPrice: 50, costPrice: 20, categoryId: 'dummy' }),
  });
  assert(unauthCreate.status === 401, 'Unauth POST /products', `Status ${unauthCreate.status} (expected 401)`);

  // 1c. PATCH /products/xyz unauthenticated
  const unauthPatch = await fetch(`${BASE_URL}/products/any-id`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Hacked Pen' }),
  });
  assert(unauthPatch.status === 401, 'Unauth PATCH /products/:id', `Status ${unauthPatch.status} (expected 401)`);

  // 1d. POST /products/xyz/stock unauthenticated
  const unauthStock = await fetch(`${BASE_URL}/products/any-id/stock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ movementType: 'INWARD', quantityDelta: 10, reason: 'unauth' }),
  });
  assert(unauthStock.status === 401, 'Unauth POST /products/:id/stock', `Status ${unauthStock.status} (expected 401)`);

  // 1e. DELETE /products/xyz unauthenticated
  const unauthDelete = await fetch(`${BASE_URL}/products/any-id`, {
    method: 'DELETE',
  });
  assert(unauthDelete.status === 401, 'Unauth DELETE /products/:id', `Status ${unauthDelete.status} (expected 401)`);

  // ---------------------------------------------------------------
  // 2. TEST ADMIN LOGIN (Requirement 1)
  // ---------------------------------------------------------------
  console.log('\n--- STEP 2: Testing Admin Login with Configured Account ---');
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@lekhanistationery.in',
      password: 'AdminStationery@2026',
    }),
  });
  const loginData = await loginRes.json();
  assert(loginRes.status === 200, 'Admin Login Status', `Returned HTTP ${loginRes.status}`);
  assert(loginData.success === true, 'Admin Login Success Flag', 'success is true');
  assert(loginData.data?.user?.role === 'ADMIN', 'Admin User Role', `Role is ${loginData.data?.user?.role}`);
  assert(!!loginData.data?.token, 'Admin JWT Token', 'JWT token received');
  assert(!!loginData.data?.csrfToken, 'Admin CSRF Token', 'CSRF token received');

  adminToken = loginData.data.token;
  adminCsrf = loginData.data.csrfToken;

  // Verify /auth/me returns admin identity
  const meRes = await fetch(`${BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const meData = await meRes.json();
  assert(meRes.status === 200, 'Auth Me Endpoint', `Status 200, User: ${meData.data?.user?.email} (${meData.data?.user?.role})`);

  // ---------------------------------------------------------------
  // 3. VERIFY ADMIN PRODUCTS & INVENTORY DATA LOAD (Requirement 2)
  // ---------------------------------------------------------------
  console.log('\n--- STEP 3: Verifying Admin Products & Inventory Data Loading ---');
  
  // 3a. Admin Products Query
  const productsRes = await fetch(`${BASE_URL}/products?isActive=all&limit=100`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const productsData = await productsRes.json();
  assert(productsRes.status === 200, 'Admin Products Query', `Status 200, Total Products: ${productsData.data?.pagination?.total}`);
  assert(Array.isArray(productsData.data?.products), 'Products Array', `Loaded ${productsData.data?.products?.length} products`);

  // 3b. Categories Query for Product Form Modal
  const catRes = await fetch(`${BASE_URL}/categories`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const catData = await catRes.json();
  assert(catRes.status === 200, 'Categories Query', `Status 200, Categories: ${catData.data?.length}`);
  const targetCategory = catData.data.find((c: any) => c.slug === 'pens') || catData.data[0];
  assert(!!targetCategory, 'Target Category Selection', `Using category "${targetCategory.name}" (${targetCategory.id})`);

  // ---------------------------------------------------------------
  // 4. CREATE ONE TEMPORARY TEST PRODUCT (Requirement 3)
  // ---------------------------------------------------------------
  console.log('\n--- STEP 4: Creating Temporary Test Product ---');
  const createPayload = {
    name: 'Verification Camlin Premier Ink Pen',
    sku: testSku,
    description: 'Temporary test pen for full Phase 2 admin verification workflow',
    sellingPrice: 135.00,
    costPrice: 85.00,
    stockQuantity: 40,
    lowStockThreshold: 10,
    categoryId: targetCategory.id,
    brand: 'Camlin Kokuyo',
    hsnCode: '9608',
    gstRate: 18,
  };

  const createRes = await fetch(`${BASE_URL}/products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
      'X-CSRF-Token': adminCsrf,
    },
    body: JSON.stringify(createPayload),
  });
  const createData = await createRes.json();
  assert(createRes.status === 201, 'Create Product API Status', `Status ${createRes.status} (expected 201)`);
  assert(createData.success === true, 'Create Product Success', 'success is true');
  assert(createData.data?.sku === testSku, 'Created Product SKU', `SKU matches ${testSku}`);
  testProductId = createData.data.id;
  assert(!!testProductId, 'Product ID Generated', `ID: ${testProductId}`);

  // ---------------------------------------------------------------
  // 5. VERIFY PRODUCT STORED IN POSTGRESQL VIA PRISMA (Requirement 4)
  // ---------------------------------------------------------------
  console.log('\n--- STEP 5: Verifying Persistence in PostgreSQL via Prisma ---');
  const dbProduct = await prisma.product.findUnique({
    where: { id: testProductId },
    include: { category: true, stockMovements: true },
  });

  assert(dbProduct !== null, 'PostgreSQL Record Exists', `Found product with id ${testProductId} in DB`);
  assert(dbProduct!.sku === testSku, 'PostgreSQL SKU Match', `DB SKU: ${dbProduct!.sku}`);
  assert(Number(dbProduct!.sellingPrice) === 135.00, 'PostgreSQL Selling Price', `DB Decimal Selling Price: ₹${dbProduct!.sellingPrice}`);
  assert(Number(dbProduct!.costPrice) === 85.00, 'PostgreSQL Cost Price', `DB Decimal Cost Price: ₹${dbProduct!.costPrice}`);
  assert(dbProduct!.stockQuantity === 40, 'PostgreSQL Stock Quantity', `DB Stock: ${dbProduct!.stockQuantity}`);
  assert(dbProduct!.isActive === true, 'PostgreSQL Active Status', `isActive: ${dbProduct!.isActive}`);
  assert(dbProduct!.category.id === targetCategory.id, 'PostgreSQL Category Relation', `Category: ${dbProduct!.category.name}`);
  assert(dbProduct!.stockMovements.length === 1, 'PostgreSQL Initial StockMovement', `1 movement record found`);
  assert(dbProduct!.stockMovements[0].movementType === 'INWARD', 'Initial Movement Type', `Movement: ${dbProduct!.stockMovements[0].movementType}`);
  assert(dbProduct!.stockMovements[0].quantityDelta === 40, 'Initial Movement Delta', `Delta: +${dbProduct!.stockMovements[0].quantityDelta}`);

  // ---------------------------------------------------------------
  // 6. EDIT TEST PRODUCT AND VERIFY PERSISTENCE (Requirement 5)
  // ---------------------------------------------------------------
  console.log('\n--- STEP 6: Editing Product & Verifying Persistence After Refresh ---');
  const updatePayload = {
    name: 'Verification Camlin Premier Ink Pen (Refreshed Edition)',
    sellingPrice: 155.00,
    costPrice: 95.00,
    description: 'Updated description after persistence test edit',
  };

  const updateRes = await fetch(`${BASE_URL}/products/${testProductId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
      'X-CSRF-Token': adminCsrf,
    },
    body: JSON.stringify(updatePayload),
  });
  const updateData = await updateRes.json();
  assert(updateRes.status === 200, 'Update Product API Status', `Status ${updateRes.status}`);
  assert(updateData.data?.sellingPrice === 155.00, 'Updated Selling Price API', `API returned ₹${updateData.data?.sellingPrice}`);

  // Simulate Page Refresh / Reload: Query GET /products/:id
  const refreshRes = await fetch(`${BASE_URL}/products/${testProductId}`);
  const refreshData = await refreshRes.json();
  assert(refreshRes.status === 200, 'Simulate Page Reload (GET /products/:id)', `Status ${refreshRes.status}`);
  assert(refreshData.data?.name === 'Verification Camlin Premier Ink Pen (Refreshed Edition)', 'Reloaded Name Match', refreshData.data?.name);
  assert(refreshData.data?.sellingPrice === 155.00, 'Reloaded Price Match', `₹${refreshData.data?.sellingPrice}`);

  // Direct PostgreSQL Prisma verification of edited product
  const refreshedDbProduct = await prisma.product.findUnique({
    where: { id: testProductId },
  });
  assert(refreshedDbProduct!.name === 'Verification Camlin Premier Ink Pen (Refreshed Edition)', 'PostgreSQL Updated Name', refreshedDbProduct!.name);
  assert(Number(refreshedDbProduct!.sellingPrice) === 155.00, 'PostgreSQL Updated Selling Price', `₹${refreshedDbProduct!.sellingPrice}`);
  assert(Number(refreshedDbProduct!.costPrice) === 95.00, 'PostgreSQL Updated Cost Price', `₹${refreshedDbProduct!.costPrice}`);

  // ---------------------------------------------------------------
  // 7. TEST STOCK ADJUSTMENTS & TRANSACTION CONSISTENCY (Requirement 6)
  // ---------------------------------------------------------------
  console.log('\n--- STEP 7: Testing Stock Adjustments in PostgreSQL ---');
  
  // 7a. Inward adjustment: +25 units
  const inwardRes = await fetch(`${BASE_URL}/products/${testProductId}/stock`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
      'X-CSRF-Token': adminCsrf,
    },
    body: JSON.stringify({
      movementType: 'INWARD',
      quantityDelta: 25,
      reason: 'New shipment received from distributor',
    }),
  });
  const inwardData = await inwardRes.json();
  assert(inwardRes.status === 200, 'Inward Stock Adjustment API', `Status ${inwardRes.status}`);
  assert(inwardData.data?.product?.stockQuantity === 65, 'API Stock Quantity after Inward', `Stock: 40 + 25 = ${inwardData.data?.product?.stockQuantity}`);

  // Verify in PostgreSQL via Prisma
  const dbAfterInward = await prisma.product.findUnique({
    where: { id: testProductId },
    include: { stockMovements: true },
  });
  assert(dbAfterInward!.stockQuantity === 65, 'PostgreSQL Stock Quantity (Inward)', `DB Stock is ${dbAfterInward!.stockQuantity}`);
  assert(dbAfterInward!.stockMovements.length === 2, 'PostgreSQL Stock Movements Count', `Total 2 movements recorded`);

  // 7b. Outward adjustment: -15 units
  const outwardRes = await fetch(`${BASE_URL}/products/${testProductId}/stock`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
      'X-CSRF-Token': adminCsrf,
    },
    body: JSON.stringify({
      movementType: 'OUTWARD',
      quantityDelta: -15,
      reason: 'B2B School bulk order dispatch',
    }),
  });
  const outwardData = await outwardRes.json();
  assert(outwardRes.status === 200, 'Outward Stock Adjustment API', `Status ${outwardRes.status}`);
  assert(outwardData.data?.product?.stockQuantity === 50, 'API Stock Quantity after Outward', `Stock: 65 - 15 = ${outwardData.data?.product?.stockQuantity}`);

  // Verify in PostgreSQL via Prisma
  const dbAfterOutward = await prisma.product.findUnique({
    where: { id: testProductId },
    include: { stockMovements: true },
  });
  assert(dbAfterOutward!.stockQuantity === 50, 'PostgreSQL Stock Quantity (Outward)', `DB Stock is ${dbAfterOutward!.stockQuantity}`);
  assert(dbAfterOutward!.stockMovements.length === 3, 'PostgreSQL Stock Movements Count', `Total 3 movements recorded`);

  // 7c. Reject Negative Stock: Try reducing by 999 units
  const invalidStockRes = await fetch(`${BASE_URL}/products/${testProductId}/stock`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
      'X-CSRF-Token': adminCsrf,
    },
    body: JSON.stringify({
      movementType: 'OUTWARD',
      quantityDelta: -999,
      reason: 'Over-reduction error check',
    }),
  });
  assert(invalidStockRes.status === 400, 'Negative Stock Rejection', `Status ${invalidStockRes.status} (expected 400 Bad Request)`);
  
  // Confirm DB quantity did not change on rejected transaction
  const dbAfterRejected = await prisma.product.findUnique({ where: { id: testProductId } });
  assert(dbAfterRejected!.stockQuantity === 50, 'PostgreSQL Untouched after Rollback', `Stock preserved at ${dbAfterRejected!.stockQuantity}`);

  // ---------------------------------------------------------------
  // 8. TEST SOFT-DEACTIVATION AND SAFE CLEANUP (Requirement 8)
  // ---------------------------------------------------------------
  console.log('\n--- STEP 8: Testing Product Deactivation & Safe Cleanup ---');
  
  // 8a. Soft Deactivation via API
  const deleteRes = await fetch(`${BASE_URL}/products/${testProductId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${adminToken}`,
      'X-CSRF-Token': adminCsrf,
    },
  });
  const deleteData = await deleteRes.json();
  assert(deleteRes.status === 200, 'Soft Delete API Status', `Status ${deleteRes.status}`);
  assert(deleteData.data?.isActive === false, 'Product Soft Deactivated', `isActive is false`);

  const dbSoftDeleted = await prisma.product.findUnique({ where: { id: testProductId } });
  assert(dbSoftDeleted!.isActive === false, 'PostgreSQL Soft-Delete Verified', `isActive in DB is ${dbSoftDeleted!.isActive}`);

  // 8b. Safety check before hard cleanup of temporary test product:
  // Ensure only our temporary test product is being purged
  assert(dbSoftDeleted!.sku === testSku, 'Safety Guard SKU Match', `Target SKU is strictly ${testSku}`);

  // Count related records before cleanup
  const relatedMovements = await prisma.stockMovement.count({ where: { productId: testProductId } });
  console.log(`  Identified ${relatedMovements} temporary stock movement records associated with test product.`);

  // Clean up related inventory records in a transaction
  await prisma.$transaction([
    prisma.stockMovement.deleteMany({ where: { productId: testProductId } }),
    prisma.product.delete({ where: { id: testProductId } }),
  ]);

  // Verify DB no longer contains the temporary test product
  const dbPurged = await prisma.product.findUnique({ where: { id: testProductId } });
  assert(dbPurged === null, 'PostgreSQL Cleaned Up', `Temporary test product ${testProductId} successfully purged`);

  const movementsPurged = await prisma.stockMovement.count({ where: { productId: testProductId } });
  assert(movementsPurged === 0, 'PostgreSQL Movements Cleaned Up', `All temporary stock movements purged safely`);

  console.log('\n====================================================');
  console.log(`ALL ${results.length} VERIFICATION CHECKS PASSED SUCCESSFULLY!`);
  console.log('====================================================');
}

runVerification()
  .catch((err) => {
    console.error('\nVerification failed with error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
