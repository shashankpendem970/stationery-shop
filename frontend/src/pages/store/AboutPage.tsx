import React from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Printer,
  Stamp,
  BookMarked,
  Globe,
  FileCheck2,
  CreditCard,
  Landmark,
  MapPin,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { SHOP_CONTACT } from '../../data/assistedServices';
import { BUSINESS_TAGLINE } from '../../data/businessInfo';

const ABOUT_SERVICES = [
  {
    title: 'Digital & Colour Printing',
    description: 'High-speed A4/A3 B&W and colour printing, handouts, and project reports.',
    to: '/printing-binding?category=printing-services',
    icon: Printer,
  },
  {
    title: 'Custom Stamps & Seals',
    description: 'Self-inking, pre-inked, and wooden rubber stamps for offices and schools.',
    to: '/services?category=stamps-seals',
    icon: Stamp,
  },
  {
    title: 'Thesis & Spiral Binding',
    description: 'Spiral, thermal, hardbound thesis binding, and document lamination.',
    to: '/printing-binding?category=binding-services',
    icon: BookMarked,
  },
  {
    title: 'Online Services',
    description: 'Guided portal filings, government applications, and document support.',
    to: '/online-services',
    icon: Globe,
  },
  {
    title: 'Passport Services',
    description: 'Fresh, renewal, Tatkaal, and minor Passport Seva filing assistance.',
    to: '/online-services?q=Passport',
    icon: FileCheck2,
  },
  {
    title: 'PAN Services',
    description: 'New PAN card applications, corrections, and reprint assistance.',
    to: '/online-services?q=PAN',
    icon: CreditCard,
  },
  {
    title: 'EPFO Services',
    description: 'UAN activation, KYC updates, and PF withdrawal / transfer guidance.',
    to: '/online-services?q=EPFO',
    icon: Landmark,
  },
];

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* 1. Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#061D40] via-[#082B59] to-[#0D4380] text-white p-6 sm:p-8 border border-white/15 shadow-lg">
        <div className="flex flex-col md:flex-row items-center gap-6">
          <BrandLogo heightClassName="h-28 sm:h-36" tone="dark" />
          <div className="space-y-3 text-center md:text-left">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-widest text-[#F4B942]">
              {BUSINESS_TAGLINE}
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight">
              Maa Tarini Stationery &amp; Book House
            </h1>
            <p className="text-xs sm:text-sm text-white/85 max-w-2xl leading-relaxed">
              Your neighbourhood stationery, school &amp; college books, art material, and commercial Xerox &amp; printing workshop on Kandlakoya Road, Medchal, Hyderabad.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Visit Our Medchal Store */}
      <section className="glass-panel p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif text-lg font-bold text-[#082B59] flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#0D4380]" /> Visit Our Medchal Store
          </h2>
          <p className="text-xs text-[#5B6E8C]">
            Kandlakoya Road, Medchal, Hyderabad, Telangana – 501401
          </p>
          <p className="text-xs text-[#142B4D] flex items-center gap-1.5 pt-0.5">
            <Clock className="w-3.5 h-3.5 text-[#0D4380]" />
            <span>{SHOP_CONTACT.openingHours}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/?view=all"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#082B59] hover:bg-[#0D4380] text-white text-xs font-semibold transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Browse Products</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/printing-binding"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#DFE6F0] hover:border-[#0D4380] text-[#082B59] text-xs font-semibold transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Printing &amp; Binding</span>
          </Link>
        </div>
      </section>

      {/* 3. Our Services */}
      <section aria-labelledby="about-services-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0D4380]">
              Store &amp; Workshop Solutions
            </span>
            <h2
              id="about-services-heading"
              className="font-serif text-xl sm:text-2xl font-bold text-[#082B59] mt-0.5"
            >
              Our Services
            </h2>
          </div>
          <div className="hidden sm:block h-0.5 w-16 rounded-full bg-[#F4B942]" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {ABOUT_SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <Link
                key={service.title}
                to={service.to}
                className="group bg-white border border-[#E2E8F0] rounded-2xl p-4 sm:p-5 shadow-[0_2px_10px_rgba(8,43,89,0.05)] hover:border-[#0D4380]/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3 h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380]"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#082B59] text-[#F4B942] flex items-center justify-center shadow-xs group-hover:bg-[#0D4380] transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-serif font-bold text-sm sm:text-[15px] text-[#082B59] leading-snug group-hover:text-[#0D4380] transition-colors">
                      {service.title}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-[#5B6E8C] leading-relaxed">
                      {service.description}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0D4380] group-hover:text-[#082B59] pt-1">
                  <span>Explore</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
