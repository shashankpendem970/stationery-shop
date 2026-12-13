import { z } from 'zod';
import { StockMovementType } from '@prisma/client';

// Helper validator for non-negative decimal currency
const decimalPriceValidator = z
  .union([z.number(), z.string()])
  .transform((val) => (typeof val === 'number' ? val.toFixed(2) : String(val).trim()))
  .refine((val) => /^\d+(\.\d{1,2})?$/.test(val), {
    message: 'Price must be a valid non-negative number with at most 2 decimal places',
  })
  .refine((val) => parseFloat(val) >= 0, {
    message: 'Price cannot be negative',
  });

const imageUrlValidator = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      if (val.startsWith('/uploads/') || val.startsWith('/images/')) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Image URL must be a valid HTTP(S) URL or uploaded /uploads/ path' }
  );

const baseProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name must have at least 2 characters').max(200),
  slug: z.string().trim().min(2).max(200).optional(),
  sku: z
    .string()
    .trim()
    .min(2, 'SKU must have at least 2 characters')
    .max(50)
    .regex(/^[a-zA-Z0-9\-_.]+$/, 'SKU may only contain letters, numbers, hyphens, underscores, or dots'),
  description: z.string().trim().min(3, 'Product description is required'),
  sellingPrice: decimalPriceValidator,
  costPrice: decimalPriceValidator.optional(),
  stockQuantity: z
    .number()
    .int('Stock quantity must be a whole number')
    .min(0, 'Stock quantity cannot be negative')
    .default(0),
  lowStockThreshold: z
    .number()
    .int('Low stock threshold must be a whole number')
    .min(0, 'Threshold cannot be negative')
    .default(10),
  imageUrl: imageUrlValidator.optional().nullable().or(z.literal('')),
  isActive: z.boolean().default(true),
  categoryId: z.string().trim().min(1, 'Category is required'),
  brand: z.string().trim().min(1, 'Brand is required').default('Maa Tarini'),
  hsnCode: z.string().trim().default('4820'),
  gstRate: z.number().int().min(0).max(28).default(12),
});

export const createProductSchema = baseProductSchema;

export const updateProductSchema = baseProductSchema.partial();

export const productQuerySchema = z.object({
  category: z.string().trim().optional(),
  search: z.string().trim().optional(),
  isActive: z
    .union([z.boolean(), z.enum(['true', 'false', 'all'])])
    .optional()
    .transform((val) => {
      if (val === undefined || val === 'all') return undefined;
      return val === true || val === 'true';
    }),
  page: z
    .string()
    .regex(/^\d+$/)
    .optional()
    .default('1')
    .transform((val) => Math.max(1, parseInt(val, 10))),
  limit: z
    .string()
    .regex(/^\d+$/)
    .optional()
    .default('20')
    .transform((val) => Math.min(200, Math.max(1, parseInt(val, 10)))),
  sortBy: z
    .enum(['featured', 'price-low', 'price-high', 'rating', 'name', 'createdAt'])
    .optional()
    .default('featured'),
});

export const adjustStockSchema = z
  .object({
    movementType: z.nativeEnum(StockMovementType),
    quantityDelta: z
      .number()
      .int('Quantity delta must be a whole number')
      .refine((val) => val !== 0, 'Quantity delta cannot be zero'),
    reason: z.string().trim().min(3, 'A clear reason for the stock adjustment is required'),
    referenceId: z.string().trim().optional(),
  })
  .refine(
    (data) => {
      if (data.movementType === StockMovementType.INWARD || data.movementType === StockMovementType.RETURN) {
        return data.quantityDelta > 0;
      }
      if (data.movementType === StockMovementType.OUTWARD || data.movementType === StockMovementType.SALE) {
        return data.quantityDelta < 0;
      }
      return true;
    },
    {
      message: 'Quantity delta must be positive for INWARD/RETURN movements and negative for OUTWARD/SALE movements',
      path: ['quantityDelta'],
    }
  );

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductQueryInput = z.infer<typeof productQuerySchema>;
export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
