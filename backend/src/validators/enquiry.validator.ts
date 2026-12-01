import { z } from 'zod';
import { ServiceEnquiryStatus } from '@prisma/client';

const decimalPriceValidator = z
  .union([z.number(), z.string()])
  .transform((val) => (typeof val === 'number' ? val.toFixed(2) : String(val).trim()))
  .refine((val) => /^\d+(\.\d{1,2})?$/.test(val), {
    message: 'Price must be a valid non-negative number with at most 2 decimal places',
  })
  .refine((val) => parseFloat(val) >= 0, {
    message: 'Price cannot be negative',
  });

export const createEnquirySchema = z.object({
  serviceId: z.string().trim().min(1, 'Service selection is required'),
  customerName: z.string().trim().min(2, 'Customer name must be at least 2 characters').max(100),
  customerEmail: z.string().trim().email('A valid email address is required'),
  customerPhone: z.string().trim().min(6, 'A valid phone number is required').max(20),
  quantity: z.coerce.number().int('Quantity must be an integer').min(1, 'Quantity must be at least 1').default(1),
  requirements: z.string().trim().min(5, 'Please provide details of your requirements (min 5 characters)').max(3000),
  attachmentUrl: z.string().trim().optional().or(z.literal('')),
});

export const updateEnquiryQuoteSchema = z.object({
  quotedPrice: decimalPriceValidator.optional().nullable(),
  status: z.nativeEnum(ServiceEnquiryStatus).optional(),
  adminNotes: z.string().trim().max(2000).optional().nullable(),
});

export const enquiryQuerySchema = z.object({
  status: z.string().trim().optional(),
  serviceId: z.string().trim().optional(),
  search: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateEnquiryInput = z.infer<typeof createEnquirySchema>;
export type UpdateEnquiryQuoteInput = z.infer<typeof updateEnquiryQuoteSchema>;
export type EnquiryQueryInput = z.infer<typeof enquiryQuerySchema>;
