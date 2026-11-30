import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Sparkles, User, Lock, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/';
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeTab, setActiveTab] = useState<'password' | 'otp'>('password');
  const [otpSent, setOtpSent] = useState(false);
  const [otpInput, setOtpInput] = useState('');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim() || !password) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    try {
      setIsSubmitting(true);
      const ok = await login(email.trim(), password);
      if (ok) {
        if (redirectPath && redirectPath !== '/') {
          navigate(redirectPath);
        } else if (email.includes('admin') || email.includes('manager')) {
          navigate('/admin');
        } else {
          navigate('/');
        }
      }
    } catch {
      setErrorMessage('Unable to connect to the authentication service. Please verify the backend is running.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickFill = (fillEmail: string, fillPass: string) => {
    setEmail(fillEmail);
    setPassword(fillPass);
    setErrorMessage('');
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-amber-200/80 shadow-md mx-auto bg-amber-50">
            <img
              src="/images/maa-tarini-logo.png"
              alt="Maa Tarini Xerox and Stationery"
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <h1 className="text-2xl font-serif font-bold text-slate-900">
              Welcome to Maa Tarini
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Sign in to access your stationery account and management tools.
            </p>
          </div>
        </div>

        {/* Quick Access Card with Real Bootstrapped Credentials */}
        <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl p-3.5 space-y-2 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-indigo-900">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Quick Credential Fill (Phase 2 Database):
          </div>
          <p className="text-indigo-700 text-[11px]">
            Click below to populate credentials for authenticated testing:
          </p>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleQuickFill('admin@lekhanistationery.in', 'AdminStationery@2026')}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-1.5 px-2 rounded-lg shadow-xs text-center text-xs transition-colors"
            >
              Fill Store Admin
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('cashier@lekhanistationery.in', 'CashierStationery@2026')}
              className="flex-1 bg-white hover:bg-slate-50 text-indigo-700 font-semibold py-1.5 px-2 rounded-lg border border-indigo-200 shadow-xs text-center text-xs transition-colors"
            >
              Fill Head Cashier
            </button>
          </div>
        </div>

        {/* Login Form Box */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          
          {/* Mode Switcher */}
          <div className="flex border-b border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('password')}
              className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                activeTab === 'password'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Email &amp; Password
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('otp')}
              className={`flex-1 py-2.5 text-center border-b-2 transition-colors ${
                activeTab === 'otp'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              Mobile OTP (India Prototype)
            </button>
          </div>

          {errorMessage && (
            <div className="p-2.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs">
              {errorMessage}
            </div>
          )}

          {activeTab === 'password' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder="e.g. admin@lekhanistationery.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">Password</label>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Enter account password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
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
                {isSubmitting ? 'Verifying...' : 'Sign In'}
              </Button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-800">
                Notice: Mobile OTP carrier gateway is a prototype feature scheduled for a future phase. Please use Email &amp; Password.
              </div>
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Mobile Number (India +91)
                </label>
                <input
                  type="tel"
                  placeholder="+91 98450 12345"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                />
              </div>

              {otpSent ? (
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    Enter 4-Digit OTP
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    placeholder="1234"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    className="w-full text-center tracking-widest text-lg font-mono py-2 border border-slate-300 rounded-lg"
                  />
                  <Button
                    variant="primary"
                    size="md"
                    className="w-full mt-3"
                    onClick={() => {
                      handleQuickFill('admin@lekhanistationery.in', 'AdminStationery@2026');
                      setActiveTab('password');
                    }}
                  >
                    Switch to Password Mode
                  </Button>
                </div>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  className="w-full"
                  onClick={() => setOtpSent(true)}
                >
                  Simulate OTP SMS
                </Button>
              )}
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500">
              Need customer credentials?{' '}
              <Link to="/register" className="text-indigo-600 hover:underline font-semibold">
                Register an account
              </Link>
            </p>
          </div>

        </div>

      </div>
    </div>
  );
};
