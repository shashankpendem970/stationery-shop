import { Router } from 'express';
import {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  adjustStock,
} from '../controllers/product.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import {
  createProductSchema,
  updateProductSchema,
  productQuerySchema,
  adjustStockSchema,
} from '../validators/product.validator';

const router = Router();

// Public customer storefront queries
router.get('/', validateQuery(productQuerySchema), getProducts);
router.get('/:id', getProductById);

// Protected Admin mutations
router.post(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(createProductSchema),
  createProduct
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(updateProductSchema),
  updateProduct
);

router.delete('/:id', requireAuth, requireRole('ADMIN'), deleteProduct);

// Protected Admin stock adjustments
router.post(
  '/:id/stock',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(adjustStockSchema),
  adjustStock
);

export default router;
