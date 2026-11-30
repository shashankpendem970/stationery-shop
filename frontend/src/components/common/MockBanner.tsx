import React, { useState } from 'react';
import { ChevronRight, X, Database, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export const MockBanner: React.FC = () => {
  const [dismissed, setDismissed] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();


  if (dismissed) {
    return (
      <button
        onClick={() => setDismissed(false)}
        className="fixed top-2 right-2 z-50 bg-indigo-900 text-white text-xs px-2.5 py-1 rounded-full shadow-md hover:bg-indigo-800 transition-colors flex items-center gap-1 opacity-80 hover:opacity-100"
        title="Show Phase 2 System Status"
      >
        <Database className="w-3.5 h-3.5 text-emerald-400" />
        <span>Phase 2 Live DB</span>
      </button>
    );
  }

  return (
    <aside aria-label="Phase 2 environment notice" className="bg-slate-900 text-slate-200 text-xs py-2 px-4 border-b border-slate-800 transition-all">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono font-medium text-[11px] border border-emerald-500/30">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            PHASE 2: POSTGRESQL CONNECTED
          </span>
          <p className="hidden sm:inline text-slate-300">
            Products, Categories, Auth Sessions, and Stock Movements are live in PostgreSQL. Orders and POS billing are currently UI prototypes.
          </p>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          {!user ? (
            <button
              type="button"
              onClick={() => navigate('/login?redirect=/admin')}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1 rounded text-[11px] font-medium transition-colors flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3 text-amber-300" />
              Sign In as Admin
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-slate-300">
                Active Session: <strong className="text-white">{user.name}</strong> ({user.role})
              </span>
              <button
                type="button"
                onClick={logout}
                className="text-rose-400 hover:text-rose-300 underline text-[11px] font-medium"
              >
                Sign Out
              </button>
            </div>
          )}

          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1 text-indigo-300 hover:text-indigo-200 font-medium ml-2 text-[11px]"
          >
            Manage Products <ChevronRight className="w-3 h-3" />
          </Link>

          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="text-slate-400 hover:text-slate-200 p-0.5 ml-1"
            aria-label="Dismiss banner"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
};
