import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Calendar } from 'lucide-react';

interface LegalPageLayoutProps {
  title: string;
  seoTitle: string;
  metaDescription: string;
  effectiveDate?: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}

export const LegalPageLayout: React.FC<LegalPageLayoutProps> = ({
  title,
  seoTitle,
  metaDescription,
  effectiveDate = 'Effective: 2026',
  icon: Icon,
  children,
}) => {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = seoTitle;

    let metaTag = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const createdMeta = !metaTag;
    const previousDescription = metaTag?.getAttribute('content') ?? null;

    if (!metaTag) {
      metaTag = document.createElement('meta');
      metaTag.setAttribute('name', 'description');
      document.head.appendChild(metaTag);
    }
    metaTag.setAttribute('content', metaDescription);

    return () => {
      document.title = previousTitle;
      if (createdMeta && metaTag?.parentNode) {
        metaTag.parentNode.removeChild(metaTag);
      } else if (metaTag && previousDescription !== null) {
        metaTag.setAttribute('content', previousDescription);
      }
    };
  }, [seoTitle, metaDescription]);

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-10 space-y-6 sm:space-y-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[#5B6E8C]">
        <Link
          to="/"
          className="font-medium text-[#082B59] hover:text-[#0D4380] transition-colors"
        >
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-[#5B6E8C] shrink-0" aria-hidden="true" />
        <span className="font-medium text-[#5B6E8C]">Legal</span>
        <ChevronRight className="w-3.5 h-3.5 text-[#5B6E8C] shrink-0" aria-hidden="true" />
        <span className="font-semibold text-[#082B59]" aria-current="page">
          {title}
        </span>
      </nav>

      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#061D40] via-[#082B59] to-[#0D4380] text-white p-6 sm:p-8 border border-white/15 shadow-lg">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4B942]/15 border border-[#F4B942]/35 text-[#F4B942] text-[11px] font-semibold uppercase tracking-widest">
            <Icon className="w-3.5 h-3.5" />
            <span>Maa Tarini Stationery &amp; Book House</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight">
            {title}
          </h1>
          <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-white/85">
            <Calendar className="w-3.5 h-3.5 text-[#F4B942]" />
            <span>{effectiveDate}</span>
          </div>
        </div>
      </section>

      {/* Policy Content */}
      <div className="space-y-4 sm:space-y-5">{children}</div>

      {/* Back to Storefront */}
      <div className="pt-1">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#082B59] hover:bg-[#0D4380] text-white text-xs sm:text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Storefront</span>
        </Link>
      </div>
    </div>
  );
};
