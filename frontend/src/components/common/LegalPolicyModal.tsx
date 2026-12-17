import React, { useEffect } from 'react';
import {
  X,
  ShieldCheck,
  Database,
  ClipboardList,
  FileLock2,
  Lock,
  Phone,
  MapPin,
  IndianRupee,
  Printer,
  Globe,
  ShoppingBag,
  RotateCcw,
  Truck,
  AlertCircle,
  Clock,
} from 'lucide-react';
import { SHOP_CONTACT } from '../../data/assistedServices';

export type LegalDocKey = 'privacy' | 'terms' | 'refund';

interface LegalSection {
  number: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  highlighted?: boolean;
  lead?: string;
  bullets?: string[];
  body?: string;
  details?: { label: string; value: string; href?: string; icon: React.ComponentType<{ className?: string }> }[];
}

interface LegalDocumentConfig {
  title: string;
  subtitle: string;
  effectiveDate: string;
  headerIcon: React.ComponentType<{ className?: string }>;
  sections: LegalSection[];
}

const LEGAL_DOCS: Record<LegalDocKey, LegalDocumentConfig> = {
  privacy: {
    title: 'Privacy Policy',
    subtitle: 'Maa Tarini Stationery & Book House',
    effectiveDate: '2026',
    headerIcon: ShieldCheck,
    sections: [
      {
        number: '1',
        title: 'Information We Collect',
        icon: Database,
        lead: 'Maa Tarini Stationery & Book House respects your privacy. We collect only the information necessary to fulfill your orders and service requests:',
        bullets: ['Contact details', 'Delivery addresses', 'Order information'],
      },
      {
        number: '2',
        title: 'How We Use Your Information',
        icon: ClipboardList,
        lead: 'Collected information is used strictly to process:',
        bullets: [
          'Stationery orders',
          'Printing and binding requests',
          'Assisted online services',
        ],
      },
      {
        number: '3',
        title: 'Uploaded Documents',
        icon: FileLock2,
        highlighted: true,
        body: 'Uploaded printing documents are stored in private server storage solely for fulfilling your print job.',
      },
      {
        number: '4',
        title: 'Information Sharing',
        icon: Lock,
        body: 'Uploaded printing documents are not shared with third parties.',
      },
      {
        number: '5',
        title: 'Privacy Questions and Data Removal Requests',
        icon: Phone,
        lead: 'For any privacy questions or data removal requests, please reach out to us:',
        details: [
          {
            label: 'Contact number',
            value: SHOP_CONTACT.phoneDisplay,
            href: SHOP_CONTACT.callHref,
            icon: Phone,
          },
          {
            label: 'Store location',
            value: 'Medchal',
            icon: MapPin,
          },
        ],
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'Maa Tarini Stationery & Book House',
    effectiveDate: '2026',
    headerIcon: ClipboardList,
    sections: [
      {
        number: '1',
        title: 'Pricing & Product Availability',
        icon: IndianRupee,
        body: 'All stationery prices, printing rates, and service fees are displayed transparently in Indian Rupees (INR). Product availability is subject to live store stock.',
      },
      {
        number: '2',
        title: 'Printing, Binding & Custom Stamps',
        icon: Printer,
        highlighted: true,
        body: 'For printing, binding, and custom stamp orders, customers are responsible for verifying document formatting, page counts, spelling, and other supplied specifications before final order confirmation.',
      },
      {
        number: '3',
        title: 'Assisted Online Services',
        icon: Globe,
        body: 'Assisted online services, including Passport, PAN, EPFO, and other portal filings, are provided as guidance and filing support. Official processing timelines, approvals, and decisions depend on the respective government departments and portals.',
      },
      {
        number: '4',
        title: 'Orders & Payments',
        icon: ShoppingBag,
        body: 'Orders are subject to confirmation and availability. Customers should review their order details and applicable charges before completing payment.',
      },
      {
        number: '5',
        title: 'Order Changes & Cancellations',
        icon: RotateCcw,
        body: 'Requests for order changes or cancellations are subject to the applicable Refund & Cancellation Policy and the current processing status of the order.',
      },
      {
        number: '6',
        title: 'Delivery & Store Collection',
        icon: Truck,
        body: 'Customers are responsible for providing accurate delivery information. Store pickup and delivery are subject to the available collection and delivery arrangements communicated during ordering.',
      },
    ],
  },
  refund: {
    title: 'Refund & Cancellation Policy',
    subtitle: 'Maa Tarini Stationery & Book House',
    effectiveDate: '2026',
    headerIcon: RotateCcw,
    sections: [
      {
        number: '1',
        title: 'Stationery Exchanges & Refunds',
        icon: RotateCcw,
        body: 'Stationery items purchased in-store or online may be exchanged or refunded within 7 days if unused, unopened, and accompanied by the original bill.',
      },
      {
        number: '2',
        title: 'Custom Printing, Binding & Stamp Orders',
        icon: AlertCircle,
        highlighted: true,
        body: 'Custom printing, binding, lamination, and custom rubber stamp orders cannot be cancelled or refunded once production has started, except in cases of store-side print defects.',
      },
      {
        number: '3',
        title: 'Cancellations & Issue Reporting',
        icon: Phone,
        lead: 'To request a cancellation or report an issue with your order, please contact us during store hours:',
        details: [
          {
            label: 'Contact number',
            value: SHOP_CONTACT.phoneDisplay,
            href: SHOP_CONTACT.callHref,
            icon: Phone,
          },
          {
            label: 'Store hours',
            value: SHOP_CONTACT.openingHours,
            icon: Clock,
          },
        ],
      },
    ],
  },
};

interface LegalPolicyModalProps {
  docKey: LegalDocKey | null;
  onClose: () => void;
}

export const LegalPolicyModal: React.FC<LegalPolicyModalProps> = ({ docKey, onClose }) => {
  useEffect(() => {
    if (!docKey) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [docKey, onClose]);

  if (!docKey) return null;

  const doc = LEGAL_DOCS[docKey];
  const HeaderIcon = doc.headerIcon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061D40]/65 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="footer-legal-title"
      onClick={onClose}
    >
      <div
        className="bg-white text-[#142B4D] rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-[#DFE6F0]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Modal Header */}
        <div className="bg-gradient-to-r from-[#061D40] via-[#082B59] to-[#0D4380] text-white px-5 py-4 sm:px-6 sm:py-5 flex items-start justify-between gap-4 border-b border-[#F4B942]/30 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#F4B942]/15 border border-[#F4B942]/40 flex items-center justify-center shrink-0 mt-0.5">
              <HeaderIcon className="w-4.5 h-4.5 text-[#F4B942]" />
            </div>
            <div className="min-w-0">
              <h3
                id="footer-legal-title"
                className="text-lg sm:text-xl font-serif font-bold text-white leading-snug"
              >
                {doc.title}
              </h3>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-xs text-slate-200">
                <span>{doc.subtitle}</span>
                <span className="text-[#F4B942]/60" aria-hidden="true">&bull;</span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-white/10 border border-white/20 text-[#F4B942] text-[11px] font-medium">
                  Effective: {doc.effectiveDate}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal dialog"
            className="p-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Document Body */}
        <div className="overflow-y-auto flex-1 px-5 py-5 sm:px-6 sm:py-6 divide-y divide-[#DFE6F0]">
          {doc.sections.map((section, idx) => {
            const SectionIcon = section.icon;
            return (
              <section
                key={section.number}
                className={idx === 0 ? 'pb-4 sm:pb-5' : idx === doc.sections.length - 1 ? 'pt-4 sm:pt-5' : 'py-4 sm:py-5'}
              >
                <div
                  className={
                    section.highlighted
                      ? 'bg-[#F5F7FB] border border-[#0D4380]/20 border-l-4 border-l-[#F4B942] rounded-xl p-4 space-y-2'
                      : 'space-y-2'
                  }
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={
                        section.highlighted
                          ? 'w-6 h-6 rounded-lg bg-[#082B59] text-[#F4B942] flex items-center justify-center shrink-0'
                          : 'w-6 h-6 rounded-lg bg-[#F5F7FB] border border-[#DFE6F0] text-[#082B59] flex items-center justify-center shrink-0'
                      }
                    >
                      <SectionIcon className="w-3.5 h-3.5" />
                    </span>
                    <h4 className="text-sm sm:text-base font-serif font-bold text-[#082B59]">
                      {section.number}. {section.title}
                    </h4>
                  </div>

                  {section.lead && (
                    <p
                      className={`text-xs sm:text-sm leading-relaxed pl-8.5 ${
                        section.highlighted ? 'text-[#142B4D]' : 'text-[#334155]'
                      }`}
                    >
                      {section.lead}
                    </p>
                  )}

                  {section.bullets && (
                    <ul
                      className={`pl-12 space-y-1.5 text-xs sm:text-sm list-disc marker:text-[#0D4380] ${
                        section.highlighted ? 'text-[#142B4D]' : 'text-[#334155]'
                      }`}
                    >
                      {section.bullets.map((item) => (
                        <li key={item} className="leading-relaxed">
                          {item}
                        </li>
                      ))}
                    </ul>
                  )}

                  {section.body && (
                    <p
                      className={`text-xs sm:text-sm leading-relaxed pl-8.5 ${
                        section.highlighted ? 'text-[#142B4D]' : 'text-[#334155]'
                      }`}
                    >
                      {section.body}
                    </p>
                  )}

                  {section.details && (
                    <div className="pl-8.5 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {section.details.map((detail) => {
                        const DetailIcon = detail.icon;
                        return (
                          <div
                            key={detail.label}
                            className="flex items-start gap-2.5 rounded-xl bg-[#F5F7FB] border border-[#DFE6F0] px-3 py-2.5"
                          >
                            <DetailIcon className="w-4 h-4 text-[#0D4380] shrink-0 mt-0.5" />
                            <div className="min-w-0 text-xs">
                              <span className="block text-[#5B6E8C] font-medium">
                                {detail.label}
                              </span>
                              {detail.href ? (
                                <a
                                  href={detail.href}
                                  className="font-semibold text-[#082B59] hover:text-[#0D4380] underline underline-offset-2"
                                >
                                  {detail.value}
                                </a>
                              ) : (
                                <span className="font-semibold text-[#082B59]">
                                  {detail.value}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};
