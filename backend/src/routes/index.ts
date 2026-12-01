import { Router } from 'express';
import healthRoutes from './health.routes';
import categoryRoutes from './category.routes';
import productRoutes from './product.routes';
import authRoutes from './auth.routes';
import serviceRoutes from './service.routes';
import enquiryRoutes from './enquiry.routes';

const router = Router();

router.use('/health', healthRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/auth', authRoutes);
router.use('/services', serviceRoutes);
router.use('/enquiries', enquiryRoutes);

export default router;
