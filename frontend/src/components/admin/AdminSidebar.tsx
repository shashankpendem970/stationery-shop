import React, { useEffect } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  Briefcase,
  Boxes, 
  ShoppingCart, 
  Printer,
  Receipt, 
  BarChart3,
  Users,
  ShieldCheck,
  Settings,
  ArrowLeft,
  LogOut,
  X
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { useAuth } from '../../context/AuthContext';

interface AdminSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ isOpen, onClose }) => {
  const { isAdmin, logout } = useAuth();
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

  const allNavItems = [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true, adminOnly: false },
    { to: '/admin/printing-orders', label: 'Printing Orders', icon: Printer, badge: 'Live', adminOnly: false },
    { to: '/admin/products', label: 'Product Management', icon: Package, adminOnly: true },
    { to: '/admin/services', label: 'Service Management', icon: Briefcase, badge: '30', adminOnly: true },
    { to: '/admin/inventory', label: 'Stock & Inventory', icon: Boxes, badge: '2 Low', adminOnly: true },
    { to: '/admin/orders', label: 'Customer Orders', icon: ShoppingCart, badge: '3', adminOnly: false },
    { to: '/admin/pos', label: 'POS & Billing', icon: Receipt, adminOnly: false },
    { to: '/admin/customers', label: 'Customers', icon: Users, adminOnly: true },
    { to: '/admin/staff', label: 'Staff & Roles', icon: ShieldCheck, adminOnly: true },
    { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3, adminOnly: true },
    { to: '/admin/settings', label: 'Settings', icon: Settings, adminOnly: true },
  ];
  const navItems = allNavItems.filter((item) => isAdmin || !item.adminOnly);

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/60 lg:hidden backdrop-blur-xs"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-64 max-w-[85vw] bg-[#102B4C] text-[#C3D0DF] flex flex-col border-r border-[#1E3A63] transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Header */}
        <div className="p-4 bg-gradient-to-br from-[#0B1F3A] via-[#0F294A] to-[#173B68] border-b border-white/15 flex items-center justify-between gap-2">
          <Link to="/admin/dashboard" onClick={onClose} className="flex items-center gap-3 min-w-0 group">
            <BrandLogo
              heightClassName="h-14"
              tone="dark"
              alt="Maa Tarini Stationery & Book House"
              className="group-hover:scale-[1.03] transition-transform"
            />
            <div className="min-w-0">
              <span className="font-serif text-lg font-bold text-white tracking-tight block truncate">
                Maa Tarini ERP
              </span>
              <p className="text-[10px] text-[#93C5FD] font-mono uppercase tracking-wider truncate">
                Store Operations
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

        {/* Navigation Links */}
        <nav aria-label="Admin navigation" className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `relative flex items-center justify-between pl-4 pr-3.5 py-2.5 rounded-lg text-xs md:text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#193F67] text-white shadow-xs font-semibold'
                      : 'text-[#C3D0DF] hover:bg-[#183858] hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-1.5 top-2 bottom-2 w-[3px] rounded-full bg-[#D9AD55]"
                      />
                    )}
                    <div className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors duration-150 ${
                          isActive ? 'text-white' : 'text-[#C3D0DF]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 transition-colors duration-150 ${
                          isActive
                            ? 'bg-white/15 text-white border-[#D9AD55]/50'
                            : 'bg-white/10 text-[#C3D0DF] border-white/15'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Back to Customer Storefront & Logout */}
        <div className="p-4 border-t border-[#1E3A63] space-y-2">
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-medium border border-white/15 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Switch to Customer Store</span>
          </Link>
          <button
            type="button"
            onClick={async () => {
              onClose();
              await logout();
              navigate('/admin/login', { replace: true });
            }}
            className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg text-rose-200 hover:bg-rose-500/20 hover:text-white text-xs font-medium transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
