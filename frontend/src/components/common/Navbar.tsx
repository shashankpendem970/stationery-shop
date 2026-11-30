import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { 
  ShoppingBag, 
  Search, 
  Menu, 
  X, 
  User, 
  ShieldCheck, 
  Sparkles,
  ChevronDown
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { CATEGORIES_LIST } from '../../data/mockData';

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const { cartCount } = useCart();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/?q=${encodeURIComponent(searchQuery.trim())}`);
      setMobileMenuOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      {/* Top Utility Ribbon */}
      <div className="bg-slate-50 border-b border-slate-100 px-4 py-1.5 text-xs text-slate-600">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 font-medium text-indigo-700">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Free delivery across India on orders above ₹499
            </span>
            <span className="hidden md:inline text-slate-300">|</span>
            <span className="hidden md:inline">Same-day store pickup available</span>
          </div>
          <div className="flex items-center gap-4">
            <Link 
              to="/admin" 
              className="flex items-center gap-1 text-slate-700 hover:text-indigo-600 font-medium transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
              <span>Admin / Staff POS</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5">
        <div className="flex items-center justify-between gap-4">
          
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 shrink-0 group">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden shadow-sm border border-amber-200/70 bg-amber-50 shrink-0 group-hover:shadow-md transition-all">
              <img
                src="/images/maa-tarini-logo.png"
                alt="Maa Tarini Xerox and Stationery"
                className="w-full h-full object-contain"
                loading="eager"
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-serif text-2xl font-bold tracking-tight text-slate-900 group-hover:text-indigo-700 transition-colors">
                  Maa Tarini
                </span>
                <span className="text-[10px] font-semibold tracking-wider uppercase px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded border border-emerald-200">
                  Xerox &amp; Stationery
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-medium tracking-wide">
                Photocopy, Fine Paper &amp; Office Craft
              </p>
            </div>
          </Link>

          {/* Search Bar - Desktop */}
          <form 
            onSubmit={handleSearchSubmit} 
            className="hidden md:flex flex-1 max-w-lg mx-4"
          >
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search notebooks, Parker pens, Faber-Castell, staplers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-300 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all text-slate-800 placeholder-slate-400"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5 pointer-events-none" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600"
                >
                  Clear
                </button>
              )}
            </div>
          </form>

          {/* Right Action Icons */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* User Account / Login */}
            <div className="relative">
              {isAuthenticated ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 text-sm font-medium transition-colors"
                  >
                    <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                      {user?.name.charAt(0)}
                    </div>
                    <span className="hidden sm:inline max-w-[120px] truncate">{user?.name}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
                  </button>

                  {userDropdownOpen && (
                    <div 
                      className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 text-sm animate-in fade-in-50"
                      onMouseLeave={() => setUserDropdownOpen(false)}
                    >
                      <div className="px-4 py-2 border-b border-slate-100">
                        <p className="font-semibold text-slate-800">{user?.name}</p>
                        <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                        <span className="inline-block mt-1 text-[10px] font-mono uppercase bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                          Role: {user?.role}
                        </span>
                      </div>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2 px-4 py-2 text-indigo-600 hover:bg-indigo-50 font-medium"
                        >
                          <ShieldCheck className="w-4 h-4" /> Go to Admin Dashboard
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          logout();
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-4 py-2 text-rose-600 hover:bg-rose-50"
                      >
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-700 hover:text-indigo-600 hover:bg-slate-50 text-sm font-medium transition-colors"
                >
                  <User className="w-4 h-4" />
                  <span className="hidden sm:inline">Sign In</span>
                </Link>
              )}
            </div>

            {/* Shopping Cart Button */}
            <Link
              to="/cart"
              className="relative flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-colors font-medium text-sm"
              aria-label="View shopping cart"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span className="inline-flex items-center justify-center bg-indigo-600 text-white text-xs font-bold rounded-full w-5 h-5 shadow-xs animate-in zoom-in-75">
                  {cartCount}
                </span>
              )}
            </Link>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Search Bar - Mobile */}
        <form onSubmit={handleSearchSubmit} className="mt-3 md:hidden">
          <div className="relative w-full">
            <input
              type="text"
              placeholder="Search stationery products..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          </div>
        </form>
      </div>

      {/* Category Navigation Bar (Desktop & Tablet) */}
      <nav aria-label="Product categories" className="hidden sm:block border-t border-slate-100 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <ul className="flex items-center gap-1 sm:gap-4 overflow-x-auto py-2 text-xs md:text-sm font-medium text-slate-600 no-scrollbar">
            <li>
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-full whitespace-nowrap transition-colors ${
                    isActive ? 'bg-indigo-600 text-white font-semibold' : 'hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                All Products
              </NavLink>
            </li>
            {CATEGORIES_LIST.map((cat) => (
              <li key={cat.id}>
                <NavLink
                  to={`/?category=${cat.id}`}
                  className={() => {
                    const params = new URLSearchParams(window.location.search);
                    const currentCategory = params.get('category');
                    const active = currentCategory === cat.id;
                    return `px-3 py-1.5 rounded-full whitespace-nowrap transition-colors ${
                      active ? 'bg-indigo-600 text-white font-semibold' : 'hover:bg-slate-100 hover:text-slate-900'
                    }`;
                  }}
                >
                  {cat.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-4 animate-in slide-in-from-top-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Shop Categories</p>
            <div className="grid grid-cols-2 gap-2">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded bg-slate-50 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
              >
                All Categories
              </Link>
              {CATEGORIES_LIST.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/?category=${cat.id}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded bg-slate-50 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-600"
                >
                  {cat.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 flex flex-col gap-2">
            <Link
              to="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 p-2 rounded-lg bg-indigo-50 text-indigo-700 font-medium text-sm"
            >
              <ShieldCheck className="w-4 h-4" /> Internal Admin &amp; Billing
            </Link>
            {!isAuthenticated ? (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium"
              >
                <User className="w-4 h-4" /> Customer Login / Register
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                className="flex items-center gap-2 p-2 rounded-lg text-rose-600 text-sm font-medium text-left"
              >
                Sign Out ({user?.name})
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
