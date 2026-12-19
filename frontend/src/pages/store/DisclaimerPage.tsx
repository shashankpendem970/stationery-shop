import React from 'react';
import { AlertCircle } from 'lucide-react';
import { LegalPageLayout } from '../../components/store/LegalPageLayout';

const DISCLAIMER_SECTIONS = [
  {
    id: 'product-information',
    heading: 'A. Product Information',
    text: 'Product images and descriptions are for reference. Actual products may vary slightly in colour, packaging or design.',
  },
  {
    id: 'printing-customization',
    heading: 'B. Printing & Customization',
    text: 'Custom orders are prepared according to customer-provided files and specifications. Final results may vary depending on materials and print quality.',
  },
  {
    id: 'third-party-services',
    heading: 'C. Third-Party Services',
    text: 'Our website may use external services such as email, maps and WhatsApp. Their availability and policies are managed by their respective providers.',
  },
  {
    id: 'website-availability',
    heading: 'D. Website Availability',
    text: 'We try to keep our website available at all times, but temporary downtime may occur due to maintenance or technical issues.',
  },
  {
    id: 'limitation-of-liability',
    heading: 'E. Limitation of Liability',
    text: "We are not responsible for indirect losses caused by website interruptions or delays beyond our reasonable control. Customers' legal rights under Indian law remain protected.",
  },
];

export const DisclaimerPage: React.FC = () => {
  return (
    <LegalPageLayout
      title="Disclaimer"
      seoTitle="Disclaimer | Maa Tarini Stationery & Book House"
      metaDescription="Disclaimer for Maa Tarini Stationery & Book House covering product information, printing and customization, third-party services, website availability, and limitation of liability."
      effectiveDate="Effective: 2026"
      icon={AlertCircle}
    >
      {DISCLAIMER_SECTIONS.map((section) => (
        <section
          key={section.id}
          id={section.id}
          className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-2"
        >
          <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
            {section.heading}
          </h2>
          <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
            {section.text}
          </p>
        </section>
      ))}
    </LegalPageLayout>
  );
};
