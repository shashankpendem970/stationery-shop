import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Clock, Mail, ExternalLink, Printer, ArrowRight } from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { SHOP_CONTACT } from '../../data/assistedServices';

export const ContactPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="glass-panel p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-5 border border-[#DFE6F0]">
        <BrandLogo heightClassName="h-24 sm:h-28" tone="light" />
        <div className="space-y-2 text-center sm:text-left">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#0D4380]">
            Get in Touch
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#082B59]">
            Contact Maa Tarini Stationery &amp; Book House
          </h1>
          <p className="text-xs sm:text-sm text-[#5B6E8C] max-w-2xl">
            Visit our Medchal store for school book lists, wholesale stationery orders, custom printing, rubber stamps, and lamination enquiries.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="font-serif text-lg font-bold text-[#082B59]">Store Address &amp; Hours</h2>
          <div className="space-y-3 text-xs sm:text-sm text-[#142B4D]">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#0D4380] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#082B59]">Kandlakoya Road Store</p>
                <p className="text-[#5B6E8C]">
                  Kandlakoya Road, Medchal, Kandlakoya, Hyderabad, Telangana – 501401, India
                </p>
                <a
                  href="https://share.google/pXV6b5kSFfxvo5ix6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#0D4380] font-semibold hover:underline mt-1.5"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <Phone className="w-4 h-4 text-[#0D4380] shrink-0" />
              <span>
                Call us:{' '}
                <a
                  href={SHOP_CONTACT.callHref}
                  aria-label={`Call Maa Tarini Stationery & Book House at ${SHOP_CONTACT.phoneDisplay}`}
                  className="font-semibold text-[#082B59] hover:text-[#0D4380] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] rounded"
                >
                  {SHOP_CONTACT.phoneDisplay}
                </a>
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <Mail className="w-4 h-4 text-[#0D4380] shrink-0" />
              <span>support@maatarinistationery.in</span>
            </div>

            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#0D4380] shrink-0 mt-0.5" />
              <span>{SHOP_CONTACT.openingHours}</span>
            </div>
          </div>

          <div className="pt-2">
            <a
              href={SHOP_CONTACT.callHref}
              aria-label={`Call Shop at ${SHOP_CONTACT.phoneDisplay}`}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-white hover:bg-[#F5F7FB] text-[#082B59] border border-[#082B59]/25 hover:border-[#082B59]/50 text-xs font-semibold shadow-xs transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] focus-visible:ring-offset-2"
            >
              <Phone className="w-4 h-4 text-[#082B59] shrink-0" />
              <span>Call Shop</span>
            </a>
          </div>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#061D40] to-[#082B59] text-white p-6 space-y-4 flex flex-col justify-between border border-white/15">
          <div className="space-y-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#F4B942]">
              <Printer className="w-4 h-4" /> Commercial Workshop Enquiries
            </span>
            <h2 className="font-serif text-xl font-bold text-white">
              Need Bulk Printing, Stamps, or Binding?
            </h2>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Submit your print specifications, quantity, or artwork PDF directly through our Workshop Services catalog and get a fast counter quotation.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <Link
              to="/printing-binding"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-[#F5F7FB] text-[#082B59] text-xs font-semibold transition-colors"
            >
              <span>Request a Quote</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold transition-colors"
            >
              <span>Back to Storefront</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
