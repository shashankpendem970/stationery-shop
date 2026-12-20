import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const requestOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required')
    .email('Please enter a valid email address')
    .max(254, 'Email address is too long'),
  mode: z.enum(['login', 'register']).optional(),
});

export const verifyOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required')
    .email('Please enter a valid email address')
    .max(254, 'Email address is too long'),
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Verification code must be exactly 6 digits'),
});

export const completeRegistrationSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required')
    .email('Please enter a valid email address')
    .max(254, 'Email address is too long'),
  registrationToken: z.string().trim().min(32, 'Invalid registration token'),
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(120, 'Full name must be under 120 characters'),
  preferredCategory: z
    .enum(['student', 'artist', 'business', 'general'])
    .optional(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(128, 'Password must be under 128 characters')
    .optional(),
});

export const customerResetPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required')
    .email('Please enter a valid email address')
    .max(254, 'Email address is too long'),
  resetToken: z.string().trim().min(32, 'Invalid or expired reset token'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters long')
    .max(128, 'New password must be under 128 characters'),
});

export type CustomerResetPasswordInput = z.infer<typeof customerResetPasswordSchema>;

export type LoginInput = z.infer<typeof loginSchema>;
export type RequestOtpInput = z.infer<typeof requestOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type CompleteRegistrationInput = z.infer<typeof completeRegistrationSchema>;

const phoneField = z
  .string()
  .trim()
  .min(10, 'Please enter a valid 10-digit mobile number')
  .max(20, 'Mobile number is too long')
  .regex(
    /^(\+?[1-9]\d{7,14}|0?[6-9]\d{9}|91[6-9]\d{9}|[\d\s\-()+]{10,20})$/,
    'Please enter a valid registered mobile number'
  );

export const adminRequestOtpSchema = z.object({
  phone: phoneField,
});

export const adminVerifyOtpSchema = z.object({
  phone: phoneField,
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Verification code must be exactly 6 digits'),
});

export const adminResetPasswordSchema = z.object({
  phone: phoneField,
  resetToken: z.string().trim().min(32, 'Invalid or expired reset token'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters long')
    .max(128, 'New password must be under 128 characters'),
});

export type AdminRequestOtpInput = z.infer<typeof adminRequestOtpSchema>;
export type AdminVerifyOtpInput = z.infer<typeof adminVerifyOtpSchema>;
export type AdminResetPasswordInput = z.infer<typeof adminResetPasswordSchema>;

export const createAdminSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Admin name must be at least 2 characters')
    .max(120, 'Admin name must be under 120 characters'),
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required')
    .email('Please enter a valid email address')
    .max(254, 'Email address is too long'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(128, 'Password must be under 128 characters'),
});

export const adminResendEmailOtpSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required')
    .email('Please enter a valid email address')
    .max(254, 'Email address is too long'),
});

export type CreateAdminInput = z.infer<typeof createAdminSchema>;
export type AdminResendEmailOtpInput = z.infer<typeof adminResendEmailOtpSchema>;

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(120, 'Full name must be under 120 characters')
    .optional(),
  phone: z
    .string()
    .trim()
    .max(25, 'Phone number is too long')
    .optional()
    .nullable(),
  street: z.string().trim().max(250).optional().nullable(),
  city: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().max(100).optional().nullable(),
  pincode: z.string().trim().max(12).optional().nullable(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters long')
    .max(128, 'New password must be under 128 characters'),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
