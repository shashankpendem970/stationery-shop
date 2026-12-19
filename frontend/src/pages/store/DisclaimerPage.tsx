import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  Package,
  Tag,
  Printer,
  CreditCard,
  Globe,
  Wifi,
  Scale,
  MapPin,
  Mail,
  Phone,
  ArrowLeft,
} from 'lucide-react';

interface DisclaimerSection {
  id: string;
  label: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  content: string[];
}

const DISCLAIMER_SECTIONS: DisclaimerSection[] = [
  {
    id: 'general-information',
    label: 'A',
    title: 'General Information',
    icon: BookOpen,
    content: [
      'The information, products, and services presented on this website are provided by Maa Tarini Stationery & Book House for general customer convenience and commercial inquiry.',
      'Our store offers stationery products, school and college books, digital and commercial printing, binding, custom stamps, seals, and other related services.',
    ],
  },
  {
    id: 'product-information',
    label: 'B',
    title: 'Product Information',
    icon: Package,
    content: [
      'Product descriptions, specifications, pack sizes, and images displayed on this website are provided for general customer reference.',
      'Actual products may have minor variations in colour, packaging, brand edition, or finish due to manufacturer updates or screen display differences.',
    ],
  },
  {
    id: 'product-pricing',
    label: 'C',
    title: 'Product Pricing',
    icon: Tag,
    content: [
      'Product prices, service rates, and stock availability are subject to change without prior notice.',
      'For custom bulk orders, specialized stationery, or bespoke printing and stamp requirements, customers should confirm final quotations with the store before placing orders.',
    ],
  },
  {
    id: 'printing-customization',
    label: 'D',
    title: 'Printing & Customization Services',
    icon: Printer,
    content: [
      'Printing, binding, stamps, seals, and customized orders are produced strictly based on the files, text, dimensions, and specifications provided by the customer.',
      'Final output quality, colour tone, alignment, and finish may vary depending on the submitted design, resolution, paper stock, and selected materials.',
    ],
  },
  {
    id: 'orders-payments',
    label: 'E',
    title: 'Orders & Payments',
    icon: CreditCard,
    content: [
      'All orders placed through the website are subject to store review, stock or production capacity, and final confirmation.',
      'Customers are responsible for ensuring that their order details, delivery or pickup preferences, and payment information are accurate. Where manual payment verification is used, order confirmation is completed only after payment is verified by the store.',
    ],
  },
  {
    id: 'third-party-services',
    label: 'F',
    title: 'Third-Party Services',
    icon: Globe,
    content: [
      'This website may rely on third-party services for email delivery, location maps, WhatsApp communication, and other supporting integrations.',
      'We do not control and are not responsible for the uninterrupted availability, policies, or performance of these external providers.',
    ],
  },
  {
    id: 'website-availability',
    label: 'G',
    title: 'Website Availability',
    icon: Wifi,
    content: [
      'We strive to keep this website accessible, up to date, and accurate at all times; however, we cannot guarantee uninterrupted, error-free, or continuous service.',
      'Temporary downtime may occur due to scheduled maintenance, network issues, or technical updates.',
    ],
  },
  {
    id: 'limitation-of-liability',
    label: 'H',
    title: 'Limitation of Liability',
    icon: Scale,
    content: [
      'To the extent permitted by applicable Indian laws, Maa Tarini Stationery & Book House shall not be liable for any indirect, incidental, or consequential loss arising from the use of this website, temporary unavailability, or delays beyond our reasonable control.',
      'Nothing in this disclaimer excludes or limits any statutory consumer rights or liabilities that cannot legally be excluded under applicable Indian law.',
    ],
  },
];

export const DisclaimerPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#061D40] via-[#082B59] to-[#0D4380] text-white p-6 sm:p-8 border border-white/15 shadow-lg">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4B942]/15 border border-[#F4B942]/35 text-[#F4B942] text-[11px] font-semibold uppercase tracking-widest">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Legal Notice</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight">
            Disclaimer
          </h1>
          <p className="text-xs sm:text-sm text-white/85 max-w-2xl leading-relaxed">
            Important information regarding products, pricing, printing and customization services, orders, and website use at Maa Tarini Stationery &amp; Book House.
          </p>
        </div>
      </section>

      {/* Sections A - H */}
      <section aria-label="Disclaimer Sections" className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {DISCLAIMER_SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <article
              key={section.id}
              id={section.id}
              className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] flex flex-col gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#082B59] text-[#F4B942] flex items-center justify-center shrink-0 shadow-xs">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#0D4380]">
                    Section {section.label}
                  </span>
                  <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59] leading-snug">
                    {section.title}
                  </h2>
                </div>
              </div>
              <div className="space-y-2 text-xs sm:text-[13px] text-[#5B6E8C] leading-relaxed">
                {section.content.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </article>
          );
        })}
      </section>

      {/* Section I: Contact Information */}
      <section
        id="contact-information"
        className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-7 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#0D4380]">
              Section I
            </span>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-[#082B59]">
              Contact Information
            </h2>
          </div>
          <span className="inline-block text-xs font-semibold text-[#082B59] bg-[#F4B942]/20 border border-[#F4B942]/40 px-3 py-1 rounded-full self-start sm:self-auto">
            Maa Tarini Stationery &amp; Book House
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm text-[#142B4D]">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <MapPin className="w-4 h-4 text-[#082B59] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#082B59] mb-1">Address</p>
              <p className="text-[#5B6E8C] leading-relaxed">
                Kandlakoya Road, Medchal, Kandlakoya, Hyderabad, Telangana – 501401, India.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <Mail className="w-4 h-4 text-[#082B59] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-semibold text-[#082B59] mb-1">Email</p>
              <a
                href="mailto:TARINI2023ENT@GMAIL.COM"
                className="text-[#0D4380] hover:text-[#082B59] font-medium underline underline-offset-2 break-all"
              >
                TARINI2023ENT@GMAIL.COM
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <Phone className="w-4 h-4 text-[#082B59] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#082B59] mb-1">Phone</p>
              <a
                href="tel:+917386480520"
                className="text-[#0D4380] hover:text-[#082B59] font-semibold"
              >
                +91 7386480520
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Back to Storefront */}
      <div className="pt-1">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#082B59] hover:bg-[#0D4380] text-white text-xs font-semibold transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Storefront</span>
        </Link>
      </div>
    </div>
  );
};
