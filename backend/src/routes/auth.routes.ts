import { Router } from 'express';
import {
  login,
  requestOtp,
  verifyOtp,
  completeRegistration,
  logout,
  getMe,
} from '../controllers/auth.controller';
import {
  loginRateLimiter,
  otpRequestRateLimiter,
  otpVerifyRateLimiter,
} from '../middleware/rateLimiter';
import { validateBody } from '../middleware/validate';
import {
  loginSchema,
  requestOtpSchema,
  verifyOtpSchema,
  completeRegistrationSchema,
} from '../validators/auth.validator';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.post('/login', loginRateLimiter, validateBody(loginSchema), login);
router.post(
  '/request-otp',
  otpRequestRateLimiter,
  validateBody(requestOtpSchema),
  requestOtp
);
router.post(
  '/verify-otp',
  otpVerifyRateLimiter,
  validateBody(verifyOtpSchema),
  verifyOtp
);
router.post(
  '/complete-registration',
  otpVerifyRateLimiter,
  validateBody(completeRegistrationSchema),
  completeRegistration
);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);

export default router;
