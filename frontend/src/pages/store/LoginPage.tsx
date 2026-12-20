import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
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
  UserPlus,
  LogIn,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi, ApiError } from '../../api/client';
import { Button } from '../../components/common/Button';
import { BrandLogo } from '../../components/common/BrandLogo';

type AuthTab = 'login' | 'register';
type RegisterStep = 'email' | 'verify' | 'password';
type ForgotStep = 'email' | 'verify' | 'new_password';

interface LoginPageProps {
  heading?: string;
  subtitle?: string;
  defaultMode?: AuthTab;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginPage: React.FC<LoginPageProps> = ({
  heading = 'Customer Account',
  subtitle = 'Sign in or create an account to place orders and track your deliveries.',
  defaultMode = 'login',
}) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '';
  const initialMode =
    searchParams.get('mode') === 'register' ? 'register' : defaultMode;

  const { user, applyAuthenticatedSession } = useAuth();
  const { success, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState<AuthTab>(initialMode);
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  // Login (Email + Password)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Registration (Step 1: Email -> Step 2: OTP -> Step 3: Password)
  const [regStep, setRegStep] = useState<RegisterStep>('email');
  const [regEmail, setRegEmail] = useState('');
  const [regOtp, setRegOtp] = useState('');
  const [registrationToken, setRegistrationToken] = useState('');
  const [fullName, setFullName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regCooldown, setRegCooldown] = useState(0);

  // Forgot Password (Email OTP Recovery)
  const [forgotStep, setForgotStep] = useState<ForgotStep>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotCooldown, setForgotCooldown] = useState(0);

