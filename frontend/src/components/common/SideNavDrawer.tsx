import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  X,
  Home,
  LayoutGrid,
  PenTool,
  NotebookPen,
  Palette,
  BookOpen,
  Briefcase,
  Printer,
  Stamp,
  PackageCheck,
  User,
  ChevronRight,
  PanelLeftClose,
  GraduationCap,
  Paperclip,
  FolderOpen,
  Layers,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface DesktopSidebarProps {
  tabletOpen: boolean;
  onCloseTablet: () => void;
}

interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const SHOP_LINKS: NavItem[] = [
  { label: 'Home', to: '/', icon: Home },
  { label: 'All Products', to: '/?view=all', icon: LayoutGrid },
];

const CATEGORY_LINKS: NavItem[] = [
  { label: 'Writing Instruments', to: '/?category=writing-instruments', icon: PenTool },
  { label: 'Notebooks & Registers', to: '/?category=notebooks-registers', icon: NotebookPen },
  { label: 'Art & Craft', to: '/?category=art-craft', icon: Palette },
  { label: 'Paper Products', to: '/?category=paper-products', icon: BookOpen },
  { label: 'School Supplies', to: '/?category=school-supplies', icon: GraduationCap },
  { label: 'Office Supplies', to: '/?category=office-supplies', icon: Briefcase },
  { label: 'Adhesives & Tapes', to: '/?category=adhesives-tapes', icon: Paperclip },
  { label: 'Files & Folders', to: '/?category=files-folders', icon: FolderOpen },
  { label: 'Lamination Supplies', to: '/?category=lamination-supplies', icon: Layers },
];

const SERVICE_LINKS: NavItem[] = [
  { label: 'Printing Services', to: '/services?category=printing-services', icon: Printer },
  { label: 'Stamp Services', to: '/services?category=stamps-seals', icon: Stamp },
];

const ACCOUNT_LINKS: NavItem[] = [
  { label: 'My Orders', to: '/orders', icon: PackageCheck },
  { label: 'My Account', to: '/account', icon: User },
];

interface SideNavContentProps {
  onNavigate?: () => void;
  closeButton?: React.ReactNode;
}

const SideNavContent: React.FC<SideNavContentProps> = ({ onNavigate, closeButton }) => {
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const isLinkActive = (to: string): boolean => {
    const [targetPath, targetSearch] = to.split('?');
    if (location.pathname !== targetPath) return false;

    const currentParams = new URLSearchParams(location.search);
    const currentCategory = currentParams.get('category');
    const currentView = currentParams.get('view');

    if (!targetSearch) {
      if (targetPath === '/') {
        return !currentCategory && currentView !== 'all';
      }
      return true;
    }

    const targetParams = new URLSearchParams(targetSearch);
    const targetCategory = targetParams.get('category');
    const targetView = targetParams.get('view');

    if (targetView === 'all') {
      return currentView === 'all' && !currentCategory;
    }

    return currentCategory === targetCategory;
  };

  const renderSection = (title: string, items: NavItem[]) => (
    <div className="py-3 border-b border-[#E2E8F0] last:border-b-0">
      <h3 className="px-4 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
        {title}
      </h3>
      <ul className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isLinkActive(item.to);
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={`group flex items-center justify-between gap-2.5 px-4 py-2 text-[13px] transition-colors border-l-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2563EB] ${
                  active
                    ? 'bg-[#EFF6FF] text-[#2563EB] font-semibold border-[#2563EB]'
                    : 'text-[#172033] hover:bg-[#DBEAFE]/60 hover:text-[#173B68] border-transparent font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      active ? 'text-[#2563EB]' : 'text-[#64748B] group-hover:text-[#173B68]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <ChevronRight
                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                    active
                      ? 'text-[#2563EB]'
                      : 'text-slate-300 group-hover:text-[#173B68] group-hover:translate-x-0.5'
                  }`}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-transparent">
      {/* Brand Header */}
      <div className="bg-[#173B68] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0 border-b border-[#1E4B82]">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 min-w-0 group focus:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-lg"
        >
          <div className="w-10 h-10 rounded-xl overflow-hidden bg-white border border-white/25 shrink-0 shadow-xs p-0.5">
            <img
              src="/images/maa-tarini-logo.png"
              alt="Maa Tarini Stationery & Book House"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <span className="font-serif text-lg font-bold tracking-tight text-white block truncate group-hover:text-[#DBEAFE] transition-colors">
              Maa Tarini
            </span>
            <span className="text-[10px] text-[#DBEAFE] font-medium block truncate tracking-wide">
              Stationery &amp; Book House
            </span>
          </div>
        </Link>

        {closeButton}
      </div>

      {/* Greeting Bar */}
      <div className="px-4 py-2 bg-[#EFF6FF] border-b border-[#DBEAFE] text-[11px] text-[#173B68] flex items-center justify-between gap-2 shrink-0">
        <span className="truncate font-medium">
          {isAuthenticated ? `Hello, ${user?.name}` : 'Welcome, Stationery Shopper'}
        </span>
        {!isAuthenticated && (
          <Link
            to="/login"
            onClick={onNavigate}
            className="text-[#2563EB] hover:underline font-semibold shrink-0"
          >
            Sign in
          </Link>
        )}
      </div>

      {/* Scrollable Navigation Links */}
      <nav
        aria-label="Storefront Sidebar Navigation"
        className="flex-1 overflow-y-auto drawer-scroll py-1"
      >
        {renderSection('Browse Store', SHOP_LINKS)}
        {renderSection('Shop by Category', CATEGORY_LINKS)}
        {renderSection('Workshop Services', SERVICE_LINKS)}
        {renderSection('Customer', ACCOUNT_LINKS)}
      </nav>
    </div>
  );
};

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  tabletOpen,
  onCloseTablet,
}) => {
  return (
    <aside
      aria-label="Primary Navigation Sidebar"
      className={`${
        tabletOpen ? 'hidden md:flex md:w-[252px]' : 'hidden'
      } lg:flex lg:w-[256px] xl:w-[264px] shrink-0 flex-col border-r border-[#E2E8F0] glass-surface sticky top-0 h-screen z-30 shadow-xs`}
    >
      <SideNavContent
        closeButton={
          <button
            type="button"
            onClick={onCloseTablet}
            aria-label="Collapse navigation sidebar"
            className="lg:hidden p-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-white/15 transition-colors shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <PanelLeftClose className="w-5 h-5" />
          </button>
        }
      />
    </aside>
  );
};

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <div
      className={`md:hidden fixed inset-0 z-50 transition-opacity duration-200 ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!isOpen}
    >
      {/* Dark Navy Transparent Overlay */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#0F294A]/55 backdrop-blur-[2px]"
        aria-label="Close navigation menu overlay"
      />

      {/* Slide-out Glass Drawer Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Drawer"
        className={`relative w-[280px] max-w-[85vw] h-full glass-surface shadow-2xl transform transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SideNavContent
          onNavigate={onClose}
          closeButton={
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="p-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-white/15 transition-colors shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <X className="w-5 h-5" />
            </button>
          }
        />
      </div>
    </div>
  );
};
