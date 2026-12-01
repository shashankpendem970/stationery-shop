import { Router } from 'express';
import {
  getServices,
  getServiceCategories,
  getServiceBySlugOrId,
  createService,
  updateService,
  deleteService,
} from '../controllers/service.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody, validateQuery } from '../middleware/validate';
import {
  createServiceSchema,
  updateServiceSchema,
  serviceQuerySchema,
} from '../validators/service.validator';

const router = Router();

// Public service listing and category endpoints
router.get('/', validateQuery(serviceQuerySchema), getServices);
router.get('/categories', getServiceCategories);
router.get('/:id', getServiceBySlugOrId);

// Protected Admin service management endpoints
router.post(
  '/',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(createServiceSchema),
  createService
);

router.patch(
  '/:id',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(updateServiceSchema),
  updateService
);

router.delete('/:id', requireAuth, requireRole('ADMIN'), deleteService);

export default router;
