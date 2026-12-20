import React, { useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  User,
  PackageCheck,
  MapPin,
  Settings,
  ArrowLeft,
  LogOut,
  X,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useAuth } from '../../context/AuthContext';

interface CustomerSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CustomerSidebar: React.FC<CustomerSidebarProps> = ({ isOpen, onClose }) => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const navItems = [
    { to: '/account', label: 'My Profile', icon: User, end: true },
    { to: '/account/orders', label: 'My Orders & Tracking', icon: PackageCheck, end: false },
    { to: '/account/addresses', label: 'Saved Addresses', icon: MapPin, end: false },
    { to: '/account/settings', label: 'Account Settings', icon: Settings, end: false },
  ];

  const handleLogout = async () => {
    onClose();
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 lg:hidden backdrop-blur-xs"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-64 max-w-[85vw] bg-[#0B1F3A] text-slate-200 flex flex-col border-r border-[#1E3A63] transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 bg-gradient-to-br from-[#061D40] via-[#0B1F3A] to-[#173B68] border-b border-white/15 flex items-center justify-between gap-2">
          <Link to="/account" onClick={onClose} className="flex items-center gap-3 min-w-0 group">
            <BrandLogo
              heightClassName="h-12"
              tone="dark"
              alt="Maa Tarini Stationery & Book House"
              className="group-hover:scale-[1.03] transition-transform"
            />
            <div className="min-w-0">
              <span className="font-serif text-base font-bold text-white tracking-tight block truncate">
                Maa Tarini
              </span>
              <p className="text-[10px] text-[#F4B942] font-mono uppercase tracking-wider truncate">
                Customer Account
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden text-slate-300 hover:text-white p-1 rounded-md shrink-0"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Customer account navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 pl-4 pr-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#173B68] text-white shadow-xs font-semibold'
                      : 'text-slate-300 hover:bg-[#132E52] hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-1.5 top-2 bottom-2 w-[3px] rounded-full bg-[#F4B942]"
                      />
                    )}
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#F4B942]' : 'text-slate-300'}`} />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#1E3A63] space-y-2">
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-[#132E52] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#F4B942] shrink-0" />
            <span>Return to Storefront</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-200 hover:bg-rose-500/20 hover:text-white transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
