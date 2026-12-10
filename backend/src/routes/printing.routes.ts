import { Router } from 'express';
import {
  adminUpdatePrintingOrder,
  calculatePricePreview,
  cancelMyPrintingOrder,
  createPrintingOrder,
  deleteStagedDocument,
  downloadPrintingDocument,
  getAdminPrintingOrders,
  getMyPrintingOrders,
  getPricingConfig,
  getPrintingOrderById,
  payPrintingOrder,
  updatePricingConfig,
  uploadPrintingDocument,
} from '../controllers/printing.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { handlePrintingDocumentUpload } from '../middleware/printingUpload';
import { validateBody, validateQuery } from '../middleware/validate';
import {
  adminOrdersQuerySchema,
  adminUpdatePrintingOrderSchema,
  calculatePrintingPriceSchema,
  createPrintingOrderSchema,
  customerCancelOrderSchema,
  customerPayOrderSchema,
  updatePricingConfigSchema,
} from '../validators/printing.validator';

const router = Router();

// Public pricing rate card & calculator preview
router.get('/pricing', getPricingConfig);
router.post('/calculate', validateBody(calculatePrintingPriceSchema), calculatePricePreview);

// Admin pricing rate card update
router.patch(
  '/pricing',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(updatePricingConfigSchema),
  updatePricingConfig
);

// Private document upload / staged cleanup / authenticated secure download
router.post('/documents/upload', handlePrintingDocumentUpload, uploadPrintingDocument);
router.delete('/documents/:id', deleteStagedDocument);
router.get('/documents/:id/download', requireAuth, downloadPrintingDocument);

// Admin & Staff printing order queue management (placed before /:id to avoid path conflict)
router.get(
  '/admin/orders',
  requireAuth,
  requireRole('ADMIN', 'CASHIER'),
  validateQuery(adminOrdersQuerySchema),
  getAdminPrintingOrders
);
router.patch(
  '/admin/orders/:id',
  requireAuth,
  requireRole('ADMIN', 'CASHIER'),
  validateBody(adminUpdatePrintingOrderSchema),
  adminUpdatePrintingOrder
);

// Customer printing orders
router.get('/orders/my', requireAuth, getMyPrintingOrders);
router.post('/orders', requireAuth, validateBody(createPrintingOrderSchema), createPrintingOrder);
router.get('/orders/:id', requireAuth, getPrintingOrderById);
router.post(
  '/orders/:id/pay',
  requireAuth,
  validateBody(customerPayOrderSchema),
  payPrintingOrder
);
router.post(
  '/orders/:id/cancel',
  requireAuth,
  validateBody(customerCancelOrderSchema),
  cancelMyPrintingOrder
);

export default router;
