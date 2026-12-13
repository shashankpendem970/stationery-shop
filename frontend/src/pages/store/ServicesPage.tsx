import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Stamp,
  Printer,
  BookMarked,
  Search,
  Sparkles,
  FileCheck2,
  Clock,
  Send,
  Loader2,
  HelpCircle,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import type { Service } from '../../types';
import { servicesApi } from '../../api/client';
import { ServiceEnquiryModal } from '../../components/store/ServiceEnquiryModal';
import { EmptyState } from '../../components/common/StateView';
import { PrintingOrderPage } from './PrintingOrderPage';

type UnifiedCategoryFilter = 'all' | 'printing-services' | 'binding-services';

interface ServiceSectionBlockProps {
  id: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  items: Service[];
  onRequestQuote: (service: Service) => void;
}

const getCategoryIcon = (slug?: string) => {
  switch (slug) {
    case 'stamps-seals':
      return <Stamp className="w-4 h-4" />;
    case 'printing-services':
      return <Printer className="w-4 h-4" />;
    case 'binding-services':
      return <BookMarked className="w-4 h-4" />;
    default:
      return <Sparkles className="w-4 h-4" />;
  }
};

const ServiceCard: React.FC<{
  service: Service;
  onRequestQuote: (service: Service) => void;
}> = ({ service, onRequestQuote }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const isStampCard = service.categorySlug === 'stamps-seals';
  const hasDescription = Boolean(service.description?.trim());

  return (
    <article className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs hover:shadow-md hover:border-[#93C5FD] transition-all duration-200 flex flex-col justify-between p-5 group">
      <div>
        {/* Header: Category Badge & Custom Quoted Pill */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#173B68] group-hover:bg-[#DBEAFE] transition-colors">
            {getCategoryIcon(service.categorySlug)}
            <span>{service.categoryName || 'Service'}</span>
          </span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB] bg-[#EFF6FF] px-2 py-0.5 rounded border border-[#DBEAFE] shrink-0">
            Custom Quoted
          </span>
        </div>

        {/* Service Image (when local service asset is configured) */}
        {service.imageUrl?.startsWith('/images/services/') && (
          <div className="mb-3 rounded-xl bg-white border border-[#E2E8F0] p-2.5 flex items-center justify-center overflow-hidden">
            <img
              src={service.imageUrl}
              alt={service.name}
              loading="lazy"
              className="w-full h-44 sm:h-48 object-contain block select-none"
            />
          </div>
        )}

        {/* Service Title */}
        <h3 className="text-base font-bold text-[#172033] group-hover:text-[#173B68] transition-colors leading-snug">
          {service.name}
        </h3>

        {/* Description: hidden by default on Stamps & Seals until Show More is clicked */}
        {isStampCard ? (
          hasDescription && (
            <div>
              <div
                aria-hidden={!isExpanded}
                className={`grid transition-[grid-template-rows,opacity,margin] duration-200 ease-out ${
                  isExpanded
                    ? 'grid-rows-[1fr] opacity-100 mt-2'
                    : 'grid-rows-[0fr] opacity-0 mt-0'
                }`}
              >
                <div className="overflow-hidden">
                  <p className="text-xs text-[#64748B] leading-relaxed">
                    {service.description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                aria-expanded={isExpanded}
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#0D4380] hover:text-[#082B59] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] rounded"
              >
                <span>{isExpanded ? 'Show Less' : 'Show More'}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#D99B26] transition-transform duration-200 ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>
          )
        ) : (
          <p className="mt-2 text-xs text-[#64748B] leading-relaxed line-clamp-3">
            {service.description}
          </p>
        )}
      </div>

      {/* Card Footer */}
      <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2.5">
        <div className="text-[11px] text-[#64748B] font-medium">
          <span>Tailored pricing</span>
        </div>

        <button
          type="button"
          onClick={() => onRequestQuote(service)}
          className="flex items-center gap-1.5 bg-[#173B68] hover:bg-[#102A4C] active:scale-95 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-all shadow-xs cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Request Quote</span>
        </button>
      </div>
    </article>
  );
};

const QUOTATION_STEPS = [
  { number: 1, title: 'Submit Specifications' },
  { number: 2, title: 'Expert Team Review' },
  { number: 3, title: 'Production & Delivery' },
];

const QuotationProcessSection: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <section
    aria-labelledby="quotation-process-heading"
    className={`glass-panel border border-[#E2E8F0] rounded-2xl px-3 py-3 sm:px-6 sm:py-4 shadow-xs ${className}`.trim()}
  >
    <h2
      id="quotation-process-heading"
      className="text-center text-sm sm:text-base font-serif font-bold text-[#173B68] mb-3"
    >
      How Our Quotation System Works
    </h2>

    <div className="relative max-w-3xl mx-auto">
      {/* Thin horizontal connector line spanning from center of step 1 to center of step 3 */}
      <div
        aria-hidden="true"
        className="absolute top-4 left-[16.67%] right-[16.67%] h-[2px] bg-gradient-to-r from-[#082B59]/30 via-[#F4B942]/80 to-[#082B59]/30"
      />

      <div className="relative grid grid-cols-3 gap-2 sm:gap-4">
        {QUOTATION_STEPS.map((step) => (
          <div
            key={step.number}
            className="flex flex-col items-center text-center min-w-0"
          >
            <span className="relative z-10 w-8 h-8 rounded-full bg-[#082B59] text-[#F4B942] border-2 border-[#F4B942]/80 ring-4 ring-white text-xs font-bold flex items-center justify-center shadow-xs">
              {step.number}
            </span>
            <span className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#172033] leading-tight">
              {step.title}
            </span>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const ServiceSectionBlock: React.FC<ServiceSectionBlockProps> = ({
  id,
  title,
  subtitle,
  icon: Icon,
  items,
  onRequestQuote,
}) => (
  <section id={id} aria-labelledby={`${id}-heading`} className="space-y-4">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[#082B59] text-[#F4B942] flex items-center justify-center shrink-0 shadow-xs">
          <Icon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h2
            id={`${id}-heading`}
            className="text-xl sm:text-2xl font-serif font-bold text-[#082B59] leading-tight"
          >
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-[#5B6E8C] mt-0.5">{subtitle}</p>
        </div>
      </div>

      <span className="inline-flex items-center self-start sm:self-center px-3 py-1 rounded-full text-xs font-semibold bg-[#EFF6FF] text-[#173B68] border border-[#DBEAFE] shrink-0">
        {items.length} {items.length === 1 ? 'Service' : 'Services'}
      </span>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {items.map((service) => (
        <ServiceCard key={service.id} service={service} onRequestQuote={onRequestQuote} />
      ))}
    </div>
  </section>
);

export const ServicesPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const isStampsView = searchParams.get('category') === 'stamps-seals';

  if (!isStampsView) {
    return <PrintingOrderPage />;
  }

  return <StampsAndServicesCatalogView />;
};

const StampsAndServicesCatalogView: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedServiceForQuote, setSelectedServiceForQuote] = useState<Service | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const rawCategory = searchParams.get('category') || 'all';
  const isStampsView = rawCategory === 'stamps-seals';
  const activeUnifiedFilter: UnifiedCategoryFilter =
    rawCategory === 'printing-services' || rawCategory === 'binding-services'
      ? rawCategory
      : 'all';
  const searchQuery = searchParams.get('q') || '';

  // Load live Services from PostgreSQL API
  useEffect(() => {
    let isMounted = true;

    servicesApi
      .getAll({ isActive: true })
      .then((servs) => {
        if (!isMounted) return;
        setServices(servs);
        setErrorMsg(null);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.error('Failed to load services:', err);
        setErrorMsg('Unable to load business services from server.');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleUnifiedFilterSelect = (filter: UnifiedCategoryFilter) => {
    const next = new URLSearchParams(searchParams);
    if (filter === 'all') {
      next.delete('category');
    } else {
      next.set('category', filter);
    }
    setSearchParams(next);
  };

  const handleSearchChange = (val: string) => {
    const next = new URLSearchParams(searchParams);
    if (val.trim()) {
      next.set('q', val);
    } else {
      next.delete('q');
    }
    setSearchParams(next);
  };

  const matchesSearch = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    return (srv: Service): boolean => {
      if (!query) return true;
      return (
        srv.name.toLowerCase().includes(query) ||
        srv.description.toLowerCase().includes(query) ||
        (srv.categoryName || '').toLowerCase().includes(query)
      );
    };
  }, [searchQuery]);

  // Separate Printing & Binding records (unified Services) from independent Stamps & Seals records
  const allPrintingServices = useMemo(
    () => services.filter((srv) => srv.categorySlug === 'printing-services'),
    [services]
  );
  const allBindingServices = useMemo(
    () => services.filter((srv) => srv.categorySlug === 'binding-services'),
    [services]
  );
  const allStampServices = useMemo(
    () => services.filter((srv) => srv.categorySlug === 'stamps-seals'),
    [services]
  );

  const filteredPrintingServices = useMemo(
    () => allPrintingServices.filter(matchesSearch),
    [allPrintingServices, matchesSearch]
  );
  const filteredBindingServices = useMemo(
    () => allBindingServices.filter(matchesSearch),
    [allBindingServices, matchesSearch]
  );
  const filteredStampServices = useMemo(
    () => allStampServices.filter(matchesSearch),
    [allStampServices, matchesSearch]
  );

  const totalUnifiedCount = allPrintingServices.length + allBindingServices.length;
  const visiblePrinting =
    activeUnifiedFilter === 'all' || activeUnifiedFilter === 'printing-services'
      ? filteredPrintingServices
      : [];
  const visibleBinding =
    activeUnifiedFilter === 'all' || activeUnifiedFilter === 'binding-services'
      ? filteredBindingServices
      : [];
  const hasVisibleUnifiedResults = visiblePrinting.length > 0 || visibleBinding.length > 0;

  const openQuoteModal = (service: Service) => {
    setSelectedServiceForQuote(service);
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-[#0F294A] via-[#173B68] to-[#1E4E8C] text-white py-12 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-xs font-semibold text-[#DBEAFE] mb-4 backdrop-blur-sm">
            {isStampsView ? (
              <Stamp className="w-3.5 h-3.5 text-[#F4B942]" />
            ) : (
              <Printer className="w-3.5 h-3.5 text-[#F4B942]" />
            )}
            <span>
              {isStampsView
                ? 'Maa Tarini Custom Stamp Fabrication'
                : 'Maa Tarini Xerox & Commercial Workshop'}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold tracking-tight text-white max-w-3xl">
            {isStampsView ? 'Stamps & Seals' : 'Printing & Binding Services'}
          </h1>
          <p className="mt-3 text-[#DBEAFE] text-sm sm:text-base max-w-2xl leading-relaxed">
            {isStampsView
              ? 'Precision computerised rubber & polymer stamps, self-inking stamps, pre-inked flash stamps, and company round seals made to order.'
              : 'Professional printing, photocopying, document finishing and binding solutions for students, businesses and individuals.'}
          </p>

          {/* Quick value proposition badges */}
          <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-white/90 font-medium">
            {!isStampsView && (
              <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg border border-white/15 backdrop-blur-sm">
                <Clock className="w-3.5 h-3.5 text-[#93C5FD]" />
                Express Same-Day Production Available
              </span>
            )}
            <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg border border-white/15 backdrop-blur-sm">
              <FileCheck2 className="w-3.5 h-3.5 text-[#86EFAC]" />
              {isStampsView
                ? 'Upload Stamp Layout & Signatures'
                : 'Upload Digital Art & Blueprints'}
            </span>
            <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg border border-white/15 backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-[#DBEAFE]" />
              {isStampsView
                ? `${allStampServices.length} Custom Stamp & Seal Services`
                : `${totalUnifiedCount} Printing & Binding Services`}
            </span>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {isStampsView && <QuotationProcessSection className="mb-6" />}

        {/* Navigation & Search Bar */}
        <div className="glass-panel flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 p-3.5 sm:p-4 rounded-2xl border border-[#E2E8F0] shadow-xs min-w-0">
          {isStampsView ? (
            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#173B68] text-white border border-[#173B68] shadow-xs whitespace-nowrap">
                <Stamp className="w-3.5 h-3.5 text-[#F4B942]" />
                <span>Stamps &amp; Seals</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#2563EB] text-white">
                  {allStampServices.length}
                </span>
              </span>
            </div>
          ) : (
            <div
              role="group"
              aria-label="Service category filters"
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0 w-full md:flex-1 min-w-0"
            >
              <button
                type="button"
                onClick={() => handleUnifiedFilterSelect('all')}
                aria-pressed={activeUnifiedFilter === 'all'}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer border ${
                  activeUnifiedFilter === 'all'
                    ? 'bg-[#173B68] text-white border-[#173B68] shadow-xs'
                    : 'bg-white text-[#173B68] border-[#E2E8F0] hover:bg-[#DBEAFE] hover:border-[#93C5FD]'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>All Services ({totalUnifiedCount})</span>
              </button>

              <button
                type="button"
                onClick={() => handleUnifiedFilterSelect('printing-services')}
                aria-pressed={activeUnifiedFilter === 'printing-services'}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer border ${
                  activeUnifiedFilter === 'printing-services'
                    ? 'bg-[#173B68] text-white border-[#173B68] shadow-xs'
                    : 'bg-white text-[#173B68] border-[#E2E8F0] hover:bg-[#DBEAFE] hover:border-[#93C5FD]'
                }`}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Printing Services</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    activeUnifiedFilter === 'printing-services'
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#EFF6FF] text-[#173B68]'
                  }`}
                >
                  {allPrintingServices.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleUnifiedFilterSelect('binding-services')}
                aria-pressed={activeUnifiedFilter === 'binding-services'}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer border ${
                  activeUnifiedFilter === 'binding-services'
                    ? 'bg-[#173B68] text-white border-[#173B68] shadow-xs'
                    : 'bg-white text-[#173B68] border-[#E2E8F0] hover:bg-[#DBEAFE] hover:border-[#93C5FD]'
                }`}
              >
                <BookMarked className="w-3.5 h-3.5" />
                <span>Binding Services</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    activeUnifiedFilter === 'binding-services'
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#EFF6FF] text-[#173B68]'
                  }`}
                >
                  {allBindingServices.length}
                </span>
              </button>
            </div>
          )}

          {/* Search Input */}
          <div className="relative w-full md:w-72 shrink-0">
            <input
              type="text"
              placeholder={
                isStampsView
                  ? 'Search stamps & seals (e.g. round, flash)...'
                  : 'Search services (e.g. blueprint, spiral, thesis)...'
              }
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              aria-label={isStampsView ? 'Search stamps and seals' : 'Search services'}
              className="w-full pl-9 pr-14 py-2 text-xs bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033] placeholder-[#64748B]"
            />
            <Search className="w-4 h-4 text-[#173B68] absolute left-3 top-2.5 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="absolute right-2.5 top-2 text-xs text-[#64748B] hover:text-[#173B68] font-semibold cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="py-20 flex flex-col items-center justify-center text-[#64748B]">
            <Loader2 className="w-8 h-8 animate-spin text-[#2563EB] mb-3" />
            <p className="text-sm font-medium">
              {isStampsView
                ? 'Loading Maa Tarini stamps & seals catalog...'
                : 'Loading Maa Tarini printing & binding services catalog...'}
            </p>
          </div>
        )}

        {/* Error State */}
        {!isLoading && errorMsg && (
          <div className="bg-[#DC2626]/5 border border-[#DC2626]/20 text-[#DC2626] p-6 rounded-2xl text-center max-w-lg mx-auto my-12">
            <HelpCircle className="w-8 h-8 mx-auto text-[#DC2626] mb-2" />
            <h3 className="font-bold text-sm">{errorMsg}</h3>
            <p className="text-xs text-[#64748B] mt-1">
              Please ensure the backend API is up and running on port 5001.
            </p>
          </div>
        )}

        {/* Independent Stamps & Seals Grid */}
        {!isLoading && !errorMsg && isStampsView && (
          <>
            {filteredStampServices.length === 0 ? (
              <EmptyState
                title="No Stamps & Seals Found"
                description={`No stamps or seals match "${searchQuery}". Try clearing your search.`}
                actionText="View All Stamps & Seals"
                onAction={() => handleSearchChange('')}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredStampServices.map((service) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    onRequestQuote={openQuoteModal}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Unified Services Sections (Printing Services + Binding Services) */}
        {!isLoading && !errorMsg && !isStampsView && (
          <>
            {!hasVisibleUnifiedResults ? (
              <EmptyState
                title="No Services Found"
                description={`No business services match "${
                  searchQuery || activeUnifiedFilter
                }". Try choosing another filter or clearing your search.`}
                actionText="View All Services"
                onAction={() => setSearchParams({})}
              />
            ) : (
              <div className="space-y-12">
                {visiblePrinting.length > 0 && (
                  <ServiceSectionBlock
                    id="printing-services-section"
                    title="Printing Services"
                    subtitle="Colour laser printing, blueprints, thesis reports, visiting cards, and fast Xerox copying."
                    icon={Printer}
                    items={visiblePrinting}
                    onRequestQuote={openQuoteModal}
                  />
                )}

                {visibleBinding.length > 0 && (
                  <ServiceSectionBlock
                    id="binding-services-section"
                    title="Binding Services"
                    subtitle="Spiral, wire-o, soft-cover, and hardcover thesis binding with document lamination."
                    icon={BookMarked}
                    items={visibleBinding}
                    onRequestQuote={openQuoteModal}
                  />
                )}
              </div>
            )}
          </>
        )}

        {!isStampsView && <QuotationProcessSection className="mt-14" />}
      </div>

      {/* Quotation Request Modal */}
      <ServiceEnquiryModal
        service={selectedServiceForQuote}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedServiceForQuote(null);
        }}
      />
    </div>
  );
};
