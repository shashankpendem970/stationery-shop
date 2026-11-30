import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Clock, ShieldCheck } from 'lucide-react';
import { CATEGORIES_LIST } from '../../data/mockData';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-12 pb-8 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-slate-800">
          
          {/* Shop Information */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl overflow-hidden shadow-md border border-slate-700/80 bg-amber-50 shrink-0">
                <img
                  src="/images/maa-tarini-logo.png"
                  alt="Maa Tarini Xerox and Stationery"
                  className="w-full h-full object-contain"
                  loading="lazy"
                />
              </div>
              <div>
                <span className="font-serif text-2xl font-bold tracking-tight text-white block">
                  Maa Tarini
                </span>
                <span className="text-[10px] text-amber-300/90 font-mono tracking-wider uppercase">
                  Xerox &amp; Stationery
                </span>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Your neighborhood stationery and art supplies emporium in Bengaluru. Serving students, artists, architects, and corporate offices with authentic writing instruments and paper craft since 1998.
            </p>
            <div className="pt-2 text-xs space-y-2 text-slate-400">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <span>#42, 100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru, KA - 560038</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>+91 80 2521 8899 / +91 98450 12345</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>Mon – Sat: 9:00 AM – 9:30 PM | Sun: 10:00 AM – 7:00 PM</span>
              </div>
            </div>
          </div>

          {/* Product Categories */}
          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Explore Categories
            </h4>
            <ul className="space-y-2 text-sm">
              {CATEGORIES_LIST.map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/?category=${cat.id}`}
                    className="hover:text-indigo-400 transition-colors inline-block"
                  >
                    {cat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer & Store Care */}
          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">
              Store Services
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <span className="text-slate-400 hover:text-white transition-colors cursor-pointer">
                  Student &amp; College Bulk Discounts
                </span>
              </li>
              <li>
                <span className="text-slate-400 hover:text-white transition-colors cursor-pointer">
                  Corporate Office Stationery Supplies
                </span>
              </li>
              <li>
                <span className="text-slate-400 hover:text-white transition-colors cursor-pointer">
                  Spiral Binding &amp; Lamination Services
                </span>
              </li>
              <li>
                <span className="text-slate-400 hover:text-white transition-colors cursor-pointer">
                  Fine Pen Nib Tuning &amp; Refills
                </span>
              </li>
              <li>
                <Link to="/admin" className="text-indigo-400 hover:text-indigo-300 font-medium">
                  Staff POS &amp; Admin Dashboard
                </Link>
              </li>
            </ul>

            <div className="mt-6 pt-4 border-t border-slate-800">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Accepted In-Store &amp; Online
              </p>
              <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                <span className="bg-slate-800 px-2 py-0.5 rounded text-emerald-400 border border-slate-700">UPI / QR</span>
                <span className="bg-slate-800 px-2 py-0.5 rounded text-indigo-400 border border-slate-700">Google Pay</span>
                <span className="bg-slate-800 px-2 py-0.5 rounded text-purple-400 border border-slate-700">PhonePe</span>
                <span className="bg-slate-800 px-2 py-0.5 rounded text-amber-400 border border-slate-700">Cash on Counter</span>
              </div>
            </div>
          </div>

          {/* Architecture & Phase 1 Scope Notice */}
          <div className="bg-slate-800/60 p-4 rounded-xl border border-slate-700/60 space-y-3">
            <div className="flex items-center gap-2 text-indigo-400 font-semibold text-xs uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              Phase 1 Engineering Status
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              This prototype reflects Phase 1 frontend requirements with strict TypeScript, responsive layouts, simulated Indian rupee cart calculations, and separated storefront &amp; admin routes.
            </p>
            <div className="text-[11px] text-slate-400 bg-slate-900/60 p-2.5 rounded border border-slate-800">
              <strong>Future Phase 2:</strong> PostgreSQL database, Prisma ORM, Node/Express API, and live payment gateway hooks.
            </div>
          </div>

        </div>

        {/* Bottom Credits & Copyright */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            &copy; 2026 Maa Tarini Stationery &amp; Office Supplies. Built for Indian retail &amp; online commerce.
          </p>
          <p className="flex items-center gap-1">
            Crafted with React, TypeScript &amp; Tailwind CSS
          </p>
        </div>
      </div>
    </footer>
  );
};
