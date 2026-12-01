import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PackageCheck, ShoppingBag, ArrowRight, Calendar, CreditCard } from 'lucide-react';
import { EmptyState } from '../../components/common/StateView';

export interface StoredCustomerOrder {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  total: number;
  paymentMethod: string;
  status: string;
  items: {
    name: string;
    quantity: number;
    price: number;
  }[];
}

export const CUSTOMER_ORDERS_STORAGE_KEY = 'lekhani_customer_orders';

function loadSavedOrders(): StoredCustomerOrder[] {
  try {
    const raw = localStorage.getItem(CUSTOMER_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const OrdersPage: React.FC = () => {
  const [orders] = useState<StoredCustomerOrder[]>(() => loadSavedOrders());
  const navigate = useNavigate();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E2E8F0] pb-4">
        <div>
          <span className="text-xs font-semibold text-[#2563EB] uppercase tracking-wider">
            Order History
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#173B68] mt-1">
            My Orders
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            View orders placed from your browser on Maa Tarini Stationery &amp; Book House.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#173B68] shrink-0"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          icon={<PackageCheck className="w-7 h-7" />}
          title="No Orders Placed Yet"
          description="You haven't placed any stationery orders in this session yet. Add items to your cart and complete checkout to track them here."
          actionText="Browse Stationery Catalog"
          onAction={() => navigate('/')}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article
              key={order.orderNumber}
              className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs p-4 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
                <div className="space-y-0.5">
                  <span className="text-[11px] uppercase tracking-wider text-[#64748B] font-semibold block">
                    Order Reference
                  </span>
                  <span className="font-mono text-sm sm:text-base font-bold text-[#173B68]">
                    {order.orderNumber}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                  <span className="inline-flex items-center gap-1 uppercase font-mono">
                    <CreditCard className="w-3.5 h-3.5 text-[#2563EB]" />
                    {order.paymentMethod}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#15803D]/10 text-[#15803D] border border-[#15803D]/25 font-semibold">
                    {order.status}
                  </span>
                </div>
              </div>

              <ul className="divide-y divide-[#E2E8F0]/70 text-xs sm:text-sm">
                {order.items.map((item, idx) => (
                  <li key={idx} className="py-2 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <ShoppingBag className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                      <span className="font-medium text-[#172033] truncate">{item.name}</span>
                      <span className="text-[#64748B] shrink-0">&times; {item.quantity}</span>
                    </div>
                    <span className="font-semibold text-[#172033] shrink-0">
                      ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-sm font-bold text-[#172033]">
                <span>Order Total</span>
                <span className="text-[#173B68]">₹{order.total.toLocaleString('en-IN')}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
