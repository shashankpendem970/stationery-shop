import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  getAdminCustomers,
  getAdminOverview,
  getAdminStaff,
  updateAdminStaff,
  updateStaffSchema,
} from '../controllers/admin.controller';

const router = Router();

router.get('/overview', requireAuth, requireRole('ADMIN', 'CASHIER'), getAdminOverview);
router.get('/customers', requireAuth, requireRole('ADMIN'), getAdminCustomers);
router.get('/staff', requireAuth, requireRole('ADMIN'), getAdminStaff);
router.patch(
  '/staff/:id',
  requireAuth,
  requireRole('ADMIN'),
  validateBody(updateStaffSchema),
  updateAdminStaff
);

export default router;
