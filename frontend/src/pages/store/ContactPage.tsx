import React from 'react';
import { MapPin, Phone, Clock, Mail, ExternalLink } from 'lucide-react';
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
                <p className="font-semibold text-[#082B59]">Maa Tarini Stationery &amp; Book House</p>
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
              <a
                href="mailto:tarini2023ent@gmail.com"
                aria-label="Email Maa Tarini Stationery & Book House at tarini2023ent@gmail.com"
                className="text-[#142B4D] hover:text-[#0D4380] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] rounded"
              >
                tarini2023ent@gmail.com
              </a>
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

        <div className="rounded-2xl bg-gradient-to-br from-[#061D40] to-[#082B59] text-white p-3 sm:p-3.5 space-y-2.5 flex flex-col border border-[#F4B942]/20 shadow-md h-full min-w-0">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h2 className="font-serif text-lg font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#F4B942] shrink-0" />
              <span>Find Our Store</span>
            </h2>
            <span className="text-[11px] font-medium text-[#F4B942]">
              Google Maps
            </span>
          </div>

          <div className="relative w-full min-w-0 h-[220px] sm:h-[260px] md:h-[300px] overflow-hidden rounded-xl border border-[#F4B942]/30 bg-[#0B1F3A] shadow-md">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3803.161556677327!2d78.48282347516977!3d17.595061583327524!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bcb85c8dc26127b%3A0x3514ae13ca07f755!2sMAA%20TARINI%20XEROX%20%26%20STATIONERY!5e0!3m2!1sen!2sin!4v1797140995108!5m2!1sen!2sin"
              title="Maa Tarini Stationery & Book House Location"
              width="100%"
              height="100%"
              style={{
                display: 'block',
                width: '100%',
                height: '100%',
                border: 0,
                maxWidth: 'none',
              }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
            />
            <a
              href="https://share.google/pXV6b5kSFfxvo5ix6"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open Maa Tarini Stationery & Book House in Google Maps for directions"
              className="group absolute inset-0 z-10 bg-transparent hover:bg-[#061D40]/15 transition-colors flex items-end justify-end p-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F4B942]"
            >
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#061D40]/90 text-[#F4B942] text-[11px] font-semibold border border-[#F4B942]/30 shadow-sm">
                <span>Open Maps</span>
                <ExternalLink className="w-3 h-3" />
              </span>
            </a>
          </div>

          <p className="text-xs text-[#F4B942] font-medium px-0.5">
            Click the map to get directions &rarr;
          </p>
        </div>
      </div>
    </div>
  );
};
