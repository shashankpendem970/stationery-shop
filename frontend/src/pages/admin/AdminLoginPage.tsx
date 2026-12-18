import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Lock,
  Smartphone,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  KeyRound,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi, ApiError } from '../../api/client';
import { BrandLogo } from '../../components/common/BrandLogo';
import { Button } from '../../components/common/Button';
import { useNoIndex } from '../../hooks/useNoIndex';

type AuthTab = 'password' | 'otp';
type OtpSubStep = 'phone' | 'verify';
type ResetStep = 'phone' | 'verify' | 'new_password';

export const AdminLoginPage: React.FC = () => {
  useNoIndex();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get('redirect') || '';
  const redirectPath =
    !rawRedirect || rawRedirect === '/admin' ? '/admin/dashboard' : rawRedirect;
  const { user, isStaff, applyAuthenticatedSession } = useAuth();
  const { success, error: toastError } = useToast();

  // Mode state: primary dual-auth tabs vs forgot-password recovery
  const [activeTab, setActiveTab] = useState<AuthTab>('password');
  const [isForgotPassword, setIsForgotPassword] = useState(false);

  // Shared UI feedback
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  // Method 1: Password Login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Method 2: Mobile OTP Login
  const [otpStep, setOtpStep] = useState<OtpSubStep>('phone');
  const [mobilePhone, setMobilePhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpCooldown, setOtpCooldown] = useState(0);

  // Password Reset via Mobile OTP
  const [resetStep, setResetStep] = useState<ResetStep>('phone');
  const [resetPhone, setResetPhone] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetCooldown, setResetCooldown] = useState(0);

  // Redirect if already authenticated as staff
  useEffect(() => {
    if (user && isStaff) {
      navigate(redirectPath, { replace: true });
    }
  }, [user, isStaff, navigate, redirectPath]);

  // Cooldown timers
  useEffect(() => {
    if (otpCooldown <= 0) return;
    const id = window.setInterval(() => {
      setOtpCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [otpCooldown]);

  useEffect(() => {
    if (resetCooldown <= 0) return;
    const id = window.setInterval(() => {
      setResetCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resetCooldown]);

  const switchTab = (tab: AuthTab) => {
    setIsForgotPassword(false);
    setActiveTab(tab);
    setErrorMessage('');
    setInfoMessage('');
  };

  const openForgotPassword = () => {
    setIsForgotPassword(true);
    setResetStep('phone');
    setResetOtp('');
    setResetToken('');
    setNewPassword('');
    setConfirmPassword('');
    setErrorMessage('');
    setInfoMessage('');
  };

  // --- Method 1: Password Login ---
  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMessage('Please enter your administrator email and password.');
      return;
    }

    try {
      setIsSubmitting(true);
      const data = await authApi.login({ email: cleanEmail, password });
      if (data.user.role !== 'ADMIN' && data.user.role !== 'CASHIER') {
        await authApi.logout();
        setErrorMessage('This account does not have Administrator or Staff privileges.');
        return;
      }
      applyAuthenticatedSession(data.user, 'Admin Signed In');
      navigate(redirectPath, { replace: true });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Invalid credentials. Please check your email and password.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Method 2: Mobile OTP Login ---
  const handleRequestLoginOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const cleaned = mobilePhone.trim();
    if (cleaned.length < 10) {
      setErrorMessage('Please enter a valid 10-digit registered mobile number.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await authApi.adminRequestOtp(cleaned);
      setMobilePhone(res.data.phone);
      setOtpCooldown(res.data.resendCooldownSeconds || 60);
      setOtpCode('');
      setOtpStep('verify');
      setInfoMessage(res.message);
      success('OTP Requested', 'If registered, a 6-digit OTP has been sent to your mobile.');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'OTP_COOLDOWN') {
        const retryAfter = Number(err.details?.retryAfterSeconds) || 60;
        setOtpCooldown(retryAfter);
        setOtpStep('verify');
      }
      const msg =
        err instanceof ApiError ? err.message : 'Unable to send OTP right now.';
      setErrorMessage(msg);
      toastError('OTP Request Failed', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyLoginOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const cleanOtp = otpCode.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMessage('Please enter the 6-digit numeric OTP.');
      return;
    }

    try {
      setIsSubmitting(true);
      const result = await authApi.adminVerifyOtp(mobilePhone, cleanOtp);
      applyAuthenticatedSession(result.user, 'Admin Signed In');
      navigate(redirectPath, { replace: true });
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Invalid or expired OTP. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // --- Password Recovery via Mobile OTP ---
  const handleRequestResetOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const cleaned = resetPhone.trim();
    if (cleaned.length < 10) {
      setErrorMessage('Please enter your registered administrator mobile number.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await authApi.adminForgotPasswordRequestOtp(cleaned);
      setResetPhone(res.data.phone);
      setResetCooldown(res.data.resendCooldownSeconds || 60);
      setResetOtp('');
      setResetStep('verify');
      setInfoMessage(res.message);
      success('Reset OTP Requested', 'Check your registered mobile for the 6-digit code.');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'OTP_COOLDOWN') {
        const retryAfter = Number(err.details?.retryAfterSeconds) || 60;
        setResetCooldown(retryAfter);
        setResetStep('verify');
      }
      const msg = err instanceof ApiError ? err.message : 'Unable to send reset OTP.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const cleanOtp = resetOtp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMessage('Please enter the 6-digit numeric OTP.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await authApi.adminForgotPasswordVerifyOtp(resetPhone, cleanOtp);
      setResetToken(res.resetToken);
      setResetStep('new_password');
      setInfoMessage('OTP verified. Set your new administrator password below.');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Invalid or expired OTP. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    if (newPassword.length < 8) {
      setErrorMessage('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await authApi.adminResetPassword({
        phone: resetPhone,
        resetToken,
        newPassword,
      });
      success('Password Reset', res.message);
      setIsForgotPassword(false);
      setActiveTab('password');
      setPassword('');
      setInfoMessage('Password updated successfully. Sign in with your new password.');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Unable to reset password. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#061A33] via-[#0A2540] to-[#123761] flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden">
          {/* Navy & Gold Header */}
          <div className="bg-[#0A2540] px-6 py-6 text-center border-b-4 border-[#D4AF37]">
            <BrandLogo
              heightClassName="h-14"
              tone="dark"
              className="mx-auto mb-3"
              alt="Maa Tarini Stationery & Book House"
            />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#D4AF37]/40 text-[#FCD34D] text-[11px] font-semibold tracking-wide uppercase mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Store Management ERP</span>
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              {isForgotPassword ? 'Administrator Password Recovery' : 'Admin Dashboard Sign In'}
            </h1>
            <p className="text-xs text-slate-300 mt-1">
              {isForgotPassword
                ? 'Verify your registered mobile number via OTP to reset your password.'
                : 'Choose Password Login or Mobile OTP Login to access the store console.'}
            </p>
          </div>

          <div className="p-6 sm:p-7 space-y-5">
            {/* Dual-Auth Method Switcher */}
            {!isForgotPassword && (
              <div
                className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200"
                role="tablist"
                aria-label="Admin authentication method"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'password'}
                  onClick={() => switchTab('password')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    activeTab === 'password'
                      ? 'bg-[#0A2540] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <Lock className="w-4 h-4 text-[#D4AF37]" />
                  <span>Login with Password</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'otp'}
                  onClick={() => switchTab('otp')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    activeTab === 'otp'
                      ? 'bg-[#0A2540] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <Smartphone className="w-4 h-4 text-[#D4AF37]" />
                  <span>Login with OTP</span>
                </button>
              </div>
            )}

            {/* Error / Info Alerts */}
            {errorMessage && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium"
              >
                {errorMessage}
              </div>
            )}

            {infoMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{infoMessage}</span>
              </div>
            )}

            {/* METHOD 1: PASSWORD LOGIN */}
            {!isForgotPassword && activeTab === 'password' && (
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Administrator Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@lekhanistationery.in"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A2540]/20 focus:border-[#0A2540]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="admin-password"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={openForgotPassword}
                      className="text-xs font-semibold text-[#0A2540] hover:text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A2540]/20 focus:border-[#0A2540]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full bg-[#0A2540] hover:bg-[#123761] text-white"
                  disabled={isSubmitting}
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
            )}

            {/* METHOD 2: MOBILE OTP LOGIN */}
            {!isForgotPassword && activeTab === 'otp' && (
              <>
                {otpStep === 'phone' ? (
                  <form onSubmit={handleRequestLoginOtp} className="space-y-4">
                    <div>
                      <label
                        htmlFor="admin-mobile"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Registered Mobile Number
                      </label>
                      <div className="relative">
                        <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="admin-mobile"
                          type="tel"
                          autoComplete="tel"
                          required
                          value={mobilePhone}
                          onChange={(e) => setMobilePhone(e.target.value)}
                          placeholder="+91 97036 94390"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A2540]/20 focus:border-[#0A2540]"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1.5">
                        A 6-digit one-time password will be sent to your registered admin mobile number.
                      </p>
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      className="w-full bg-[#0A2540] hover:bg-[#123761] text-white"
                      disabled={isSubmitting}
                      rightIcon={
                        isSubmitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <ArrowRight className="w-4 h-4" />
                        )
                      }
                    >
                      {isSubmitting ? 'Sending OTP...' : 'Send 6-Digit OTP'}
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyLoginOtp} className="space-y-4">
                    <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
                      <span>
                        OTP sent to <strong className="text-slate-900">{mobilePhone}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOtpStep('phone');
                          setErrorMessage('');
                          setInfoMessage('');
                        }}
                        className="text-[#0A2540] font-semibold hover:underline cursor-pointer"
                      >
                        Change
                      </button>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-otp"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Enter 6-Digit OTP
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="admin-otp"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          required
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                          placeholder="000000"
                          className="w-full pl-10 pr-3.5 py-2.5 text-center text-base font-mono tracking-[0.4em] bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A2540]/20 focus:border-[#0A2540]"
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      className="w-full bg-[#0A2540] hover:bg-[#123761] text-white"
                      disabled={isSubmitting}
                      rightIcon={
                        isSubmitting ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <ShieldCheck className="w-4 h-4" />
                        )
                      }
                    >
                      {isSubmitting ? 'Verifying OTP...' : 'Verify & Sign In'}
                    </Button>

                    <div className="flex items-center justify-center pt-1">
                      <button
                        type="button"
                        disabled={otpCooldown > 0 || isSubmitting}
                        onClick={() => handleRequestLoginOtp()}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A2540] disabled:text-slate-400 hover:underline cursor-pointer disabled:cursor-not-allowed"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>
                          {otpCooldown > 0
                            ? `Resend OTP in ${otpCooldown}s`
                            : 'Resend OTP'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}

            {/* FORGOT PASSWORD: OTP-BASED PASSWORD RESET */}
            {isForgotPassword && (
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => switchTab('password')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0A2540] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </button>

                {resetStep === 'phone' && (
                  <form onSubmit={handleRequestResetOtp} className="space-y-4">
                    <div>
                      <label
                        htmlFor="reset-phone"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Registered Administrator Mobile Number
                      </label>
                      <div className="relative">
                        <Smartphone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="reset-phone"
                          type="tel"
                          required
                          value={resetPhone}
                          onChange={(e) => setResetPhone(e.target.value)}
                          placeholder="+91 97036 94390"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A2540]/20 focus:border-[#0A2540]"
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      className="w-full bg-[#0A2540] hover:bg-[#123761] text-white"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Sending Reset OTP...' : 'Send Password Reset OTP'}
                    </Button>
                  </form>
                )}

                {resetStep === 'verify' && (
                  <form onSubmit={handleVerifyResetOtp} className="space-y-4">
                    <div className="text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
                      Enter the 6-digit reset code sent to <strong>{resetPhone}</strong>
                    </div>

                    <div>
                      <label
                        htmlFor="reset-otp"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        6-Digit Verification OTP
                      </label>
                      <input
                        id="reset-otp"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={resetOtp}
                        onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="000000"
                        className="w-full px-3.5 py-2.5 text-center text-base font-mono tracking-[0.4em] bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A2540]/20 focus:border-[#0A2540]"
                      />
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      className="w-full bg-[#0A2540] hover:bg-[#123761] text-white"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Verifying...' : 'Verify OTP'}
                    </Button>

                    <div className="flex items-center justify-center">
                      <button
                        type="button"
                        disabled={resetCooldown > 0 || isSubmitting}
                        onClick={() => handleRequestResetOtp()}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A2540] disabled:text-slate-400 hover:underline cursor-pointer disabled:cursor-not-allowed"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>
                          {resetCooldown > 0
                            ? `Resend OTP in ${resetCooldown}s`
                            : 'Resend Reset OTP'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}

                {resetStep === 'new_password' && (
                  <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                    <div>
                      <label
                        htmlFor="new-password"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        New Password (min 8 characters)
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="new-password"
                          type={showNewPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Enter new password"
                          className="w-full pl-10 pr-10 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A2540]/20 focus:border-[#0A2540]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword((prev) => !prev)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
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
                        htmlFor="confirm-password"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          id="confirm-password"
                          type={showNewPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter new password"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0A2540]/20 focus:border-[#0A2540]"
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      variant="primary"
                      size="lg"
                      className="w-full bg-[#0A2540] hover:bg-[#123761] text-white"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Updating Password...' : 'Reset Password'}
                    </Button>
                  </form>
                )}
              </div>
            )}

            {/* Footer Link */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <Link to="/" className="hover:text-[#0A2540] font-medium hover:underline">
                &larr; Return to Customer Store
              </Link>
              <span className="text-[11px] text-slate-400">Protected ERP Access</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