  useEffect(() => {
    if (regCooldown <= 0) return;
    const id = window.setInterval(() => {
      setRegCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [regCooldown]);

  useEffect(() => {
    if (forgotCooldown <= 0) return;
    const id = window.setInterval(() => {
      setForgotCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [forgotCooldown]);

  const navigateAfterAuth = (role: string) => {
    if (redirectPath) {
      navigate(redirectPath, { replace: true });
    } else if (role === 'ADMIN' || role === 'CASHIER') {
      navigate('/admin', { replace: true });
    } else {
      navigate('/account', { replace: true });
    }
  };

  useEffect(() => {
    if (user) {
      if (redirectPath) {
        navigate(redirectPath, { replace: true });
      }
    }
  }, [user, redirectPath, navigate]);

  const switchTab = (tab: AuthTab) => {
    setIsForgotPassword(false);
    setActiveTab(tab);
    setErrorMessage('');
    setInfoMessage('');
  };

  // --- Existing Customer Login (Email + Password) ---
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const normalized = loginEmail.trim().toLowerCase();
    if (!normalized || !EMAIL_REGEX.test(normalized)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!loginPassword) {
      setErrorMessage('Please enter your password.');
      return;
    }

    try {
      setIsSubmitting(true);
      const data = await authApi.login({ email: normalized, password: loginPassword });
      applyAuthenticatedSession(data.user, 'Signed In Successfully');
      navigateAfterAuth(data.user.role);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Invalid email or password. Please try again.';
      setErrorMessage(msg);
      toastError('Sign In Failed', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- New Customer Registration: Step 1 (Enter Email & Send OTP) ---
  const handleRegRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const normalized = regEmail.trim().toLowerCase();
    if (!normalized || !EMAIL_REGEX.test(normalized)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await authApi.requestOtp(normalized, 'register');
      setRegEmail(res.data.email);
      setRegCooldown(res.data.resendCooldownSeconds || 60);
      setRegOtp('');
      setRegStep('verify');
      setInfoMessage(`A 6-digit verification code has been sent to ${res.data.email}.`);
      success('Verification Code Sent', `Check ${res.data.email} for your 6-digit code.`);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'OTP_COOLDOWN') {
        const retryAfter = Number(err.details?.retryAfterSeconds) || 60;
        setRegCooldown(retryAfter);
        setRegStep('verify');
      }
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to send verification code. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- New Customer Registration: Step 2 (Verify Email OTP) ---
  const handleRegVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const cleanOtp = regOtp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMessage('Please enter the 6-digit numeric verification code.');
      return;
    }

    try {
      setIsSubmitting(true);
      const result = await authApi.verifyOtp(regEmail, cleanOtp);
      if (result.status === 'AUTHENTICATED') {
        // Existing account fallback
        applyAuthenticatedSession(result.user, 'Signed In Successfully');
        navigateAfterAuth(result.user.role);
        return;
      }
      setRegistrationToken(result.registrationToken);
      setRegStep('password');
      setInfoMessage('Email verified! Create your password to finish registration.');
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Invalid or expired verification code.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- New Customer Registration: Step 3 (Create Password & Account) ---
  const handleRegComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    if (fullName.trim().length < 2) {
      setErrorMessage('Please enter your full name (minimum 2 characters).');
      return;
    }
    if (regPassword.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    try {
      setIsSubmitting(true);
      const result = await authApi.completeRegistration({
        email: regEmail,
        registrationToken,
        name: fullName.trim(),
        password: regPassword,
      });
      applyAuthenticatedSession(result.user, 'Account Created');
      navigateAfterAuth(result.user.role);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to complete registration. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Forgot Password via Email OTP ---
  const handleForgotRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const normalized = forgotEmail.trim().toLowerCase();
    if (!normalized || !EMAIL_REGEX.test(normalized)) {
      setErrorMessage('Please enter your registered email address.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await authApi.customerForgotPasswordRequestOtp(normalized);
      setForgotEmail(res.data.email);
      setForgotCooldown(res.data.resendCooldownSeconds || 60);
      setForgotOtp('');
      setForgotStep('verify');
      setInfoMessage(res.message);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'OTP_COOLDOWN') {
        const retryAfter = Number(err.details?.retryAfterSeconds) || 60;
        setForgotCooldown(retryAfter);
        setForgotStep('verify');
      }
      const msg = err instanceof ApiError ? err.message : 'Unable to send reset code.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const cleanOtp = forgotOtp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMessage('Please enter the 6-digit numeric verification code.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await authApi.customerForgotPasswordVerifyOtp(forgotEmail, cleanOtp);
      setResetToken(res.resetToken);
      setForgotStep('new_password');
      setInfoMessage('Email verified. Enter your new password below.');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Invalid or expired verification code.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await authApi.customerResetPassword({
        email: forgotEmail,
        resetToken,
        newPassword,
      });
      success('Password Updated', res.message);
      setIsForgotPassword(false);
      setActiveTab('login');
      setLoginEmail(forgotEmail);
      setLoginPassword('');
      setInfoMessage('Password reset successfully. Sign in with your new password.');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Unable to reset password. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const regStepIndex = regStep === 'email' ? 1 : regStep === 'verify' ? 2 : 3;

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-10 bg-gradient-to-br from-[#F8FAFC] via-[#EFF4FB] to-[#E2E8F0]">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-[#DCE5F0] overflow-hidden">
        {/* Navy & Gold Header */}
        <div className="bg-[#082B59] px-6 py-6 text-center border-b-4 border-[#F4B942]">
          <BrandLogo
            heightClassName="h-14"
            tone="dark"
            className="mx-auto mb-3"
            alt="Maa Tarini Stationery & Book House"
          />
          <h1 className="font-serif text-xl font-bold text-white tracking-tight">
            {isForgotPassword
              ? 'Reset Your Password'
              : activeTab === 'register'
                ? 'Create Customer Account'
                : heading}
          </h1>
          <p className="text-xs text-[#CBD5E1] mt-1">
            {isForgotPassword
              ? 'Verify your registered email with a 6-digit OTP to set a new password.'
              : subtitle}
          </p>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          {/* Login / Create Account Tabs */}
          {!isForgotPassword && (
            <div
              className="grid grid-cols-2 gap-2 p-1 bg-[#F1F5F9] rounded-xl border border-[#E2E8F0]"
              role="tablist"
              aria-label="Customer authentication mode"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'login'}
                onClick={() => switchTab('login')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'login'
                    ? 'bg-[#082B59] text-white shadow-sm'
                    : 'text-[#475569] hover:text-[#082B59] hover:bg-white/70'
                }`}
              >
                <LogIn className="w-4 h-4 text-[#F4B942]" />
                <span>Login</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'register'}
                onClick={() => switchTab('register')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'register'
                    ? 'bg-[#082B59] text-white shadow-sm'
                    : 'text-[#475569] hover:text-[#082B59] hover:bg-white/70'
                }`}
              >
                <UserPlus className="w-4 h-4 text-[#F4B942]" />
                <span>Create Account</span>
              </button>
            </div>
          )}

          {/* Alerts */}
          {errorMessage && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium space-y-1.5"
            >
              <p>{errorMessage}</p>
              {activeTab === 'register' &&
                errorMessage.toLowerCase().includes('already exists') && (
                  <button
                    type="button"
                    onClick={() => {
                      setLoginEmail(regEmail);
                      switchTab('login');
                    }}
                    className="text-[#082B59] font-bold underline cursor-pointer"
                  >
                    Sign in with this email instead &rarr;
                  </button>
                )}
            </div>
          )}

          {infoMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {/* EXISTING CUSTOMER LOGIN */}
          {!isForgotPassword && activeTab === 'login' && (
            <form onSubmit={handlePasswordLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="customer-login-email"
                  className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                >
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="customer-login-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#082B59]/20 focus:border-[#082B59]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="customer-login-password"
                    className="block text-xs font-semibold text-[#1E293B]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsForgotPassword(true);
                      setForgotStep('email');
                      setForgotEmail(loginEmail);
                      setErrorMessage('');
                      setInfoMessage('');
                    }}
                    className="text-xs font-semibold text-[#0D4380] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="customer-login-password"
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#082B59]/20 focus:border-[#082B59]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#082B59] cursor-pointer"
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                  >
                    {showLoginPassword ? (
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
                size="lg"
                className="w-full bg-[#082B59] hover:bg-[#0D4380] text-white"
                disabled={isSubmitting}
                rightIcon={
                  isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )
                }
              >
                {isSubmitting ? 'Signing In...' : 'Login to Continue'}
              </Button>
            </form>
          )}

          {/* NEW CUSTOMER REGISTRATION (3 STEPS) */}
          {!isForgotPassword && activeTab === 'register' && (
            <div className="space-y-4">
              {/* 3-Step Indicator */}
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748B] bg-[#F8FAFC] px-3 py-2 rounded-lg border border-[#E2E8F0]">
                <span className={regStepIndex >= 1 ? 'text-[#082B59]' : ''}>
                  1. Email
                </span>
                <span>&rarr;</span>
                <span className={regStepIndex >= 2 ? 'text-[#082B59]' : ''}>
                  2. Verify OTP
                </span>
                <span>&rarr;</span>
                <span className={regStepIndex >= 3 ? 'text-[#082B59]' : ''}>
                  3. Password
                </span>
              </div>

              {regStep === 'email' && (
                <form onSubmit={handleRegRequestOtp} className="space-y-4">
                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="reg-email"
                        type="email"
                        autoComplete="email"
                        required
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#082B59]/20 focus:border-[#082B59]"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full bg-[#082B59] hover:bg-[#0D4380] text-white"
                    disabled={isSubmitting}
                    rightIcon={
                      isSubmitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ArrowRight className="w-4 h-4" />
                      )
                    }
                  >
                    {isSubmitting ? 'Sending Code...' : 'Send Verification OTP'}
                  </Button>
                </form>
              )}

              {regStep === 'verify' && (
                <form onSubmit={handleRegVerifyOtp} className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-[#475569] bg-[#F8FAFC] px-3 py-2 rounded-lg border border-[#E2E8F0]">
                    <span className="truncate">
                      Code sent to <strong>{regEmail}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRegStep('email');
                        setErrorMessage('');
                        setInfoMessage('');
                      }}
                      className="text-[#0D4380] font-semibold hover:underline shrink-0 ml-2 cursor-pointer"
                    >
                      Change
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-otp"
                      className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                    >
                      6-Digit Email OTP
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="reg-otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={regOtp}
                        onChange={(e) => setRegOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="000000"
                        className="w-full pl-10 pr-3.5 py-2.5 text-center text-base font-mono tracking-[0.4em] bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#082B59]/20 focus:border-[#082B59]"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full bg-[#082B59] hover:bg-[#0D4380] text-white"
                    disabled={isSubmitting}
                    rightIcon={
                      isSubmitting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-4 h-4" />
                      )
                    }
                  >
                    {isSubmitting ? 'Verifying...' : 'Verify Email OTP'}
                  </Button>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-[#64748B]">Code expires in 5 minutes</span>
                    <button
                      type="button"
                      disabled={regCooldown > 0 || isSubmitting}
                      onClick={() => handleRegRequestOtp()}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#0D4380] disabled:text-slate-400 hover:underline cursor-pointer disabled:cursor-not-allowed"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>
                        {regCooldown > 0
                          ? `Resend in ${regCooldown}s`
                          : 'Resend OTP'}
                      </span>
                    </button>
                  </div>
                </form>
              )}

              {regStep === 'password' && (
                <form onSubmit={handleRegComplete} className="space-y-4">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <UserCheck className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="reg-name"
                        type="text"
                        autoComplete="name"
                        required
                        minLength={2}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#082B59]/20 focus:border-[#082B59]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-password"
                      className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                    >
                      Create Password (min 8 characters)
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="reg-password"
                        type={showRegPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#082B59]/20 focus:border-[#082B59]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#082B59] cursor-pointer"
                        aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                      >
                        {showRegPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-confirm-password"
                      className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                    >
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="reg-confirm-password"
                        type={showRegPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={regConfirmPassword}
                        onChange={(e) => setRegConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#082B59]/20 focus:border-[#082B59]"
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full bg-[#082B59] hover:bg-[#0D4380] text-white"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Creating Account...' : 'Create Account & Continue'}
                  </Button>
                </form>
              )}
            </div>
          )}

          {/* FORGOT PASSWORD VIA EMAIL OTP */}
          {isForgotPassword && (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => switchTab('login')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#082B59] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Login</span>
              </button>

              {forgotStep === 'email' && (
                <form onSubmit={handleForgotRequestOtp} className="space-y-4">
                  <div>
                    <label
                      htmlFor="forgot-email"
                      className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                    >
                      Registered Email Address
                    </label>
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#082B59]/20 focus:border-[#082B59]"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full bg-[#082B59] hover:bg-[#0D4380] text-white"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Sending Code...' : 'Send Password Reset OTP'}
                  </Button>
                </form>
              )}

              {forgotStep === 'verify' && (
                <form onSubmit={handleForgotVerifyOtp} className="space-y-4">
                  <div className="text-xs text-[#475569] bg-[#F8FAFC] px-3 py-2 rounded-lg border border-[#E2E8F0]">
                    Enter the 6-digit code sent to <strong>{forgotEmail}</strong>
                  </div>
                  <div>
                    <label
                      htmlFor="forgot-otp"
                      className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                    >
                      6-Digit OTP
                    </label>
                    <input
                      id="forgot-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={forgotOtp}
                      onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      className="w-full px-3.5 py-2.5 text-center text-base font-mono tracking-[0.4em] bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#082B59]/20 focus:border-[#082B59]"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full bg-[#082B59] hover:bg-[#0D4380] text-white"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Verifying...' : 'Verify OTP'}
                  </Button>
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-[#64748B]">Code expires in 5 minutes</span>
                    <button
                      type="button"
                      disabled={forgotCooldown > 0 || isSubmitting}
                      onClick={() => handleForgotRequestOtp()}
                      className="inline-flex items-center gap-1.5 font-semibold text-[#0D4380] disabled:text-slate-400 hover:underline cursor-pointer disabled:cursor-not-allowed"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>
                        {forgotCooldown > 0
                          ? `Resend in ${forgotCooldown}s`
                          : 'Resend OTP'}
                      </span>
                    </button>
                  </div>
                </form>
              )}

              {forgotStep === 'new_password' && (
                <form onSubmit={handleForgotResetPassword} className="space-y-4">
                  <div>
                    <label
                      htmlFor="forgot-new-password"
                      className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                    >
                      New Password (min 8 characters)
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="forgot-new-password"
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password"
                        className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#082B59]/20 focus:border-[#082B59]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#082B59] cursor-pointer"
                        aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="forgot-confirm-password"
                      className="block text-xs font-semibold text-[#1E293B] mb-1.5"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="forgot-confirm-password"
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={8}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#082B59]/20 focus:border-[#082B59]"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full bg-[#082B59] hover:bg-[#0D4380] text-white"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Resetting Password...' : 'Reset Password'}
                  </Button>
                </form>
              )}
            </div>
          )}

          {/* Footer */}
          <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-center text-xs text-[#64748B]">
            <Link to="/" className="hover:text-[#082B59] font-medium hover:underline">
              &larr; Continue Browsing Store
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
