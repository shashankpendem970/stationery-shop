import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { authApi, ApiError } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

type OtpStep = 'email' | 'verify' | 'register';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface InlineOtpAuthCardProps {
  onAuthenticated?: () => void;
}

export const InlineOtpAuthCard: React.FC<InlineOtpAuthCardProps> = ({
  onAuthenticated,
}) => {
  const { applyAuthenticatedSession } = useAuth();
  const { success, error: toastError } = useToast();

  const [step, setStep] = useState<OtpStep>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [registrationToken, setRegistrationToken] = useState('');
  const [fullName, setFullName] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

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

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    const cleanOtp = otp.trim();

    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMessage('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    try {
      setIsSubmitting(true);
      const result = await authApi.verifyOtp(email, cleanOtp);
      if (result.status === 'AUTHENTICATED') {
        applyAuthenticatedSession(result.user, 'Signed In Successfully');
        onAuthenticated?.();
        return;
      }

      setRegistrationToken(result.registrationToken);
      setStep('register');
      success('Email Verified', 'Enter your full name to create your Maa Tarini account.');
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

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      setErrorMessage('Please enter your full name (at least 2 characters).');
      return;
    }

    try {
      setIsSubmitting(true);
      const result = await authApi.completeRegistration({
        email,
        registrationToken,
        name: trimmedName,
        preferredCategory: 'student',
      });
      applyAuthenticatedSession(result.user, 'Account Created');
      onAuthenticated?.();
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

  return (
    <div className="bg-white rounded-2xl border border-[#DFE6F0] p-5 sm:p-6 shadow-xs space-y-4">
      <div className="flex items-start gap-3 pb-3 border-b border-[#DFE6F0]">
        <div className="w-10 h-10 rounded-xl bg-[#082B59] text-[#F4B942] flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
            Sign in with Email OTP to Continue
          </h3>
          <p className="text-xs text-[#5B6E8C] mt-0.5">
            Verify your email to link this printing order to your Maa Tarini account for live tracking.
            Your uploaded documents and print settings are preserved.
          </p>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="p-3 bg-[#DC2626]/5 text-[#DC2626] border border-[#DC2626]/20 rounded-xl text-xs"
        >
          {errorMessage}
        </div>
      )}

      {step === 'email' && (
        <form onSubmit={handleRequestOtp} className="space-y-3.5" noValidate>
          <div>
            <label
              htmlFor="print-otp-email"
              className="text-xs font-semibold text-[#142B4D] block mb-1.5"
            >
              Customer Email Address <span className="text-[#DC2626]">*</span>
            </label>
            <div className="relative">
              <input
                id="print-otp-email"
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 text-sm bg-white border border-[#DFE6F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0D4380] text-[#142B4D]"
              />
              <Mail className="w-4 h-4 text-[#082B59] absolute left-3.5 top-3 pointer-events-none" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#082B59] hover:bg-[#0D4380] disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowRight className="w-4 h-4" />
            )}
            <span>{isSubmitting ? 'Sending Code...' : 'Send 6-Digit Email Code'}</span>
          </button>
        </form>
      )}

      {step === 'verify' && (
        <form onSubmit={handleVerifyOtp} className="space-y-3.5" noValidate>
          <div className="bg-[#F5F7FB] border border-[#DFE6F0] rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <span className="text-[#5B6E8C] block text-[11px]">Code sent to</span>
              <strong className="text-[#082B59] truncate block">{email}</strong>
            </div>
            <button
              type="button"
              onClick={() => {
                setStep('email');
                setOtp('');
                setErrorMessage('');
              }}
              className="inline-flex items-center gap-1 text-[#0D4380] hover:underline font-semibold shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Change</span>
            </button>
          </div>

          <div>
            <label
              htmlFor="print-otp-code"
              className="text-xs font-semibold text-[#142B4D] block mb-1.5"
            >
              6-Digit Verification Code
            </label>
            <div className="relative">
              <input
                id="print-otp-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full pl-10 pr-4 py-2.5 text-center tracking-[0.4em] text-base font-mono font-bold bg-white border border-[#DFE6F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0D4380] text-[#142B4D]"
              />
              <KeyRound className="w-4 h-4 text-[#082B59] absolute left-3.5 top-3 pointer-events-none" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={isSubmitting || otp.length !== 6}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#082B59] hover:bg-[#0D4380] disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>{isSubmitting ? 'Verifying...' : 'Verify & Continue'}</span>
            </button>

            <button
              type="button"
              onClick={handleResendOtp}
              disabled={cooldownSeconds > 0 || isSubmitting}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D4380] hover:text-[#082B59] disabled:text-slate-400 cursor-pointer disabled:cursor-not-allowed"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{cooldownSeconds > 0 ? `Resend in ${cooldownSeconds}s` : 'Resend OTP'}</span>
            </button>
          </div>
        </form>
      )}

      {step === 'register' && (
        <form onSubmit={handleCompleteRegistration} className="space-y-3.5" noValidate>
          <div className="bg-[#15803D]/10 border border-[#15803D]/25 rounded-xl p-3 flex items-center gap-2 text-xs text-[#142B4D]">
            <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
            <span>
              Email verified: <strong className="text-[#15803D]">{email}</strong>
            </span>
          </div>

          <div>
            <label
              htmlFor="print-reg-name"
              className="text-xs font-semibold text-[#142B4D] block mb-1.5"
            >
              Your Full Name <span className="text-[#DC2626]">*</span>
            </label>
            <div className="relative">
              <input
                id="print-reg-name"
                type="text"
                required
                placeholder="e.g. Ananya Deshmukh"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full pl-10 pr-3 py-2.5 text-sm bg-white border border-[#DFE6F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0D4380] text-[#142B4D]"
              />
              <UserCheck className="w-4 h-4 text-[#082B59] absolute left-3.5 top-3 pointer-events-none" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#082B59] hover:bg-[#0D4380] disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowRight className="w-4 h-4" />
            )}
            <span>{isSubmitting ? 'Creating Account...' : 'Create Account & Continue'}</span>
          </button>
        </form>
      )}
    </div>
  );
};
