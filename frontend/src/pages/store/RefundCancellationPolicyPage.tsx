import React from 'react';
import { RotateCcw } from 'lucide-react';
import { LegalPageLayout } from '../../components/store/LegalPageLayout';

export const RefundCancellationPolicyPage: React.FC = () => {
  return (
    <LegalPageLayout
      title="Refund & Cancellation Policy"
      seoTitle="Refund & Cancellation Policy | Maa Tarini Stationery & Book House"
      metaDescription="Refund & Cancellation Policy for Maa Tarini Stationery & Book House covering stationery exchanges, custom printing orders, and cancellation support."
      effectiveDate="Effective: 2026"
      icon={RotateCcw}
    >
      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-2.5">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          1. Stationery Exchanges &amp; Refunds
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          Stationery items purchased in-store or online may be exchanged or refunded within 7 days if unused, unopened, and accompanied by the original bill.
        </p>
      </section>

      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-2.5">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          2. Custom Printing, Binding &amp; Stamp Orders
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          Custom printing, binding, lamination, and custom rubber stamp orders cannot be cancelled or refunded once production has started, except in cases of store-side print defects.
        </p>
      </section>

      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-3">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          3. Cancellations &amp; Issue Reporting
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          To request a cancellation or report an issue with your order, please contact us during store hours:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs sm:text-sm text-[#142B4D]">
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <span className="font-semibold text-[#082B59]">Contact Number: </span>
            <a
              href="tel:+917386480520"
              className="text-[#0D4380] hover:text-[#082B59] font-medium underline underline-offset-2"
            >
              7386480520
            </a>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
            <span className="font-semibold text-[#082B59]">Store Hours: </span>
            <span>Mon – Sat: 7:30 AM – 10:30 PM | Sun: 9:30 AM – 10:30 PM</span>
          </div>
        </div>
      </section>
    </LegalPageLayout>
  );
};
