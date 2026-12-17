import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Trash2, 
  Printer, 
  QrCode, 
  Banknote, 
  CreditCard, 
  User, 
  Phone, 
  X
} from 'lucide-react';
import { MOCK_PRODUCTS, MOCK_INVOICES } from '../../data/mockData';
import { STORE_INFO } from '../../data/businessInfo';
import { SHOP_CONTACT } from '../../data/assistedServices';
import type { Product, Invoice } from '../../types';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';

export const AdminBillingPage: React.FC = () => {
  const { success, warning } = useToast();
  
  // Active bill state
  const [billItems, setBillItems] = useState<{ product: Product; quantity: number }[]>([
    { product: MOCK_PRODUCTS[0], quantity: 2 }, // Classmate notebook
    { product: MOCK_PRODUCTS[2], quantity: 1 }, // Pilot V7
  ]);
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('+91 98440 00000');
  const [searchItemQuery, setSearchItemQuery] = useState('');
  const [paymentMode, setPaymentMode] = useState<'cash' | 'upi' | 'card'>('upi');
  const [cashTendered, setCashTendered] = useState<number>(1000);
  
  // Invoices list state
  const [invoices, setInvoices] = useState<Invoice[]>(MOCK_INVOICES);
  const [activeInvoiceModal, setActiveInvoiceModal] = useState<Invoice | null>(null);

  // Search product suggestions
  const productSuggestions = useMemo(() => {
    if (!searchItemQuery.trim()) return [];
    return MOCK_PRODUCTS.filter(
      (p) =>
        p.name.toLowerCase().includes(searchItemQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchItemQuery.toLowerCase())
    ).slice(0, 5);
  }, [searchItemQuery]);

  const addItemToBill = (product: Product) => {
    setBillItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setSearchItemQuery('');
  };

  const updateBillQuantity = (productId: string, qty: number) => {
    if (qty <= 0) {
      setBillItems((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setBillItems((prev) =>
      prev.map((i) => (i.product.id === productId ? { ...i, quantity: qty } : i))
    );
  };

  const removeBillItem = (productId: string) => {
    setBillItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  // Calculations
  const billSubtotal = useMemo(() => {
    return billItems.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  }, [billItems]);

  const billGst = useMemo(() => {
    return Math.round(
      billItems.reduce((sum, i) => sum + (i.product.price * i.quantity * (i.product.gstRate || 12)) / 100, 0)
    );
  }, [billItems]);

  const billTotal = billSubtotal; // In retail, selling price is MRP inclusive of GST
  const changeDue = Math.max(0, cashTendered - billTotal);

  const handleCompleteSale = () => {
    if (billItems.length === 0) {
      warning('Empty Bill', 'Add at least one stationery item to the counter bill.');
      return;
    }

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `INV-2026-${Math.floor(5000 + Math.random() * 5000)}`,
      date: new Date().toISOString(),
      customerName: customerName || 'Walk-in Retail Buyer',
      customerPhone: customerPhone || '+91 98000 00000',
      items: billItems.map((bi) => ({
        productId: bi.product.id,
        name: bi.product.name,
        hsn: bi.product.hsnCode,
        quantity: bi.quantity,
        unitPrice: bi.product.price,
        gstRate: bi.product.gstRate,
        gstAmount: Math.round((bi.product.price * bi.quantity * bi.product.gstRate) / 100),
        totalAmount: bi.product.price * bi.quantity,
      })),
      subtotal: billSubtotal - billGst,
      gstTotal: billGst,
      discount: 0,
      grandTotal: billTotal,
      paymentMode,
      paymentReference: paymentMode === 'upi' ? `UPI-TXN-${Date.now().toString().slice(-8)}` : undefined,
      cashierName: 'Gopal (Counter 1)',
    };

    setInvoices((prev) => [newInvoice, ...prev]);
    setActiveInvoiceModal(newInvoice);
    setBillItems([]);
    success('Bill Generated', `Invoice ${newInvoice.invoiceNumber} recorded.`);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Point of Sale (POS) Counter Billing
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Rapid checkout for walk-in students, teachers, and bulk corporate buyers with instant GST receipt.
          </p>
        </div>
      </div>

      {/* POS Grid: Active Bill & Calculator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Bill Items & Search */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Barcode & Product Search Input */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-2">
            <label className="text-xs font-semibold uppercase text-slate-500 block">
              Quick Item Lookup (Barcode / SKU / Name)
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="Type 'Classmate', 'Parker', 'Pencil', or scan barcode..."
                value={searchItemQuery}
                onChange={(e) => setSearchItemQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
            </div>

            {/* Suggestions dropdown */}
            {productSuggestions.length > 0 && (
              <div className="border border-slate-200 rounded-lg overflow-hidden divide-y divide-slate-100 bg-white shadow-lg animate-in fade-in">
                {productSuggestions.map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => addItemToBill(prod)}
                    className="w-full p-2.5 flex items-center justify-between text-left hover:bg-indigo-50 text-xs transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800">{prod.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">({prod.sku})</span>
                    </div>
                    <span className="font-bold text-indigo-700">₹{prod.price}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Customer Details Ribbon */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-medium text-slate-700 block mb-1">Customer / School Name</label>
              <div className="relative">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full pl-8 pr-2 py-1.5 border border-slate-300 rounded-lg"
                />
                <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="font-medium text-slate-700 block mb-1">Mobile (WhatsApp E-Bill)</label>
              <div className="relative">
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full pl-8 pr-2 py-1.5 border border-slate-300 rounded-lg font-mono"
                />
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Active Bill Items Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-3 bg-slate-50 border-b border-slate-200 flex justify-between items-center text-xs">
              <span className="font-bold text-slate-800 uppercase tracking-wider">
                Current Bill Items ({billItems.length})
              </span>
              <button
                type="button"
                onClick={() => setBillItems([])}
                className="text-rose-600 hover:underline font-semibold"
              >
                Clear Bill
              </button>
            </div>

            {billItems.length > 0 ? (
              <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                {billItems.map((it) => (
                  <div key={it.product.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{it.product.name}</p>
                      <p className="text-[11px] text-slate-400 font-mono">
                        HSN: {it.product.hsnCode} &bull; ₹{it.product.price} (GST {it.product.gstRate}%)
                      </p>
                    </div>

                    {/* Qty changer */}
                    <div className="flex items-center border border-slate-300 rounded">
                      <button
                        type="button"
                        onClick={() => updateBillQuantity(it.product.id, it.quantity - 1)}
                        className="px-2 py-0.5 text-slate-600 hover:bg-slate-100"
                      >
                        -
                      </button>
                      <span className="px-2 py-0.5 font-bold font-mono min-w-[24px] text-center">
                        {it.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateBillQuantity(it.product.id, it.quantity + 1)}
                        className="px-2 py-0.5 text-slate-600 hover:bg-slate-100"
                      >
                        +
                      </button>
                    </div>

                    <span className="font-bold text-slate-900 font-mono min-w-[60px] text-right">
                      ₹{(it.product.price * it.quantity).toLocaleString('en-IN')}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeBillItem(it.product.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-slate-400 text-xs">
                No items on counter bill. Search and add products above.
              </div>
            )}
          </div>

        </div>

        {/* Right Column: Payment Settlement & Tax Calculator */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
              Payment &amp; Tax Settlement
            </h2>

            {/* Calculations Breakdown */}
            <div className="space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Taxable Amount</span>
                <span>₹{(billSubtotal - billGst).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST Breakdown (CGST + SGST)</span>
                <span>₹{billGst.toLocaleString('en-IN')}</span>
              </div>
              <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline font-bold text-lg text-slate-900">
                <span>Total Bill Amount</span>
                <span className="text-indigo-700">₹{billTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Payment Mode Selector */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-xs font-semibold text-slate-700 block">Payment Mode:</label>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setPaymentMode('upi')}
                  className={`p-2.5 rounded-lg border text-center font-medium flex flex-col items-center gap-1 ${
                    paymentMode === 'upi'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-bold'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  <span>UPI / QR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode('cash')}
                  className={`p-2.5 rounded-lg border text-center font-medium flex flex-col items-center gap-1 ${
                    paymentMode === 'cash'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 font-bold'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  <span>Cash</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode('card')}
                  className={`p-2.5 rounded-lg border text-center font-medium flex flex-col items-center gap-1 ${
                    paymentMode === 'card'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 font-bold'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>POS Card</span>
                </button>
              </div>
            </div>

            {/* Cash Tendered Calculator */}
            {paymentMode === 'cash' && (
              <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200 text-xs space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-emerald-900">Cash Received from Customer:</span>
                  <input
                    type="number"
                    value={cashTendered}
                    onChange={(e) => setCashTendered(Number(e.target.value))}
                    className="w-24 px-2 py-1 bg-white border border-emerald-300 rounded font-mono font-bold text-right"
                  />
                </div>
                <div className="flex justify-between items-center text-sm font-bold text-emerald-950 pt-1 border-t border-emerald-200">
                  <span>Change Return Due:</span>
                  <span>₹{changeDue.toLocaleString('en-IN')}</span>
                </div>
              </div>
            )}

            {/* Complete Sale Action */}
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              leftIcon={<Printer className="w-4 h-4" />}
              onClick={handleCompleteSale}
              disabled={billItems.length === 0}
            >
              Complete Sale &amp; Print Tax Invoice
            </Button>

          </div>

          {/* Recent Invoices Mini List */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <h3 className="text-xs font-bold uppercase text-slate-600">
              Recent Counter Invoices
            </h3>
            <div className="divide-y divide-slate-100 text-xs">
              {invoices.slice(0, 3).map((inv) => (
                <div key={inv.id} className="py-2 flex items-center justify-between">
                  <div>
                    <span className="font-mono font-semibold text-indigo-600">{inv.invoiceNumber}</span>
                    <p className="text-slate-400 text-[11px]">{inv.customerName}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-slate-900">₹{inv.grandTotal}</span>
                    <button
                      type="button"
                      onClick={() => setActiveInvoiceModal(inv)}
                      className="block text-[11px] text-indigo-600 hover:underline"
                    >
                      View Invoice
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* Tax Invoice Modal Preview */}
      {activeInvoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs font-mono uppercase bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-bold">
                Tax Invoice / Cash Memo
              </span>
              <button
                type="button"
                onClick={() => setActiveInvoiceModal(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Printable Receipt Layout */}
            <div className="text-xs text-slate-700 space-y-3 border border-slate-200 p-4 rounded-xl bg-slate-50/50">
              <div className="text-center pb-2 border-b border-slate-200">
                <h2 className="font-serif text-lg font-bold text-slate-900">{STORE_INFO.name.toUpperCase()}</h2>
                <p className="text-[11px] text-slate-500">{STORE_INFO.address}</p>
                <p className="text-[11px] text-slate-500 font-mono">GSTIN: {STORE_INFO.gstin} &bull; Phone: {SHOP_CONTACT.phoneDisplay}</p>
              </div>

              <div className="flex justify-between text-[11px] text-slate-600">
                <div>
                  <p><strong>Invoice:</strong> {activeInvoiceModal.invoiceNumber}</p>
                  <p><strong>Customer:</strong> {activeInvoiceModal.customerName}</p>
                </div>
                <div className="text-right">
                  <p><strong>Date:</strong> {new Date(activeInvoiceModal.date).toLocaleDateString('en-IN')}</p>
                  <p><strong>Cashier:</strong> {activeInvoiceModal.cashierName}</p>
                </div>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-[11px] text-left border-y border-slate-200">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1">Item</th>
                      <th className="py-1 text-center">HSN</th>
                      <th className="py-1 text-center">Qty</th>
                      <th className="py-1 text-right">Amt (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeInvoiceModal.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="py-1 font-medium">{it.name}</td>
                        <td className="py-1 text-center font-mono">{it.hsn}</td>
                        <td className="py-1 text-center">{it.quantity}</td>
                        <td className="py-1 text-right font-mono">₹{it.totalAmount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="text-right space-y-1 text-xs">
                <p>Taxable: ₹{activeInvoiceModal.subtotal.toFixed(2)}</p>
                <p>GST Total: ₹{activeInvoiceModal.gstTotal.toFixed(2)}</p>
                <p className="text-sm font-bold text-slate-900 border-t border-slate-200 pt-1">
                  Grand Total: ₹{activeInvoiceModal.grandTotal.toLocaleString('en-IN')}
                </p>
                <p className="text-[10px] text-slate-500 capitalize">
                  Paid via: <strong>{activeInvoiceModal.paymentMode}</strong>
                </p>
              </div>

              <p className="text-center text-[10px] text-slate-400 pt-2 border-t border-slate-200">
                Thank you for supporting your local stationery shop! Goods once sold can be exchanged within 7 days.
              </p>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveInvoiceModal(null)}
              >
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Printer className="w-3.5 h-3.5" />}
                onClick={() => window.print()}
              >
                Print Receipt
              </Button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
