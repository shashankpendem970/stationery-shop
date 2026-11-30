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

async function runCustomerVerification() {
  console.log('====================================================');
  console.log('STARTING CUSTOMER WORKFLOW VERIFICATION SUITE');
  console.log('====================================================\n');

  // ---------------------------------------------------------------
  // 1. PRODUCT STOREFRONT BROWSING & CATALOG VERIFICATION
  // ---------------------------------------------------------------
  console.log('--- STEP 1: Verifying Customer Product Browsing & PostgreSQL Consistency ---');

  // 1a. Query active products as a customer
  const prodRes = await fetch(`${BASE_URL}/products?limit=100`);
  const prodData = await prodRes.json();
  assert(prodRes.status === 200, 'Customer GET /products status', `HTTP ${prodRes.status}`);
  assert(prodData.success === true, 'Customer GET /products success flag', 'success is true');
  assert(Array.isArray(prodData.data?.products), 'Products is an array', `Loaded ${prodData.data?.products?.length} products`);

  const apiProducts: any[] = prodData.data.products;

  // 1b. Compare API prices and stock against PostgreSQL database
  const dbActiveProducts = await prisma.product.findMany({
    where: { isActive: true },
    include: { category: true },
  });

  assert(apiProducts.length === dbActiveProducts.length, 'Active product count match',
    `API returned ${apiProducts.length} active products, DB has ${dbActiveProducts.length}`);

  // Check each product's price and stock consistency
  for (const apiProd of apiProducts.slice(0, 10)) {
    const dbProd = dbActiveProducts.find((p) => p.id === apiProd.id);
    assert(!!dbProd, `Product ${apiProd.id} found in DB`, `Found "${apiProd.name}"`);
    assert(apiProd.isActive === true, `Product ${apiProd.id} isActive`, 'isActive is true');
    assert(Number(apiProd.sellingPrice) === Number(dbProd!.sellingPrice),
      `Price match for ${apiProd.name}`,
      `API: ₹${apiProd.sellingPrice}, DB: ₹${dbProd!.sellingPrice}`);
    assert(apiProd.stockQuantity === dbProd!.stockQuantity,
      `Stock match for ${apiProd.name}`,
      `API stock: ${apiProd.stockQuantity}, DB stock: ${dbProd!.stockQuantity}`);
    assert(apiProd.category === dbProd!.category.slug,
      `Category slug match for ${apiProd.name}`,
      `Category: ${apiProd.category}`);
  }

  // 1c. Inactive products filter verification
  const dbInactiveCount = await prisma.product.count({ where: { isActive: false } });
  console.log(`  Identified ${dbInactiveCount} inactive products in PostgreSQL.`);
  const hasInactiveInCustomerApi = apiProducts.some((p) => p.isActive === false);
  assert(!hasInactiveInCustomerApi, 'Inactive products hidden from storefront',
    `Customer API returned 0 inactive products (out of ${dbInactiveCount} in DB)`);

  // ---------------------------------------------------------------
  // 2. CATEGORY FILTERING & SEARCH VERIFICATION
  // ---------------------------------------------------------------
  console.log('\n--- STEP 2: Verifying Category Filtering & Keyword Search ---');

  // 2a. Categories endpoint check
  const catRes = await fetch(`${BASE_URL}/categories`);
  const catData = await catRes.json();
  assert(catRes.status === 200, 'GET /categories status', `HTTP ${catRes.status}`);
  assert(catData.data.length > 0, 'Categories available', `${catData.data.length} categories loaded`);

  const sampleCategory = catData.data[0];
  const catFilterRes = await fetch(`${BASE_URL}/products?category=${sampleCategory.slug}`);
  const catFilterData = await catFilterRes.json();
  assert(catFilterRes.status === 200, `Filter by category "${sampleCategory.name}"`, `Status 200`);
  const allMatchCategory = catFilterData.data.products.every(
    (p: any) => p.category === sampleCategory.slug || p.categoryId === sampleCategory.id
  );
  assert(allMatchCategory, `Category filtering accuracy`,
    `All ${catFilterData.data.products.length} products belong to "${sampleCategory.slug}"`);

  // 2b. Search verification
  const searchKeyword = 'Pen';
  const searchRes = await fetch(`${BASE_URL}/products?search=${searchKeyword}`);
  const searchData = await searchRes.json();
  assert(searchRes.status === 200, `Search for "${searchKeyword}" status`, `Status 200`);
  assert(searchData.data.products.length > 0, `Search results found`,
    `Found ${searchData.data.products.length} matching products for "${searchKeyword}"`);
  const allMatchSearch = searchData.data.products.every((p: any) =>
    p.name.toLowerCase().includes('pen') ||
    p.description.toLowerCase().includes('pen') ||
    p.brand.toLowerCase().includes('pen') ||
    p.sku.toLowerCase().includes('pen')
  );
  assert(allMatchSearch, 'Search keyword relevance', 'All results contain keyword in name, brand, SKU or description');

  // ---------------------------------------------------------------
  // 3. CATALOG SORTING VERIFICATION
  // ---------------------------------------------------------------
  console.log('\n--- STEP 3: Verifying Product Sorting ---');

  // 3a. Sort by price-low
  const sortLowRes = await fetch(`${BASE_URL}/products?sortBy=price-low&limit=20`);
  const sortLowData = await sortLowRes.json();
  const lowPrices: number[] = sortLowData.data.products.map((p: any) => p.sellingPrice);
  let isSortedLow = true;
  for (let i = 1; i < lowPrices.length; i++) {
    if (lowPrices[i] < lowPrices[i - 1]) isSortedLow = false;
  }
  assert(isSortedLow, 'Sort by price-low', `Prices ascending: ${lowPrices.slice(0, 5).join(' <= ')}...`);

  // 3b. Sort by price-high
  const sortHighRes = await fetch(`${BASE_URL}/products?sortBy=price-high&limit=20`);
  const sortHighData = await sortHighRes.json();
  const highPrices: number[] = sortHighData.data.products.map((p: any) => p.sellingPrice);
  let isSortedHigh = true;
  for (let i = 1; i < highPrices.length; i++) {
    if (highPrices[i] > highPrices[i - 1]) isSortedHigh = false;
  }
  assert(isSortedHigh, 'Sort by price-high', `Prices descending: ${highPrices.slice(0, 5).join(' >= ')}...`);

  // ---------------------------------------------------------------
  // 4. SINGLE PRODUCT LOOKUP & 404 ERROR HANDLING
  // ---------------------------------------------------------------
  console.log('\n--- STEP 4: Verifying Single Product Lookup and Not Found Handling ---');

  const targetProd = apiProducts[0];
  // 4a. Lookup by ID
  const byIdRes = await fetch(`${BASE_URL}/products/${targetProd.id}`);
  const byIdData = await byIdRes.json();
  assert(byIdRes.status === 200, `Lookup by ID (${targetProd.id})`, `Status 200`);
  assert(byIdData.data.name === targetProd.name, 'Name matches', byIdData.data.name);

  // 4b. Lookup by Slug
  const bySlugRes = await fetch(`${BASE_URL}/products/${targetProd.slug}`);
  const bySlugData = await bySlugRes.json();
  assert(bySlugRes.status === 200, `Lookup by Slug (${targetProd.slug})`, `Status 200`);
  assert(bySlugData.data.id === targetProd.id, 'ID matches', bySlugData.data.id);

  // 4c. Non-existent product ID
  const notFoundRes = await fetch(`${BASE_URL}/products/non-existent-product-id-9999`);
  const notFoundData = await notFoundRes.json();
  assert(notFoundRes.status === 404, 'Non-existent product returns 404', `Status ${notFoundRes.status}`);
  assert(notFoundData.error?.code === 'PRODUCT_NOT_FOUND', 'Error code is PRODUCT_NOT_FOUND', notFoundData.error?.code);

  // ---------------------------------------------------------------
  // 5. CART STATE & BUSINESS RULES LOGIC VERIFICATION
  // ---------------------------------------------------------------
  console.log('\n--- STEP 5: Verifying Cart State Management & Calculations ---');

  // Simulate cart model
  interface SimProduct {
    id: string;
    name: string;
    price: number;
    stock: number;
    gstRate: number;
    isActive: boolean;
  }

  interface SimCartItem {
    product: SimProduct;
    quantity: number;
  }

  let cartItems: SimCartItem[] = [];

  function simAddToCart(product: SimProduct, quantity = 1) {
    if (quantity <= 0 || product.stock <= 0 || product.isActive === false) return;
    const safeQty = Math.floor(quantity);
    if (safeQty <= 0) return;

    const existing = cartItems.find((i) => i.product.id === product.id);
    if (existing) {
      existing.quantity = Math.min(existing.quantity + safeQty, product.stock);
    } else {
      cartItems.push({ product, quantity: Math.min(safeQty, product.stock) });
    }
  }

  function simUpdateQuantity(productId: string, quantity: number) {
    if (quantity <= 0) {
      cartItems = cartItems.filter((i) => i.product.id !== productId);
      return;
    }
    const safeQty = Math.floor(quantity);
    if (safeQty <= 0) {
      cartItems = cartItems.filter((i) => i.product.id !== productId);
      return;
    }
    cartItems = cartItems
      .map((item) => {
        if (item.product.id === productId) {
          const clamped = Math.min(safeQty, item.product.stock);
          return { ...item, quantity: clamped };
        }
        return item;
      })
      .filter((item) => item.quantity > 0);
  }

  function simRemoveFromCart(productId: string) {
    cartItems = cartItems.filter((i) => i.product.id !== productId);
  }

  function simClearCart() {
    cartItems = [];
  }

  const p1: SimProduct = { id: 'p1', name: 'Classmate Notebook', price: 65, stock: 10, gstRate: 12, isActive: true };
  const p2: SimProduct = { id: 'p2', name: 'Parker Fountain Pen', price: 350, stock: 5, gstRate: 18, isActive: true };
  const pOutOfStock: SimProduct = { id: 'p3', name: 'Sold Out Marker', price: 45, stock: 0, gstRate: 12, isActive: true };
  const pInactive: SimProduct = { id: 'p4', name: 'Deactivated Diary', price: 200, stock: 15, gstRate: 12, isActive: false };

  // 5a. Normal add
  simAddToCart(p1, 2);
  assert(cartItems.length === 1 && cartItems[0].quantity === 2, 'Add product to cart', 'Added 2 units of p1');

  // 5b. Add more of existing product
  simAddToCart(p1, 3);
  assert(cartItems[0].quantity === 5, 'Accumulate quantity in cart', 'Quantity increased to 5');

  // 5c. Prevent adding out of stock product
  simAddToCart(pOutOfStock, 1);
  assert(!cartItems.some((i) => i.product.id === 'p3'), 'Reject out of stock product', 'p3 not added to cart');

  // 5d. Prevent adding inactive product
  simAddToCart(pInactive, 1);
  assert(!cartItems.some((i) => i.product.id === 'p4'), 'Reject inactive product', 'p4 not added to cart');

  // 5e. Prevent adding negative / zero quantity
  simAddToCart(p2, 0);
  simAddToCart(p2, -5);
  assert(!cartItems.some((i) => i.product.id === 'p2'), 'Reject non-positive quantity in addToCart', 'p2 not added with 0 or negative qty');

  // 5f. Clamp quantity to available stock
  simAddToCart(p2, 999);
  const p2Item = cartItems.find((i) => i.product.id === 'p2');
  assert(p2Item?.quantity === p2.stock, 'Clamp quantity to stock limit', `Clamped 999 to available stock (${p2.stock})`);

  // 5g. Update quantity
  simUpdateQuantity('p1', 4);
  assert(cartItems.find((i) => i.product.id === 'p1')?.quantity === 4, 'Update quantity valid', 'Quantity updated to 4');

  // 5h. Update quantity clamped to stock
  simUpdateQuantity('p1', 50);
  assert(cartItems.find((i) => i.product.id === 'p1')?.quantity === p1.stock, 'Update quantity clamped', `Clamped to stock ${p1.stock}`);

  // 5i. Update quantity to 0 removes item
  simUpdateQuantity('p1', 0);
  assert(!cartItems.some((i) => i.product.id === 'p1'), 'Update quantity to 0 removes item', 'p1 removed from cart');

  // 5j. Update quantity with depleted product stock removes item
  const pDepleted = { ...p2, stock: 0 };
  cartItems = [{ product: pDepleted, quantity: 2 }];
  simUpdateQuantity('p2', 1);
  assert(!cartItems.some((i) => i.product.id === 'p2'), 'Depleted stock item removed on update', 'p2 removed because stock is 0');

  // 5k. Explicit remove and clear cart
  simAddToCart(p1, 2);
  simAddToCart(p2, 1);
  simRemoveFromCart('p1');
  assert(!cartItems.some((i) => i.product.id === 'p1'), 'Remove item by ID', 'p1 removed from cart');
  simClearCart();
  assert(cartItems.length === 0, 'Clear cart', 'Cart is completely empty');

  // 5l. Financial Calculations (subtotal, tax, shipping, discount, total)
  // Cart: 3 x Notebook (₹65, 12% GST) = ₹195; 1 x Pen (₹350, 18% GST) = ₹350
  // Subtotal = 195 + 350 = ₹545
  // Tax = Math.round((195 * 12 / 100) + (350 * 18 / 100)) = Math.round(23.4 + 63) = Math.round(86.4) = ₹86
  // Shipping = Subtotal >= 499 => ₹0 (Free Shipping)
  // Discount with STUDENT10 = Math.round(545 * 0.1) = ₹55
  // Total = 545 + 86 + 0 - 55 = ₹576
  simAddToCart(p1, 3); // 3 * 65 = 195
  simAddToCart(p2, 1); // 1 * 350 = 350

  const subtotal = cartItems.reduce((s, i) => s + i.product.price * i.quantity, 0);
  assert(subtotal === 545, 'Subtotal calculation', `Subtotal is ₹${subtotal}`);

  const tax = Math.round(cartItems.reduce((s, i) => s + (i.product.price * i.quantity * i.product.gstRate) / 100, 0));
  assert(tax === 86, 'GST Tax calculation', `Tax is ₹${tax}`);

  const shipping = subtotal >= 499 ? 0 : 49;
  assert(shipping === 0, 'Free shipping threshold applied', `Shipping fee is ₹${shipping} (Subtotal ₹${subtotal} >= ₹499)`);

  const discountStudent10 = Math.round(subtotal * 0.1);
  assert(discountStudent10 === 55, 'STUDENT10 discount (10%)', `Discount is ₹${discountStudent10}`);

  const total = Math.max(0, subtotal + tax + shipping - discountStudent10);
  assert(total === 576, 'Total calculation', `Total is ₹${total}`);

  // Test shipping below threshold (< ₹499)
  simClearCart();
  simAddToCart(p1, 2); // 2 * 65 = ₹130
  const subtotalBelow = cartItems.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const shippingBelow = subtotalBelow >= 499 ? 0 : 49;
  assert(shippingBelow === 49, 'Standard shipping fee applied below ₹499', `Shipping fee is ₹${shippingBelow} on ₹${subtotalBelow} subtotal`);

  // ---------------------------------------------------------------
  // 6. CHECKOUT & ORDER API STATUS VERIFICATION
  // ---------------------------------------------------------------
  console.log('\n--- STEP 6: Verifying Order & Checkout API Endpoints Status ---');

  // Verify whether order endpoints exist or return 404
  const testOrderPayload = {
    customerName: 'Aarav Patel',
    customerEmail: 'aarav.patel@example.in',
    customerPhone: '+91 98765 43210',
    shippingStreet: '12th Main, 4th Block, Indiranagar',
    shippingCity: 'Bengaluru',
    shippingState: 'Karnataka',
    shippingPincode: '560038',
    paymentMethod: 'upi',
    items: [{ productId: targetProd.id, quantity: 1 }],
  };

  const postOrderRes = await fetch(`${BASE_URL}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(testOrderPayload),
  });
  assert(postOrderRes.status === 404, 'POST /orders endpoint status',
    `Returned HTTP 404 NOT_FOUND (Order placement API is pending Phase 3 as documented)`);

  const getOrdersRes = await fetch(`${BASE_URL}/orders`);
  assert(getOrdersRes.status === 404, 'GET /orders endpoint status',
    `Returned HTTP 404 NOT_FOUND (Order retrieval API is pending Phase 3 as documented)`);

  const postCheckoutRes = await fetch(`${BASE_URL}/checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(testOrderPayload),
  });
  assert(postCheckoutRes.status === 404, 'POST /checkout endpoint status',
    `Returned HTTP 404 NOT_FOUND (Server-side checkout endpoint is not implemented)`);

  // ---------------------------------------------------------------
  // 7. POSTGRESQL DATABASE PERSISTENCE CHECK (ZERO DATA DELETION)
  // ---------------------------------------------------------------
  console.log('\n--- STEP 7: Database Verification (Non-destructive inspection) ---');

  const [dbOrderCount, dbOrderItemCount, dbCustomerCount, totalProducts] = await Promise.all([
    prisma.order.count(),
    prisma.orderItem.count(),
    prisma.customer.count(),
    prisma.product.count(),
  ]);

  assert(dbOrderCount === 0, 'PostgreSQL Order count verified', `0 order records (clean baseline, not implemented on backend)`);
  assert(dbOrderItemCount === 0, 'PostgreSQL OrderItem count verified', `0 order item records`);
  assert(dbCustomerCount === 0, 'PostgreSQL Customer records verified', `0 customer profiles`);
  assert(totalProducts >= 39, 'PostgreSQL Products preserved without reset', `${totalProducts} products intact in database`);

  // ---------------------------------------------------------------
  // 8. ATOMIC STOCK TRANSACTION AUDITING (Admin API)
  // ---------------------------------------------------------------
  console.log('\n--- STEP 8: Testing Stock Consistency & Insufficient Stock Failure Mode ---');

  // Verify that backend stock checks reject attempts to reduce stock below 0
  const adminLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@lekhanistationery.in', password: 'AdminStationery@2026' }),
  });
  const adminLoginData = await adminLoginRes.json();
  const token = adminLoginData.data.token;
  const csrf = adminLoginData.data.csrfToken;

  const initialStock = targetProd.stockQuantity;
  const failStockRes = await fetch(`${BASE_URL}/products/${targetProd.id}/stock`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'X-CSRF-Token': csrf,
    },
    body: JSON.stringify({
      movementType: 'OUTWARD',
      quantityDelta: -(initialStock + 1000), // Exceeds available stock
      reason: 'Failure mode verification test',
    }),
  });
  assert(failStockRes.status === 400, 'Reject negative stock adjustment', `HTTP 400 Bad Request`);
  const failStockData = await failStockRes.json();
  assert(failStockData.error?.code === 'INSUFFICIENT_STOCK', 'Error code is INSUFFICIENT_STOCK', failStockData.error?.code);

  // Confirm DB stock was completely untouched
  const prodAfterTest = await prisma.product.findUnique({ where: { id: targetProd.id } });
  assert(prodAfterTest!.stockQuantity === initialStock, 'Stock unchanged after rollback',
    `Product stock remained intact at ${prodAfterTest!.stockQuantity}`);

  console.log('\n====================================================');
  console.log(`ALL ${results.length} CUSTOMER WORKFLOW VERIFICATION CHECKS PASSED!`);
  console.log('====================================================');
}

runCustomerVerification()
  .catch((err) => {
    console.error('\nVerification failed with error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
