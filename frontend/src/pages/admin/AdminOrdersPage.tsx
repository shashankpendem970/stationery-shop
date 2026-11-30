import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Eye, 
  X, 
  Truck, 
  CheckCircle2, 
  Phone, 
  Mail, 
  Printer
} from 'lucide-react';
import { MOCK_ORDERS } from '../../data/mockData';
import type { Order, OrderStatus } from '../../types';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';

export const AdminOrdersPage: React.FC = () => {
  const { success } = useToast();
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<OrderStatus | 'all'>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      const matchesTab = activeTab === 'all' || ord.status === activeTab;
      const matchesSearch = searchQuery
        ? ord.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          ord.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          ord.customerPhone.includes(searchQuery)
        : true;
      return matchesTab && matchesSearch;
    });
  }, [orders, activeTab, searchQuery]);

  const updateOrderStatus = (orderId: string, newStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );

    if (selectedOrder && selectedOrder.id === orderId) {
      setSelectedOrder((prev) => (prev ? { ...prev, status: newStatus } : null));
    }

    success('Status Updated', `Order ${orderId} marked as ${newStatus}.`);
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'delivered':
        return <Badge variant="success" size="sm">Delivered</Badge>;
      case 'shipped':
        return <Badge variant="info" size="sm">Shipped</Badge>;
      case 'processing':
        return <Badge variant="primary" size="sm">Processing</Badge>;
      case 'cancelled':
        return <Badge variant="danger" size="sm">Cancelled</Badge>;
      default:
        return <Badge variant="warning" size="sm">Pending</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Customer Orders &amp; Fulfillment
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Process incoming stationery orders, print packing slips, and update dispatch status.
          </p>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          
          <div className="relative w-full md:w-80">
            <input
              type="text"
              placeholder="Search by order #, customer, or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto text-xs pb-1 md:pb-0">
            {(['all', 'pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap capitalize transition-colors font-medium ${
                  activeTab === tab
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Order Ref</th>
                <th className="py-3 px-4">Date &amp; Time</th>
                <th className="py-3 px-4">Customer Info</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Total Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">View</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredOrders.map((ord) => (
                <tr key={ord.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-indigo-700">
                    {ord.orderNumber}
                  </td>
                  <td className="py-3 px-4 text-slate-500">
                    {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{ord.customerName}</div>
                    <span className="text-[11px] text-slate-400 font-mono">{ord.customerPhone}</span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {ord.items.length} items ({ord.items.reduce((s, i) => s + i.quantity, 0)} units)
                  </td>
                  <td className="py-3 px-4">
                    <span className="capitalize font-medium text-slate-800">
                      {ord.paymentMethod === 'upi' ? 'UPI' : 'Cash'}
                    </span>
                    <span className="text-[10px] text-slate-400 block font-mono">
                      {ord.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-900 font-mono">
                    ₹{ord.total.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-4">
                    {getStatusBadge(ord.status)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(ord)}
                      className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                      title="Inspect Order Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Details Drawer / Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-5">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs text-slate-400 font-mono">Order Details</span>
                <h3 className="text-base font-bold text-slate-900">{selectedOrder.orderNumber}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer & Shipping info */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="space-y-1">
                <span className="font-semibold text-slate-700 uppercase tracking-wider text-[10px]">Customer:</span>
                <p className="font-bold text-slate-900">{selectedOrder.customerName}</p>
                <p className="flex items-center gap-1 text-slate-600 font-mono">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> {selectedOrder.customerPhone}
                </p>
                <p className="flex items-center gap-1 text-slate-600">
                  <Mail className="w-3.5 h-3.5 text-slate-400" /> {selectedOrder.customerEmail}
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-semibold text-slate-700 uppercase tracking-wider text-[10px]">Delivery Address:</span>
                <p className="text-slate-800 leading-snug">
                  {selectedOrder.shippingAddress.street}<br />
                  {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} - {selectedOrder.shippingAddress.pincode}
                </p>
              </div>
            </div>

            {/* Line items list */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Purchased Stationery Items:
              </h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {selectedOrder.items.map((item, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between text-xs bg-white">
                    <div className="flex items-center gap-3">
                      <img src={item.image} alt={item.name} className="w-10 h-10 rounded object-cover bg-slate-100" />
                      <div>
                        <p className="font-medium text-slate-900">{item.name}</p>
                        <p className="text-[11px] text-slate-400 font-mono">SKU: {item.sku}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-900">₹{(item.price * item.quantity).toLocaleString('en-IN')}</p>
                      <p className="text-slate-400">{item.quantity} &times; ₹{item.price}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Status change actions */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <span className="text-xs font-semibold text-slate-700 block">
                Update Fulfillment Status:
              </span>
              <div className="flex flex-wrap gap-2 text-xs">
                <Button
                  variant={selectedOrder.status === 'processing' ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => updateOrderStatus(selectedOrder.id, 'processing')}
                >
                  Mark Processing
                </Button>
                <Button
                  variant={selectedOrder.status === 'shipped' ? 'primary' : 'outline'}
                  size="sm"
                  leftIcon={<Truck className="w-3.5 h-3.5" />}
                  onClick={() => updateOrderStatus(selectedOrder.id, 'shipped')}
                >
                  Mark Shipped
                </Button>
                <Button
                  variant={selectedOrder.status === 'delivered' ? 'primary' : 'outline'}
                  size="sm"
                  leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  onClick={() => updateOrderStatus(selectedOrder.id, 'delivered')}
                >
                  Mark Delivered
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Printer className="w-3.5 h-3.5" />}
                  onClick={() => window.print()}
                >
                  Print Packing Slip
                </Button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
