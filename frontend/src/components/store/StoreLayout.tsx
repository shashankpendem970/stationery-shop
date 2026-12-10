import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../common/Navbar';
import { Footer } from '../common/Footer';
import { MockBanner } from '../common/MockBanner';
import { DesktopSidebar, MobileNavDrawer } from '../common/SideNavDrawer';
import { MobileBottomNav } from '../common/MobileBottomNav';
import { FloatingWhatsAppButton } from './FloatingWhatsAppButton';
import { StoreNavigationProvider } from '../../context/StoreNavigationContext';

export const StoreLayout: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tabletSidebarOpen, setTabletSidebarOpen] = useState(false);

  return (
    <StoreNavigationProvider>
      <div className="min-h-screen bg-[#F5F7FB] font-sans text-[#142B4D]">
      {/* Fixed Desktop (210px) & Collapsible Tablet Left Sidebar */}
      <DesktopSidebar
        tabletOpen={tabletSidebarOpen}
        onCloseTablet={() => setTabletSidebarOpen(false)}
      />

      {/* Main Content Shell (offset 210px on lg+ so fixed sidebar never overlaps) */}
      <div className="lg:pl-[210px] min-w-0 flex flex-col min-h-screen pb-20 md:pb-0">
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

      {/* Mobile Slide-out Drawer (320px-767px) */}
      <MobileNavDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      {/* Fixed Mobile Bottom Navigation Bar */}
      <MobileBottomNav />

      {/* Floating WhatsApp Enquiry Button */}
      <FloatingWhatsAppButton />
      </div>
    </StoreNavigationProvider>
  );
};
