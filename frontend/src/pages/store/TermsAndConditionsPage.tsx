import React from 'react';
import { FileText } from 'lucide-react';
import { LegalPageLayout } from '../../components/store/LegalPageLayout';

export const TermsAndConditionsPage: React.FC = () => {
  return (
    <LegalPageLayout
      title="Terms & Conditions"
      seoTitle="Terms & Conditions | Maa Tarini Stationery & Book House"
      metaDescription="Terms & Conditions for Maa Tarini Stationery & Book House covering pricing, printing and custom stamps, assisted online services, orders, and delivery."
      effectiveDate="Effective: 2026"
      icon={FileText}
    >
      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-2.5">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          1. Pricing &amp; Product Availability
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          All stationery prices, printing rates, and service fees are displayed transparently in Indian Rupees (INR). Product availability is subject to live store stock.
        </p>
      </section>

      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-2.5">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          2. Printing, Binding &amp; Custom Stamps
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          For printing, binding, and custom stamp orders, customers are responsible for verifying document formatting, page counts, spelling, and other supplied specifications before final order confirmation.
        </p>
      </section>

      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-2.5">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          3. Assisted Online Services
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          Assisted online services, including Passport, PAN, EPFO, and other portal filings, are provided as guidance and filing support. Official processing timelines, approvals, and decisions depend on the respective government departments and portals.
        </p>
      </section>

      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-2.5">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          4. Orders &amp; Payments
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          Orders are subject to confirmation and availability. Customers should review their order details and applicable charges before completing payment.
        </p>
      </section>

      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-2.5">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          5. Order Changes &amp; Cancellations
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          Requests for order changes or cancellations are subject to the applicable Refund &amp; Cancellation Policy and the current processing status of the order.
        </p>
      </section>

      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-2.5">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          6. Delivery &amp; Store Collection
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          Customers are responsible for providing accurate delivery information. Store pickup and delivery are subject to the available collection and delivery arrangements communicated during ordering.
        </p>
      </section>
    </LegalPageLayout>
  );
};
