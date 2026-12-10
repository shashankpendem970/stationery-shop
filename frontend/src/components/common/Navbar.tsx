import React, { useState, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShoppingCart,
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
import { BrandLogo } from './BrandLogo';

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
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  const { cartCount } = useCart();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isPrintingBindingPage = location.pathname.startsWith('/printing-binding');
  const isStampsPage =
    location.pathname.startsWith('/services') &&
    new URLSearchParams(location.search).get('category') === 'stamps-seals';
  const isOnlineServicesPage = location.pathname.startsWith('/online-services');
  const isServicesPage = isPrintingBindingPage || isStampsPage || isOnlineServicesPage;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      if (isPrintingBindingPage) {
        navigate('/printing-binding');
      } else if (isStampsPage) {
        navigate('/services?category=stamps-seals');
      } else if (isOnlineServicesPage) {
        navigate('/online-services');
      } else {
        navigate('/');
      }
      return;
    }

    const qLower = trimmed.toLowerCase();
    const encoded = encodeURIComponent(trimmed);

    if (
      !/\bstamp pad\b/.test(qLower) &&
      /\b(stamps?|seals?|rubber stamp|self-inking|pre-inked|flash stamp|round seal)\b/.test(
        qLower
      )
    ) {
      navigate(`/services?category=stamps-seals&q=${encoded}`);
      return;
    }

    if (
      /\b(online services?|government|govt|passport|pan card|epfo|pf|uan|job applications?|kyc)\b/.test(
        qLower
      )
    ) {
      navigate(`/online-services?q=${encoded}`);
      return;
    }

    if (
      /\b(printing|printout|xerox|blueprint|thesis|spiral binding|wire-o|hardcover binding|soft-cover binding|binding services?|printing & binding)\b/.test(
        qLower
      )
    ) {
      navigate(`/printing-binding?q=${encoded}`);
      return;
    }

    if (isPrintingBindingPage) {
      navigate(`/printing-binding?q=${encoded}`);
    } else if (isStampsPage) {
      navigate(`/services?category=stamps-seals&q=${encoded}`);
    } else if (isOnlineServicesPage) {
      navigate(`/online-services?q=${encoded}`);
    } else {
      navigate(`/?q=${encoded}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 glass-surface border-b border-[#DFE6F0] shadow-[0_2px_14px_rgba(8,43,89,0.05)]">
      {/* Subtle Top Store Utility Bar (Desktop & Tablet only) */}
      <div className="hidden md:block bg-[#082B59]/[0.04] border-b border-[#DFE6F0] px-3 sm:px-6 py-1 text-[11px] text-[#142B4D]">
        <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex items-center gap-1.5 font-medium text-[#082B59] truncate">
              <Truck className="w-3.5 h-3.5 text-[#0D4380] shrink-0" />
              <span className="truncate">Free local delivery above ₹499</span>
            </span>
            <span className="hidden md:inline text-[#CBD5E1]">|</span>
            <span className="hidden md:inline text-[#5B6E8C] truncate">
              Medchal Counter Pickup &bull; Genuine Stationery &amp; Print Services
            </span>
          </div>
          <Link
            to="/admin"
            className="flex items-center gap-1 text-[#082B59] hover:text-[#0D4380] font-semibold transition-colors shrink-0 whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] rounded px-1"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#0D4380]" />
            <span className="hidden sm:inline">Admin / Staff POS</span>
            <span className="sm:hidden">Admin</span>
          </Link>
        </div>
      </div>

      {/* Main Horizontal Header */}
      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 py-2.5 sm:py-3">
        <div className="flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          {/* Left: Mobile Hamburger + Logo + Business Name / Tablet Toggle + Brand / Desktop Store Name */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1 md:flex-initial">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="md:hidden inline-flex items-center justify-center min-w-[40px] min-h-[40px] p-2 -ml-1 text-[#082B59] hover:bg-[#082B59]/10 rounded-xl transition-colors shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onToggleTabletSidebar}
              aria-expanded={tabletSidebarOpen}
              aria-label={tabletSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              className="hidden md:inline-flex lg:hidden items-center gap-1.5 px-2.5 py-2 text-[#082B59] bg-[#F5F7FB] hover:bg-[#DFE6F0]/60 border border-[#DFE6F0] rounded-xl transition-colors shrink-0 cursor-pointer text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380]"
            >
              <PanelLeft className="w-4 h-4" />
              <span>Menu</span>
            </button>

            {/* Mobile Logo + Two-line Business Name */}
            <Link
              to="/"
              className="flex md:hidden items-center gap-2 min-w-0 flex-1 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] rounded-lg"
            >
              <BrandLogo heightClassName="h-9" tone="light" />
              <div className="min-w-0 leading-tight">
                <span className="font-serif text-[16px] sm:text-[17px] font-bold tracking-tight text-[#082B59] group-hover:text-[#0D4380] transition-colors truncate block">
                  Maa Tarini
                </span>
                <span className="text-[10.5px] sm:text-[11px] font-medium text-[#142B4D] truncate block">
                  Stationery &amp; Book House
                </span>
              </div>
            </Link>

            {/* Tablet Compact Logo + Name */}
            <Link
              to="/"
              className="hidden md:flex lg:hidden items-center gap-2 min-w-0 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] rounded-lg"
            >
              <BrandLogo heightClassName="h-10" tone="light" />
              <div className="min-w-0">
                <span className="font-serif text-lg font-bold tracking-tight text-[#082B59] group-hover:text-[#0D4380] transition-colors truncate block">
                  Maa Tarini
                </span>
              </div>
            </Link>

            {/* Desktop Header Store Name */}
            <Link
              to="/"
              className="hidden lg:block min-w-0 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] rounded-lg"
            >
              <span className="font-serif text-lg xl:text-xl font-bold tracking-tight text-[#082B59] group-hover:text-[#0D4380] transition-colors whitespace-nowrap block">
                Maa Tarini Stationery &amp; Book House
              </span>
            </Link>
          </div>

          {/* Center: Wide Light-Grey Glass Search Bar (md+) */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 min-w-0 max-w-md xl:max-w-lg mx-1"
          >
            <div className="relative w-full group">
              <Search className="w-4 h-4 text-[#5B6E8C] group-focus-within:text-[#082B59] transition-colors absolute left-3.5 top-2.5 pointer-events-none z-10" />
              <input
                type="text"
                placeholder={
                  isOnlineServicesPage
                    ? 'Search Passport, PAN, Job forms, EPFO...'
                    : isStampsPage
                      ? 'Search stamps & seals...'
                      : isServicesPage
                        ? 'Search printing & binding services...'
                        : 'Search notebooks, pens, art supplies, office tools...'
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search store products"
                className="w-full pl-10 pr-14 py-2 text-xs sm:text-sm glass-search rounded-full focus:outline-none focus:ring-2 focus:ring-[#0D4380] focus:border-[#0D4380] focus:bg-white text-[#142B4D] placeholder-[#5B6E8C]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3.5 top-2 text-xs text-[#5B6E8C] hover:text-[#082B59] font-semibold cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </form>

          {/* Right: Mobile Icon Actions (Search, Cart) + Desktop Login/Cart */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Mobile Compact Action Icons (Search, Cart with Badge) */}
            <div className="flex md:hidden items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => mobileSearchInputRef.current?.focus()}
                aria-label="Search products"
                className="inline-flex items-center justify-center min-w-[38px] min-h-[38px] p-2 text-[#082B59] hover:bg-[#082B59]/10 rounded-full transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380]"
              >
                <Search className="w-5 h-5" />
              </button>

              <Link
                to="/cart"
                aria-label="View shopping cart"
                className="relative inline-flex items-center justify-center min-w-[38px] min-h-[38px] p-2 -mr-1 text-[#082B59] hover:bg-[#082B59]/10 rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380]"
              >
                <ShoppingCart className="w-5 h-5" />
                <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                  {cartCount}
                </span>
              </Link>
            </div>

            {/* Desktop & Tablet Account + Cart */}
            <div className="hidden md:flex items-center gap-2.5">
              <div className="relative">
                {isAuthenticated ? (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                      className="flex items-center gap-1.5 p-1 sm:px-3 sm:py-1.5 rounded-full bg-[#F5F7FB] hover:bg-white border border-[#DFE6F0] hover:border-[#0D4380] text-[#082B59] text-sm font-medium transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380]"
                      aria-label="Account menu"
                    >
                      <div className="w-7 h-7 rounded-full bg-[#082B59] text-white flex items-center justify-center font-bold text-xs shrink-0">
                        {user?.name.charAt(0)}
                      </div>
                      <span className="hidden sm:inline max-w-[100px] truncate text-xs font-semibold">
                        {user?.name.split(' ')[0]}
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#5B6E8C] hidden sm:inline" />
                    </button>

                    {userDropdownOpen && (
                      <div
                        className="absolute right-0 mt-2 w-56 glass-panel bg-white py-1.5 z-50 text-sm"
                        onMouseLeave={() => setUserDropdownOpen(false)}
                      >
                        <div className="px-4 py-2 border-b border-[#DFE6F0]">
                          <p className="font-semibold text-[#142B4D] truncate">{user?.name}</p>
                          <p className="text-xs text-[#5B6E8C] truncate">{user?.email}</p>
                          <span className="inline-block mt-1 text-[10px] font-mono uppercase bg-[#F5F7FB] text-[#082B59] border border-[#DFE6F0] px-1.5 py-0.5 rounded">
                            Role: {user?.role}
                          </span>
                        </div>
                        <Link
                          to="/account"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-[#142B4D] hover:bg-[#F5F7FB] hover:text-[#082B59] font-medium"
                        >
                          <User className="w-4 h-4 text-[#0D4380]" /> My Account
                        </Link>
                        <Link
                          to="/orders"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-[#142B4D] hover:bg-[#F5F7FB] hover:text-[#082B59] font-medium"
                        >
                          <PackageCheck className="w-4 h-4 text-[#0D4380]" /> My Orders
                        </Link>
                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2 px-4 py-2 text-[#082B59] hover:bg-[#F5F7FB] font-semibold"
                          >
                            <ShieldCheck className="w-4 h-4 text-[#0D4380]" /> Admin Dashboard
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
                  <div className="flex items-center gap-1.5">
                    <Link
                      to="/login"
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#F5F7FB] border border-[#DFE6F0] hover:border-[#0D4380] text-[#082B59] text-xs font-semibold transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380]"
                      aria-label="Login or Register"
                    >
                      <User className="w-4 h-4 shrink-0 text-[#0D4380]" />
                      <span>Login / Register</span>
                    </Link>
                  </div>
                )}
              </div>

              {/* Desktop & Tablet Shopping Cart Button */}
              <Link
                to="/cart"
                className="relative flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#082B59] hover:bg-[#0D4380] text-white transition-colors font-semibold text-xs shrink-0 shadow-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380]"
                aria-label="View shopping cart"
              >
                <ShoppingCart className="w-4 h-4 shrink-0" />
                <span>Cart</span>
                <span
                  className={`inline-flex items-center justify-center rounded-full min-w-[20px] h-5 px-1.5 text-[11px] font-bold ${
                    cartCount > 0 ? 'bg-[#F4B942] text-[#061D40]' : 'bg-white/20 text-white'
                  }`}
                >
                  {cartCount}
                </span>
              </Link>
            </div>
          </div>
        </div>

        {/* Mobile Search Bar (Row 2, 320px-767px) */}
        <form onSubmit={handleSearchSubmit} className="mt-2 md:hidden">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-[#5B6E8C] absolute left-3.5 top-2.5 pointer-events-none z-10" />
            <input
              ref={mobileSearchInputRef}
              type="text"
              placeholder={
                isServicesPage
                  ? 'Search business services...'
                  : 'Search for products...'
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search store products on mobile"
              className="w-full pl-10 pr-14 py-2 text-xs bg-[#F5F7FB] border border-[#DFE6F0] rounded-full focus:outline-none focus:ring-2 focus:ring-[#0D4380] focus:border-[#0D4380] focus:bg-white text-[#142B4D] placeholder-[#5B6E8C]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-2 text-xs text-[#5B6E8C] hover:text-[#082B59] font-semibold"
              >
                Clear
              </button>
            )}
          </div>
        </form>
      </div>
    </header>
  );
};
