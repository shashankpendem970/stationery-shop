import { Router } from 'express';
import {
  createEnquiry,
  getEnquiries,
  getEnquiryById,
  updateEnquiryQuote,
} from '../controllers/enquiry.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import { uploadEnquiryAttachment } from '../middleware/upload';
import {
  createEnquirySchema,
  updateEnquiryQuoteSchema,
  enquiryQuerySchema,
} from '../validators/enquiry.validator';

const router = Router();

// Authenticated customer service/stamp quotation & order submission
router.post(
  '/',
  requireAuth,
  uploadEnquiryAttachment.single('attachment'),
  validateBody(createEnquirySchema),
  createEnquiry
);

// Protected Admin enquiry management & quotation endpoints
router.get('/', requireAuth, requireRole('ADMIN'), validateQuery(enquiryQuerySchema), getEnquiries);
router.get('/:id', requireAuth, requireRole('ADMIN'), getEnquiryById);
router.patch(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(updateEnquiryQuoteSchema),
  updateEnquiryQuote
);

export default router;
