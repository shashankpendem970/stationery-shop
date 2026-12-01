import React, { useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  ShoppingBag,
  Search,
  Menu,
  User,
  ShieldCheck,
  Truck,
  ChevronDown,
  PanelLeft,
  PackageCheck,
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { CATEGORIES_LIST } from '../../data/mockData';

interface NavbarProps {
  onOpenMobileMenu: () => void;
  tabletSidebarOpen: boolean;
  onToggleTabletSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenMobileMenu,
  tabletSidebarOpen,
  onToggleTabletSidebar,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const { cartCount } = useCart();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isServicesPage = location.pathname.startsWith('/services');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    if (isServicesPage) {
      navigate(`/services?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate(`/?q=${encodeURIComponent(trimmed)}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 glass-surface border-b border-[#E2E8F0] shadow-xs">
      {/* Top Utility Ribbon */}
      <div className="bg-[#EFF6FF]/90 border-b border-[#DBEAFE] px-3 sm:px-6 py-1.5 text-[11px] sm:text-xs text-[#173B68]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex items-center gap-1.5 font-medium text-[#173B68] truncate">
              <Truck className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
              <span className="truncate">Free delivery on orders above ₹499</span>
            </span>
            <span className="hidden md:inline text-[#CBD5E1]">|</span>
            <span className="hidden md:inline text-[#64748B] truncate">
              Same-day store pickup available in Medchal
            </span>
          </div>
          <Link
            to="/admin"
            className="flex items-center gap-1 text-[#173B68] hover:text-[#2563EB] font-semibold transition-colors shrink-0 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded px-1"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />
            <span className="hidden sm:inline">Admin / Staff POS</span>
            <span className="sm:hidden">Admin</span>
          </Link>
        </div>
      </div>

      {/* Main Header Row */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3">
        <div className="flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          {/* Left: Mobile Hamburger / Tablet Sidebar Toggle + Brand on Mobile & Collapsed Tablet */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="md:hidden p-2 -ml-1 text-[#173B68] hover:bg-[#DBEAFE] rounded-xl transition-colors shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onToggleTabletSidebar}
              aria-expanded={tabletSidebarOpen}
              aria-label={tabletSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              className="hidden md:inline-flex lg:hidden items-center gap-1.5 px-3 py-2 text-[#173B68] bg-white hover:bg-[#DBEAFE] border border-[#E2E8F0] rounded-xl transition-colors shrink-0 cursor-pointer text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <PanelLeft className="w-4 h-4" />
              <span>{tabletSidebarOpen ? 'Hide Menu' : 'Menu'}</span>
            </button>

            <Link
              to="/"
              className={`flex items-center gap-2 min-w-0 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-lg ${
                tabletSidebarOpen ? 'md:hidden' : 'lg:hidden'
              }`}
            >
              <div className="w-9 h-9 rounded-xl overflow-hidden shadow-xs border border-[#E2E8F0] bg-white shrink-0 p-0.5">
                <img
                  src="/images/maa-tarini-logo.png"
                  alt="Maa Tarini Stationery & Book House"
                  className="w-full h-full object-contain"
                  loading="eager"
                />
              </div>
              <div className="min-w-0">
                <span className="font-serif text-lg sm:text-xl font-bold tracking-tight text-[#173B68] group-hover:text-[#2563EB] transition-colors truncate block">
                  Maa Tarini
                </span>
              </div>
            </Link>
          </div>

          {/* Search Bar - Tablet & Desktop (md+) */}
          <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 min-w-0 max-w-2xl">
            <div className="relative w-full group">
              <input
                type="text"
                placeholder={
                  isServicesPage
                    ? 'Search business services (stamps, printing, binding)...'
                    : 'Search notebooks, pens, art supplies, office tools...'
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search store products"
                className="w-full pl-10 pr-16 py-2 text-xs sm:text-sm glass-search rounded-full focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] focus:bg-white text-[#172033] placeholder-[#64748B]"
              />
              <Search className="w-4 h-4 text-[#173B68] group-focus-within:text-[#2563EB] transition-colors absolute left-3.5 top-2.5 pointer-events-none" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-2 text-xs text-[#64748B] hover:text-[#173B68] font-semibold cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </form>

          {/* Right Action Controls: Account & Cart */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div className="relative">
              {isAuthenticated ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-1.5 p-1 sm:px-3 sm:py-1.5 rounded-xl bg-white hover:bg-[#EFF6FF] border border-[#E2E8F0] hover:border-[#2563EB] text-[#173B68] text-sm font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                    aria-label="Account menu"
                  >
                    <div className="w-7 h-7 rounded-full bg-[#DBEAFE] text-[#173B68] flex items-center justify-center font-bold text-xs shrink-0">
                      {user?.name.charAt(0)}
                    </div>
                    <span className="hidden sm:inline max-w-[110px] truncate text-xs font-semibold">
                      {user?.name.split(' ')[0]}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#64748B] hidden sm:inline" />
                  </button>

                  {userDropdownOpen && (
                    <div
                      className="absolute right-0 mt-2 w-56 glass-panel bg-white py-1.5 z-50 text-sm"
                      onMouseLeave={() => setUserDropdownOpen(false)}
                    >
                      <div className="px-4 py-2 border-b border-[#E2E8F0]">
                        <p className="font-semibold text-[#172033] truncate">{user?.name}</p>
                        <p className="text-xs text-[#64748B] truncate">{user?.email}</p>
                        <span className="inline-block mt-1 text-[10px] font-mono uppercase bg-[#EFF6FF] text-[#173B68] border border-[#DBEAFE] px-1.5 py-0.5 rounded">
                          Role: {user?.role}
                        </span>
                      </div>
                      <Link
                        to="/account"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-[#172033] hover:bg-[#EFF6FF] hover:text-[#173B68] font-medium"
                      >
                        <User className="w-4 h-4 text-[#2563EB]" /> My Account
                      </Link>
                      <Link
                        to="/orders"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-[#172033] hover:bg-[#EFF6FF] hover:text-[#173B68] font-medium"
                      >
                        <PackageCheck className="w-4 h-4 text-[#2563EB]" /> My Orders
                      </Link>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-[#173B68] hover:bg-[#DBEAFE] font-semibold"
                        >
                          <ShieldCheck className="w-4 h-4 text-[#2563EB]" /> Admin Dashboard
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 text-[#DC2626] hover:bg-red-50 cursor-pointer font-medium"
                      >
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/account"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-white hover:bg-[#EFF6FF] border border-[#E2E8F0] hover:border-[#2563EB] text-[#173B68] text-xs sm:text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                  aria-label="My Account"
                >
                  <User className="w-4 h-4 shrink-0" />
                  <span className="hidden sm:inline">Account</span>
                </Link>
              )}
            </div>

            {/* Shopping Cart Button */}
            <Link
              to="/cart"
              className="relative flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#DBEAFE] text-[#173B68] transition-colors font-semibold text-xs sm:text-sm shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
              aria-label="View shopping cart"
            >
              <ShoppingBag className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="inline-flex items-center justify-center bg-[#173B68] text-white text-[11px] font-bold rounded-full min-w-[20px] h-5 px-1.5 shadow-xs transition-transform">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <form onSubmit={handleSearchSubmit} className="mt-2.5 md:hidden">
          <div className="relative w-full">
            <input
              type="text"
              placeholder={
                isServicesPage
                  ? 'Search business services...'
                  : 'Search notebooks, pens, art supplies...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search store products on mobile"
              className="w-full pl-9 pr-14 py-2 text-xs glass-search rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] focus:bg-white text-[#172033] placeholder-[#64748B]"
            />
            <Search className="w-4 h-4 text-[#173B68] absolute left-3 top-2.5 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2 text-xs text-[#64748B] hover:text-[#173B68] font-semibold"
              >
                Clear
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Mobile Quick Category Scroll Ribbon */}
      <nav
        aria-label="Mobile Category Navigation"
        className="md:hidden border-t border-[#E2E8F0] bg-white/90"
      >
        <div className="px-3">
          <div className="flex items-center gap-1.5 py-2 overflow-x-auto no-scrollbar text-xs font-medium">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-colors ${
                  isActive && !new URLSearchParams(location.search).get('category')
                    ? 'bg-[#173B68] text-white font-semibold shadow-xs'
                    : 'bg-white text-[#173B68] border border-[#E2E8F0] hover:bg-[#DBEAFE]'
                }`
              }
            >
              All Products
            </NavLink>
            {CATEGORIES_LIST.slice(0, 11).map((cat) => {
              const params = new URLSearchParams(location.search);
              const active = params.get('category') === cat.id;
              return (
                <NavLink
                  key={cat.id}
                  to={`/?category=${cat.id}`}
                  className={`px-3 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#173B68] text-white font-semibold shadow-xs'
                      : 'bg-white text-[#173B68] border border-[#E2E8F0] hover:bg-[#DBEAFE]'
                  }`}
                >
                  {cat.label}
                </NavLink>
              );
            })}
          </div>
        </div>
      </nav>
    </header>
  );
};
