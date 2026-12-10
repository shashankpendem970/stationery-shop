import React, { useState } from 'react';
import {
  Phone,
  MessageCircle,
  CheckCircle2,
  FileCheck2,
  Info,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  type AssistedServiceItem,
  SHOP_CONTACT,
  buildWhatsAppUrl,
} from '../../data/assistedServices';

interface ExpandableOnlineServiceCardProps {
  service: AssistedServiceItem;
}

export const ExpandableOnlineServiceCard: React.FC<
  ExpandableOnlineServiceCardProps
> = ({ service }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const detailsPanelId = `online-service-details-${service.id}`;

  return (
    <article className="glass-card bg-white rounded-2xl border border-[#DFE6F0] overflow-hidden shadow-[0_6px_22px_rgba(8,43,89,0.06)] hover:shadow-[0_12px_30px_rgba(8,43,89,0.10)] hover:border-[#0D4380]/40 transition-all duration-200 flex flex-col">
      {/* 1. Existing Service Image */}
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
      <div className="p-5 sm:p-6 flex flex-col gap-4">
        {/* 2. Service Title & 3. Service Subtitle (Always Visible) */}
        <div>
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#082B59] leading-snug">
            {service.title}
          </h3>
          <p className="text-xs sm:text-sm font-semibold text-[#0D4380] mt-1">
            {service.subtitle}
          </p>
        </div>

        {/* Expandable Details (Hidden initially until Show More is clicked) */}
        <div
          id={detailsPanelId}
          aria-hidden={!isExpanded}
          className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none ${
            isExpanded
              ? 'grid-rows-[1fr] opacity-100 visible'
              : 'grid-rows-[0fr] opacity-0 invisible'
          }`}
        >
          <div className="overflow-hidden min-h-0">
            <div className="space-y-4 pt-1 pb-1">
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

              {/* Complete Service Description */}
              <div className="space-y-2 text-xs sm:text-sm text-[#142B4D]/85 leading-relaxed">
                <p>{service.description}</p>
                {service.secondaryDescription && <p>{service.secondaryDescription}</p>}
              </div>

              {/* All Assistance Bullet Points */}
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

              {/* Existing Disclaimers & Notices */}
              {service.complianceNote && (
                <div className="bg-[#F5F7FB] border border-[#DFE6F0] rounded-xl p-3 flex items-start gap-2 text-[11px] text-[#5B6E8C] leading-relaxed">
                  <Info className="w-3.5 h-3.5 text-[#0D4380] shrink-0 mt-0.5" />
                  <span>{service.complianceNote}</span>
                </div>
              )}

              {/* Contact Info + Call Shop & Enquire on WhatsApp Buttons */}
              <div className="pt-4 border-t border-[#DFE6F0] flex flex-col gap-3">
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
                    tabIndex={isExpanded ? 0 : -1}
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
                    tabIndex={isExpanded ? 0 : -1}
                    aria-label={`Enquire on WhatsApp about ${service.title}`}
                    className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2.5 rounded-xl bg-[#082B59] hover:bg-[#0D4380] text-white text-xs font-bold shadow-xs transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] focus-visible:ring-offset-2"
                  >
                    <MessageCircle className="w-4 h-4 text-[#F4B942] shrink-0" />
                    <span>Enquire on WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Show More / Show Less Toggle Button */}
        <div>
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-expanded={isExpanded}
            aria-controls={detailsPanelId}
            aria-label={`${isExpanded ? 'Show less' : 'Show more'} details for ${service.title}`}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#082B59]/[0.05] hover:bg-[#082B59]/[0.1] text-[#082B59] border border-[#DFE6F0] hover:border-[#F4B942] text-xs font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] focus-visible:ring-offset-2"
          >
            <span>{isExpanded ? 'Show Less' : 'Show More'}</span>
            {isExpanded ? (
              <ChevronUp className="w-4 h-4 text-[#0D4380] shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#0D4380] shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </article>
  );
};
