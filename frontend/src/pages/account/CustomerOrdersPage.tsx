import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PackageCheck,
  Printer,
  Search,
  MapPin,
  CreditCard,
  X,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  Eye,
} from 'lucide-react';
import { ordersApi, printingApi, type CustomerOrderRecord } from '../../api/client';
import type { PrintingOrder } from '../../types';
import { formatInrPrice } from '../../utils/format';
import { PRINTING_STATUS_META } from '../../utils/printingPricing';
import { Badge } from '../../components/common/Badge';

const STORE_ORDER_STEPS = [
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'processing', label: 'Packing' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

function getStoreStepIndex(status: string): number {
  const s = status.toLowerCase();
  if (s === 'delivered') return 3;
  if (s === 'shipped') return 2;
  if (s === 'processing') return 1;
  return 0;
}

export const CustomerOrdersPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'store' | 'printing'>('store');
  const [storeOrders, setStoreOrders] = useState<CustomerOrderRecord[]>([]);
  const [printingOrders, setPrintingOrders] = useState<PrintingOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStoreOrder, setSelectedStoreOrder] = useState<CustomerOrderRecord | null>(null);
  const [selectedPrintingOrder, setSelectedPrintingOrder] = useState<PrintingOrder | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      ordersApi.getMyOrders().catch(() => []),
      printingApi.getMyOrders().catch(() => []),
    ])
      .then(([orders, prints]) => {
        if (!active) return;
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

  const filteredStoreOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return storeOrders;
    return storeOrders.filter(
      (ord) =>
        ord.orderNumber.toLowerCase().includes(q) ||
        ord.items.some((it) => it.name.toLowerCase().includes(q))
    );
  }, [storeOrders, searchQuery]);

  const filteredPrintingOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return printingOrders;
    return printingOrders.filter((ord) => ord.orderNumber.toLowerCase().includes(q));
  }, [printingOrders, searchQuery]);

  const getStoreBadge = (status: string) => {
    const s = status.toLowerCase();
    if (s === 'delivered') return <Badge variant="success" size="sm">Delivered</Badge>;
    if (s === 'shipped') return <Badge variant="info" size="sm">Shipped</Badge>;
    if (s === 'processing') return <Badge variant="primary" size="sm">Processing</Badge>;
    if (s === 'cancelled') return <Badge variant="danger" size="sm">Cancelled</Badge>;
    return <Badge variant="warning" size="sm">Confirmed</Badge>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-[#173B68] uppercase tracking-wider">
            Order History &amp; Tracking
          </span>
          <h2 className="text-2xl font-serif font-bold text-[#0B1F3A] mt-0.5">
            My Orders
          </h2>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order # or item..."
            className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#173B68]"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('store')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'store'
              ? 'border-[#0B1F3A] text-[#0B1F3A]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <PackageCheck className="w-4 h-4" />
          Store Orders ({storeOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('printing')}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'printing'
              ? 'border-[#0B1F3A] text-[#0B1F3A]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Printer className="w-4 h-4" />
          Printing Orders ({printingOrders.length})
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          <div className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
          <div className="h-28 rounded-xl bg-white border border-slate-200 animate-pulse" />
        </div>
      ) : activeTab === 'store' ? (
        filteredStoreOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
            <PackageCheck className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">No store orders found</p>
            <p className="text-xs text-slate-500">
              Orders placed from your account will appear here with live tracking.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#173B68]"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredStoreOrders.map((ord) => (
              <div
                key={ord.id}
                className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#173B68]/40 transition-colors"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#0B1F3A]">{ord.orderNumber}</span>
                    {getStoreBadge(ord.status)}
                    <span className="text-[11px] text-slate-500">
                      {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 truncate">
                    {ord.items.map((it) => `${it.name} × ${it.quantity}`).join(', ')}
                  </p>
                  {ord.shippingCity && (
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-[#D9AD55]" />
                      {ord.shippingCity}, {ord.shippingState} {ord.shippingPincode}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] text-slate-500 uppercase">Total</p>
                    <p className="text-base font-bold text-[#0B1F3A]">{formatInrPrice(ord.total)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedStoreOrder(ord)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#EFF6FF] text-[#173B68] hover:bg-[#DBEAFE] transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Details &amp; Track
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredPrintingOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
          <Printer className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">No printing orders found</p>
          <p className="text-xs text-slate-500">
            Submit document printing or binding jobs to track their progress here.
          </p>
          <Link
            to="/printing-binding"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#173B68]"
          >
            Printing &amp; Binding
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPrintingOrders.map((ord) => {
            const meta = PRINTING_STATUS_META[ord.status];
            return (
              <div
                key={ord.id}
                className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[#173B68]/40 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#0B1F3A]">{ord.orderNumber}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        meta?.badgeClass || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {meta?.label || ord.status}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">
                    {ord.totalPages} pages &times; {ord.copies} copies &bull; {ord.paperSize} &bull; {ord.colorMode}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="text-left sm:text-right">
                    <p className="text-[11px] text-slate-500 uppercase">Total</p>
                    <p className="text-base font-bold text-[#0B1F3A]">
                      {formatInrPrice(Number(ord.confirmedTotal ?? ord.estimatedTotal))}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPrintingOrder(ord)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#EFF6FF] text-[#173B68] hover:bg-[#DBEAFE] transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Details
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Store Order Details & Tracking Modal */}
      {selectedStoreOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#0B1F3A]">
                  Order {selectedStoreOrder.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  Placed on {new Date(selectedStoreOrder.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStoreOrder(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                aria-label="Close order details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tracking Stepper */}
            {selectedStoreOrder.status.toLowerCase() === 'cancelled' ? (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                <XCircle className="w-4 h-4 shrink-0" />
                This order has been cancelled.
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-[#173B68]" /> Order Tracking
                </p>
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {STORE_ORDER_STEPS.map((step, idx) => {
                    const currentIdx = getStoreStepIndex(selectedStoreOrder.status);
                    const done = idx <= currentIdx;
                    return (
                      <div key={step.key} className="space-y-1.5">
                        <div
                          className={`h-1.5 rounded-full ${
                            done ? 'bg-[#0B1F3A]' : 'bg-slate-200'
                          }`}
                        />
                        <div className="flex items-center gap-1">
                          {done ? (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          ) : (
                            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                          )}
                          <span
                            className={`text-[11px] font-medium ${
                              done ? 'text-[#0B1F3A] font-semibold' : 'text-slate-400'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Shipping & Payment Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div className="space-y-1">
                <p className="font-semibold text-slate-700 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#D9AD55]" /> Delivery Address
                </p>
                <p className="text-slate-600">{selectedStoreOrder.customerName}</p>
                {selectedStoreOrder.shippingStreet && (
                  <p className="text-slate-600">
                    {selectedStoreOrder.shippingStreet}, {selectedStoreOrder.shippingCity},{' '}
                    {selectedStoreOrder.shippingState} - {selectedStoreOrder.shippingPincode}
                  </p>
                )}
                {selectedStoreOrder.customerPhone && (
                  <p className="text-slate-500">Phone: {selectedStoreOrder.customerPhone}</p>
                )}
              </div>
              <div className="space-y-1">
                <p className="font-semibold text-slate-700 flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5 text-[#173B68]" /> Payment
                </p>
                <p className="text-slate-600 uppercase">{selectedStoreOrder.paymentMethod}</p>
                <p className="text-slate-500 capitalize">
                  Status: {selectedStoreOrder.paymentStatus || 'pending'}
                </p>
              </div>
            </div>

            {/* Items */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 uppercase">Items</p>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {selectedStoreOrder.items.map((it) => (
                  <div key={it.id} className="p-3 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-slate-800">{it.name}</p>
                      <p className="text-slate-500">
                        Qty: {it.quantity} &times; {formatInrPrice(it.price)}
                      </p>
                    </div>
                    <p className="font-bold text-[#0B1F3A]">
                      {formatInrPrice(it.price * it.quantity)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Totals */}
            <div className="border-t border-slate-200 pt-3 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatInrPrice(selectedStoreOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span>
                  {selectedStoreOrder.shipping === 0
                    ? 'Free'
                    : formatInrPrice(selectedStoreOrder.shipping)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#0B1F3A] pt-1">
                <span>Total</span>
                <span>{formatInrPrice(selectedStoreOrder.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printing Order Details Modal */}
      {selectedPrintingOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-[#0B1F3A]">
                  Printing Job {selectedPrintingOrder.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  Created {new Date(selectedPrintingOrder.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPrintingOrder(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs space-y-2 text-slate-700">
              <p>
                <span className="font-semibold">Status:</span>{' '}
                {PRINTING_STATUS_META[selectedPrintingOrder.status]?.label || selectedPrintingOrder.status}
              </p>
              <p>
                <span className="font-semibold">Specs:</span> {selectedPrintingOrder.totalPages} pages,{' '}
                {selectedPrintingOrder.copies} copies, {selectedPrintingOrder.paperSize},{' '}
                {selectedPrintingOrder.colorMode}, {selectedPrintingOrder.printingSide}
              </p>
              <p>
                <span className="font-semibold">Total:</span>{' '}
                {formatInrPrice(
                  Number(selectedPrintingOrder.confirmedTotal ?? selectedPrintingOrder.estimatedTotal)
                )}
              </p>
            </div>
            <div className="pt-2 flex justify-end">
              <Link
                to="/orders"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0B1F3A] text-white hover:bg-[#173B68]"
              >
                Open Full Printing Tracker
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
