import { Router } from 'express';
import { login, logout, getMe } from '../controllers/auth.controller';
import { loginRateLimiter } from '../middleware/rateLimiter';
import { validateBody } from '../middleware/validate';
import { loginSchema } from '../validators/auth.validator';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.post('/login', loginRateLimiter, validateBody(loginSchema), login);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);

export default router;
