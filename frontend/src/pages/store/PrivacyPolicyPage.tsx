import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { LegalPageLayout } from '../../components/store/LegalPageLayout';

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      seoTitle="Privacy Policy | Maa Tarini Stationery & Book House"
      metaDescription="Privacy Policy for Maa Tarini Stationery & Book House. Learn how we collect, use, and protect your order details and uploaded printing documents."
      effectiveDate="Effective: 2026"
      icon={ShieldCheck}
    >
      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-3">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          1. Information We Collect
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          Maa Tarini Stationery &amp; Book House respects your privacy. We collect only the information necessary to fulfill your orders and service requests:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-[#142B4D]">
          <li>Contact details</li>
          <li>Delivery addresses</li>
          <li>Order information</li>
        </ul>
      </section>

      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-3">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          2. How We Use Your Information
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          Collected information is used strictly to process:
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-[#142B4D]">
          <li>Stationery orders</li>
          <li>Printing and binding requests</li>
          <li>Assisted online services</li>
        </ul>
      </section>

      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-2.5">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          3. Uploaded Documents
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          Uploaded printing documents are stored in private server storage solely for fulfilling your print job.
        </p>
      </section>

      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-2.5">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          4. Information Sharing
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          Uploaded printing documents are not shared with third parties.
        </p>
      </section>

      <section className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_2px_10px_rgba(8,43,89,0.05)] space-y-3">
        <h2 className="font-serif text-base sm:text-lg font-bold text-[#082B59]">
          5. Privacy Questions and Data Removal Requests
        </h2>
        <p className="text-xs sm:text-sm text-[#5B6E8C] leading-relaxed">
          For any privacy questions or data removal requests, please reach out to us:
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
            <span className="font-semibold text-[#082B59]">Store Location: </span>
            <span>Medchal</span>
          </div>
        </div>
      </section>
    </LegalPageLayout>
  );
};
