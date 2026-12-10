import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Layers,
  Sparkles,
  BookOpen,
  Printer,
  MapPin,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { SHOP_CONTACT } from '../../data/assistedServices';

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#061D40] via-[#082B59] to-[#0D4380] text-white p-6 sm:p-8 border border-white/15 shadow-lg">
        <div className="flex flex-col md:flex-row items-center gap-6">
          <BrandLogo heightClassName="h-28 sm:h-36" tone="dark" />
          <div className="space-y-3 text-center md:text-left">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-widest text-[#F4B942]">
              Serving Medchal Since 2020
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight">
              Maa Tarini Stationery &amp; Book House
            </h1>
            <p className="text-xs sm:text-sm text-white/85 max-w-2xl leading-relaxed">
              Your neighbourhood stationery, school &amp; college books, art material, and commercial Xerox &amp; printing workshop on Kandlakoya Road, Medchal, Hyderabad.
            </p>
          </div>
        </div>
      </section>

      {/* Core Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5 space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#082B59]/8 text-[#082B59] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 className="font-serif font-bold text-base text-[#082B59]">Trusted Shop</h2>
          <p className="text-xs text-[#5B6E8C] leading-relaxed">
            Six years of serving students, teachers, offices, and families in Medchal with authentic brands and transparent pricing.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#082B59]/8 text-[#082B59] flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
          <h2 className="font-serif font-bold text-base text-[#082B59]">Wide Range</h2>
          <p className="text-xs text-[#5B6E8C] leading-relaxed">
            Writing pens, Classmate notebooks, DOMS art kits, Fevicol adhesives, office files, ID holders, and thermal lamination pouches.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#082B59]/8 text-[#082B59] flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <h2 className="font-serif font-bold text-base text-[#082B59]">Great Service</h2>
          <p className="text-xs text-[#5B6E8C] leading-relaxed">
            Same-day store counter pickup, digital &amp; colour printing, custom rubber stamps, spiral &amp; thesis binding, and GST invoices.
          </p>
        </div>
      </section>

      {/* Quick Navigation */}
      <section className="glass-panel p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-serif text-lg font-bold text-[#082B59] flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#0D4380]" /> Visit Our Medchal Store
          </h2>
          <p className="text-xs text-[#5B6E8C]">
            Kandlakoya Road, Medchal, Hyderabad, Telangana – 501401
          </p>
          <p className="text-xs text-[#142B4D] flex items-center gap-1.5 pt-0.5">
            <Clock className="w-3.5 h-3.5 text-[#0D4380]" />
            <span>{SHOP_CONTACT.openingHours}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/?view=all"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#082B59] hover:bg-[#0D4380] text-white text-xs font-semibold transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Browse Products</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/printing-binding"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-[#DFE6F0] hover:border-[#0D4380] text-[#082B59] text-xs font-semibold transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Printing &amp; Binding</span>
          </Link>
        </div>
      </section>
    </div>
  );
};
