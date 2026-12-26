import React from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Phone,
  Clock,
  MessageCircle,
  ExternalLink,
  ShieldCheck,
  FileText,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import { SHOP_CONTACT, buildWhatsAppUrl } from '../../data/assistedServices';
import { BUSINESS_TAGLINE } from '../../data/businessInfo';
import { BrandLogo } from './BrandLogo';

const GOOGLE_MAPS_URL = 'https://share.google/pXV6b5kSFfxvo5ix6';
const SHOP_ADDRESS =
  'Kandlakoya Road, Medchal, Kandlakoya, Hyderabad, Telangana – 501401, India';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#061D40] text-slate-300 pt-10 sm:pt-12 pb-8 border-t border-[#F4B942]/30">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
        {/* Three Main Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-10">
          {/* Column 1: About Our Shop */}
          <div className="md:col-span-2 lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <BrandLogo
                heightClassName="h-14 sm:h-16"
                tone="dark"
                loading="lazy"
              />
              <div className="min-w-0">
                <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-white block">
                  Maa Tarini
                </span>
                <span className="text-[11px] text-[#F4B942] font-mono tracking-wider uppercase block">
                  Xerox &amp; Stationery
                </span>
              </div>
            </div>

            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4B942]/10 border border-[#F4B942]/30 text-[#F4B942] text-xs font-semibold tracking-wide">
              <span>{BUSINESS_TAGLINE}</span>
            </div>

            <div className="pt-1 text-xs sm:text-[13px] space-y-3 text-slate-300">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#F4B942] shrink-0 mt-0.5" />
                <a
                  href={GOOGLE_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-200 hover:text-[#F4B942] transition-colors leading-relaxed"
                  aria-label="Open Maa Tarini Xerox & Stationery location in Google Maps"
                >
                  {SHOP_ADDRESS}
                </a>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#F4B942] shrink-0" />
                <a
                  href={SHOP_CONTACT.callHref}
                  aria-label={`Call Maa Tarini Xerox & Stationery at ${SHOP_CONTACT.phoneDisplay}`}
                  className="text-slate-100 hover:text-[#F4B942] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4B942] rounded"
                >
                  +91 {SHOP_CONTACT.phoneDisplay}
                </a>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#F4B942] shrink-0 mt-0.5" />
                <span>{SHOP_CONTACT.openingHours}</span>
              </div>
            </div>
          </div>

          {/* Column 2: Legal */}
          <div className="lg:col-span-4">
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4 pb-2 border-b border-[#F4B942]/30 inline-block">
              Legal
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <Link
                  to="/privacy-policy"
                  className="group inline-flex items-center gap-2.5 text-slate-300 hover:text-[#F4B942] transition-all duration-200 hover:translate-x-0.5 py-0.5 text-left"
                >
                  <ShieldCheck className="w-4 h-4 text-[#F4B942] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span>Privacy Policy</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/terms-and-conditions"
                  className="group inline-flex items-center gap-2.5 text-slate-300 hover:text-[#F4B942] transition-all duration-200 hover:translate-x-0.5 py-0.5 text-left"
                >
                  <FileText className="w-4 h-4 text-[#F4B942] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span>Terms &amp; Conditions</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/refund-cancellation-policy"
                  className="group inline-flex items-center gap-2.5 text-slate-300 hover:text-[#F4B942] transition-all duration-200 hover:translate-x-0.5 py-0.5 text-left"
                >
                  <RotateCcw className="w-4 h-4 text-[#F4B942] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span>Refund &amp; Cancellation Policy</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/disclaimer"
                  className="group inline-flex items-center gap-2.5 text-slate-300 hover:text-[#F4B942] transition-all duration-200 hover:translate-x-0.5 py-0.5 text-left"
                >
                  <AlertCircle className="w-4 h-4 text-[#F4B942] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span>Disclaimer</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Contact Us */}
          <div className="lg:col-span-3">
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4 pb-2 border-b border-[#F4B942]/30 inline-block">
              Contact Us
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <a
                  href={SHOP_CONTACT.callHref}
                  className="group inline-flex items-center gap-2.5 text-slate-300 hover:text-[#F4B942] transition-all duration-200 hover:translate-x-0.5 py-0.5"
                >
                  <Phone className="w-4 h-4 text-[#F4B942] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span>Call Us ({SHOP_CONTACT.phoneDisplay})</span>
                </a>
              </li>
              <li>
                <a
                  href={buildWhatsAppUrl(SHOP_CONTACT.generalWhatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2.5 text-slate-300 hover:text-[#F4B942] transition-all duration-200 hover:translate-x-0.5 py-0.5"
                >
                  <MessageCircle className="w-4 h-4 text-[#F4B942] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span>WhatsApp</span>
                  <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
                </a>
              </li>
              <li>
                <a
                  href={GOOGLE_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-2.5 text-slate-300 hover:text-[#F4B942] transition-all duration-200 hover:translate-x-0.5 py-0.5"
                >
                  <MapPin className="w-4 h-4 text-[#F4B942] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span>Get Directions</span>
                  <ExternalLink className="w-3 h-3 opacity-60 shrink-0" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Thin Divider & Bottom Credits */}
        <div className="pt-6 border-t border-[#F4B942]/25 flex flex-col sm:flex-row items-center justify-between gap-4 sm:pr-[68px] md:pr-24 text-xs text-slate-400 text-center sm:text-left">
          <p>
            &copy; 2026 Maa Tarini Xerox &amp; Stationery. All Rights Reserved.
          </p>
          <div className="shrink-0 flex items-center justify-center sm:justify-end">
            <img
              src="/images/shyra-logo.webp"
              alt="SHYRA Integrated Solutions"
              width={2000}
              height={1000}
              className="w-[136px] sm:w-[144px] md:w-[168px] lg:w-[200px] h-auto object-contain block bg-transparent select-none"
              loading="lazy"
              decoding="async"
              draggable={false}
            />
          </div>
        </div>
      </div>
    </footer>
  );
};
