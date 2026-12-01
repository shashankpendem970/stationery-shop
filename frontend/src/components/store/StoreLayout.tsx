import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../common/Navbar';
import { Footer } from '../common/Footer';
import { MockBanner } from '../common/MockBanner';
import { DesktopSidebar, MobileNavDrawer } from '../common/SideNavDrawer';

export const StoreLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tabletSidebarOpen, setTabletSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex font-sans text-[#172033]">
      {/* Permanent Desktop (1024px–1920px+) & Collapsible Tablet (768px–1023px) Left Sidebar */}
      <DesktopSidebar
        tabletOpen={tabletSidebarOpen}
        onCloseTablet={() => setTabletSidebarOpen(false)}
      />

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <MockBanner />
        <Navbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          tabletSidebarOpen={tabletSidebarOpen}
          onToggleTabletSidebar={() => setTabletSidebarOpen((prev) => !prev)}
        />

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>

        <Footer />
      </div>

      {/* Mobile Slide-out Drawer (320px–767px) */}
      <MobileNavDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />
    </div>
  );
};
