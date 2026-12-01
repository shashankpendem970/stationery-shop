import dotenv from 'dotenv';
dotenv.config();

import { PrismaClient, Prisma } from '@prisma/client';
import rawProducts from '../data/maa_tarini_products.json';

export interface JsonProductItem {
  id: number;
  name: string;
  category: string;
  price: number;
  currency: string;
  image: string;
}

export const JSON_CATEGORY_META: Record<
  string,
  { slug: string; description: string }
> = {
  'Writing Instruments': {
    slug: 'writing-instruments',
    description: 'Ball pens, gel pens, markers, highlighters, pencils, and leads',
  },
  'Notebooks & Registers': {
    slug: 'notebooks-registers',
    description: 'School notebooks, long registers, and Classmate exercise books',
  },
  'Art & Craft': {
    slug: 'art-craft',
    description: 'Sketch pens, crayons, oil pastels, colour pencils, stickers, and craft items',
  },
  'Paper Products': {
    slug: 'paper-products',
    description: 'Photo papers, colour paper bundles, book rolls, and envelopes',
  },
  'School Supplies': {
    slug: 'school-supplies',
    description: 'Sharpeners, erasers, scales, exam pads, maps, and slate pencils',
  },
  'Office Supplies': {
    slug: 'office-supplies',
    description: 'Staplers, punch machines, scissors, cutters, blades, and staple pins',
  },
  'Adhesives & Tapes': {
    slug: 'adhesives-tapes',
    description: 'Fevicol, Fevistick, Fevikwik, self-adhesive tapes, and double tapes',
  },
  'Files & Folders': {
    slug: 'files-folders',
    description: 'Sheet protectors, stick files, button bags, button files, and cobra files',
  },
  'Lamination Supplies': {
    slug: 'lamination-supplies',
    description: 'ID card, Aadhaar card, and A4 thermal lamination pouches',
  },
  'School Accessories': {
    slug: 'school-accessories',
    description: 'Pouches, ID card holders, locks, yo-yo clips, and lanyards (dori)',
  },
  Accessories: {
    slug: 'accessories',
    description: 'Everyday stationery and utility accessories',
  },
};

