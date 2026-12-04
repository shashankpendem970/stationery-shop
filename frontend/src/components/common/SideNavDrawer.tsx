import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X, PanelLeftClose } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { SIDEBAR_PRIMARY_LINKS } from '../../data/storefrontNavigation';

interface DesktopSidebarProps {
  tabletOpen: boolean;
  onCloseTablet: () => void;
}

interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SideNavContentProps {
  onNavigate?: () => void;
  closeButton?: React.ReactNode;
}

const SideNavContent: React.FC<SideNavContentProps> = ({ onNavigate, closeButton }) => {
  const location = useLocation();

  const isLinkActive = (to: string): boolean => {
    const [pathAndSearch, targetHash] = to.split('#');
    const [targetPath, targetSearch] = pathAndSearch.split('?');
    if (location.pathname !== targetPath) return false;

    if (targetHash) {
      return location.hash === `#${targetHash}`;
    }
    if (targetPath === '/services' && location.hash === '#assisted-services') {
      return false;
    }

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

  return (
    <div className="flex flex-col h-full navy-sidebar-bg text-white select-none">
      {/* Brand Identity Header */}
      <div className="relative px-4 pt-5 pb-4 border-b border-white/15 shrink-0">
        {closeButton && <div className="absolute top-3 right-3 z-10">{closeButton}</div>}

        <Link
          to="/"
          onClick={onNavigate}
          className="flex flex-col items-center text-center gap-2 min-w-0 group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4B942] rounded-xl py-0.5"
        >
          <BrandLogo
            heightClassName="h-[76px]"
            tone="dark"
            className="transition-transform duration-200 group-hover:scale-[1.03]"
          />
          <div className="min-w-0 w-full space-y-0.5">
            <span className="font-serif text-[19px] font-bold tracking-tight text-white block leading-tight group-hover:text-[#F4B942] transition-colors">
              Maa Tarini
            </span>
            <span className="text-[11px] text-white/85 font-medium block leading-snug tracking-wide">
              Stationery &amp; Book House
            </span>
            <span className="block w-10 h-[2px] bg-[#F4B942]/80 rounded-full mx-auto mt-1.5" />
          </div>
        </Link>
      </div>

      {/* Scrollable Navigation Links */}
      <nav
        aria-label="Storefront Sidebar Navigation"
        className="flex-1 overflow-y-auto navy-drawer-scroll px-2.5 py-3 space-y-1"
      >
        {SIDEBAR_PRIMARY_LINKS.map((item) => {
          const Icon = item.icon;
          const active = isLinkActive(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={`group flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-all border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4B942] ${
                active
                  ? 'bg-white/16 text-white font-semibold border-[#F4B942]/45 shadow-xs backdrop-blur-sm'
                  : 'text-white/85 hover:bg-white/10 hover:text-white border-transparent font-medium'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 transition-colors ${
                  active ? 'text-[#F4B942]' : 'text-white/75 group-hover:text-[#F4B942]'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Store Motto */}
      <div className="px-4 py-3.5 border-t border-white/15 shrink-0 text-center bg-[#061D40]/60">
        <p className="font-serif italic text-[12px] text-white/95 leading-snug tracking-wide">
          Quality Products...
          <br />
          Better Tomorrow...
        </p>
        <span className="block w-12 h-[2px] bg-[#F4B942] rounded-full mx-auto mt-2" />
      </div>
    </div>
  );
};

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  tabletOpen,
  onCloseTablet,
}) => {
  return (
    <>
      {/* Fixed Desktop Sidebar (lg+: 210px wide) */}
      <aside
        aria-label="Primary Navigation Sidebar"
        className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-[210px] flex-col z-30 border-r border-white/10 shadow-[4px_0_24px_rgba(6,29,64,0.18)]"
      >
        <SideNavContent />
      </aside>

      {/* Collapsible Tablet Drawer Sidebar (768px-1023px) */}
      <div
        className={`hidden md:block lg:hidden fixed inset-0 z-50 transition-opacity duration-200 ${
          tabletOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!tabletOpen}
      >
        <div
          onClick={onCloseTablet}
          className="absolute inset-0 bg-[#061D40]/55 backdrop-blur-[2px]"
          aria-label="Close tablet navigation overlay"
        />
        <aside
          aria-label="Tablet Navigation Sidebar"
          className={`relative w-[224px] h-full shadow-2xl transform transition-transform duration-200 ease-out ${
            tabletOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <SideNavContent
            onNavigate={onCloseTablet}
            closeButton={
              <button
                type="button"
                onClick={onCloseTablet}
                aria-label="Collapse navigation sidebar"
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4B942]"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            }
          />
        </aside>
      </div>
    </>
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
        className="absolute inset-0 bg-[#061D40]/60 backdrop-blur-[2px]"
        aria-label="Close navigation menu overlay"
      />

      {/* Slide-out Navy Drawer Panel */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Drawer"
        className={`relative w-[240px] max-w-[82vw] h-full shadow-2xl transform transition-transform duration-200 ease-out ${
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
              className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4B942]"
            >
              <X className="w-5 h-5" />
            </button>
          }
        />
      </div>
    </div>
  );
};
