import React from 'react';
import {
  Phone,
  MessageCircle,
  CheckCircle2,
  ShieldAlert,
  Sparkles,
  FileCheck2,
  Info,
} from 'lucide-react';
import {
  ASSISTED_SERVICES,
  SHOP_CONTACT,
  buildWhatsAppUrl,
} from '../../data/assistedServices';

interface AssistedServicesSectionProps {
  /** Anchor ID for navigation links (defaults to 'assisted-services') */
  id?: string;
}

export const AssistedServicesSection: React.FC<AssistedServicesSectionProps> = ({
  id = 'assisted-services',
}) => {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="max-w-[1280px] mx-auto px-3 sm:px-6"
    >
      {/* Section Header Container */}
      <div className="glass-panel bg-white border border-[#DFE6F0] rounded-2xl sm:rounded-3xl p-5 sm:p-8 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#082B59]/[0.07] border border-[#082B59]/15 text-[#082B59] text-[11px] font-bold uppercase tracking-[0.16em]">
              <Sparkles className="w-3.5 h-3.5 text-[#F4B942]" />
              <span>ASSISTED COUNTER SUPPORT</span>
            </span>

            <h2
              id={`${id}-heading`}
              className="font-serif text-2xl sm:text-3xl font-bold text-[#082B59] tracking-tight"
            >
              Government &amp; Online Assistance Services
            </h2>

            <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
              Avoid application errors, document upload problems and complicated portal steps. Our experienced staff provides assistance right at our Kandlakoya counter.
            </p>

            <p className="text-xs sm:text-sm text-[#142B4D] font-medium flex items-center gap-1.5 pt-0.5">
              <Phone className="w-3.5 h-3.5 text-[#082B59] shrink-0" />
              <span>
                Call us:{' '}
                <a
                  href={SHOP_CONTACT.callHref}
                  aria-label={`Call Maa Tarini Stationery & Book House at ${SHOP_CONTACT.phoneDisplay}`}
                  className="font-bold text-[#082B59] hover:text-[#0D4380] underline decoration-[#082B59]/30 underline-offset-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] rounded"
                >
                  {SHOP_CONTACT.phoneDisplay}
                </a>
              </span>
            </p>
          </div>

          {/* Action Buttons: Call Shop & WhatsApp Help */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0 w-full sm:w-auto">
            <a
              href={SHOP_CONTACT.callHref}
              aria-label={`Call Shop at ${SHOP_CONTACT.phoneDisplay}`}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-white hover:bg-[#F5F7FB] text-[#082B59] border border-[#082B59]/25 hover:border-[#082B59]/50 text-xs sm:text-sm font-semibold shadow-xs transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] focus-visible:ring-offset-2 whitespace-nowrap"
            >
              <Phone className="w-4 h-4 text-[#082B59] shrink-0" />
              <span>Call Shop</span>
            </a>

            <a
              href={buildWhatsAppUrl(SHOP_CONTACT.generalWhatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Get WhatsApp Help from Maa Tarini Stationery & Book House"
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white border border-transparent text-xs sm:text-sm font-semibold shadow-xs transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#158034] focus-visible:ring-offset-2 whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>WhatsApp Help</span>
            </a>
          </div>
        </div>

        {/* Privacy, Portal OTP & Independence Notice */}
        <div className="mt-5 pt-4 border-t border-[#DFE6F0] flex items-start gap-2.5 text-xs text-[#5B6E8C]">
          <ShieldAlert className="w-4 h-4 text-[#082B59] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong className="text-[#142B4D]">Counter Privacy &amp; Portal Policy:</strong> Customers personally enter their own government portal passwords and OTPs. Sensitive Aadhaar, PAN, and passport documents are not stored online by this website. All assistance is independent counter filing guidance through official portals without any guarantee of approval or instant issuance.
          </p>
        </div>
      </div>

      {/* 2x2 Responsive Grid of Assisted Service Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {ASSISTED_SERVICES.map((service) => (
          <article
            key={service.id}
            className="glass-card bg-white rounded-2xl border border-[#DFE6F0] overflow-hidden shadow-[0_6px_22px_rgba(8,43,89,0.06)] hover:shadow-[0_12px_30px_rgba(8,43,89,0.10)] hover:border-[#0D4380]/40 transition-all duration-200 flex flex-col h-full"
          >
            {/* Service Photograph (consistent 4:3 container; EPFO uses object-contain so text is never cropped) */}
            <div className="relative aspect-[4/3] w-full bg-[#F5F7FB] border-b border-[#DFE6F0] overflow-hidden">
              <img
                src={service.imageUrl}
                alt={service.imageAlt}
                loading="lazy"
                className={`w-full h-full ${
                  service.imageFit === 'contain'
                    ? 'object-contain p-1.5 bg-[#F5F7FB]'
                    : 'object-cover object-center'
                }`}
              />
            </div>

            {/* Card Body */}
            <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between gap-5">
              <div className="space-y-3.5">
                {/* Category Badge + Assisted Service Label */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#082B59]/[0.07] text-[#082B59] border border-[#082B59]/15">
                    <FileCheck2 className="w-3.5 h-3.5 text-[#0D4380] shrink-0" />
                    <span>{service.categoryBadge}</span>
                  </span>

                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F4B942]/20 text-[#061D40] border border-[#F4B942]/50 shrink-0">
                    <span>{service.serviceTypeLabel}</span>
                  </span>
                </div>

                {/* Title & Subtitle */}
                <div>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#082B59] leading-snug">
                    {service.title}
                  </h3>
                  <p className="text-xs sm:text-sm font-semibold text-[#0D4380] mt-0.5">
                    {service.subtitle}
                  </p>
                </div>

                {/* Description */}
                <div className="space-y-2 text-xs sm:text-sm text-[#142B4D]/85 leading-relaxed">
                  <p>{service.description}</p>
                  {service.secondaryDescription && <p>{service.secondaryDescription}</p>}
                </div>

                {/* Feature Checklist */}
                <div className="pt-1">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#5B6E8C] mb-2.5">
                    What We Assist With
                  </h4>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-2">
                    {service.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2 text-xs text-[#142B4D] leading-snug"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Optional Compliance / Procedure Note */}
                {service.complianceNote && (
                  <div className="bg-[#F5F7FB] border border-[#DFE6F0] rounded-xl p-3 flex items-start gap-2 text-[11px] text-[#5B6E8C] leading-relaxed">
                    <Info className="w-3.5 h-3.5 text-[#0D4380] shrink-0 mt-0.5" />
                    <span>{service.complianceNote}</span>
                  </div>
                )}
              </div>

              {/* Card Footer: Charges Label + Call Shop & WhatsApp Enquiry CTAs */}
              <div className="pt-4 border-t border-[#DFE6F0] flex flex-col gap-3 mt-auto">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                  <span className="text-xs font-semibold text-[#082B59]">
                    Contact us for service charges.
                  </span>
                  <span className="text-[11px] text-[#5B6E8C]">
                    Walk-in counter support in Medchal
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <a
                    href={SHOP_CONTACT.callHref}
                    aria-label={`Call Shop about ${service.title} at ${SHOP_CONTACT.phoneDisplay}`}
                    className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-white hover:bg-[#F5F7FB] text-[#082B59] border border-[#082B59]/25 hover:border-[#082B59]/50 text-xs font-bold shadow-xs transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] focus-visible:ring-offset-2"
                  >
                    <Phone className="w-4 h-4 text-[#082B59] shrink-0" />
                    <span>Call Shop</span>
                  </a>

                  <a
                    href={buildWhatsAppUrl(service.whatsappMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Enquire on WhatsApp about ${service.title}`}
                    className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-[#082B59] hover:bg-[#0D4380] text-white text-xs font-bold shadow-xs transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] focus-visible:ring-offset-2"
                  >
                    <MessageCircle className="w-4 h-4 text-[#F4B942] shrink-0" />
                    <span>Enquire on WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
