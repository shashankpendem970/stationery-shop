import React, { useEffect, useState, useCallback } from 'react';
import { Users, Search, RefreshCw, Mail, Phone, MapPin } from 'lucide-react';
import { adminApi, ApiError, type AdminCustomerRecord } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';

export const AdminCustomersPage: React.FC = () => {
  const { error: toastError } = useToast();
  const [customers, setCustomers] = useState<AdminCustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadCustomers = useCallback(
    async (query?: string) => {
      try {
        setLoading(true);
        const data = await adminApi.getCustomers(query);
        setCustomers(data);
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Failed to load customers.';
        toastError('Load Failed', msg);
      } finally {
        setLoading(false);
      }
    },
    [toastError]
  );

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    void loadCustomers(search);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Customer Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            View registered customers, saved delivery locations, and order activity from PostgreSQL.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          onClick={() => void loadCustomers(search)}
        >
          Refresh
        </Button>
      </div>

      <form
        onSubmit={handleSearch}
        className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between"
      >
        <div className="relative w-full sm:w-96">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone, or city..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
        </div>
        <div className="flex items-center gap-2 self-end sm:self-center">
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <Users className="w-3.5 h-3.5" /> {customers.length} customers
          </span>
          <Button type="submit" variant="primary" size="sm">
            Search
          </Button>
        </div>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Store Orders</th>
                <th className="py-3 px-4">Print Jobs</th>
                <th className="py-3 px-4">Total Spent</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    No customer records found.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{c.name}</p>
                      <p className="text-[11px] text-slate-400">
                        Joined {new Date(c.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </td>
                    <td className="py-3 px-4 space-y-0.5">
                      <p className="flex items-center gap-1 text-slate-700">
                        <Mail className="w-3 h-3 text-slate-400" /> {c.email}
                      </p>
                      {c.phone && (
                        <p className="flex items-center gap-1 text-slate-500 font-mono text-[11px]">
                          <Phone className="w-3 h-3 text-slate-400" /> {c.phone}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {c.city ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {c.city}
                          {c.pincode ? ` - ${c.pincode}` : ''}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-semibold">{c.orderCount}</td>
                    <td className="py-3 px-4 font-semibold">{c.printingOrderCount}</td>
                    <td className="py-3 px-4 font-bold text-slate-900 font-mono">
                      ₹{c.totalSpent.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={c.isActive ? 'success' : 'danger'} size="sm">
                        {c.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
