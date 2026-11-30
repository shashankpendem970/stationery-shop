import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common/Button';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { mockRegister } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [userCategory, setUserCategory] = useState<'student' | 'artist' | 'business' | 'general'>('student');
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!name || !email || !phone || !password) {
      setErrorMessage('Please fill in all required fields.');
      return;
    }

    if (!termsAccepted) {
      setErrorMessage('Please accept the customer store terms.');
      return;
    }

    mockRegister(name, email, phone);
    navigate('/');
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6">
      <div className="max-w-lg w-full space-y-6">
        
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
              Create Customer Account
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Join Maa Tarini for student discounts, quick reorders, and tax invoices.
            </p>
          </div>
        </div>

        {/* Registration Box */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs space-y-5">
          
          {errorMessage && (
            <div className="p-3 bg-rose-50 text-rose-700 border border-rose-200 rounded-lg text-xs">
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-4">
            
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Ananya Deshmukh"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="ananya@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Mobile Number (India +91) *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                />
              </div>
            </div>

            {/* Account Category */}
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                Primary Stationery Requirement
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { id: 'student', label: 'School / College Student' },
                  { id: 'artist', label: 'Artist / Designer' },
                  { id: 'business', label: 'Office / Corporate' },
                  { id: 'general', label: 'Personal / General' },
                ].map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setUserCategory(type.id as any)}
                    className={`p-2.5 rounded-lg border text-left transition-all ${
                      userCategory === type.id
                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-700 font-semibold'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1">
                Password *
              </label>
              <input
                type="password"
                required
                placeholder="Choose a secure password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
              />
            </div>

            {/* Terms checkbox */}
            <label className="flex items-start gap-2 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-xs text-slate-600">
                I agree to the Maa Tarini customer terms and privacy policies.
              </span>
            </label>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="w-full"
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Complete Registration
            </Button>
          </form>

          <div className="pt-3 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500">
              Already have an account?{' '}
              <Link to="/login" className="text-indigo-600 hover:underline font-semibold">
                Sign in instead
              </Link>
            </p>
          </div>

        </div>

      </div>
    </div>
  );
};
