import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Settings, ShieldCheck, Store, ArrowRight } from 'lucide-react';
import { adminApi, type AdminOverviewMetrics } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { STORE_INFO } from '../../data/businessInfo';

export const AdminSettingsPage: React.FC = () => {
  const { user } = useAuth();
  const [overview, setOverview] = useState<AdminOverviewMetrics | null>(null);

  useEffect(() => {
    adminApi
      .getOverview()
      .then(setOverview)
      .catch(() => null);
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Store &amp; Admin Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Store configuration, security controls, and quick operational links.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Store className="w-4 h-4 text-indigo-600" />
            <span>Store Identity</span>
          </div>
          <div className="text-xs text-slate-600 space-y-1.5">
            <p>
              <span className="font-semibold text-slate-800">Store:</span>{' '}
              {STORE_INFO.name}
            </p>
            <p>
              <span className="font-semibold text-slate-800">Console Subtitle:</span>{' '}
              {STORE_INFO.adminHeaderSubtitle}
            </p>
            {overview && (
              <p>
                <span className="font-semibold text-slate-800">Live Catalog:</span>{' '}
                {overview.activeProducts} active products &bull; {overview.totalServices} services
              </p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Active Admin Session</span>
          </div>
          <div className="text-xs text-slate-600 space-y-1.5">
            <p>
              <span className="font-semibold text-slate-800">Signed in as:</span> {user?.name}
            </p>
            <p>
              <span className="font-semibold text-slate-800">Email:</span> {user?.email}
            </p>
            <p>
              <span className="font-semibold text-slate-800">Access Level:</span> {user?.role}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Settings className="w-4 h-4 text-slate-600" />
          <span>Operational Configuration Shortcuts</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <Link
            to="/admin/printing-orders"
            className="p-3.5 rounded-lg border border-slate-200 hover:border-indigo-500 flex items-center justify-between"
          >
            <span className="font-semibold text-slate-800">Printing Rate Card</span>
            <ArrowRight className="w-4 h-4 text-indigo-600" />
          </Link>
          <Link
            to="/admin/staff"
            className="p-3.5 rounded-lg border border-slate-200 hover:border-indigo-500 flex items-center justify-between"
          >
            <span className="font-semibold text-slate-800">Staff &amp; Roles</span>
            <ArrowRight className="w-4 h-4 text-indigo-600" />
          </Link>
          <Link
            to="/admin/reports"
            className="p-3.5 rounded-lg border border-slate-200 hover:border-indigo-500 flex items-center justify-between"
          >
            <span className="font-semibold text-slate-800">Reports &amp; Analytics</span>
            <ArrowRight className="w-4 h-4 text-indigo-600" />
          </Link>
        </div>
      </div>
    </div>
  );
};
