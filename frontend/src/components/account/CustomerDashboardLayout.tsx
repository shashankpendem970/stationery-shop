import React, { useState } from 'react';
import { Outlet, Navigate, Link, useNavigate } from 'react-router-dom';
import { Menu, ShoppingBag, LogOut } from 'lucide-react';
import { CustomerSidebar } from './CustomerSidebar';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { BrandLogo } from '../common/BrandLogo';
import { Button } from '../common/Button';

export const CustomerDashboardLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, isStaff, isLoading, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="w-8 h-8 border-4 border-[#173B68] border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-medium">Loading your account...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login?redirect=/account" replace />;
  }

  if (isStaff) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans lg:pl-64">
      <CustomerSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-3 shrink-0">
          <div className="flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen((prev) => !prev)}
                className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 shrink-0"
                aria-label="Toggle account navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
              <Link to="/" className="lg:hidden shrink-0">
                <BrandLogo heightClassName="h-9" tone="light" alt="Maa Tarini Stationery & Book House" />
              </Link>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-lg font-bold text-[#0B1F3A] leading-tight truncate">
                  My Account
                </h1>
                <p className="text-xs text-slate-500 hidden sm:block truncate">
                  Maa Tarini Stationery &amp; Book House
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <Link
                to="/cart"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#173B68]" />
                <span className="hidden sm:inline">Cart</span>
                {cartCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-[#F4B942] text-[#0B1F3A]">
                    {cartCount}
                  </span>
                )}
              </Link>

              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
                <div className="w-8 h-8 rounded-full bg-[#EFF6FF] text-[#173B68] border border-[#DBEAFE] font-bold flex items-center justify-center text-xs">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <span className="text-xs font-semibold text-slate-800 max-w-[140px] truncate">
                  {user.name}
                </span>
              </div>

              <Button
                variant="outline"
                size="sm"
                leftIcon={<LogOut className="w-3.5 h-3.5" />}
                onClick={async () => {
                  await logout();
                  navigate('/', { replace: true });
                }}
              >
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
