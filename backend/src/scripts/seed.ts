import dotenv from 'dotenv';
dotenv.config();

import { PrismaClient, Prisma } from '@prisma/client';
import { hashPassword } from '../lib/password';

const prisma = new PrismaClient();

const CATEGORIES = [
  {
    name: 'Notebooks & Diaries',
    slug: 'notebooks',
    description: 'Spiral journals, long notebooks, graph pads, and executive diaries',
  },
  {
    name: 'Pens & Inks',
    slug: 'pens',
    description: 'Fountain pens, smooth rollerballs, gel pens, and calligraphic inks',
  },
  {
    name: 'Pencils & Sharpeners',
    slug: 'pencils',
    description: 'Graphite grading pencils, mechanical drafting pencils, and charcoal',
  },
  {
    name: 'School Supplies',
    slug: 'school-supplies',
    description: 'Geometry boxes, student scissors, glue sticks, and exam kits',
  },
  {
    name: 'Office & Desk Supplies',
    slug: 'office-supplies',
    description: 'Staplers, punch machines, file folders, and sticky memo notes',
  },
  {
    name: 'Art & Craft Essentials',
    slug: 'art-supplies',
    description: 'Watercolour paper, acrylic paints, brush pens, and fineliners',
  },
  {
    name: 'Accessories & Tapes',
    slug: 'accessories',
    description: 'Desk organizers, binder clips, rulers, cutters, and adhesive tapes',
  },
];

const INITIAL_PRODUCTS = [
  {
    name: 'Classmate Pulse 6-Subject Spiral Notebook (300 Pages)',
    slug: 'classmate-pulse-6-subject-spiral-notebook',
    sku: 'NB-CLS-01',
    categorySlug: 'notebooks',
    brand: 'Classmate',
    sellingPrice: '185.00',
    costPrice: '120.00',
    stockQuantity: 75,
    lowStockThreshold: 15,
    hsnCode: '4820',
    gstRate: 12,
    description: 'High-quality 70 GSM elemental chlorine-free paper designed for college students and professionals with color-coded subject dividers.',
    imageUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Navneet Youva Soft Bound Long Book (A4 / 240 Pages)',
    slug: 'navneet-youva-soft-bound-long-book',
    sku: 'NB-NAV-02',
    categorySlug: 'notebooks',
    brand: 'Navneet Youva',
    sellingPrice: '85.00',
    costPrice: '52.00',
    stockQuantity: 120,
    lowStockThreshold: 25,
    hsnCode: '4820',
    gstRate: 12,
    description: 'Standard Indian school and college ruled long notebook with high-opacity paper, pin-bound with archival title page.',
    imageUrl: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Parker Frontier Matte Black Fountain Pen (Gold Trim)',
    slug: 'parker-frontier-matte-black-fountain-pen',
    sku: 'PN-PKR-01',
    categorySlug: 'pens',
    brand: 'Parker',
    sellingPrice: '750.00',
    costPrice: '480.00',
    stockQuantity: 18,
    lowStockThreshold: 5,
    hsnCode: '9608',
    gstRate: 18,
    description: 'Iconic stainless steel medium nib fountain pen with electro-plated gold trim and matte black epoxy resin body.',
    imageUrl: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Pilot V7 Hi-Tecpoint Liquid Ink Rollerball Pen (Pack of 3)',
    slug: 'pilot-v7-hi-tecpoint-liquid-ink-pen',
    sku: 'PN-PLT-02',
    categorySlug: 'pens',
    brand: 'Pilot',
    sellingPrice: '210.00',
    costPrice: '140.00',
    stockQuantity: 95,
    lowStockThreshold: 20,
    hsnCode: '9608',
    gstRate: 18,
    description: 'Pure liquid ink precision writing with tungsten carbide ball and patented ATT system for instant skip-free start.',
    imageUrl: 'https://images.unsplash.com/photo-1585336261026-6218d61ff979?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Faber-Castell 9000 Artist Graphite Pencils Set (12 Degrees)',
    slug: 'faber-castell-9000-artist-graphite-pencils',
    sku: 'PC-FBC-01',
    categorySlug: 'pencils',
    brand: 'Faber-Castell',
    sellingPrice: '520.00',
    costPrice: '340.00',
    stockQuantity: 28,
    lowStockThreshold: 8,
    hsnCode: '9609',
    gstRate: 12,
    description: 'Top quality finely ground graphite grading pencils ranging from 8B to 2H, fully bonded to cedar wood prevents lead breakage.',
    imageUrl: 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Doms Geo-Metric Non-Rust Mathematical Instruments Box',
    slug: 'doms-geometric-mathematical-instruments-box',
    sku: 'SC-DOM-01',
    categorySlug: 'school-supplies',
    brand: 'Doms',
    sellingPrice: '145.00',
    costPrice: '90.00',
    stockQuantity: 64,
    lowStockThreshold: 15,
    hsnCode: '9017',
    gstRate: 18,
    description: 'Die-cast zinc self-centering compass and divider, transparent crystal graduated scale, protractor, and sharp set squares.',
    imageUrl: 'https://images.unsplash.com/photo-1596495577886-d920f1fb7238?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Kangaro HD-10 Heavy Duty All-Metal Stapler + 2000 Pins',
    slug: 'kangaro-hd-10-heavy-duty-metal-stapler',
    sku: 'OF-KNG-01',
    categorySlug: 'office-supplies',
    brand: 'Kangaro',
    sellingPrice: '165.00',
    costPrice: '105.00',
    stockQuantity: 42,
    lowStockThreshold: 10,
    hsnCode: '8472',
    gstRate: 18,
    description: 'Ergonomic steel body stapler with built-in staple remover and reload indicator. Staples up to 25 sheets of 75 GSM paper.',
    imageUrl: 'https://images.unsplash.com/photo-1588854337236-6889d631faa8?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Brustro Artists Watercolour Paper Pad (300 GSM Cold Pressed)',
    slug: 'brustro-artists-watercolour-paper-pad',
    sku: 'AR-BRS-01',
    categorySlug: 'art-supplies',
    brand: 'Brustro',
    sellingPrice: '440.00',
    costPrice: '280.00',
    stockQuantity: 22,
    lowStockThreshold: 6,
    hsnCode: '4802',
    gstRate: 12,
    description: '25% cotton, acid-free, chlorine-free cold pressed paper pad suitable for wet-on-wet watercolours, gouache, and ink drawing.',
    imageUrl: 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80',
  },
  {
    name: 'Multipurpose Desktop Mesh Metal Stationery Organizer (4 Compartments)',
    slug: 'multipurpose-desktop-mesh-stationery-organizer',
    sku: 'AC-DSK-01',
    categorySlug: 'accessories',
    brand: 'Lekhani Signature',
    sellingPrice: '290.00',
    costPrice: '170.00',
    stockQuantity: 34,
    lowStockThreshold: 8,
    hsnCode: '7326',
    gstRate: 18,
    description: 'Durable anti-rust powder-coated wire mesh caddy with dedicated pen cylinders, sticky note slot, and binder clip drawer.',
    imageUrl: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80',
  },
];

