import React from 'react';
import {
  Phone,
  MessageCircle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  ASSISTED_SERVICES,
  SHOP_CONTACT,
  buildWhatsAppUrl,
} from '../../data/assistedServices';
import { ExpandableOnlineServiceCard } from './ExpandableOnlineServiceCard';

interface AssistedServicesSectionProps {
  /** Anchor ID for navigation links (defaults to 'assisted-services') */
  id?: string;
  /** Optional compact mode used on /online-services where the page hero already displays the heading & CTAs */
  showHeaderCard?: boolean;
  /** Optional search query to filter online service cards */
  searchQuery?: string;
}

export const AssistedServicesSection: React.FC<AssistedServicesSectionProps> = ({
  id = 'assisted-services',
  showHeaderCard = true,
  searchQuery = '',
}) => {
  const trimmedQuery = searchQuery.trim().toLowerCase();
  const visibleServices = trimmedQuery
    ? ASSISTED_SERVICES.filter(
        (srv) =>
          srv.title.toLowerCase().includes(trimmedQuery) ||
          srv.subtitle.toLowerCase().includes(trimmedQuery) ||
          srv.description.toLowerCase().includes(trimmedQuery) ||
          srv.categoryBadge.toLowerCase().includes(trimmedQuery) ||
          srv.features.some((f) => f.toLowerCase().includes(trimmedQuery))
      )
    : ASSISTED_SERVICES;

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="max-w-[1280px] mx-auto px-3 sm:px-6"
    >
      {/* Section Header Container */}
      {showHeaderCard && (
        <div className="glass-panel bg-white border border-[#DFE6F0] rounded-2xl sm:rounded-3xl p-5 sm:p-8 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#082B59]/[0.07] border border-[#082B59]/15 text-[#082B59] text-[11px] font-bold uppercase tracking-[0.16em]">
                <Sparkles className="w-3.5 h-3.5 text-[#F4B942]" />
                <span>ASSISTED COUNTER SUPPORT</span>
              </span>

              <h2
                id={`${id}-heading`}
                className="font-serif text-2xl sm:text-3xl font-bold text-[#082B59] tracking-tight"
              >
                Online Services
              </h2>

              <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
                Easy and reliable assistance with government applications, online forms and digital services. Avoid application errors, document upload problems and complicated portal steps right at our Kandlakoya counter.
              </p>

              <p className="text-xs sm:text-sm text-[#142B4D] font-medium flex items-center gap-1.5 pt-0.5">
                <Phone className="w-3.5 h-3.5 text-[#082B59] shrink-0" />
                <span>
                  Call us:{' '}
                  <a
                    href={SHOP_CONTACT.callHref}
                    aria-label={`Call Maa Tarini Stationery & Book House at ${SHOP_CONTACT.phoneDisplay}`}
                    className="font-bold text-[#082B59] hover:text-[#0D4380] underline decoration-[#082B59]/30 underline-offset-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] rounded"
                  >
                    {SHOP_CONTACT.phoneDisplay}
                  </a>
                </span>
              </p>
            </div>

            {/* Action Buttons: Call Shop & WhatsApp Help */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full sm:w-auto">
              <a
                href={SHOP_CONTACT.callHref}
                aria-label={`Call Shop at ${SHOP_CONTACT.phoneDisplay}`}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-[#F5F7FB] text-[#082B59] border border-[#082B59]/25 hover:border-[#082B59]/50 text-xs sm:text-sm font-semibold shadow-xs transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] focus-visible:ring-offset-2 whitespace-nowrap"
              >
                <Phone className="w-4 h-4 text-[#082B59] shrink-0" />
                <span>Call Shop</span>
              </a>

              <a
                href={buildWhatsAppUrl(SHOP_CONTACT.generalWhatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Get WhatsApp Help from Maa Tarini Stationery & Book House"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white border border-transparent text-xs sm:text-sm font-semibold shadow-xs transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#158034] focus-visible:ring-offset-2 whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp Help</span>
              </a>
            </div>
          </div>

          {/* Privacy, Portal OTP & Independence Notice */}
          <div className="mt-5 pt-4 border-t border-[#DFE6F0] flex items-start gap-2.5 text-xs text-[#5B6E8C]">
            <ShieldAlert className="w-4 h-4 text-[#082B59] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong className="text-[#142B4D]">Counter Privacy &amp; Portal Policy:</strong> Customers personally enter their own government portal passwords and OTPs. Sensitive Aadhaar, PAN, and passport documents are not stored online by this website. All assistance is independent counter filing guidance through official portals without any guarantee of approval or instant issuance.
            </p>
          </div>
        </div>
      )}

      {/* 2x2 Responsive Grid of Expandable Assisted Service Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        {visibleServices.map((service) => (
          <ExpandableOnlineServiceCard key={service.id} service={service} />
        ))}
      </div>
    </section>
  );
};
