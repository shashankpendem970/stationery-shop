import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useLocation } from 'react-router-dom';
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
  Building2,
  SlidersHorizontal,
} from 'lucide-react';
import type { Service, ServiceCategory } from '../../types';
import { servicesApi } from '../../api/client';
import { ServiceEnquiryModal } from '../../components/store/ServiceEnquiryModal';
import { AssistedServicesSection } from '../../components/store/AssistedServicesSection';
import { EmptyState } from '../../components/common/StateView';

export const ServicesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [selectedServiceForQuote, setSelectedServiceForQuote] = useState<Service | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const activeCategory = searchParams.get('category') || 'all';
  const searchQuery = searchParams.get('q') || '';

  // Load Categories & Services
  useEffect(() => {
    let isMounted = true;

    Promise.all([
      servicesApi.getCategories(),
      servicesApi.getAll({ isActive: true }),
    ])
      .then(([cats, servs]) => {
        if (!isMounted) return;
        setCategories(cats);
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

  useEffect(() => {
    if (location.hash === '#assisted-services') {
      window.setTimeout(() => {
        document.getElementById('assisted-services')?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    }
  }, [location.hash]);

  const handleCategorySelect = (slug: string) => {
    const next = new URLSearchParams(searchParams);
    if (slug === 'all') {
      next.delete('category');
    } else {
      next.set('category', slug);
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

  // Filtered Services List
  const filteredServices = useMemo(() => {
    return services.filter((srv) => {
      // Category filter
      if (activeCategory !== 'all') {
        const matchesCategory =
          srv.categorySlug === activeCategory ||
          srv.serviceCategoryId === activeCategory;
        if (!matchesCategory) return false;
      }

      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const inName = srv.name.toLowerCase().includes(query);
        const inDesc = srv.description.toLowerCase().includes(query);
        const inCat = (srv.categoryName || '').toLowerCase().includes(query);
        if (!inName && !inDesc && !inCat) return false;
      }

      return true;
    });
  }, [services, activeCategory, searchQuery]);

  const openQuoteModal = (service: Service) => {
    setSelectedServiceForQuote(service);
    setIsModalOpen(true);
  };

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

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* Hero Banner */}
      <section className="bg-gradient-to-br from-[#0F294A] via-[#173B68] to-[#1E4E8C] text-white py-12 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
        
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-xs font-semibold text-[#DBEAFE] mb-4 backdrop-blur-sm">
            <Building2 className="w-3.5 h-3.5 text-[#93C5FD]" />
            <span>Maa Tarini Xerox &amp; Commercial Workshop</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-bold tracking-tight text-white max-w-3xl">
            Business Services &amp; Custom Job Workshop
          </h1>
          <p className="mt-3 text-[#DBEAFE] text-sm sm:text-base max-w-2xl leading-relaxed">
            Professional computerised rubber &amp; polymer stamps, high-speed offset &amp; digital printing, 
            and archival thesis binding. Fast turnaround, precision manufacturing, and customized quotation pricing.
          </p>

          {/* Quick value proposition badges */}
          <div className="mt-6 flex flex-wrap items-center gap-3 text-xs text-white/90 font-medium">
            <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg border border-white/15 backdrop-blur-sm">
              <Clock className="w-3.5 h-3.5 text-[#93C5FD]" />
              Express Same-Day Production Available
            </span>
            <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg border border-white/15 backdrop-blur-sm">
              <FileCheck2 className="w-3.5 h-3.5 text-[#86EFAC]" />
              Upload Digital Art &amp; Blueprints
            </span>
            <span className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-lg border border-white/15 backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-[#DBEAFE]" />
              30 Dedicated Commercial Services
            </span>
          </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        
        {/* Navigation & Search Bar */}
        <div className="glass-panel flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 p-3.5 sm:p-4 rounded-2xl border border-[#E2E8F0] shadow-xs min-w-0">
          
          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0 w-full md:flex-1 min-w-0">
            <button
              type="button"
              onClick={() => handleCategorySelect('all')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer border ${
                activeCategory === 'all'
                  ? 'bg-[#173B68] text-white border-[#173B68] shadow-xs'
                  : 'bg-white text-[#173B68] border-[#E2E8F0] hover:bg-[#DBEAFE] hover:border-[#93C5FD]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>All Services ({services.length})</span>
            </button>

            {categories.map((cat) => {
              const isActive = activeCategory === cat.slug;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.slug)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap cursor-pointer border ${
                    isActive
                      ? 'bg-[#173B68] text-white border-[#173B68] shadow-xs'
                      : 'bg-white text-[#173B68] border-[#E2E8F0] hover:bg-[#DBEAFE] hover:border-[#93C5FD]'
                  }`}
                >
                  {getCategoryIcon(cat.slug)}
                  <span>{cat.name}</span>
                  {cat.serviceCount !== undefined && (
                    <span
                      className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                        isActive ? 'bg-[#2563EB] text-white' : 'bg-[#EFF6FF] text-[#173B68]'
                      }`}
                    >
                      {cat.serviceCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-72 shrink-0">
            <input
              type="text"
              placeholder="Search services (e.g. stamp, banner, spiral)..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-white border border-[#E2E8F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033] placeholder-[#64748B]"
            />
            <Search className="w-4 h-4 text-[#173B68] absolute left-3 top-2.5 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="absolute right-2.5 top-2 text-xs text-[#64748B] hover:text-[#173B68] font-semibold"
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
            <p className="text-sm font-medium">Loading Maa Tarini business services catalog...</p>
          </div>
        )}

        {/* Error State */}
        {!isLoading && errorMsg && (
          <div className="bg-[#DC2626]/5 border border-[#DC2626]/20 text-[#DC2626] p-6 rounded-2xl text-center max-w-lg mx-auto my-12">
            <HelpCircle className="w-8 h-8 mx-auto text-[#DC2626] mb-2" />
            <h3 className="font-bold text-sm">{errorMsg}</h3>
            <p className="text-xs text-[#64748B] mt-1">Please ensure the backend API is up and running on port 5001.</p>
          </div>
        )}

        {/* Services Grid */}
        {!isLoading && !errorMsg && (
          <>
            {filteredServices.length === 0 ? (
              <EmptyState
                title="No Services Found"
                description={`No business services match "${searchQuery || activeCategory}". Try choosing another category or clearing your search.`}
                actionText="View All Services"
                onAction={() => {
                  setSearchParams({});
                }}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredServices.map((service) => {
                  return (
                    <article
                      key={service.id}
                      className="bg-white rounded-2xl border border-[#E2E8F0] shadow-xs hover:shadow-md hover:border-[#93C5FD] transition-all duration-200 flex flex-col justify-between p-5 group"
                    >
                      <div>
                        {/* Header: Category Badge & Icon */}
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#173B68] group-hover:bg-[#DBEAFE] transition-colors">
                            {getCategoryIcon(service.categorySlug)}
                            <span>{service.categoryName || 'Service'}</span>
                          </span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB] bg-[#EFF6FF] px-2 py-0.5 rounded border border-[#DBEAFE] shrink-0">
                            Custom Quoted
                          </span>
                        </div>

                        {/* Service Title */}
                        <h3 className="text-base font-bold text-[#172033] group-hover:text-[#173B68] transition-colors leading-snug">
                          {service.name}
                        </h3>

                        {/* Description */}
                        <p className="mt-2 text-xs text-[#64748B] leading-relaxed line-clamp-3">
                          {service.description}
                        </p>
                      </div>

                      {/* Card Footer */}
                      <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2.5">
                        <div className="text-[11px] text-[#64748B] font-medium">
                          <span>Tailored pricing</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => openQuoteModal(service)}
                          className="flex items-center gap-1.5 bg-[#173B68] hover:bg-[#102A4C] active:scale-95 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition-all shadow-xs cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Request Quote</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Government & Online Assistance Services */}
        <div className="mt-14 -mx-4 sm:-mx-6">
          <AssistedServicesSection id="assisted-services" />
        </div>

        {/* How The Quotation Process Works Section */}
        <section className="glass-panel mt-16 border border-[#E2E8F0] rounded-3xl p-6 sm:p-10 shadow-xs">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
              Transparent &amp; Reliable Process
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#173B68] mt-1">
              How Our Quotation System Works
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] mt-2">
              We never invent fixed prices for custom work. Every stamp, blueprint, or binding project receives a precise estimate based on your specific requirements.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] text-center shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#173B68] border border-[#DBEAFE] font-bold flex items-center justify-center mx-auto mb-3">
                1
              </div>
              <h3 className="font-bold text-sm text-[#172033]">Submit Specifications</h3>
              <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">
                Choose your service, specify quantity, stamp dimensions, ink color, or binding preferences, and upload your design files.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] text-center shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#173B68] border border-[#DBEAFE] font-bold flex items-center justify-center mx-auto mb-3">
                2
              </div>
              <h3 className="font-bold text-sm text-[#172033]">Expert Team Review</h3>
              <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">
                Our workshop supervisors inspect your files, determine material &amp; machine time, and prepare an honest, transparent quotation.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] text-center shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#173B68] border border-[#DBEAFE] font-bold flex items-center justify-center mx-auto mb-3">
                3
              </div>
              <h3 className="font-bold text-sm text-[#172033]">Production &amp; Delivery</h3>
              <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">
                Upon quotation acceptance, precision manufacturing begins with same-day store pickup or reliable postal delivery.
              </p>
            </div>
          </div>
        </section>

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
