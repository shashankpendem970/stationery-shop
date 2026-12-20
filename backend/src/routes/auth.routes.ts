import { Router } from 'express';
import {
  login,
  requestOtp,
  verifyOtp,
  completeRegistration,
  logout,
  getMe,
  getProfile,
  updateProfile,
  changePassword,
  adminRequestOtp,
  adminVerifyOtp,
  adminForgotPasswordRequestOtp,
  adminForgotPasswordVerifyOtp,
  adminResetPassword,
  customerForgotPasswordRequestOtp,
  customerForgotPasswordVerifyOtp,
  customerResetPassword,
  createAdminAccount,
  verifyAdminEmailOtp,
  resendAdminEmailOtp,
} from '../controllers/auth.controller';
import {
  loginRateLimiter,
  otpRequestRateLimiter,
  otpVerifyRateLimiter,
  phoneOtpRequestRateLimiter,
  phoneOtpVerifyRateLimiter,
} from '../middleware/rateLimiter';
import { validateBody } from '../middleware/validate';
import {
  loginSchema,
  requestOtpSchema,
  verifyOtpSchema,
  completeRegistrationSchema,
  adminRequestOtpSchema,
  adminVerifyOtpSchema,
  adminResetPasswordSchema,
  customerResetPasswordSchema,
  createAdminSchema,
  adminResendEmailOtpSchema,
  updateProfileSchema,
  changePasswordSchema,
} from '../validators/auth.validator';
import { requireAuth, requireRole } from '../middleware/auth';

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
router.get('/profile', requireAuth, getProfile);
router.patch('/profile', requireAuth, validateBody(updateProfileSchema), updateProfile);
router.post('/change-password', requireAuth, validateBody(changePasswordSchema), changePassword);

// Customer Email OTP Password Reset
router.post(
  '/forgot-password/request-otp',
  otpRequestRateLimiter,
  validateBody(requestOtpSchema),
  customerForgotPasswordRequestOtp
);
router.post(
  '/forgot-password/verify-otp',
  otpVerifyRateLimiter,
  validateBody(verifyOtpSchema),
  customerForgotPasswordVerifyOtp
);
router.post(
  '/forgot-password/reset',
  otpVerifyRateLimiter,
  validateBody(customerResetPasswordSchema),
  customerResetPassword
);

// Admin Dual-Auth (Mobile OTP Login & OTP-based Password Reset)
router.post(
  '/admin/request-otp',
  phoneOtpRequestRateLimiter,
  validateBody(adminRequestOtpSchema),
  adminRequestOtp
);
router.post(
  '/admin/verify-otp',
  phoneOtpVerifyRateLimiter,
  validateBody(adminVerifyOtpSchema),
  adminVerifyOtp
);
router.post(
  '/admin/forgot-password/request-otp',
  phoneOtpRequestRateLimiter,
  validateBody(adminRequestOtpSchema),
  adminForgotPasswordRequestOtp
);
router.post(
  '/admin/forgot-password/verify-otp',
  phoneOtpVerifyRateLimiter,
  validateBody(adminVerifyOtpSchema),
  adminForgotPasswordVerifyOtp
);
router.post(
  '/admin/forgot-password/reset',
  phoneOtpVerifyRateLimiter,
  validateBody(adminResetPasswordSchema),
  adminResetPassword
);

// Admin Account Creation & Email OTP Verification (restricted to existing ADMINs)
router.post(
  '/admin/create',
  requireAuth,
  requireRole('ADMIN'),
  otpRequestRateLimiter,
  validateBody(createAdminSchema),
  createAdminAccount
);
router.post(
  '/admin/verify-email-otp',
  requireAuth,
  requireRole('ADMIN'),
  otpVerifyRateLimiter,
  validateBody(verifyOtpSchema),
  verifyAdminEmailOtp
);
router.post(
  '/admin/resend-otp',
  requireAuth,
  requireRole('ADMIN'),
  otpRequestRateLimiter,
  validateBody(adminResendEmailOtpSchema),
  resendAdminEmailOtp
);

export default router;
