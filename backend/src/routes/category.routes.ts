import { Router } from 'express';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/category.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import {
  createCategorySchema,
  updateCategorySchema,
  categoryQuerySchema,
} from '../validators/category.validator';

const router = Router();

router.get('/', validateQuery(categoryQuerySchema), getCategories);

router.post(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(createCategorySchema),
  createCategory
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(updateCategorySchema),
  updateCategory
);

router.delete('/:id', requireAuth, requireRole('ADMIN'), deleteCategory);

export default router;
