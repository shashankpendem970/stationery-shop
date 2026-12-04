import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Printer,
  Copy,
  Palette,
  Layers,
  BookOpen,
  BookMarked,
  ScanLine,
  Maximize2,
  Zap,
  ShoppingBag,
  FileSpreadsheet,
  BadgeCheck,
  Percent,
  Clock,
  IndianRupee,
  MapPin,
  Lock,
  HeartHandshake,
  ArrowRight,
  Send,
  Loader2,
} from 'lucide-react';
import type { Service } from '../../types';
import { servicesApi } from '../../api/client';
import { ServiceEnquiryModal } from '../../components/store/ServiceEnquiryModal';

interface PricingItem {
  id: string;
  name: string;
  rate: string;
  icon: React.ComponentType<{ className?: string }>;
  serviceSlug?: string;
}

const PRINTING_AND_DOCUMENT_SERVICES: PricingItem[] = [
  {
    id: 'bw-xerox',
    name: 'Black & white Xerox',
    rate: '₹2 INR / page',
    icon: Copy,
    serviceSlug: 'bw-xerox-photocopying',
  },
  {
    id: 'colour-printing',
    name: 'Colour printing',
    rate: '₹5 INR / page',
    icon: Palette,
    serviceSlug: 'digital-colour-printing',
  },
  {
    id: 'lamination',
    name: 'Lamination',
    rate: 'From ₹40 INR',
    icon: Layers,
    serviceSlug: 'document-lamination',
  },
  {
    id: 'spiral-binding',
    name: 'Spiral binding',
    rate: 'From ₹20 INR',
    icon: BookOpen,
    serviceSlug: 'spiral-binding',
  },
  {
    id: 'thermal-binding',
    name: 'Thermal binding',
    rate: 'Book-style finish',
    icon: BookMarked,
    serviceSlug: 'soft-cover-perfect-binding',
  },
  {
    id: 'scanning',
    name: 'Scanning',
    rate: '₹5 INR / page',
    icon: ScanLine,
    serviceSlug: 'bw-xerox-photocopying',
  },
  {
    id: 'a3-prints',
    name: 'A3 size prints',
    rate: '₹10 INR / page',
    icon: Maximize2,
    serviceSlug: 'digital-colour-printing',
  },
  {
    id: 'urgent-handling',
    name: 'Urgent handling',
    rate: 'Additional ₹20 INR',
    icon: Zap,
    serviceSlug: 'bw-xerox-photocopying',
  },
];

const OTHER_SERVICES: PricingItem[] = [
  {
    id: 'stationery-items',
    name: 'Stationery items',
    rate: 'Best local rates',
    icon: ShoppingBag,
  },
  {
    id: 'online-job-applications',
    name: 'Online job applications',
    rate: 'Assisted counter service',
    icon: FileSpreadsheet,
  },
  {
    id: 'epfo-services',
    name: 'EPFO services (UAN/KYC)',
    rate: 'Assisted counter service',
    icon: BadgeCheck,
  },
];

const WHY_CHOOSE_US = [
  {
    title: 'Fast during busy hours',
    description: 'High-speed Xerox, print, and binding counters built for morning school & college rush.',
    icon: Clock,
  },
  {
    title: 'Know the price before you pay',
    description: 'Clear per-page rates, binding slabs, and urgent fees stated upfront with zero surprises.',
    icon: IndianRupee,
  },
  {
    title: 'Local and easy to reach',
    description: 'Conveniently located on Kandlakoya Road, Medchal for quick walk-in pickup.',
    icon: MapPin,
  },
  {
    title: 'Private file handling',
    description: 'Uploaded documents attach directly to your workshop enquiry for store staff printing and quoting.',
    icon: Lock,
  },
  {
    title: 'Friendly support',
    description: 'Helpful counter assistance for formatting, thesis finishing, applications, and KYC paperwork.',
    icon: HeartHandshake,
  },
];

