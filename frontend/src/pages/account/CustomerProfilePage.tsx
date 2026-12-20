import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  Phone,
  MapPin,
  PackageCheck,
  Printer,
  ArrowRight,
  ShoppingBag,
  Settings,
} from 'lucide-react';
import { authApi, ordersApi, printingApi, type CustomerOrderRecord } from '../../api/client';
import type { PrintingOrder } from '../../types';
import { formatInrPrice } from '../../utils/format';

interface ProfileData {
  id: string;
  name: string;
  email: string;
  phone: string;
  createdAt: string;
  address: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
}

export const CustomerProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [storeOrders, setStoreOrders] = useState<CustomerOrderRecord[]>([]);
  const [printingOrders, setPrintingOrders] = useState<PrintingOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([
      authApi.getProfile().catch(() => null),
      ordersApi.getMyOrders().catch(() => []),
      printingApi.getMyOrders().catch(() => []),
    ])
      .then(([prof, orders, prints]) => {
        if (!active) return;
        setProfile(prof);
        setStoreOrders(orders);
        setPrintingOrders(prints);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 rounded-2xl bg-white border border-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
          <div className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
          <div className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
        </div>
      </div>
    );
  }

  const hasAddress = Boolean(
    profile?.address.street && profile?.address.city && profile?.address.pincode
  );
  const totalOrdersCount = storeOrders.length + printingOrders.length;
  const recentStoreOrders = storeOrders.slice(0, 3);

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold text-[#173B68] uppercase tracking-wider">
          Customer Overview
        </span>
        <h2 className="text-2xl font-serif font-bold text-[#0B1F3A] mt-0.5">
          Welcome back{profile?.name ? `, ${profile.name}` : ''}
        </h2>
      </div>

      {/* Profile Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-[#0B1F3A] text-[#F4B942] font-bold text-xl flex items-center justify-center shrink-0">
            {(profile?.name || 'C').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 space-y-1">
            <h3 className="text-lg font-bold text-slate-900 truncate">{profile?.name}</h3>
            <p className="text-xs sm:text-sm text-slate-600 flex items-center gap-1.5 truncate">
              <Mail className="w-3.5 h-3.5 text-[#173B68] shrink-0" />
              <span className="truncate">{profile?.email}</span>
            </p>
            {profile?.phone && (
              <p className="text-xs text-slate-600 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#173B68] shrink-0" />
                <span>{profile.phone}</span>
              </p>
            )}
          </div>
        </div>

        <Link
          to="/account/settings"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#173B68] transition-colors shrink-0 self-start sm:self-center"
        >
          <Settings className="w-3.5 h-3.5 text-[#F4B942]" />
          Edit Profile
        </Link>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/account/orders"
          className="bg-white rounded-xl border border-slate-200 p-5 hover:border-[#173B68] transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Store Orders</span>
            <PackageCheck className="w-4 h-4 text-[#173B68]" />
          </div>
          <p className="text-2xl font-bold text-[#0B1F3A]">{storeOrders.length}</p>
          <p className="text-xs text-slate-500">View order history &amp; tracking</p>
        </Link>

        <Link
          to="/account/orders"
          className="bg-white rounded-xl border border-slate-200 p-5 hover:border-[#173B68] transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Printing Orders</span>
            <Printer className="w-4 h-4 text-[#173B68]" />
          </div>
          <p className="text-2xl font-bold text-[#0B1F3A]">{printingOrders.length}</p>
          <p className="text-xs text-slate-500">Document &amp; binding jobs</p>
        </Link>

        <Link
          to="/account/addresses"
          className="bg-white rounded-xl border border-slate-200 p-5 hover:border-[#173B68] transition-colors space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase">Saved Address</span>
            <MapPin className="w-4 h-4 text-[#D9AD55]" />
          </div>
          <p className="text-sm font-bold text-[#0B1F3A] truncate">
            {hasAddress ? `${profile?.address.city}, ${profile?.address.pincode}` : 'Not saved yet'}
          </p>
          <p className="text-xs text-slate-500 truncate">
            {hasAddress ? profile?.address.street : 'Add your default delivery address'}
          </p>
        </Link>
      </div>

      {/* Recent Orders Preview */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#0B1F3A]">Recent Store Orders</h3>
            <p className="text-xs text-slate-500">
              {totalOrdersCount > 0
                ? 'Latest purchases linked to your account'
                : 'You have not placed any orders yet'}
            </p>
          </div>
          <Link
            to="/account/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#173B68] hover:underline"
          >
            All Orders <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentStoreOrders.length === 0 ? (
          <div className="py-6 text-center space-y-3 border border-dashed border-slate-200 rounded-xl">
            <ShoppingBag className="w-7 h-7 text-slate-400 mx-auto" />
            <p className="text-xs text-slate-500">
              Browse notebooks, pens, school kits, and office supplies in our storefront.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#F4B942] text-[#0B1F3A] hover:bg-[#eab035] transition-colors"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentStoreOrders.map((ord) => (
              <div
                key={ord.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">{ord.orderNumber}</p>
                  <p className="text-xs text-slate-500">
                    {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}{' '}
                    &bull; {ord.items.length} item(s)
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize bg-[#EFF6FF] text-[#173B68] border border-[#DBEAFE]">
                    {ord.status}
                  </span>
                  <span className="text-sm font-bold text-[#0B1F3A]">
                    {formatInrPrice(ord.total)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
