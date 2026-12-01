import React from 'react';
import { Menu, ExternalLink, Receipt } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../common/Button';

interface AdminHeaderProps {
  onToggleSidebar: () => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({ onToggleSidebar }) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="bg-white border-b border-slate-200 px-3 sm:px-6 py-3 shrink-0">
      <div className="flex items-center justify-between gap-2 sm:gap-4 min-w-0">
        
        {/* Mobile menu toggle & title */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 shrink-0"
            aria-label="Toggle navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="w-9 h-9 rounded-lg overflow-hidden border border-amber-200/70 bg-amber-50 hidden sm:block shrink-0 shadow-xs">
            <img
              src="/images/maa-tarini-logo.png"
              alt="Maa Tarini Xerox and Stationery"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-lg font-bold text-slate-800 leading-tight truncate">
              <span className="sm:hidden">Store Console</span>
              <span className="hidden sm:inline">Store Management Console</span>
            </h1>
            <p className="text-xs text-slate-400 hidden sm:block truncate">
              Maa Tarini Xerox &amp; Stationery &bull; Indiranagar, Bengaluru Branch #1
            </p>
          </div>
        </div>

        {/* Right Tools & Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          
          {/* Quick Action: POS Billing shortcut */}
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Receipt className="w-3.5 h-3.5" />}
            onClick={() => navigate('/admin/billing')}
            className="hidden sm:inline-flex"
          >
            New Counter Bill
          </Button>

          {/* Customer store preview link */}
          <Link
            to="/"
            target="_blank"
            rel="noreferrer"
            className="hidden md:flex items-center gap-1 text-xs text-slate-600 hover:text-indigo-600 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-200 font-medium transition-colors"
          >
            <span>Live Store</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          {/* Staff Profile Indicator */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs">
              {user ? user.name.charAt(0) : 'G'}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-slate-800 leading-none">
                {user ? user.name : 'Gopal Krishna'}
              </p>
              <span className="text-[10px] text-emerald-600 font-medium">Counter 1 &bull; Active</span>
            </div>
          </div>

        </div>

      </div>
    </header>
  );
};
