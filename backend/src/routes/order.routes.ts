import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  createOrder,
  createOrderSchema,
  getMyOrders,
  getAdminOrders,
  updateAdminOrderStatus,
  updateOrderStatusSchema,
} from '../controllers/order.controller';

const router = Router();

router.post('/', requireAuth, validateBody(createOrderSchema), createOrder);
router.get('/my', requireAuth, getMyOrders);

// Admin & Staff order management
router.get('/admin', requireAuth, requireRole('ADMIN', 'CASHIER'), getAdminOrders);
router.patch(
  '/admin/:id',
  requireAuth,
  requireRole('ADMIN', 'CASHIER'),
  validateBody(updateOrderStatusSchema),
  updateAdminOrderStatus
);

export default router;
