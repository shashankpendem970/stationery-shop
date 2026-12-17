import React from 'react';
import { 
  Download, 
  Printer, 
  TrendingUp, 
  PieChart
} from 'lucide-react';
import { MOCK_REPORTS } from '../../data/mockData';
import { STORE_INFO } from '../../data/businessInfo';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';

export const AdminReportsPage: React.FC = () => {
  const { success } = useToast();

  const handleExportCSV = () => {
    success('CSV Exported', 'Simulated file "stationery_sales_oct_2026.csv" generated.');
  };

  const handlePrintReport = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Sales &amp; Tax Analytics Reports
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Monthly commercial turnover, GST liability calculations, and top-selling product statistics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download className="w-4 h-4" />}
            onClick={handleExportCSV}
          >
            Export CSV
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Printer className="w-4 h-4" />}
            onClick={handlePrintReport}
          >
            Print Tax Report
          </Button>
        </div>
      </div>

      {/* Top 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold uppercase text-slate-400">Total Month Revenue</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            ₹{MOCK_REPORTS.totalRevenue.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">
            +18.4% compared to September
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold uppercase text-slate-400">Processed Invoices &amp; Orders</span>
          <div className="text-2xl font-bold text-indigo-700 mt-1">
            {MOCK_REPORTS.totalOrders} Transactions
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Walk-in counter + Web orders</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold uppercase text-slate-400">Active Stationery Shoppers</span>
          <div className="text-2xl font-bold text-slate-800 mt-1">
            {MOCK_REPORTS.activeCustomers} Customers
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Students &amp; corporate accounts</p>
        </div>
      </div>

      {/* Two Column Section: Category Share & Best Sellers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Category Share */}
        <div className="lg:col-span-6 bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <PieChart className="w-4 h-4 text-indigo-600" /> Revenue Contribution by Category
          </h2>

          <div className="space-y-3 pt-2">
            {MOCK_REPORTS.categoryBreakdown.map((cat) => {
              const percent = Math.round((cat.revenue / MOCK_REPORTS.totalRevenue) * 100);
              return (
                <div key={cat.category} className="space-y-1 text-xs">
                  <div className="flex justify-between font-medium">
                    <span className="text-slate-800">{cat.category}</span>
                    <span className="font-mono text-slate-600">₹{cat.revenue.toLocaleString('en-IN')} ({percent}%)</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${percent}%` }}
                      className="h-full bg-indigo-600 rounded-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Selling Products */}
        <div className="lg:col-span-6 bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" /> Top Selling Stationery Items
          </h2>

          <div className="divide-y divide-slate-100">
            {MOCK_REPORTS.topSellingProducts.map((prod, idx) => (
              <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5 max-w-[70%]">
                  <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center text-[10px] shrink-0 font-mono">
                    {idx + 1}
                  </span>
                  <p className="font-medium text-slate-900 truncate">{prod.name}</p>
                </div>
                <div className="text-right">
                  <span className="font-bold text-slate-900 font-mono">₹{prod.revenue.toLocaleString('en-IN')}</span>
                  <p className="text-[10px] text-slate-400">{prod.unitsSold} units sold</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* GST Liability & HSN Breakdown Table */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-800">
              {STORE_INFO.state} GST Liability Breakdown (GSTR-1 Summary Preview)
            </h2>
            <p className="text-xs text-slate-400">Intra-state sales subject to CGST (50%) and SGST (50%)</p>
          </div>
          <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2.5 py-1 rounded">
            GSTIN: {STORE_INFO.gstin}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase font-semibold">
              <tr>
                <th className="py-2.5 px-3">Tax Slab</th>
                <th className="py-2.5 px-3">Applicable Goods</th>
                <th className="py-2.5 px-3 text-right">Taxable Turnover</th>
                <th className="py-2.5 px-3 text-right">CGST</th>
                <th className="py-2.5 px-3 text-right">SGST</th>
                <th className="py-2.5 px-3 text-right">Total GST</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-mono">
              <tr>
                <td className="py-2.5 px-3 font-sans font-bold">12% GST</td>
                <td className="py-2.5 px-3 font-sans text-slate-600">Notebooks, Exercise books, Drawing pads (HSN 4820)</td>
                <td className="py-2.5 px-3 text-right">₹1,45,000</td>
                <td className="py-2.5 px-3 text-right">₹8,700 (6%)</td>
                <td className="py-2.5 px-3 text-right">₹8,700 (6%)</td>
                <td className="py-2.5 px-3 text-right font-bold text-indigo-700">₹17,400</td>
              </tr>
              <tr>
                <td className="py-2.5 px-3 font-sans font-bold">18% GST</td>
                <td className="py-2.5 px-3 font-sans text-slate-600">Ball pens, Rollerballs, Staplers, Tape (HSN 9608, 8205)</td>
                <td className="py-2.5 px-3 text-right">₹1,05,000</td>
                <td className="py-2.5 px-3 text-right">₹9,450 (9%)</td>
                <td className="py-2.5 px-3 text-right">₹9,450 (9%)</td>
                <td className="py-2.5 px-3 text-right font-bold text-indigo-700">₹18,900</td>
              </tr>
              <tr className="bg-slate-50/80 font-bold text-slate-900 border-t border-slate-200">
                <td className="py-2.5 px-3 font-sans">Total Taxable</td>
                <td className="py-2.5 px-3 font-sans">Combined Indian Retail &amp; Online Turnover</td>
                <td className="py-2.5 px-3 text-right">₹2,50,000</td>
                <td className="py-2.5 px-3 text-right">₹18,150</td>
                <td className="py-2.5 px-3 text-right">₹18,150</td>
                <td className="py-2.5 px-3 text-right text-indigo-700">₹36,300</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