function slugifyProduct(text: string): string {
  return text
    .replace(/₹/g, 'rs ')
    .replace(/×/g, 'x')
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function inferBrand(name: string): string {
  const lower = name.toLowerCase();
  const knownBrands: [string, string][] = [
    ['doms', 'DOMS'],
    ['apsara', 'Apsara'],
    ['fevicol', 'Fevicol'],
    ['fevistick', 'Fevistick'],
    ['fevikwik', 'Fevikwik'],
    ['classmate', 'Classmate'],
    ['pentonic', 'Pentonic'],
    ['mayur', 'Mayur'],
    ['meow', 'Meow'],
    ['ikon', 'Ikon'],
    ['agni', 'Agni'],
    ['rangeela', 'Rangeela'],
    ['tiger', 'Tiger'],
    ['xo pen', 'Hauser XO'],
  ];
  for (const [needle, brand] of knownBrands) {
    if (lower.includes(needle)) return brand;
  }
  return 'Maa Tarini';
}

export async function importMaaTariniProducts(prisma: PrismaClient) {
  const items = rawProducts as JsonProductItem[];

  // 1. Ensure Supplier exists
  const supplier = await prisma.supplier.upsert({
    where: { id: 'priyank-enterprises-sup' },
    update: {},
    create: {
      id: 'priyank-enterprises-sup',
      name: 'Priyank Enterprises',
      contactPerson: 'Priyank Wholesale Desk',
      email: 'priyank.enterprises@stationerytrade.in',
      phone: '+91 98450 88776',
      gstin: '29AABCP1234D1Z5',
      city: 'Bengaluru',
      state: 'Karnataka',
      paymentTerms: 'Net 15 Days',
      rating: 4.9,
      isActive: true,
    },
  });

  // 2. Upsert all categories from the JSON file without creating duplicates
  const categoryMap = new Map<string, string>();
  const uniqueCategoryNames = Array.from(new Set(items.map((it) => it.category)));

  for (const catName of uniqueCategoryNames) {
    const meta = JSON_CATEGORY_META[catName] || {
      slug: slugifyProduct(catName),
      description: `${catName} stationery products`,
    };

    const upserted = await prisma.category.upsert({
      where: { slug: meta.slug },
      update: {
        name: catName,
        description: meta.description,
      },
      create: {
        name: catName,
        slug: meta.slug,
        description: meta.description,
      },
    });

    categoryMap.set(catName, upserted.id);
  }

  // 3. Detect duplicate product names in JSON so every slug is deterministic & unique
  const slugOccurrences = new Map<string, number>();
  for (const item of items) {
    const base = slugifyProduct(item.name);
    slugOccurrences.set(base, (slugOccurrences.get(base) || 0) + 1);
  }

  let updatedCount = 0;
  let createdCount = 0;

  // 4. Upsert all 86 products strictly by SKU (PE-ITM-001 .. PE-ITM-086)
  for (const item of items) {
    const sku = `PE-ITM-${String(item.id).padStart(3, '0')}`;
    const categoryId = categoryMap.get(item.category);
    if (!categoryId) {
      throw new Error(`Missing category mapping for ${item.category}`);
    }

    const baseSlug = slugifyProduct(item.name);
    const candidateSlug =
      (slugOccurrences.get(baseSlug) || 0) > 1
        ? `${baseSlug}-${String(item.id).padStart(3, '0')}`
        : baseSlug;

    // Ensure candidateSlug does not collide with an unrelated SKU
    const slugConflict = await prisma.product.findFirst({
      where: {
        slug: candidateSlug,
        sku: { not: sku },
      },
      select: { id: true },
    });
    const finalSlug = slugConflict
      ? `${baseSlug}-${String(item.id).padStart(3, '0')}`
      : candidateSlug;

    const exactPrice = new Prisma.Decimal(Number(item.price).toFixed(2));
    const existing = await prisma.product.findUnique({ where: { sku } });

    if (existing) {
      await prisma.product.update({
        where: { sku },
        data: {
          name: item.name,
          slug: finalSlug,
          categoryId,
          supplierId: supplier.id,
          sellingPrice: exactPrice,
          costPrice: exactPrice,
          imageUrl: item.image,
          isActive: true,
        },
      });
      updatedCount++;
    } else {
      await prisma.product.create({
        data: {
          name: item.name,
          slug: finalSlug,
          sku,
          categoryId,
          supplierId: supplier.id,
          brand: inferBrand(item.name),
          sellingPrice: exactPrice,
          costPrice: exactPrice,
          stockQuantity: 25,
          lowStockThreshold: 5,
          unit: 'Pcs',
          hsnCode: '4820',
          gstRate: 12,
          description: `${item.name} — ${item.category} available at Maa Tarini Stationery & Book House.`,
          imageUrl: item.image,
          isActive: true,
        },
      });
      createdCount++;
    }
  }

  // 5. Deactivate leaked automated test products so the storefront stays clean
  const deactivatedTest = await prisma.product.updateMany({
    where: {
      OR: [
        { sku: { startsWith: 'SKU-INV-' } },
        { sku: 'STN-9999' },
        { category: { slug: 'test-supplies' } },
      ],
      isActive: true,
    },
    data: { isActive: false },
  });

  return {
    totalProcessed: items.length,
    categoriesCount: uniqueCategoryNames.length,
    updatedCount,
    createdCount,
    deactivatedTestRows: deactivatedTest.count,
  };
}

if (require.main === module) {
  const prisma = new PrismaClient();
  importMaaTariniProducts(prisma)
    .then(async (stats) => {
      console.log('✅ Imported Maa Tarini 86-product catalog from JSON:', stats);
      await prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error('❌ Product import failed:', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
