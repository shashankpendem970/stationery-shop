import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  TrendingUp, 
  ShoppingCart, 
  AlertTriangle, 
  Receipt, 
  Plus, 
  ArrowUpRight, 
  Truck,
  Printer
} from 'lucide-react';
import { MOCK_ORDERS, MOCK_INVENTORY, MOCK_REPORTS } from '../../data/mockData';
import { Button } from '../../components/common/Button';
import { BrandLogo } from '../../components/common/BrandLogo';

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const lowStockItems = MOCK_INVENTORY.filter(
    (i) => i.currentStock <= i.reorderLevel
  );

  return (
    <div className="space-y-6">
      
      {/* Page Title & Actions */}
      <div className="glass-panel bg-white/85 border border-[#DBEAFE] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <BrandLogo
            heightClassName="h-12 sm:h-14"
            tone="light"
          />
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-bold text-[#173B68] tracking-tight leading-snug">
              Store Performance Overview
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Real-time retail counter activity, incoming web orders, and inventory health.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Printer className="w-4 h-4" />}
            onClick={() => navigate('/admin/printing-orders')}
          >
            Printing Orders
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Receipt className="w-4 h-4" />}
            onClick={() => navigate('/admin/billing')}
          >
            New Counter Bill (POS)
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => navigate('/admin/products')}
          >
            Add Product
          </Button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Today's Sales */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Today's Sales</span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">₹16,450</span>
            <span className="text-xs text-emerald-600 font-semibold flex items-center">
              +14.2% <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
          <p className="text-[11px] text-slate-400">46 in-store &amp; web transactions today</p>
        </div>

        {/* Monthly Revenue */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Month to Date</span>
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">
              ₹{MOCK_REPORTS.totalRevenue.toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-indigo-600 font-semibold">642 orders</span>
          </div>
          <p className="text-[11px] text-slate-400">Avg ticket size: ₹443 per bill</p>
        </div>

        {/* Pending Web Orders */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Web Orders</span>
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900">{MOCK_ORDERS.length}</span>
            <span className="text-xs text-amber-600 font-medium">Action Needed</span>
          </div>
          <p className="text-[11px] text-slate-400">1 Pending, 1 Processing, 1 Delivered</p>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">Low Stock SKUs</span>
            <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-rose-600">{lowStockItems.length}</span>
            <span className="text-xs text-rose-500 font-semibold">Under Reorder Level</span>
          </div>
          <p className="text-[11px] text-slate-400">Pencils &amp; sketch tin sets need restock</p>
        </div>

      </div>

      {/* 7-Day Revenue Trend Chart Simulation */}
      <div className="bg-white p-5 sm:p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-800">
              7-Day Retail Turnover Trend (₹ INR)
            </h2>
            <p className="text-xs text-slate-400">Combined Walk-in counter POS &amp; online orders</p>
          </div>
          <Link to="/admin/reports" className="text-xs text-indigo-600 hover:underline font-medium">
            Detailed Reports &rarr;
          </Link>
        </div>

        {/* Bar visualizer */}
        <div className="grid grid-cols-7 gap-2 pt-4 items-end h-44 border-b border-slate-100 pb-2">
          {MOCK_REPORTS.dailySales.map((day, idx) => {
            const max = 30000;
            const heightPercent = Math.min(100, Math.round((day.sales / max) * 100));
            const isToday = idx === MOCK_REPORTS.dailySales.length - 1;

            return (
              <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end group">
                <span className="text-[10px] font-mono font-semibold text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                  ₹{(day.sales / 1000).toFixed(1)}k
                </span>
                <div
                  style={{ height: `${heightPercent}%` }}
                  className={`w-full max-w-[42px] rounded-t-md transition-all duration-300 ${
                    isToday
                      ? 'bg-indigo-600 group-hover:bg-indigo-700'
                      : 'bg-indigo-200 group-hover:bg-indigo-300'
                  }`}
                />
                <span className={`text-[10px] truncate max-w-full font-medium ${isToday ? 'text-indigo-700 font-bold' : 'text-slate-500'}`}>
                  {day.date.split(' ')[0]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Two Column Grid: Recent Orders & Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Recent Orders Table */}
        <div className="lg:col-span-7 bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-indigo-600" /> Recent Customer Orders
            </h2>
            <Link to="/admin/orders" className="text-xs text-indigo-600 hover:underline font-medium">
              View All ({MOCK_ORDERS.length})
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">Order</th>
                  <th className="py-2.5 px-3 font-semibold">Customer</th>
                  <th className="py-2.5 px-3 font-semibold">Items</th>
                  <th className="py-2.5 px-3 font-semibold">Amount</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {MOCK_ORDERS.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-medium text-indigo-600">
                      {ord.orderNumber}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900 truncate max-w-[130px]">
                      {ord.customerName}
                    </td>
                    <td className="py-2.5 px-3 text-slate-500">
                      {ord.items.length} items
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">
                      ₹{ord.total.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                        ord.status === 'delivered' ? 'bg-emerald-50 text-emerald-700' :
                        ord.status === 'processing' ? 'bg-indigo-50 text-indigo-700' :
                        'bg-amber-50 text-amber-700'
                      }`}>
                        {ord.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="lg:col-span-5 bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500" /> Urgent Restock Alerts
            </h2>
            <Link to="/admin/inventory" className="text-xs text-indigo-600 hover:underline font-medium">
              Manage Stock
            </Link>
          </div>

          <div className="space-y-3">
            {lowStockItems.map((item) => (
              <div key={item.id} className="p-3 rounded-lg border border-rose-100 bg-rose-50/30 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 line-clamp-1">
                    {item.productName}
                  </h4>
                  <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                    <span className="font-mono">SKU: {item.sku}</span>
                    <span>&bull;</span>
                    <span className="text-rose-600 font-bold">Only {item.currentStock} left</span>
                    <span>(Reorder: {item.reorderLevel})</span>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate('/admin/inventory')}
                  className="shrink-0 text-xs py-1 px-2.5"
                >
                  Restock
                </Button>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-500 flex items-center gap-2">
            <Truck className="w-4 h-4 text-indigo-500 shrink-0" />
            <span>Faber-Castell &amp; Staedtler vendors are scheduled for delivery tomorrow.</span>
          </div>
        </div>

      </div>

    </div>
  );
};
