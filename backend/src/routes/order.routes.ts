import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  createOrder,
  createOrderSchema,
  getMyOrders,
} from '../controllers/order.controller';

const router = Router();

router.post('/', requireAuth, validateBody(createOrderSchema), createOrder);
router.get('/my', requireAuth, getMyOrders);

export default router;
