import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Search, 
  AlertTriangle, 
  X, 
  RefreshCw,
  Loader2
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { productsApi, type ApiProduct, ApiError } from '../../api/client';


export const AdminInventoryPage: React.FC = () => {
  const { success, error: toastError } = useToast();
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'in-stock' | 'low-stock'>('all');

  // Adjust stock modal
  const [adjustingProduct, setAdjustingProduct] = useState<ApiProduct | null>(null);
  const [adjustQty, setAdjustQty] = useState(10);
  const [adjustType, setAdjustType] = useState<'inward' | 'outward' | 'audit'>('inward');
  const [adjustReason, setAdjustReason] = useState('Supplier Inward Invoice');

  const loadInventory = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await productsApi.getAll({ isActive: 'all', limit: 100 });
      setProducts(res.products);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to fetch inventory from database';
      toastError('Fetch Error', msg);
    } finally {
      setIsLoading(false);
    }
  }, [toastError]);

  useEffect(() => {
    let isMounted = true;
    productsApi.getAll({ isActive: 'all', limit: 100 })
      .then((res) => {
        if (isMounted) setProducts(res.products);
      })
      .catch((err) => {
        if (isMounted) {
          const msg = err instanceof ApiError ? err.message : 'Failed to fetch inventory from database';
          toastError('Fetch Error', msg);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [toastError]);



  const filteredItems = useMemo(() => {
    return products.filter((item) => {
      const isLow = item.stockQuantity <= item.lowStockThreshold;
      const matchesStatus =
        filterStatus === 'all' ||
        (filterStatus === 'low-stock' && isLow) ||
        (filterStatus === 'in-stock' && !isLow && item.stockQuantity > 0);

      const matchesSearch = searchQuery
        ? item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.brand.toLowerCase().includes(searchQuery.toLowerCase())
        : true;
      return matchesStatus && matchesSearch;
    });
  }, [products, filterStatus, searchQuery]);

  // Inventory valuation from real database items
  const totalValuation = useMemo(() => {
    return products.reduce((sum, item) => sum + item.stockQuantity * item.costPrice, 0);
  }, [products]);

  const totalRetailPotential = useMemo(() => {
    return products.reduce((sum, item) => sum + item.stockQuantity * item.sellingPrice, 0);
  }, [products]);

  const handleStockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustingProduct || isSubmitting) return;

    const parsedQty = Number(adjustQty);
    if (isNaN(parsedQty) || !Number.isInteger(parsedQty)) {
      toastError('Validation Error', 'Quantity must be a valid whole number.');
      return;
    }

    if (adjustType !== 'audit' && parsedQty <= 0) {
      toastError('Validation Error', 'Adjustment quantity must be greater than zero.');
      return;
    }

    if (adjustType === 'audit' && parsedQty < 0) {
      toastError('Validation Error', 'Audit physical count cannot be negative.');
      return;
    }

    let delta: number;
    let movementType: 'INWARD' | 'OUTWARD' | 'AUDIT_ADJUSTMENT';

    if (adjustType === 'inward') {
      movementType = 'INWARD';
      delta = parsedQty;
    } else if (adjustType === 'outward') {
      movementType = 'OUTWARD';
      delta = -parsedQty;
    } else {
      movementType = 'AUDIT_ADJUSTMENT';
      // Audit sets to target number
      delta = parsedQty - adjustingProduct.stockQuantity;
    }

    if (delta === 0) {
      toastError('Validation Error', 'Adjustment delta is zero. Physical count already matches system stock.');
      return;
    }

    if (adjustingProduct.stockQuantity + delta < 0) {
      toastError(
        'Insufficient Inventory',
        `Cannot remove ${Math.abs(delta)} units. Current inventory is ${adjustingProduct.stockQuantity}.`
      );
      return;
    }

    const cleanReason = adjustReason.trim() || `Manual stock ${adjustType} adjustment`;
    if (cleanReason.length < 3) {
      toastError('Validation Error', 'A clear audit reason (at least 3 characters) is required.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await productsApi.adjustStock(adjustingProduct.id, {
        movementType,
        quantityDelta: delta,
        reason: cleanReason,
        referenceId: `ADJ-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      });

      success(
        'Transaction Recorded in Database',
        `${res.product.name} updated (${delta > 0 ? '+' : ''}${delta} units). New stock: ${res.product.stockQuantity}.`
      );
      setAdjustingProduct(null);
      await loadInventory();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to record stock adjustment.';
      toastError('Adjustment Failed', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Inventory &amp; Stock Control
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Monitor real-time shelf stock, warehouse reorder levels, and atomic PostgreSQL StockMovement audits.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          onClick={loadInventory}
        >
          Refresh Stock
        </Button>
      </div>


      {/* Valuation Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold uppercase text-slate-400">Total Inventory Cost</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            ₹{Math.round(totalValuation).toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Valuation at wholesale purchase cost</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold uppercase text-slate-400">Total Retail Value</span>
          <div className="text-2xl font-bold text-indigo-700 mt-1">
            ₹{Math.round(totalRetailPotential).toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Estimated revenue potential at retail price</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-xs font-semibold uppercase text-slate-400">Reorder Criticality</span>
          <div className="text-2xl font-bold text-amber-600 mt-1">
            {products.filter((i) => i.stockQuantity <= i.lowStockThreshold).length} SKUs Low
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Needs procurement PO generated</p>
        </div>

      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search by product, SKU, or brand..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 shrink-0">Status:</span>
          {(['all', 'in-stock', 'low-stock'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 text-xs rounded-lg capitalize transition-colors font-medium ${
                filterStatus === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.replace('-', ' ')}
            </button>
          ))}
        </div>

      </div>

      {/* Inventory Table */}
      {isLoading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <span className="text-xs font-medium">Loading stock balances from PostgreSQL...</span>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Stationery SKU</th>
                  <th className="py-3 px-4">Brand / Category</th>
                  <th className="py-3 px-4">Current Stock</th>
                  <th className="py-3 px-4">Threshold</th>
                  <th className="py-3 px-4">Unit Cost</th>
                  <th className="py-3 px-4">Selling Price</th>
                  <th className="py-3 px-4 text-right">Audit Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredItems.map((item) => {
                  const isCritical = item.stockQuantity <= item.lowStockThreshold;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <span className="text-[10px] font-mono text-slate-400">{item.sku}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        <span className="font-semibold text-indigo-700">{item.brand}</span>
                        <div className="text-[10px] capitalize text-slate-400">{item.category}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 font-bold ${
                          item.stockQuantity === 0 ? 'text-rose-700' : isCritical ? 'text-amber-600' : 'text-slate-900'
                        }`}>
                          {item.stockQuantity} units
                          {isCritical && <AlertTriangle className="w-3.5 h-3.5 text-amber-500 inline" />}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        {item.lowStockThreshold} units
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600">
                        ₹{item.costPrice}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 font-mono">
                        ₹{item.sellingPrice}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setAdjustingProduct(item);
                            setAdjustQty(10);
                            setAdjustType('inward');
                            setAdjustReason('Supplier Inward Invoice');
                          }}
                          className="py-1 px-2.5 text-xs"
                        >
                          Adjust Stock
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Adjust Inventory Stock</h3>
                <p className="text-xs text-slate-500 line-clamp-1">{adjustingProduct.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustingProduct(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg flex items-center justify-between text-xs font-mono">
              <span className="text-slate-600">Active DB Stock:</span>
              <span className="text-slate-900 font-bold">{adjustingProduct.stockQuantity} units</span>
            </div>

            <form onSubmit={handleStockSubmit} className="space-y-4 text-xs">
              
              <div>
                <label className="font-medium text-slate-700 block mb-1">Adjustment Type</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustType('inward')}
                    className={`py-2 px-2 rounded-lg font-medium border text-center transition-colors ${
                      adjustType === 'inward'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300 font-bold'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    + Inward
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustType('outward')}
                    className={`py-2 px-2 rounded-lg font-medium border text-center transition-colors ${
                      adjustType === 'outward'
                        ? 'bg-rose-50 text-rose-700 border-rose-300 font-bold'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    - Outward
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdjustType('audit');
                      setAdjustQty(adjustingProduct.stockQuantity);
                    }}
                    className={`py-2 px-2 rounded-lg font-medium border text-center transition-colors ${
                      adjustType === 'audit'
                        ? 'bg-indigo-50 text-indigo-700 border-indigo-300 font-bold'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    = Audit Count
                  </button>
                </div>
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">
                  {adjustType === 'audit' ? 'New Verified Physical Count' : 'Quantity Delta Units'}
                </label>
                <input
                  type="number"
                  min={adjustType === 'audit' ? 0 : 1}
                  required
                  disabled={isSubmitting}
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(parseInt(e.target.value, 10) || 0)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono disabled:bg-slate-100 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">
                  Audit Reason (Logged to StockMovement) *
                </label>
                <input
                  type="text"
                  required
                  disabled={isSubmitting}
                  placeholder="e.g. Received new shipment batch / Damaged write-off"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs disabled:bg-slate-100 disabled:cursor-not-allowed"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAdjustingProduct(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSubmitting}
                  leftIcon={isSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : undefined}
                >
                  {isSubmitting ? 'Recording...' : 'Commit Stock Transaction'}
                </Button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