export const PricingPage: React.FC = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;
    servicesApi
      .getAll({ isActive: true })
      .then((data) => {
        if (!isMounted) return;
        setServices(data);
      })
      .catch(() => {
        // Fallback links remain active if backend services cannot load
      })
      .finally(() => {
        if (isMounted) setServicesLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const printingAndBindingServices = useMemo(() => {
    const filtered = services.filter(
      (s) =>
        s.categorySlug === 'printing-services' || s.categorySlug === 'binding-services'
    );
    return filtered.length > 0 ? filtered : services;
  }, [services]);

  const defaultOrderService = useMemo(() => {
    return (
      services.find((s) => s.slug === 'bw-xerox-photocopying') ||
      printingAndBindingServices[0] ||
      services[0] ||
      null
    );
  }, [services, printingAndBindingServices]);

  const handleOpenOrder = (preferredSlug?: string) => {
    const matched = preferredSlug
      ? services.find((s) => s.slug === preferredSlug) || defaultOrderService
      : defaultOrderService;
    if (matched) {
      setSelectedService(matched);
      setIsModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] pb-14">
      {/* Header Banner */}
      <section className="max-w-[1280px] mx-auto px-3 sm:px-6 pt-4 sm:pt-6">
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#061D40] via-[#082B59] to-[#0D4380] text-white px-5 py-6 sm:px-8 sm:py-8 border border-white/15 shadow-[0_14px_40px_rgba(6,29,64,0.22)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-2.5 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#F4B942]/45 text-[#F4B942] text-[11px] font-bold uppercase tracking-[0.16em]">
                <Printer className="w-3.5 h-3.5" />
                <span>Counter Rate Card</span>
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
                Transparent Printing &amp; Service Pricing
              </h1>
              <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                Clear walk-in and online workshop rates at Maa Tarini Stationery &amp; Book House, Kandlakoya Road, Medchal.
              </p>
            </div>

            <div className="shrink-0 w-full md:w-auto">
              <button
                type="button"
                onClick={() => handleOpenOrder()}
                disabled={servicesLoading || !defaultOrderService}
                className="w-full md:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-[#F5F7FB] disabled:bg-white/70 text-[#082B59] font-bold text-xs sm:text-sm px-6 py-3 rounded-full shadow-md transition-all active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#F4B942]"
              >
                {servicesLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Place an Order</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Main Two-Column Desktop Layout (Pricing Left / Why Choose Us Right) */}
      <section className="max-w-[1280px] mx-auto px-3 sm:px-6 pt-6 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Pricing Tables + Bulk Discount */}
          <div className="lg:col-span-8 space-y-6 min-w-0">
            {/* Printing and Document Services Card */}
            <div className="glass-panel bg-white rounded-2xl border border-[#DFE6F0] overflow-hidden">
              <div className="px-4 sm:px-6 py-4 bg-[#082B59]/[0.03] border-b border-[#DFE6F0] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#082B59] text-[#F4B942] flex items-center justify-center shrink-0">
                    <Printer className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
                      Printing and Document Services
                    </h2>
                    <p className="text-[11px] text-[#5B6E8C]">
                      Standard counter rates for everyday copying, prints, scanning &amp; binding
                    </p>
                  </div>
                </div>
              </div>

              <ul className="divide-y divide-[#DFE6F0]">
                {PRINTING_AND_DOCUMENT_SERVICES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li
                      key={item.id}
                      className="px-4 sm:px-6 py-3.5 flex flex-col xs:flex-row sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F5F7FB]/80 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[#082B59]/[0.07] text-[#082B59] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-sm font-semibold text-[#142B4D]">
                          {item.name}
                        </span>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 pl-11 sm:pl-0 shrink-0">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#082B59]/[0.06] text-[#082B59] border border-[#DFE6F0] whitespace-nowrap">
                          {item.rate}
                        </span>
                        {item.serviceSlug && !servicesLoading && services.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleOpenOrder(item.serviceSlug)}
                            className="text-[11px] font-semibold text-[#0D4380] hover:text-[#082B59] hover:underline cursor-pointer whitespace-nowrap"
                          >
                            Order &rarr;
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Highlighted BULK DISCOUNT Card */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#061D40] via-[#082B59] to-[#0D4380] text-white p-5 sm:p-6 border border-[#F4B942]/60 shadow-[0_10px_28px_rgba(8,43,89,0.16)]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-[#F4B942] text-[#061D40] flex items-center justify-center shrink-0 shadow-xs">
                    <Percent className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-[0.18em] text-[#F4B942]">
                      BULK DISCOUNT
                    </span>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-white leading-snug">
                      Orders of 100+ pages receive 10% off automatically.
                    </h3>
                    <p className="text-xs text-white/80 leading-relaxed">
                      Applies automatically to eligible page-based printing orders of 100 or more pages (does not apply to unrelated retail stationery or assisted counter services).
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Other Services Card */}
            <div className="glass-panel bg-white rounded-2xl border border-[#DFE6F0] overflow-hidden">
              <div className="px-4 sm:px-6 py-4 bg-[#082B59]/[0.03] border-b border-[#DFE6F0] flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#082B59] text-[#F4B942] flex items-center justify-center shrink-0">
                  <BadgeCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
                    Other Services
                  </h2>
                  <p className="text-[11px] text-[#5B6E8C]">
                    In-store stationery essentials and assisted counter support
                  </p>
                </div>
              </div>

              <ul className="divide-y divide-[#DFE6F0]">
                {OTHER_SERVICES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li
                      key={item.id}
                      className="px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F5F7FB]/80 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-[#082B59]/[0.07] text-[#082B59] flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <span className="text-sm font-semibold text-[#142B4D]">
                          {item.name}
                        </span>
                      </div>

                      <div className="pl-11 sm:pl-0 shrink-0">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[#F5F7FB] text-[#082B59] border border-[#DFE6F0] whitespace-nowrap">
                          {item.rate}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* RIGHT COLUMN: Why Choose Us + Place an Order CTA */}
          <aside className="lg:col-span-4 space-y-5 min-w-0 lg:sticky lg:top-28">
            <div className="glass-panel bg-white rounded-2xl border border-[#DFE6F0] p-5 sm:p-6 space-y-5">
              <div className="border-b border-[#DFE6F0] pb-3.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0D4380]">
                  Maa Tarini Advantage
                </span>
                <h2 className="font-serif text-xl font-bold text-[#082B59] mt-0.5">
                  Why Choose Us
                </h2>
              </div>

              <ul className="space-y-4">
                {WHY_CHOOSE_US.map((benefit) => {
                  const Icon = benefit.icon;
                  return (
                    <li key={benefit.title} className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#082B59]/[0.07] text-[#082B59] flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#142B4D] leading-snug">
                          {benefit.title}
                        </h3>
                        <p className="text-xs text-[#5B6E8C] mt-0.5 leading-relaxed">
                          {benefit.description}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="pt-4 border-t border-[#DFE6F0] space-y-3">
                {defaultOrderService ? (
                  <button
                    type="button"
                    onClick={() => handleOpenOrder()}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#082B59] hover:bg-[#0D4380] text-white font-bold text-sm px-5 py-3 rounded-xl shadow-sm transition-all active:scale-[0.98] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0D4380]"
                  >
                    <Send className="w-4 h-4" />
                    <span>Place an Order</span>
                  </button>
                ) : (
                  <Link
                    to="/services"
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#082B59] hover:bg-[#0D4380] text-white font-bold text-sm px-5 py-3 rounded-xl shadow-sm transition-all"
                  >
                    <Send className="w-4 h-4" />
                    <span>Place an Order</span>
                  </Link>
                )}

                <div className="flex flex-col sm:flex-row lg:flex-col gap-2">
                  <Link
                    to="/services"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F5F7FB] hover:bg-[#DFE6F0]/60 text-[#082B59] border border-[#DFE6F0] text-xs font-semibold transition-colors"
                  >
                    <span>Explore All 30 Workshop Services</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to="/?view=all"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-[#F5F7FB] text-[#142B4D] border border-[#DFE6F0] text-xs font-semibold transition-colors"
                  >
                    <span>Browse Stationery Catalog</span>
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Existing Service Enquiry Modal wired to PostgreSQL /api/v1/enquiries */}
      <ServiceEnquiryModal
        service={selectedService}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        servicesList={printingAndBindingServices}
        onSelectService={(svc) => setSelectedService(svc)}
      />
    </div>
  );
};
