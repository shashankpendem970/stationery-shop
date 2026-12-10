import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Clock, ShieldCheck, Printer, Stamp, BookMarked, ExternalLink } from 'lucide-react';
import { STOREFRONT_CATEGORY_GROUPS } from '../../data/storefrontNavigation';
import { SHOP_CONTACT } from '../../data/assistedServices';
import { BrandLogo } from './BrandLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#061D40] text-slate-300 pt-10 sm:pt-12 pb-8 border-t border-white/15">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-white/15">
          {/* Shop Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <BrandLogo
                heightClassName="h-16 sm:h-18"
                tone="dark"
                loading="lazy"
              />
              <div className="min-w-0">
                <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-white block">
                  Maa Tarini
                </span>
                <span className="text-[10px] text-[#F4B942] font-mono tracking-wider uppercase">
                  Stationery &amp; Book House
                </span>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Your trusted neighbourhood stationery and book shop in Medchal. For the past 6 years, we&apos;ve been providing quality stationery, school supplies, art materials, and office essentials for students, families, and professionals.
            </p>
            <p className="text-xs font-semibold text-[#DBEAFE] tracking-wide">
              Serving Medchal since 2020
            </p>
            <div className="pt-1 text-xs space-y-2.5 text-slate-300">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
                <a
                  href="https://share.google/pXV6b5kSFfxvo5ix6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-200 hover:text-[#DBEAFE] transition-colors underline decoration-slate-500 underline-offset-2 leading-relaxed inline-flex flex-wrap items-center gap-1"
                  aria-label="Open Maa Tarini Stationery & Book House location in Google Maps"
                >
                  <span>
                    Kandlakoya Road, Medchal, Kandlakoya, Hyderabad, Telangana – 501401, India
                  </span>
                  <ExternalLink className="w-3 h-3 text-[#60A5FA] shrink-0 inline" />
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#60A5FA] shrink-0" />
                <span>
                  Call us:{' '}
                  <a
                    href={SHOP_CONTACT.callHref}
                    aria-label={`Call Maa Tarini Stationery & Book House at ${SHOP_CONTACT.phoneDisplay}`}
                    className="text-slate-100 hover:text-[#DBEAFE] font-semibold underline decoration-slate-500 underline-offset-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA] rounded"
                  >
                    {SHOP_CONTACT.phoneDisplay}
                  </a>
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#60A5FA] shrink-0 mt-0.5" />
                <span>{SHOP_CONTACT.openingHours}</span>
              </div>
            </div>
          </div>

          {/* Product Categories */}
          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Shop by Category
            </h4>
            <ul className="space-y-2 text-xs sm:text-sm">
              {STOREFRONT_CATEGORY_GROUPS.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/?category=${cat.id}`}
                    className="text-slate-300 hover:text-[#F4B942] transition-colors inline-block py-0.5"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Commercial Workshop Services */}
          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Workshop Services
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link
                  to="/printing-binding?category=printing-services"
                  className="inline-flex items-center gap-2 text-slate-300 hover:text-[#93C5FD] transition-colors"
                >
                  <Printer className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                  <span>Digital &amp; Colour Printing</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/services?category=stamps-seals"
                  className="inline-flex items-center gap-2 text-slate-300 hover:text-[#93C5FD] transition-colors"
                >
                  <Stamp className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                  <span>Custom Stamps &amp; Seals</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/printing-binding?category=binding-services"
                  className="inline-flex items-center gap-2 text-slate-300 hover:text-[#93C5FD] transition-colors"
                >
                  <BookMarked className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                  <span>Thesis &amp; Spiral Binding</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/online-services"
                  className="inline-flex items-center gap-2 text-slate-300 hover:text-[#F4B942] transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#F4B942] shrink-0" />
                  <span>Online Services (Passport, PAN, EPFO)</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/admin"
                  className="text-[#93C5FD] hover:text-[#DBEAFE] font-medium inline-block pt-1"
                >
                  Staff POS &amp; Admin Console &rarr;
                </Link>
              </li>
            </ul>

            <div className="mt-6 pt-4 border-t border-[#1E3A63]">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Accepted In-Store &amp; Online
              </p>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                <span className="bg-white/10 px-2 py-0.5 rounded text-[#DBEAFE] border border-white/15">
                  UPI / QR
                </span>
                <span className="bg-white/10 px-2 py-0.5 rounded text-[#DBEAFE] border border-white/15">
                  Google Pay
                </span>
                <span className="bg-white/10 px-2 py-0.5 rounded text-[#DBEAFE] border border-white/15">
                  PhonePe
                </span>
                <span className="bg-white/10 px-2 py-0.5 rounded text-[#DBEAFE] border border-white/15">
                  Cash on Counter
                </span>
              </div>
            </div>
          </div>

          {/* Store Promise & Customer Care */}
          <div className="bg-white/6 p-4 rounded-2xl border border-white/15 space-y-3 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-[#DBEAFE] font-semibold text-xs uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-[#60A5FA] shrink-0" />
              <span>Maa Tarini Assurance</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Every notebook, pen, and art supply is checked for genuine brand authenticity with transparent GST billing and zero hidden markup.
            </p>
            <div className="text-[11px] text-slate-200 bg-[#0B1F3A]/80 p-3 rounded-xl border border-white/10 space-y-1.5">
              <p className="font-semibold text-white">Quick Customer Links</p>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                <Link to="/cart" className="text-[#93C5FD] hover:text-white hover:underline">
                  Shopping Cart
                </Link>
                <Link to="/printing-binding" className="text-[#93C5FD] hover:text-white hover:underline">
                  Request Quote
                </Link>
                <Link to="/pricing" className="text-[#93C5FD] hover:text-white hover:underline">
                  Pricing
                </Link>
                <Link to="/login" className="text-[#93C5FD] hover:text-white hover:underline">
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Credits & Copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 text-center sm:text-left">
          <p>
            &copy; 2026 Maa Tarini Stationery &amp; Book House. Serving Medchal since 2020.
          </p>
          <p>Kandlakoya Road, Medchal, Hyderabad, Telangana – 501401</p>
        </div>
      </div>
    </footer>
  );
};
