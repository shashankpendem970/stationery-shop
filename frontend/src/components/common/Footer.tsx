import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Phone,
  Clock,
  MessageCircle,
  ExternalLink,
  ShieldCheck,
  FileText,
  RotateCcw,
  X,
} from 'lucide-react';
import { SHOP_CONTACT, buildWhatsAppUrl } from '../../data/assistedServices';
import { BUSINESS_TAGLINE } from '../../data/businessInfo';
import { BrandLogo } from './BrandLogo';

const GOOGLE_MAPS_URL = 'https://share.google/pXV6b5kSFfxvo5ix6';
const SHOP_ADDRESS =
  'Kandlakoya Road, Medchal, Kandlakoya, Hyderabad, Telangana – 501401, India';

type LegalDocKey = 'privacy' | 'terms' | 'refund';

const LEGAL_DOCS: Record<
  LegalDocKey,
  { title: string; updated: string; paragraphs: string[] }
> = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'Effective 2026',
    paragraphs: [
      'Maa Tarini Stationery & Book House respects your privacy. We collect only the contact details, delivery address, and order information necessary to process your stationery orders, printing & binding requests, and assisted online services.',
      'Uploaded printing documents are stored in private server storage solely for fulfilling your print job and are not shared with third parties.',
      `For any privacy questions or data removal requests, please call us at ${SHOP_CONTACT.phoneDisplay} or visit our store in Medchal.`,
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updated: 'Effective 2026',
    paragraphs: [
      'All stationery prices, printing rates, and service fees are displayed transparently in Indian Rupees (INR). Product availability is subject to live store stock.',
      'For printing, binding, and custom stamp orders, customers are responsible for verifying document formatting, page counts, and spelling before final confirmation.',
      'Assisted online services (Passport, PAN, EPFO, and portal filings) are provided as guidance and filing support; official processing timelines depend on the respective government portals.',
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    updated: 'Effective 2026',
    paragraphs: [
      'Stationery items purchased in-store or online may be exchanged or refunded within 7 days if unused, unopened, and accompanied by the original bill.',
      'Custom printing, binding, lamination, and custom rubber stamp orders cannot be cancelled or refunded once production has started, except in cases of store-side print defects.',
      `To request a cancellation or report an issue with your order, please contact us at ${SHOP_CONTACT.phoneDisplay} during store hours (${SHOP_CONTACT.openingHours}).`,
    ],
  },
};

export const Footer: React.FC = () => {
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocKey | null>(null);

  useEffect(() => {
    if (!activeLegalDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveLegalDoc(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeLegalDoc]);

  const activeDoc = activeLegalDoc ? LEGAL_DOCS[activeLegalDoc] : null;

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
                  Stationery &amp; Book House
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
                  aria-label="Open Maa Tarini Stationery & Book House location in Google Maps"
                >
                  {SHOP_ADDRESS}
                </a>
              </div>

              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#F4B942] shrink-0" />
                <a
                  href={SHOP_CONTACT.callHref}
                  aria-label={`Call Maa Tarini Stationery & Book House at ${SHOP_CONTACT.phoneDisplay}`}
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
                <button
                  type="button"
                  onClick={() => setActiveLegalDoc('privacy')}
                  className="group inline-flex items-center gap-2.5 text-slate-300 hover:text-[#F4B942] transition-all duration-200 hover:translate-x-0.5 py-0.5 cursor-pointer text-left"
                >
                  <ShieldCheck className="w-4 h-4 text-[#F4B942] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span>Privacy Policy</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveLegalDoc('terms')}
                  className="group inline-flex items-center gap-2.5 text-slate-300 hover:text-[#F4B942] transition-all duration-200 hover:translate-x-0.5 py-0.5 cursor-pointer text-left"
                >
                  <FileText className="w-4 h-4 text-[#F4B942] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span>Terms &amp; Conditions</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveLegalDoc('refund')}
                  className="group inline-flex items-center gap-2.5 text-slate-300 hover:text-[#F4B942] transition-all duration-200 hover:translate-x-0.5 py-0.5 cursor-pointer text-left"
                >
                  <RotateCcw className="w-4 h-4 text-[#F4B942] shrink-0 transition-transform duration-200 group-hover:scale-110" />
                  <span>Refund &amp; Cancellation Policy</span>
                </button>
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
        <div className="pt-6 border-t border-[#F4B942]/25 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-slate-400 text-center sm:text-left">
          <p>
            &copy; 2026 Maa Tarini Stationery &amp; Book House. All Rights Reserved.
          </p>
          <p className="text-slate-300">
            Website designed, built &amp; managed by{' '}
            <span className="text-[#F4B942] font-semibold">Shashank &amp; Surya</span>
          </p>
        </div>
      </div>

      {/* Legal Policy Modal */}
      {activeDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-legal-title"
          onClick={() => setActiveLegalDoc(null)}
        >
          <div
            className="bg-white text-[#142B4D] rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-[#DFE6F0] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#DFE6F0]">
              <div>
                <h3
                  id="footer-legal-title"
                  className="text-lg font-serif font-bold text-[#082B59]"
                >
                  {activeDoc.title}
                </h3>
                <p className="text-[11px] text-[#5B6E8C] mt-0.5">
                  Maa Tarini Stationery &amp; Book House &bull; {activeDoc.updated}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveLegalDoc(null)}
                aria-label="Close legal dialog"
                className="p-1.5 rounded-lg text-[#5B6E8C] hover:text-[#082B59] hover:bg-[#F5F7FB] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs sm:text-sm text-[#334155] leading-relaxed">
              {activeDoc.paragraphs.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
