import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingBag, User } from 'lucide-react';
import { useCart } from '../../context/CartContext';

export const MobileBottomNav: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { cartCount } = useCart();

  const isHomeActive = location.pathname === '/' && !location.search.includes('category=');
  const isCategoriesActive = location.pathname === '/' && location.search.includes('category=');
  const isCartActive = location.pathname.startsWith('/cart') || location.pathname.startsWith('/checkout');
  const isAccountActive =
    location.pathname.startsWith('/account') ||
    location.pathname.startsWith('/login') ||
    location.pathname.startsWith('/register') ||
    location.pathname.startsWith('/orders');

  const handleCategoriesClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (location.pathname !== '/') {
      navigate('/?view=categories');
      return;
    }
    const el = document.getElementById('categories-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/?view=all');
    }
  };

  const tabClass = (active: boolean) =>
    `relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 rounded-xl text-[11px] font-medium transition-colors min-w-0 flex-1 ${
      active ? 'text-white font-semibold' : 'text-white/80 hover:text-white'
    }`;

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#082B59]/98 backdrop-blur-md border-t border-white/15 shadow-[0_-6px_24px_rgba(6,29,64,0.22)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex items-center justify-around px-2 py-1 max-w-lg mx-auto">
        <Link to="/" className={tabClass(isHomeActive)} aria-current={isHomeActive ? 'page' : undefined}>
          <Home className={`w-5 h-5 shrink-0 ${isHomeActive ? 'text-[#F4B942]' : ''}`} />
          <span className="truncate">Home</span>
          {isHomeActive && (
            <span aria-hidden="true" className="w-9 h-[2.5px] rounded-full bg-[#F4B942] mt-0.5" />
          )}
        </Link>

        <a
          href="/#categories-section"
          onClick={handleCategoriesClick}
          className={tabClass(isCategoriesActive)}
        >
          <LayoutGrid className={`w-5 h-5 shrink-0 ${isCategoriesActive ? 'text-[#F4B942]' : ''}`} />
          <span className="truncate">Categories</span>
          {isCategoriesActive && (
            <span aria-hidden="true" className="w-9 h-[2.5px] rounded-full bg-[#F4B942] mt-0.5" />
          )}
        </a>

        <Link
          to="/cart"
          className={tabClass(isCartActive)}
          aria-current={isCartActive ? 'page' : undefined}
        >
          <div className="relative">
            <ShoppingBag className={`w-5 h-5 shrink-0 ${isCartActive ? 'text-[#F4B942]' : ''}`} />
            <span
              className={`absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center shadow-xs ${
                cartCount > 0 ? 'bg-[#DC2626] text-white' : 'bg-[#DC2626] text-white'
              }`}
            >
              {cartCount}
            </span>
          </div>
          <span className="truncate">Cart</span>
          {isCartActive && (
            <span aria-hidden="true" className="w-9 h-[2.5px] rounded-full bg-[#F4B942] mt-0.5" />
          )}
        </Link>

        <Link
          to="/account"
          className={tabClass(isAccountActive)}
          aria-current={isAccountActive ? 'page' : undefined}
        >
          <User className={`w-5 h-5 shrink-0 ${isAccountActive ? 'text-[#F4B942]' : ''}`} />
          <span className="truncate">Account</span>
          {isAccountActive && (
            <span aria-hidden="true" className="w-9 h-[2.5px] rounded-full bg-[#F4B942] mt-0.5" />
          )}
        </Link>
      </div>
    </nav>
  );
};