async function seed() {
  console.log('🌱 Starting database seeding...');

  // 1. Seed Categories
  const categoryMap = new Map<string, string>();
  for (const cat of CATEGORIES) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description },
      create: { name: cat.name, slug: cat.slug, description: cat.description },
    });
    categoryMap.set(cat.slug, record.id);
  }
  console.log(`✅ ${CATEGORIES.length} Categories verified / created.`);

  // 2. Seed Admin & Cashier Users
  const adminPasswordHash = await hashPassword('AdminStationery@2026');
  const cashierPasswordHash = await hashPassword('CashierStationery@2026');

  const admin = await prisma.user.upsert({
    where: { email: 'admin@lekhanistationery.in' },
    update: { role: 'ADMIN', passwordHash: adminPasswordHash },
    create: {
      email: 'admin@lekhanistationery.in',
      name: 'Gopal Krishna (Store Admin)',
      passwordHash: adminPasswordHash,
      role: 'ADMIN',
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'cashier@lekhanistationery.in' },
    update: { role: 'CASHIER', passwordHash: cashierPasswordHash },
    create: {
      email: 'cashier@lekhanistationery.in',
      name: 'Ramesh Patel (Head Cashier)',
      passwordHash: cashierPasswordHash,
      role: 'CASHIER',
      isActive: true,
    },
  });
  console.log('✅ Admin and Cashier accounts verified.');

  // 3. Seed Initial Products & Stock Movements
  for (const prod of INITIAL_PRODUCTS) {
    const categoryId = categoryMap.get(prod.categorySlug);
    if (!categoryId) continue;

    const existing = await prisma.product.findUnique({
      where: { sku: prod.sku },
    });

    if (!existing) {
      const created = await prisma.product.create({
        data: {
          name: prod.name,
          slug: prod.slug,
          sku: prod.sku,
          categoryId,
          brand: prod.brand,
          sellingPrice: new Prisma.Decimal(prod.sellingPrice),
          costPrice: new Prisma.Decimal(prod.costPrice),
          stockQuantity: prod.stockQuantity,
          lowStockThreshold: prod.lowStockThreshold,
          hsnCode: prod.hsnCode,
          gstRate: prod.gstRate,
          description: prod.description,
          imageUrl: prod.imageUrl,
          isActive: true,
        },
      });

      // Record initial inventory inward movement
      await prisma.stockMovement.create({
        data: {
          productId: created.id,
          movementType: 'INWARD',
          quantityDelta: prod.stockQuantity,
          reason: 'Initial store inventory baseline import',
          createdByUserId: admin.id,
        },
      });
    }
  }

  console.log(`✅ ${INITIAL_PRODUCTS.length} Products and Stock Movements seeded.`);
  await prisma.$disconnect();
  console.log('🎉 Seeding completed successfully!');
}

seed().catch((err) => {
  console.error('❌ Seeding error:', err);
  process.exit(1);
});
