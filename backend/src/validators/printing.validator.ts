import { z } from 'zod';
import {
  PrintingBinding,
  PrintingColorMode,
  PrintingOrderStatus,
  PrintingOrderType,
  PrintingPaperSize,
  PrintingPaymentMethod,
  PrintingPaymentStatus,
  PrintingSide,
} from '@prisma/client';

const positiveMoney = z.coerce
  .number()
  .min(0, 'Amount cannot be negative')
  .max(100000, 'Amount exceeds maximum limit');

export const calculatePrintingPriceSchema = z.object({
  orderType: z.nativeEnum(PrintingOrderType).default(PrintingOrderType.DOCUMENT_PRINTING),
  totalPages: z.coerce.number().int().min(1).max(10000).default(1),
  copies: z.coerce.number().int().min(1).max(1000).default(1),
  colorMode: z.nativeEnum(PrintingColorMode).default(PrintingColorMode.BW),
  paperSize: z.nativeEnum(PrintingPaperSize).default(PrintingPaperSize.A4),
  printingSide: z.nativeEnum(PrintingSide).default(PrintingSide.SINGLE_SIDED),
  binding: z.nativeEnum(PrintingBinding).default(PrintingBinding.NONE),
  lamination: z.boolean().default(false),
  stickFile: z.boolean().default(false),
  urgentPriority: z.boolean().default(false),
  hasManualPageCount: z.boolean().optional().default(false),
  reductionPercent: z.coerce.number().int().min(20).max(95).optional().nullable(),
  pageRange: z.string().trim().max(120).optional().nullable(),
});

export const createPrintingOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
  orderType: z.nativeEnum(PrintingOrderType),
  copies: z.coerce.number().int('Copies must be a whole number').min(1, 'Minimum 1 copy required').max(1000),
  colorMode: z.nativeEnum(PrintingColorMode),
  paperSize: z.nativeEnum(PrintingPaperSize),
  printingSide: z.nativeEnum(PrintingSide),
  binding: z.nativeEnum(PrintingBinding),
  lamination: z.boolean().default(false),
  stickFile: z.boolean().default(false),
  urgentPriority: z.boolean().default(false),
  reductionPercent: z.coerce.number().int().min(20).max(95).optional().nullable(),
  pageRange: z.string().trim().max(120).optional().nullable(),
  customerName: z.string().trim().min(2, 'Customer name is required').max(100),
  customerPhone: z
    .string()
    .trim()
    .min(8, 'Please enter a valid phone / WhatsApp number')
    .max(20),
  instructions: z.string().trim().max(2000).optional().or(z.literal('')),
  paymentMethod: z.nativeEnum(PrintingPaymentMethod).default(PrintingPaymentMethod.COUNTER_CASH),
  paymentProvider: z.string().trim().max(60).optional(),
  paymentReference: z.string().trim().max(120).optional(),
  documents: z
    .array(
      z.object({
        documentId: z.string().trim().min(1),
        uploadToken: z.string().trim().min(16),
        pageCount: z.coerce.number().int().min(1).max(5000).optional(),
      })
    )
    .min(1, 'Please upload at least one document or photo')
    .max(20),
});

export const deleteStagedDocumentSchema = z.object({
  uploadToken: z.string().trim().min(16).optional(),
});

export const customerPayOrderSchema = z.object({
  paymentMethod: z.nativeEnum(PrintingPaymentMethod),
  paymentProvider: z.string().trim().max(60).optional(),
  paymentReference: z.string().trim().max(120).optional(),
});

export const customerCancelOrderSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export const adminOrdersQuerySchema = z.object({
  status: z.string().trim().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const adminUpdatePrintingOrderSchema = z.object({
  status: z.nativeEnum(PrintingOrderStatus).optional(),
  confirmedTotal: z.union([positiveMoney, z.null()]).optional(),
  isPriceConfirmed: z.boolean().optional(),
  rejectionReason: z.string().trim().max(1000).optional().nullable(),
  adminNotes: z.string().trim().max(2000).optional().nullable(),
  paymentStatus: z.nativeEnum(PrintingPaymentStatus).optional(),
  paymentMethod: z.nativeEnum(PrintingPaymentMethod).optional(),
  paymentProvider: z.string().trim().max(60).optional().nullable(),
  paymentReference: z.string().trim().max(120).optional().nullable(),
  paymentRejectionReason: z.string().trim().max(1000).optional().nullable(),
  paidAt: z.coerce.date().optional().nullable(),
});

export const updatePricingConfigSchema = z.object({
  bwPerPageA4: positiveMoney.optional(),
  colourPerPageA4: positiveMoney.optional(),
  mixedPerPageA4: positiveMoney.optional(),
  a3BwPerPage: positiveMoney.optional(),
  a3ColourPerPage: positiveMoney.optional(),
  a3MixedPerPage: positiveMoney.optional(),
  letterBwPerPage: positiveMoney.optional(),
  letterColourPerPage: positiveMoney.optional(),
  letterMixedPerPage: positiveMoney.optional(),
  miniXeroxPhotoPerUnit: positiveMoney.optional(),
  microXeroxBwA4: positiveMoney.optional(),
  microXeroxColourA4: positiveMoney.optional(),
  microXeroxBwA3: positiveMoney.optional(),
  microXeroxColourA3: positiveMoney.optional(),
  doubleSidedDiscountPercent: z.coerce.number().min(0).max(50).optional(),
  spiralBindingCharge: positiveMoney.optional(),
  thermalBindingCharge: positiveMoney.optional(),
  laminationCharge: positiveMoney.optional(),
  stickFileCharge: positiveMoney.optional(),
  urgentPriorityCharge: positiveMoney.optional(),
  bulkDiscountThresholdPages: z.coerce.number().int().min(10).max(10000).optional(),
  bulkDiscountPercent: z.coerce.number().min(0).max(50).optional(),
  maxFileSizeMb: z.coerce.number().int().min(1).max(100).optional(),
  maxFilesPerOrder: z.coerce.number().int().min(1).max(25).optional(),
});
