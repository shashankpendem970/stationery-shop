import React, { useEffect } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Package, 
  Briefcase,
  Boxes, 
  ShoppingCart, 
  Receipt, 
  Truck, 
  BarChart3, 
  ArrowLeft,
  ShieldCheck,
  X
} from 'lucide-react';

interface AdminSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ isOpen, onClose }) => {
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
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/products', label: 'Product Management', icon: Package },
    { to: '/admin/services', label: 'Service Management', icon: Briefcase, badge: '30' },
    { to: '/admin/inventory', label: 'Stock & Inventory', icon: Boxes, badge: '2 Low' },
    { to: '/admin/orders', label: 'Customer Orders', icon: ShoppingCart, badge: '3' },
    { to: '/admin/billing', label: 'POS & Billing', icon: Receipt },
    { to: '/admin/suppliers', label: 'Suppliers & Vendors', icon: Truck },
    { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
  ];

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
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 max-w-[85vw] bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Sidebar Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl overflow-hidden shadow-md border border-slate-700/80 bg-amber-50 shrink-0">
              <img
                src="/images/maa-tarini-logo.png"
                alt="Maa Tarini Xerox and Stationery"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <span className="font-serif text-lg font-bold text-white tracking-tight">
                Maa Tarini ERP
              </span>
              <p className="text-[10px] text-indigo-400 font-mono uppercase tracking-wider">
                Store Operations
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden text-slate-400 hover:text-white p-1 rounded-md"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Environment Notice in Sidebar */}
        <div className="mx-4 my-3 p-2.5 rounded-lg bg-emerald-950/60 border border-emerald-800/50 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="text-[11px] text-slate-300 leading-tight">
            <span className="font-semibold text-white">Live PostgreSQL ERP</span>
            <p className="text-emerald-400 mt-0.5">86 Products &bull; 30 Services &bull; Active DB</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Admin navigation" className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs md:text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-indigo-300 border border-slate-700">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Back to Customer Storefront Button */}
        <div className="p-4 border-t border-slate-800">
          <Link
            to="/"
            className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Switch to Customer Store</span>
          </Link>
        </div>
      </aside>
    </>
  );
};
