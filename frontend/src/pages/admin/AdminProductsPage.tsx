import React, { useState, useEffect, useCallback } from 'react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit3, 
  X, 
  ExternalLink,
  Loader2,
  RefreshCw,
  CheckCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Category } from '../../types';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/StateView';
import { productsApi, categoriesApi, type ApiProduct, type ApiCategory, ApiError } from '../../api/client';


export const AdminProductsPage: React.FC = () => {
  const { success, error: toastError } = useToast();
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<Category | 'all'>('all');
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ApiProduct | null>(null);

  // Form fields
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<string>('notebooks');
  const [formBrand, setFormBrand] = useState('');
  const [formPrice, setFormPrice] = useState<number>(100);
  const [formCostPrice, setFormCostPrice] = useState<number>(65);
  const [formStock, setFormStock] = useState<number>(50);
  const [formSku, setFormSku] = useState('');
  const [formHsn, setFormHsn] = useState('4820');
  const [formGst, setFormGst] = useState(12);
  const [formDescription, setFormDescription] = useState('');
  const [formIsActive, setFormIsActive] = useState<boolean>(true);

  // Load available categories from database
  useEffect(() => {
    let isMounted = true;
    categoriesApi.getAll()
      .then((cats) => {
        if (isMounted && cats && cats.length > 0) {
          setCategories(cats);
        }
      })
      .catch(() => {});
    return () => {
      isMounted = false;
    };
  }, []);

  const loadProducts = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await productsApi.getAll({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchQuery || undefined,
        isActive: 'all',
        limit: 100,
      });
      setProducts(res.products);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to fetch products';
      toastError('Fetch Error', msg);
    } finally {
      setIsLoading(false);
    }
  }, [selectedCategory, searchQuery, toastError]);

  useEffect(() => {
    let isMounted = true;
    productsApi.getAll({
      category: selectedCategory !== 'all' ? selectedCategory : undefined,
      search: searchQuery || undefined,
      isActive: 'all',
      limit: 100,
    })
      .then((res) => {
        if (isMounted) setProducts(res.products);
      })
      .catch((err) => {
        if (isMounted) {
          const msg = err instanceof ApiError ? err.message : 'Failed to fetch products';
          toastError('Fetch Error', msg);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedCategory, searchQuery, toastError]);

  const openAddModal = () => {
    setEditingProduct(null);
    setFormName('');
    setFormCategory(categories[0]?.slug || 'notebooks');
    setFormBrand('');
    setFormPrice(150);
    setFormCostPrice(95);
    setFormStock(40);
    setFormSku(`STN-${Math.floor(100 + Math.random() * 900)}`);
    setFormHsn('4820');
    setFormGst(12);
    setFormDescription('');
    setFormIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (p: ApiProduct) => {
    setEditingProduct(p);
    setFormName(p.name);
    setFormCategory(p.category || p.categoryId || 'notebooks');
    setFormBrand(p.brand);
    setFormPrice(p.sellingPrice);
    setFormCostPrice(p.costPrice || Math.round(p.sellingPrice * 0.65));
    setFormStock(p.stockQuantity);
    setFormSku(p.sku);
    setFormHsn(p.hsnCode);
    setFormGst(p.gstRate);
    setFormDescription(p.description || '');
    setFormIsActive(p.isActive);
    setIsModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    if (!formName.trim() || !formBrand.trim()) {
      toastError('Validation Error', 'Product name and brand are required.');
      return;
    }

    if (formPrice < 0 || formCostPrice < 0) {
      toastError('Validation Error', 'Prices must be non-negative.');
      return;
    }

    if (formStock < 0 || !Number.isInteger(formStock)) {
      toastError('Validation Error', 'Stock quantity must be a non-negative whole number.');
      return;
    }

    try {
      setIsSaving(true);
      if (editingProduct) {
        await productsApi.update(editingProduct.id, {
          name: formName.trim(),
          brand: formBrand.trim(),
          categoryId: formCategory,
          sellingPrice: Number(formPrice),
          costPrice: Number(formCostPrice),
          sku: formSku.trim(),
          hsnCode: formHsn.trim(),
          gstRate: Number(formGst),
          description: formDescription.trim() || 'Standard stationery product description.',
          isActive: formIsActive,
        });
        success('Product Updated', `"${formName}" updated successfully in database.`);
      } else {
        await productsApi.create({
          name: formName.trim(),
          brand: formBrand.trim(),
          categoryId: formCategory,
          sellingPrice: Number(formPrice),
          costPrice: Number(formCostPrice),
          stockQuantity: Number(formStock),
          sku: formSku.trim(),
          hsnCode: formHsn.trim(),
          gstRate: Number(formGst),
          description: formDescription.trim() || 'Standard stationery product description.',
          lowStockThreshold: 10,
          isActive: formIsActive,
        });
        success('Product Added', `"${formName}" added to PostgreSQL database.`);
      }

      setIsModalOpen(false);
      loadProducts();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to save product.';
      toastError('Save Error', msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to deactivate "${name}" in the database?`)) {
      try {
        await productsApi.delete(id);
        success('Product Deactivated', `"${name}" has been deactivated.`);
        loadProducts();
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : 'Failed to deactivate product.';
        toastError('Deactivation Failed', msg);
      }
    }
  };

  const handleReactivateProduct = async (id: string, name: string) => {
    try {
      await productsApi.update(id, { isActive: true });
      success('Product Reactivated', `"${name}" is active in the store catalog.`);
      loadProducts();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to reactivate product.';
      toastError('Reactivation Failed', msg);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Products Master Catalog
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage stationery SKUs, retail pricing in INR, tax slabs, and real PostgreSQL database inventory.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
            onClick={loadProducts}
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={openAddModal}
          >
            Add New Product
          </Button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          
          {/* Search Box */}
          <div className="relative w-full md:w-80">
            <input
              type="text"
              placeholder="Filter by name, SKU, or brand..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 text-xs">
            {(categories.length > 0
              ? ['all', ...categories.map((c) => c.slug)]
              : ['all', 'notebooks', 'pens', 'pencils', 'school-supplies', 'office-supplies', 'art-supplies', 'accessories']
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat as any)}
                className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors capitalize ${
                  selectedCategory === cat
                    ? 'bg-indigo-600 text-white font-semibold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.replace('-', ' ')}
              </button>
            ))}
          </div>

        </div>
      </div>

      {/* Products Table */}
      {isLoading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <span className="text-xs font-medium">Loading products from database...</span>
        </div>
      ) : products.length > 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Item &amp; Brand</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">SKU / HSN</th>
                  <th className="py-3 px-4">Retail Price</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {products.map((p) => {
                  const isLow = p.stockQuantity <= p.lowStockThreshold && p.stockQuantity > 0;
                  const isOut = p.stockQuantity === 0;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl || 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=600&q=80'}
                            alt={p.name}
                            className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0 border border-slate-200"
                          />
                          <div className="max-w-xs">
                            <Link to={`/product/${p.id}`} target="_blank" className="font-semibold text-slate-900 hover:text-indigo-600 line-clamp-1 flex items-center gap-1">
                              {p.name} <ExternalLink className="w-3 h-3 text-slate-400" />
                            </Link>
                            <span className="text-[10px] uppercase font-bold text-indigo-600">{p.brand}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 capitalize text-slate-600">
                        {p.category.replace('-', ' ')}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500">
                        <div>{p.sku}</div>
                        <div className="text-[10px] text-slate-400">HSN: {p.hsnCode} ({p.gstRate}%)</div>
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900">
                        ₹{Number(p.sellingPrice).toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          isOut
                            ? 'bg-rose-100 text-rose-800 border border-rose-300'
                            : isLow
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          {p.stockQuantity} units {isOut ? '(Out)' : isLow ? '(Low)' : ''}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {p.isActive ? (
                          <span className="text-emerald-600 font-semibold text-[11px]">Active</span>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Deactivated</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded"
                            title="Edit Product"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {p.isActive ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id, p.name)}
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded"
                              title="Deactivate Product"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleReactivateProduct(p.id, p.name)}
                              className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded"
                              title="Reactivate Product"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState
          title="No Products Matched"
          description="Try broadening your search query or reset category filter."
          actionText="Show All Products"
          onAction={() => {
            setSearchQuery('');
            setSelectedCategory('all');
          }}
        />
      )}

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingProduct ? 'Edit Stationery Item' : 'Add New Stationery SKU'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              
              <div>
                <label className="font-medium text-slate-700 block mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Reynolds 045 Fine Carbure Ball Pen Box of 20"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Brand Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Reynolds / Classmate"
                    value={formBrand}
                    onChange={(e) => setFormBrand(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">Category *</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs capitalize"
                  >
                    {categories.length > 0 ? (
                      categories.map((c) => (
                        <option key={c.id} value={c.slug}>
                          {c.name}
                        </option>
                      ))
                    ) : (
                      <>
                        <option value="notebooks">Notebooks &amp; Diaries</option>
                        <option value="pens">Pens &amp; Inks</option>
                        <option value="pencils">Pencils &amp; Sharpeners</option>
                        <option value="school-supplies">School Supplies</option>
                        <option value="office-supplies">Office Supplies</option>
                        <option value="art-supplies">Art Supplies</option>
                        <option value="accessories">Accessories &amp; Tapes</option>
                      </>
                    )}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Selling Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={formPrice}
                    onChange={(e) => setFormPrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">Cost Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={formCostPrice}
                    onChange={(e) => setFormCostPrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">
                    {editingProduct ? 'Current Stock' : 'Initial Stock *'}
                  </label>
                  <input
                    type="number"
                    disabled={!!editingProduct}
                    required
                    min={0}
                    value={formStock}
                    onChange={(e) => setFormStock(parseInt(e.target.value, 10) || 0)}
                    className={`w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono ${
                      editingProduct ? 'bg-slate-100 text-slate-500 cursor-not-allowed' : ''
                    }`}
                  />
                  {editingProduct && (
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      Adjust via Inventory page
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">SKU Code *</label>
                  <input
                    type="text"
                    required
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">HSN Code</label>
                  <input
                    type="text"
                    value={formHsn}
                    onChange={(e) => setFormHsn(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">GST Rate (%)</label>
                  <select
                    value={formGst}
                    onChange={(e) => setFormGst(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  >
                    <option value={12}>12% (Standard Paper/Stationery)</option>
                    <option value={18}>18% (Office/Luxury Instruments)</option>
                    <option value={5}>5% (Special Educational)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">Description</label>
                <textarea
                  rows={3}
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Key product specifications and student/office usage..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="formIsActive"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                />
                <label htmlFor="formIsActive" className="text-xs font-medium text-slate-700 cursor-pointer">
                  Active in Store Catalog
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSaving}
                  leftIcon={isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : undefined}
                >
                  {isSaving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                </Button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};
