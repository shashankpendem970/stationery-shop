import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  ShoppingBag,
  PackageCheck,
  LogOut,
  LogIn,
  UserPlus,
  Briefcase,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { Button } from '../../components/common/Button';

export const AccountPage: React.FC = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="glass-panel bg-white/95 rounded-2xl border border-[#E2E8F0] shadow-xs p-6 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] text-[#173B68] border border-[#DBEAFE] flex items-center justify-center mx-auto">
            <User className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-serif font-bold text-[#173B68]">
              My Account
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] max-w-md mx-auto">
              Sign in to manage your Maa Tarini Stationery profile, view your recent orders, or access store tools.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button
              variant="primary"
              size="md"
              leftIcon={<LogIn className="w-4 h-4" />}
              onClick={() => navigate('/login?redirect=/account')}
            >
              Sign In
            </Button>
            <Button
              variant="outline"
              size="md"
              leftIcon={<UserPlus className="w-4 h-4" />}
              onClick={() => navigate('/register')}
            >
              Create Account
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <span className="text-xs font-semibold text-[#2563EB] uppercase tracking-wider">
          Customer Profile
        </span>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#173B68] mt-1">
          My Account
        </h1>
      </div>

      {/* Profile Summary Card */}
      <div className="glass-panel bg-white/95 rounded-2xl border border-[#E2E8F0] shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-[#EFF6FF] text-[#173B68] border border-[#DBEAFE] font-bold text-xl flex items-center justify-center shrink-0">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 space-y-1">
            <h2 className="text-lg font-bold text-[#172033] truncate">{user.name}</h2>
            <p className="text-xs sm:text-sm text-[#64748B] flex items-center gap-1.5 truncate">
              <Mail className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
              <span className="truncate">{user.email}</span>
            </p>
            {user.phone && (
              <p className="text-xs text-[#64748B] flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                <span>{user.phone}</span>
              </p>
            )}
            <span className="inline-block text-[10px] font-mono uppercase bg-[#EFF6FF] text-[#173B68] border border-[#DBEAFE] px-2 py-0.5 rounded">
              Role: {user.role}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isAdmin && (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<ShieldCheck className="w-4 h-4" />}
              onClick={() => navigate('/admin')}
            >
              Admin Console
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            leftIcon={<LogOut className="w-4 h-4" />}
            onClick={() => {
              logout();
              navigate('/');
            }}
          >
            Sign Out
          </Button>
        </div>
      </div>

      {/* Quick Account Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/orders"
          className="bg-white rounded-xl border border-[#E2E8F0] p-5 hover:border-[#2563EB] hover:bg-[#EFF6FF]/40 hover:shadow-xs transition-all space-y-2"
        >
          <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#173B68] border border-[#DBEAFE] flex items-center justify-center">
            <PackageCheck className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-[#172033]">My Orders</h3>
          <p className="text-xs text-[#64748B]">
            Track your recent stationery orders and receipts.
          </p>
        </Link>

        <Link
          to="/cart"
          className="bg-white rounded-xl border border-[#E2E8F0] p-5 hover:border-[#2563EB] hover:bg-[#EFF6FF]/40 hover:shadow-xs transition-all space-y-2"
        >
          <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] border border-[#DBEAFE] flex items-center justify-center">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-[#172033]">
            Shopping Cart {cartCount > 0 ? `(${cartCount})` : ''}
          </h3>
          <p className="text-xs text-[#64748B]">
            Review items saved in your cart and proceed to checkout.
          </p>
        </Link>

        <Link
          to="/printing-binding"
          className="bg-white rounded-xl border border-[#E2E8F0] p-5 hover:border-[#2563EB] hover:bg-[#EFF6FF]/40 hover:shadow-xs transition-all space-y-2"
        >
          <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#173B68] border border-[#DBEAFE] flex items-center justify-center">
            <Briefcase className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-sm text-[#172033]">Printing &amp; Stamp Services</h3>
          <p className="text-xs text-[#64748B]">
            Request custom printing, stamp fabrication, or thesis binding quotes.
          </p>
        </Link>
      </div>
    </div>
  );
};
