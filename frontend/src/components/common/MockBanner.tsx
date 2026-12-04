import React, { useState } from 'react';
import { ChevronRight, X, Database, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const MockBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (dismissed) {
    return (
      <button
        type="button"
        onClick={() => setDismissed(false)}
        className="hidden md:flex fixed bottom-3 right-3 z-40 bg-[#173B68] text-white text-[11px] px-2.5 py-1 rounded-full shadow-md hover:bg-[#122F54] transition-colors items-center gap-1 opacity-90 hover:opacity-100 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
        title="Show System Status"
      >
        <Database className="w-3 h-3 text-[#DBEAFE]" />
        <span>Live DB</span>
      </button>
    );
  }

  return (
    <aside
      aria-label="System connection notice"
      className="hidden md:block bg-[#061D40] text-slate-200 text-[11px] sm:text-xs py-1.5 px-3 sm:px-6 border-b border-white/15"
    >
      <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 bg-white/10 text-[#DBEAFE] px-2 py-0.5 rounded font-mono font-medium text-[10px] sm:text-[11px] border border-white/15 shrink-0">
            <Database className="w-3 h-3 text-[#60A5FA]" />
            <span>LIVE STORE DB</span>
          </span>
          <p className="hidden md:inline text-slate-300 truncate">
            Products, Categories, Services &amp; Authentication are live in PostgreSQL.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          {!user ? (
            <button
              type="button"
              onClick={() => navigate('/login?redirect=/admin')}
              className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-2.5 py-0.5 sm:py-1 rounded text-[11px] font-medium transition-colors flex items-center gap-1 whitespace-nowrap cursor-pointer focus:outline-none focus:ring-2 focus:ring-white/60"
            >
              <ShieldCheck className="w-3 h-3" />
              <span>Admin Sign In</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 text-[11px]">
              <span className="text-slate-200 hidden sm:inline truncate max-w-[160px]">
                <strong className="text-white">{user.name}</strong> ({user.role})
              </span>
              <button
                type="button"
                onClick={logout}
                className="text-red-300 hover:text-red-200 underline font-medium whitespace-nowrap cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          )}

          <Link
            to="/admin/products"
            className="hidden sm:inline-flex items-center gap-0.5 text-[#DBEAFE] hover:text-white font-medium text-[11px] whitespace-nowrap"
          >
            <span>Manage</span>
            <ChevronRight className="w-3 h-3" />
          </Link>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="text-slate-300 hover:text-white p-0.5 cursor-pointer"
            aria-label="Dismiss banner"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
