import React, { useEffect, useState } from 'react';
import { MapPin, Save, Loader2, CheckCircle2 } from 'lucide-react';
import { authApi, ApiError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';

export const CustomerAddressesPage: React.FC = () => {
  const { success, error: toastError } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Telangana');
  const [pincode, setPincode] = useState('');

  useEffect(() => {
    let active = true;
    authApi
      .getProfile()
      .then((prof) => {
        if (!active) return;
        setStreet(prof.address.street || '');
        setCity(prof.address.city || '');
        setState(prof.address.state || 'Telangana');
        setPincode(prof.address.pincode || '');
      })
      .catch(() => {
        if (active) toastError('Load Failed', 'Could not load your saved address.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toastError]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await authApi.updateProfile({ street, city, state, pincode });
      success('Address Saved', 'Your default delivery address has been updated.');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to save address.';
      toastError('Update Failed', msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />;
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <span className="text-xs font-semibold text-[#173B68] uppercase tracking-wider">
          Delivery Preferences
        </span>
        <h2 className="text-2xl font-serif font-bold text-[#0B1F3A] mt-0.5">
          Saved Addresses
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Manage your primary delivery address for stationery and book orders.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A] pb-2 border-b border-slate-100">
          <MapPin className="w-4 h-4 text-[#D9AD55]" />
          <span>Primary Delivery Address</span>
          {street && city && pincode && (
            <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              <CheckCircle2 className="w-3 h-3" /> Saved
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-700">
            Street / House No. / Area
          </label>
          <input
            type="text"
            value={street}
            onChange={(e) => setStreet(e.target.value)}
            placeholder="e.g. Plot 42, Kandlakoya Road, Medchal"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#173B68]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Hyderabad"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#173B68]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">State</label>
            <input
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="Telangana"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#173B68]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">PIN Code</label>
            <input
              type="text"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="501401"
              maxLength={12}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#173B68]"
            />
          </div>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={saving}
            leftIcon={
              saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />
            }
          >
            {saving ? 'Saving...' : 'Save Address'}
          </Button>
        </div>
      </form>
    </div>
  );
};
