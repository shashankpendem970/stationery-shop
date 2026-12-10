import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Globe, MessageCircle, Phone, Search } from 'lucide-react';
import { AssistedServicesSection } from '../../components/store/AssistedServicesSection';
import { ASSISTED_SERVICES, SHOP_CONTACT, buildWhatsAppUrl } from '../../data/assistedServices';
import { EmptyState } from '../../components/common/StateView';

export const OnlineServicesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('q') || '';

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const matchCount = trimmedQuery
    ? ASSISTED_SERVICES.filter(
        (srv) =>
          srv.title.toLowerCase().includes(trimmedQuery) ||
          srv.subtitle.toLowerCase().includes(trimmedQuery) ||
          srv.description.toLowerCase().includes(trimmedQuery) ||
          srv.categoryBadge.toLowerCase().includes(trimmedQuery) ||
          srv.features.some((f) => f.toLowerCase().includes(trimmedQuery))
      ).length
    : ASSISTED_SERVICES.length;

  const handleSearchChange = (val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val.trim()) {
      next.set('q', val);
    } else {
      next.delete('q');
    }
    setSearchParams(next);
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] pb-16">
      {/* Navy & Gold Hero Banner */}
      <section className="bg-gradient-to-br from-[#061D40] via-[#082B59] to-[#0D4380] text-white py-10 sm:py-12 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

        <div className="max-w-[1280px] mx-auto px-0 sm:px-3 relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-[#F4B942]/45 text-xs font-semibold text-[#F4B942] backdrop-blur-sm">
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>Assisted Counter Support</span>
            </span>

            <h1
              id="online-services-heading"
              className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold tracking-tight text-white"
            >
              Online Services
            </h1>

            <p className="text-[#DBEAFE] text-sm sm:text-base leading-relaxed">
              Easy and reliable assistance with government applications, online forms and digital services.
            </p>

            <p className="text-xs sm:text-sm text-white/90 font-medium flex items-center gap-1.5 pt-0.5">
              <Phone className="w-3.5 h-3.5 text-[#F4B942] shrink-0" />
              <span>
                Call us:{' '}
                <a
                  href={SHOP_CONTACT.callHref}
                  aria-label={`Call Maa Tarini Stationery & Book House at ${SHOP_CONTACT.phoneDisplay}`}
                  className="font-bold text-white hover:text-[#F4B942] underline decoration-[#F4B942]/60 underline-offset-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4B942] rounded"
                >
                  {SHOP_CONTACT.phoneDisplay}
                </a>
              </span>
            </p>
          </div>

          {/* Primary Actions: Call Shop & WhatsApp Help */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full sm:w-auto">
            <a
              href={SHOP_CONTACT.callHref}
              aria-label={`Call Shop at ${SHOP_CONTACT.phoneDisplay}`}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-[#F5F7FB] text-[#082B59] text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4B942] whitespace-nowrap"
            >
              <Phone className="w-4 h-4 text-[#082B59] shrink-0" />
              <span>Call Shop</span>
            </a>

            <a
              href={buildWhatsAppUrl(SHOP_CONTACT.generalWhatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Get WhatsApp Help from Maa Tarini Stationery & Book House"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4B942] whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>WhatsApp Help</span>
            </a>
          </div>
        </div>
      </section>

      {/* Search Bar */}
      <div className="max-w-[1280px] mx-auto px-3 sm:px-6 pt-6 pb-6">
        <div className="glass-panel bg-white p-3.5 sm:p-4 rounded-2xl border border-[#DFE6F0] flex items-center">
          <div className="relative w-full sm:max-w-md">
            <input
              type="text"
              placeholder="Search Passport, PAN, Job forms, EPFO..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              aria-label="Search online services"
              className="w-full pl-9 pr-14 py-2 text-xs bg-white border border-[#DFE6F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0D4380] text-[#142B4D] placeholder-[#5B6E8C]"
            />
            <Search className="w-4 h-4 text-[#082B59] absolute left-3 top-2.5 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="absolute right-2.5 top-2 text-xs text-[#5B6E8C] hover:text-[#082B59] font-semibold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Existing Assisted Services Content & Cards */}
      {matchCount === 0 ? (
        <div className="max-w-[1280px] mx-auto px-3 sm:px-6">
          <EmptyState
            title="No Online Services Found"
            description={`No online assistance categories match "${searchQuery}". Try clearing your search.`}
            actionText="View All Online Services"
            onAction={() => handleSearchChange('')}
          />
        </div>
      ) : (
        <AssistedServicesSection
          id="online-services"
          showHeaderCard={false}
          searchQuery={searchQuery}
        />
      )}
    </div>
  );
};
