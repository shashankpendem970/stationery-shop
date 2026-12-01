import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Mail,
  KeyRound,
  UserCheck,
  ArrowRight,
  ArrowLeft,
  Loader2,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi, ApiError } from '../../api/client';
import { Button } from '../../components/common/Button';

type OtpStep = 'email' | 'verify' | 'register';

interface LoginPageProps {
  heading?: string;
  subtitle?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginPage: React.FC<LoginPageProps> = ({
  heading = 'Sign in to Maa Tarini',
  subtitle = 'Enter your email address to receive a secure 6-digit verification code.',
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '';
  const { login, applyAuthenticatedSession } = useAuth();
  const { success, error: toastError } = useToast();

  // Primary Email OTP state (Screens 1, 2, 3)
  const [step, setStep] = useState<OtpStep>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [registrationToken, setRegistrationToken] = useState('');
  const [fullName, setFullName] = useState('');
  const [preferredCategory, setPreferredCategory] = useState<
    'student' | 'artist' | 'business' | 'general'
  >('student');
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Optional Staff/Admin Password Login panel (preserves existing admin password workflow)
  const [showPasswordLogin, setShowPasswordLogin] = useState(false);
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const navigateAfterAuth = (role: string) => {
    if (redirectPath) {
      navigate(redirectPath);
    } else if (role === 'ADMIN') {
      navigate('/admin');
    } else {
      navigate('/');
    }
  };

  // Screen 1: Request 6-digit Email OTP
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    const normalized = email.trim().toLowerCase();

    if (!normalized || !EMAIL_REGEX.test(normalized)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await authApi.requestOtp(normalized);
      setEmail(res.data.email);
      setCooldownSeconds(res.data.resendCooldownSeconds || 60);
      setOtp('');
      setStep('verify');
      success('Verification Code Sent', `Check ${res.data.email} for your 6-digit code.`);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'OTP_COOLDOWN') {
        const retryAfter = Number(err.details?.retryAfterSeconds) || 60;
        setCooldownSeconds(retryAfter);
        setStep('verify');
      }
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to send verification code. Please try again.';
      setErrorMessage(msg);
      toastError('OTP Request Failed', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Screen 2: Resend Email OTP
  const handleResendOtp = async () => {
    if (cooldownSeconds > 0 || isSubmitting) return;
    setErrorMessage('');
    try {
      setIsSubmitting(true);
      const res = await authApi.requestOtp(email);
      setCooldownSeconds(res.data.resendCooldownSeconds || 60);
      setOtp('');
      success('New Code Sent', `A fresh 6-digit verification code was sent to ${res.data.email}.`);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'OTP_COOLDOWN') {
        const retryAfter = Number(err.details?.retryAfterSeconds) || 60;
        setCooldownSeconds(retryAfter);
      }
      const msg = err instanceof ApiError ? err.message : 'Unable to resend code right now.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Screen 2: Verify 6-digit OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    const cleanOtp = otp.trim();

    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMessage('Please enter the 6-digit numeric verification code sent to your email.');
      return;
    }

    try {
      setIsSubmitting(true);
      const result = await authApi.verifyOtp(email, cleanOtp);

      if (result.status === 'AUTHENTICATED') {
        applyAuthenticatedSession(result.user, 'Signed In Successfully');
        navigateAfterAuth(result.user.role);
        return;
      }

      // New customer: proceed to Screen 3 with single-use verified token
      setRegistrationToken(result.registrationToken);
      setStep('register');
      success('Email Verified', 'Please enter your name to finish creating your account.');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Verification failed. Please check the code and try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Screen 3: Complete New Customer Registration
  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      setErrorMessage('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!termsAccepted) {
      setErrorMessage('Please accept the customer store terms to continue.');
      return;
    }

    try {
      setIsSubmitting(true);
      const result = await authApi.completeRegistration({
        email,
        registrationToken,
        name: trimmedName,
        preferredCategory,
      });
      applyAuthenticatedSession(result.user, 'Account Created');
      navigateAfterAuth(result.user.role);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to complete registration. Please verify your email again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Optional Staff/Admin Password Login
  const handleStaffPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    if (!staffEmail.trim() || !staffPassword) {
      setErrorMessage('Please enter both staff email and password.');
      return;
    }
    try {
      setIsSubmitting(true);
      const ok = await login(staffEmail.trim(), staffPassword);
      if (ok) {
        if (redirectPath) {
          navigate(redirectPath);
        } else if (staffEmail.includes('admin') || staffEmail.includes('manager')) {
          navigate('/admin');
        } else {
          navigate('/');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-md w-full space-y-6">
        {/* Branding Header */}
        <div className="text-center space-y-3">
          <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-[#DBEAFE] shadow-md mx-auto bg-white p-1">
            <img
              src="/images/maa-tarini-logo.png"
              alt="Maa Tarini Stationery & Book House"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-2xl font-serif font-bold text-[#173B68]">{heading}</h1>
            <p className="text-xs sm:text-sm text-[#64748B] mt-1">{subtitle}</p>
          </div>
        </div>

        {/* Step Indicator */}
        {!showPasswordLogin && (
          <div className="flex items-center justify-center gap-2 text-[11px] font-semibold text-[#64748B]">
            <span
              className={`px-2.5 py-1 rounded-full ${
                step === 'email'
                  ? 'bg-[#173B68] text-white'
                  : 'bg-[#15803D]/10 text-[#15803D] border border-[#15803D]/25'
              }`}
            >
              1. Email
            </span>
            <span className="text-[#CBD5E1]">&rarr;</span>
            <span
              className={`px-2.5 py-1 rounded-full ${
                step === 'verify'
                  ? 'bg-[#173B68] text-white'
                  : step === 'register'
                  ? 'bg-[#15803D]/10 text-[#15803D] border border-[#15803D]/25'
                  : 'bg-[#EFF6FF] text-[#64748B] border border-[#DBEAFE]'
              }`}
            >
              2. Verify OTP
            </span>
            {step === 'register' && (
              <>
                <span className="text-[#CBD5E1]">&rarr;</span>
                <span className="px-2.5 py-1 rounded-full bg-[#173B68] text-white">
                  3. Complete Profile
                </span>
              </>
            )}
          </div>
        )}

        {/* Main Card */}
        <div className="glass-panel bg-white/95 p-5 sm:p-8 rounded-2xl border border-[#E2E8F0] shadow-xs space-y-5">
          {errorMessage && (
            <div
              role="alert"
              className="p-3 bg-[#DC2626]/5 text-[#DC2626] border border-[#DC2626]/20 rounded-xl text-xs leading-relaxed"
            >
              {errorMessage}
            </div>
          )}

          {showPasswordLogin ? (
            /* Staff / Admin Password Login (Preserved) */
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[#173B68] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#2563EB]" />
                  Staff / Admin Password Login
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordLogin(false);
                    setErrorMessage('');
                  }}
                  className="text-xs text-[#2563EB] hover:text-[#173B68] hover:underline font-semibold cursor-pointer"
                >
                  Use Email OTP
                </button>
              </div>

              {/* Quick Credential Fill for Dev/Testing */}
              <div className="bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl p-3 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-[#173B68]">
                  <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
                  Quick Credential Fill:
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStaffEmail('admin@lekhanistationery.in');
                      setStaffPassword('AdminStationery@2026');
                      setErrorMessage('');
                    }}
                    className="flex-1 bg-[#173B68] hover:bg-[#102A4C] text-white font-semibold py-1.5 px-2 rounded-lg text-xs transition-colors cursor-pointer"
                  >
                    Fill Store Admin
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStaffEmail('cashier@lekhanistationery.in');
                      setStaffPassword('CashierStationery@2026');
                      setErrorMessage('');
                    }}
                    className="flex-1 bg-white hover:bg-[#DBEAFE]/50 text-[#173B68] font-semibold py-1.5 px-2 rounded-lg border border-[#DBEAFE] text-xs transition-colors cursor-pointer"
                  >
                    Fill Head Cashier
                  </button>
                </div>
              </div>

              <form onSubmit={handleStaffPasswordLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="staff-email"
                    className="text-xs font-semibold text-[#172033] block mb-1"
                  >
                    Staff Email Address
                  </label>
                  <div className="relative">
                    <input
                      id="staff-email"
                      type="email"
                      required
                      placeholder="admin@lekhanistationery.in"
                      value={staffEmail}
                      onChange={(e) => setStaffEmail(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033]"
                    />
                    <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="staff-password"
                    className="text-xs font-semibold text-[#172033] block mb-1"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="staff-password"
                      type={showStaffPassword ? 'text' : 'password'}
                      required
                      placeholder="Enter staff password"
                      value={staffPassword}
                      onChange={(e) => setStaffPassword(e.target.value)}
                      className="w-full pl-9 pr-10 py-2 text-sm bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] font-mono text-[#172033]"
                    />
                    <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5 pointer-events-none" />
                    <button
                      type="button"
                      onClick={() => setShowStaffPassword(!showStaffPassword)}
                      className="absolute right-3 top-2.5 text-[#64748B] hover:text-[#173B68] cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showStaffPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isSubmitting}
                  className="w-full"
                  rightIcon={
                    isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ArrowRight className="w-4 h-4" />
                    )
                  }
                >
                  {isSubmitting ? 'Signing In...' : 'Sign In with Password'}
                </Button>
              </form>
            </div>
          ) : step === 'email' ? (
            /* SCREEN 1: Email Address Entry */
            <form onSubmit={handleRequestOtp} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="otp-email-input"
                  className="text-xs font-semibold text-[#172033] block mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <input
                    id="otp-email-input"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 text-sm bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033] placeholder-[#64748B]/70"
                  />
                  <Mail className="w-4 h-4 text-[#173B68] absolute left-3.5 top-3 pointer-events-none" />
                </div>
                <p className="text-[11px] text-[#64748B] mt-1.5">
                  We will email you a one-time 6-digit verification code. Valid for 5 minutes.
                </p>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isSubmitting}
                className="w-full"
                rightIcon={
                  isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )
                }
              >
                {isSubmitting ? 'Sending Verification Code...' : 'Continue'}
              </Button>
            </form>
          ) : step === 'verify' ? (
            /* SCREEN 2: 6-Digit Email OTP Verification */
            <form onSubmit={handleVerifyOtp} className="space-y-4" noValidate>
              <div className="bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="text-[#64748B] block text-[11px]">Verification code sent to</span>
                  <strong className="text-[#173B68] font-semibold truncate block">
                    {email}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep('email');
                    setOtp('');
                    setErrorMessage('');
                  }}
                  className="inline-flex items-center gap-1 text-[#2563EB] hover:text-[#173B68] hover:underline font-semibold shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change email</span>
                </button>
              </div>

              <div>
                <label
                  htmlFor="otp-code-input"
                  className="text-xs font-semibold text-[#172033] block mb-1.5"
                >
                  6-Digit Email Verification Code
                </label>
                <div className="relative">
                  <input
                    id="otp-code-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    placeholder="000000"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full pl-10 pr-4 py-2.5 text-center tracking-[0.45em] text-lg font-mono font-bold bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033]"
                  />
                  <KeyRound className="w-4 h-4 text-[#173B68] absolute left-3.5 top-3.5 pointer-events-none" />
                </div>
                <p className="text-[11px] text-[#64748B] mt-1.5">
                  Code expires in 5 minutes (maximum 5 attempts).
                </p>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isSubmitting || otp.length !== 6}
                className="w-full"
                rightIcon={
                  isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )
                }
              >
                {isSubmitting ? 'Verifying Code...' : 'Verify'}
              </Button>

              <div className="flex items-center justify-between pt-2 border-t border-[#E2E8F0] text-xs">
                <span className="text-[#64748B]">Didn&apos;t receive the email?</span>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={cooldownSeconds > 0 || isSubmitting}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#2563EB] hover:text-[#173B68] disabled:text-[#64748B]/50 cursor-pointer disabled:cursor-not-allowed"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    {cooldownSeconds > 0
                      ? `Resend in ${cooldownSeconds}s`
                      : 'Resend OTP'}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            /* SCREEN 3: New Customer Registration (Only when required) */
            <form onSubmit={handleCompleteRegistration} className="space-y-4" noValidate>
              <div className="bg-[#15803D]/10 border border-[#15803D]/25 rounded-xl p-3 flex items-center gap-2.5 text-xs text-[#172033]">
                <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                <div className="min-w-0">
                  <span className="font-semibold block">Verified Email Address</span>
                  <span className="truncate block text-[#15803D]">{email}</span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-full-name"
                  className="text-xs font-semibold text-[#172033] block mb-1.5"
                >
                  Full Name <span className="text-[#DC2626]">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-full-name"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder="e.g. Ananya Deshmukh"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-10 pr-3 py-2.5 text-sm bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033]"
                  />
                  <UserCheck className="w-4 h-4 text-[#173B68] absolute left-3.5 top-3 pointer-events-none" />
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-[#172033] block mb-1.5">
                  Primary Stationery Need (Optional)
                </span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { id: 'student', label: 'School / College' },
                    { id: 'artist', label: 'Artist / Designer' },
                    { id: 'business', label: 'Office / Corporate' },
                    { id: 'general', label: 'Personal / General' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setPreferredCategory(
                          opt.id as 'student' | 'artist' | 'business' | 'general'
                        )
                      }
                      className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                        preferredCategory === opt.id
                          ? 'border-[#2563EB] bg-[#EFF6FF] text-[#173B68] font-semibold'
                          : 'border-[#E2E8F0] text-[#64748B] hover:border-[#93C5FD]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-start gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  className="mt-0.5 rounded text-[#2563EB] focus:ring-[#2563EB]"
                />
                <span className="text-xs text-[#64748B]">
                  I agree to the Maa Tarini Stationery customer terms and privacy policy.
                </span>
              </label>

              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={isSubmitting}
                className="w-full"
                rightIcon={
                  isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )
                }
              >
                {isSubmitting ? 'Creating Account...' : 'Create Customer Account'}
              </Button>
            </form>
          )}

          {/* Secondary Staff Password Toggle */}
          {!showPasswordLogin && step === 'email' && (
            <div className="pt-3 border-t border-[#E2E8F0] text-center">
              <button
                type="button"
                onClick={() => {
                  setShowPasswordLogin(true);
                  setErrorMessage('');
                }}
                className="text-xs text-[#64748B] hover:text-[#2563EB] font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Admin / Staff Password Sign In</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
