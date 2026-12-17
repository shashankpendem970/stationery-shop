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
  CheckCircle,
  Upload,
  FolderKanban,
  Package,
  AlertTriangle,
  Power,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/StateView';
import {
  productsApi,
  categoriesApi,
  type ApiProduct,
  type ApiCategory,
  ApiError,
} from '../../api/client';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=600&q=80';

type SortOption = 'featured' | 'createdAt' | 'name' | 'price-low' | 'price-high';
type StatusFilter = 'all' | 'true' | 'false';

export const AdminProductsPage: React.FC = () => {
  const { success, error: toastError } = useToast();

  // Active tab: products vs categories
  const [activeTab, setActiveTab] = useState<'products' | 'categories'>('products');

  // Products state
  const [products, setProducts] = useState<ApiProduct[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Filters & pagination
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const PAGE_SIZE = 25;

  // Product Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ApiProduct | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Product Form fields
  const [formName, setFormName] = useState('');
  const [formSku, setFormSku] = useState('');
  const [formCategory, setFormCategory] = useState<string>('');
  const [formBrand, setFormBrand] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formPrice, setFormPrice] = useState<number>(150);
  const [formGst, setFormGst] = useState<number>(12);
  const [formHsn, setFormHsn] = useState('4820');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [formStock, setFormStock] = useState<number>(40);
  const [formLowStockThreshold, setFormLowStockThreshold] = useState<number>(10);
  const [formIsActive, setFormIsActive] = useState<boolean>(true);

  // Category Modal state
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ApiCategory | null>(null);
  const [catName, setCatName] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catIsActive, setCatIsActive] = useState(true);
  const [catFormError, setCatFormError] = useState<string | null>(null);
  const [isSavingCategory, setIsSavingCategory] = useState(false);

  // Confirmation Dialog state
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    variant: 'danger' | 'warning';
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const loadCategories = useCallback(async () => {
    try {
      setCategoriesLoading(true);
      const cats = await categoriesApi.getAll('all');
      setCategories(cats.filter((c) => c.slug !== 'test-supplies'));
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to fetch categories';
      toastError('Categories Error', msg);
    } finally {
      setCategoriesLoading(false);
    }
  }, [toastError]);

  const loadProducts = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await productsApi.getAll({
        category: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: searchQuery.trim() || undefined,
        isActive: statusFilter === 'all' ? 'all' : statusFilter === 'true',
        sortBy,
        page,
        limit: PAGE_SIZE,
      });
      setProducts(res.products);
      setTotalPages(res.pagination.totalPages);
      setTotalProducts(res.pagination.total);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to fetch products';
      toastError('Fetch Error', msg);
    } finally {
      setIsLoading(false);
    }
  }, [selectedCategory, searchQuery, statusFilter, sortBy, page, toastError]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  // Reset to page 1 when filters change
  const handleFilterChange = (setter: () => void) => {
    setter();
    setPage(1);
  };

  // -------------------------
  // Product Modal Handlers
  // -------------------------
  const openAddModal = () => {
    setEditingProduct(null);
    setFormError(null);
    setFormName('');
    setFormSku(`STN-${Math.floor(1000 + Math.random() * 9000)}`);
    const defaultCat = categories.find((c) => c.isActive) || categories[0];
    setFormCategory(defaultCat?.id || '');
    setFormBrand('');
    setFormDescription('');
    setFormPrice(150);
    setFormGst(12);
    setFormHsn('4820');
    setFormImageUrl('');
    setFormStock(40);
    setFormLowStockThreshold(10);
    setFormIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (p: ApiProduct) => {
    setEditingProduct(p);
    setFormError(null);
    setFormName(p.name);
    setFormSku(p.sku);
    setFormCategory(p.categoryId || p.category);
    setFormBrand(p.brand);
    setFormDescription(p.description || '');
    setFormPrice(p.sellingPrice);
    setFormGst(p.gstRate ?? 12);
    setFormHsn(p.hsnCode || '4820');
    setFormImageUrl(p.imageUrl || '');
    setFormStock(p.stockQuantity);
    setFormLowStockThreshold(p.lowStockThreshold ?? 10);
    setFormIsActive(p.isActive);
    setIsModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
    if (!allowedTypes.includes(file.type)) {
      setFormError('Invalid image format. Please select JPG, PNG, WEBP, GIF, or AVIF.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Image size must be 5MB or smaller.');
      return;
    }

    try {
      setFormError(null);
      setIsUploadingImage(true);
      const uploaded = await productsApi.uploadImage(file);
      setFormImageUrl(uploaded.imageUrl);
      success('Image Uploaded', 'Product image uploaded and ready to save.');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to upload image.';
      setFormError(msg);
      toastError('Upload Error', msg);
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setFormError(null);

    if (!formName.trim() || formName.trim().length < 2) {
      setFormError('Product Name must be at least 2 characters.');
      return;
    }
    if (!formSku.trim() || !/^[a-zA-Z0-9\-_.]+$/.test(formSku.trim())) {
      setFormError('SKU may only contain letters, numbers, hyphens, underscores, or dots.');
      return;
    }
    if (!formCategory) {
      setFormError('Please select a category from the database.');
      return;
    }
    if (!formBrand.trim()) {
      setFormError('Brand name is required.');
      return;
    }
    if (!formDescription.trim() || formDescription.trim().length < 3) {
      setFormError('Product description must be at least 3 characters.');
      return;
    }
    if (formPrice < 0) {
      setFormError('Selling Price cannot be negative.');
      return;
    }
    if (formStock < 0 || !Number.isInteger(formStock)) {
      setFormError('Available Stock Quantity must be a non-negative whole number.');
      return;
    }
    if (formLowStockThreshold < 0 || !Number.isInteger(formLowStockThreshold)) {
      setFormError('Minimum Stock Alert Level must be a non-negative whole number.');
      return;
    }

    try {
      setIsSaving(true);
      const payload = {
        name: formName.trim(),
        sku: formSku.trim().toUpperCase(),
        categoryId: formCategory,
        brand: formBrand.trim(),
        description: formDescription.trim(),
        sellingPrice: Number(formPrice),
        gstRate: Number(formGst),
        hsnCode: formHsn.trim() || '4820',
        imageUrl: formImageUrl.trim(),
        stockQuantity: Number(formStock),
        lowStockThreshold: Number(formLowStockThreshold),
        isActive: formIsActive,
      };

      if (editingProduct) {
        await productsApi.update(editingProduct.id, payload);
        success('Product Updated', `"${formName.trim()}" updated in PostgreSQL.`);
      } else {
        await productsApi.create(payload);
        success('Product Added', `"${formName.trim()}" added to catalog and live on storefront.`);
      }

      setIsModalOpen(false);
      await Promise.all([loadProducts(), loadCategories()]);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to save product.';
      setFormError(msg);
      toastError('Save Error', msg);
    } finally {
      setIsSaving(false);
    }
  };

  const requestDeactivateProduct = (p: ApiProduct) => {
    setConfirmDialog({
      title: 'Deactivate Product',
      message: `Deactivate "${p.name}"? It will be hidden from the customer storefront while preserving order history.`,
      confirmLabel: 'Deactivate',
      variant: 'warning',
      onConfirm: async () => {
        await productsApi.delete(p.id, false);
        success('Product Deactivated', `"${p.name}" is now hidden from the storefront.`);
        await Promise.all([loadProducts(), loadCategories()]);
      },
    });
  };

  const requestPermanentDeleteProduct = (p: ApiProduct) => {
    setConfirmDialog({
      title: 'Delete Product Permanently',
      message: `Permanently delete "${p.name}" (SKU: ${p.sku})? If this product has existing orders, deletion will be blocked safely.`,
      confirmLabel: 'Delete Permanently',
      variant: 'danger',
      onConfirm: async () => {
        await productsApi.delete(p.id, true);
        success('Product Deleted', `"${p.name}" permanently removed.`);
        await Promise.all([loadProducts(), loadCategories()]);
      },
    });
  };

  const handleReactivateProduct = async (p: ApiProduct) => {
    try {
      await productsApi.update(p.id, { isActive: true });
      success('Product Reactivated', `"${p.name}" is active in the store catalog.`);
      await Promise.all([loadProducts(), loadCategories()]);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to reactivate product.';
      toastError('Reactivation Failed', msg);
    }
  };

  // -------------------------
  // Category Modal Handlers
  // -------------------------
  const openAddCategoryModal = () => {
    setEditingCategory(null);
    setCatFormError(null);
    setCatName('');
    setCatDescription('');
    setCatIsActive(true);
    setIsCatModalOpen(true);
  };

  const openEditCategoryModal = (cat: ApiCategory) => {
    setEditingCategory(cat);
    setCatFormError(null);
    setCatName(cat.name);
    setCatDescription(cat.description || '');
    setCatIsActive(cat.isActive);
    setIsCatModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingCategory) return;
    setCatFormError(null);

    if (!catName.trim() || catName.trim().length < 2) {
      setCatFormError('Category name must have at least 2 characters.');
      return;
    }

    try {
      setIsSavingCategory(true);
      if (editingCategory) {
        await categoriesApi.update(editingCategory.id, {
          name: catName.trim(),
          description: catDescription.trim() || null,
          isActive: catIsActive,
        });
        success('Category Updated', `"${catName.trim()}" updated successfully.`);
      } else {
        await categoriesApi.create({
          name: catName.trim(),
          description: catDescription.trim() || null,
          isActive: catIsActive,
        });
        success('Category Created', `"${catName.trim()}" added to PostgreSQL.`);
      }
      setIsCatModalOpen(false);
      await loadCategories();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to save category.';
      setCatFormError(msg);
      toastError('Category Save Error', msg);
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleToggleCategoryStatus = async (cat: ApiCategory) => {
    try {
      await categoriesApi.update(cat.id, { isActive: !cat.isActive });
      success(
        cat.isActive ? 'Category Deactivated' : 'Category Activated',
        `"${cat.name}" is now ${cat.isActive ? 'inactive' : 'active'}.`
      );
      await loadCategories();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to update category status.';
      toastError('Update Failed', msg);
    }
  };

  const requestDeleteCategory = (cat: ApiCategory) => {
    setConfirmDialog({
      title: 'Delete Category',
      message: `Are you sure you want to delete "${cat.name}"? Categories with assigned products cannot be deleted until products are reassigned.`,
      confirmLabel: 'Delete Category',
      variant: 'danger',
      onConfirm: async () => {
        await categoriesApi.delete(cat.id);
        success('Category Deleted', `"${cat.name}" has been deleted.`);
        await loadCategories();
      },
    });
  };

  const executeConfirmAction = async () => {
    if (!confirmDialog || isConfirming) return;
    try {
      setIsConfirming(true);
      await confirmDialog.onConfirm();
      setConfirmDialog(null);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Action failed.';
      toastError('Action Failed', msg);
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Navigation */}
      <div className="space-y-3">
        {/* First Row: Heading & Primary Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-xl sm:text-2xl font-bold text-[#082B59] tracking-tight">
            Products &amp; Categories Catalog
          </h1>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading || categoriesLoading ? 'animate-spin' : ''}`} />}
              onClick={() => {
                loadProducts();
                loadCategories();
              }}
            >
              Refresh
            </Button>

            {activeTab === 'products' ? (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={openAddModal}
              >
                Add New Product
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={openAddCategoryModal}
              >
                Add New Category
              </Button>
            )}
          </div>
        </div>

        {/* Second Row: Bottom-Border Section Tabs */}
        <nav
          aria-label="Catalog sections"
          className="flex flex-wrap items-center gap-1 sm:gap-4 border-b border-slate-200"
        >
          <button
            type="button"
            onClick={() => setActiveTab('products')}
            aria-current={activeTab === 'products' ? 'page' : undefined}
            className={`inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 -mb-px text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'products'
                ? 'border-[#082B59] text-[#082B59]'
                : 'border-transparent text-slate-500 hover:text-[#082B59] hover:border-slate-300'
            }`}
          >
            <Package className="w-4 h-4 shrink-0" />
            <span>Products</span>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-full leading-none ${
                activeTab === 'products'
                  ? 'bg-[#082B59] text-[#F4B942]'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {totalProducts}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('categories')}
            aria-current={activeTab === 'categories' ? 'page' : undefined}
            className={`inline-flex items-center gap-2 px-3 sm:px-4 py-2.5 -mb-px text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'categories'
                ? 'border-[#082B59] text-[#082B59]'
                : 'border-transparent text-slate-500 hover:text-[#082B59] hover:border-slate-300'
            }`}
          >
            <FolderKanban className="w-4 h-4 shrink-0" />
            <span>Categories</span>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded-full leading-none ${
                activeTab === 'categories'
                  ? 'bg-[#082B59] text-[#F4B942]'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {categories.length}
            </span>
          </button>
        </nav>
      </div>

      {activeTab === 'products' ? (
        <>
          {/* Filter, Search & Sort Controls */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              {/* Search Box */}
              <div className="relative md:col-span-5">
                <input
                  type="text"
                  placeholder="Search by product name, SKU, or brand..."
                  value={searchQuery}
                  onChange={(e) => handleFilterChange(() => setSearchQuery(e.target.value))}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              </div>

              {/* Category Dropdown */}
              <div className="md:col-span-3">
                <select
                  aria-label="Filter by category"
                  value={selectedCategory}
                  onChange={(e) => handleFilterChange(() => setSelectedCategory(e.target.value))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name} ({cat.productCount})
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div className="md:col-span-2">
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => handleFilterChange(() => setStatusFilter(e.target.value as StatusFilter))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">All Statuses</option>
                  <option value="true">Active Only</option>
                  <option value="false">Inactive Only</option>
                </select>
              </div>

              {/* Sort Dropdown */}
              <div className="md:col-span-2">
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => handleFilterChange(() => setSortBy(e.target.value as SortOption))}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="featured">Sort: Default (SKU)</option>
                  <option value="createdAt">Newest First</option>
                  <option value="name">Name (A–Z)</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                </select>
              </div>
            </div>
          </div>

          {/* Products Table */}
          {isLoading ? (
            <div className="bg-white rounded-xl border border-slate-200 p-12 flex flex-col items-center justify-center gap-3 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              <span className="text-xs font-medium">Loading products from PostgreSQL...</span>
            </div>
          ) : products.length > 0 ? (
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase font-semibold">
                    <tr>
                      <th className="py-3 px-4">Item &amp; Brand</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">SKU / GST</th>
                      <th className="py-3 px-4">Selling Price</th>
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
                                src={p.imageUrl || FALLBACK_IMAGE}
                                alt={p.name}
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
                                }}
                                className="w-10 h-10 rounded-lg object-cover bg-slate-100 shrink-0 border border-slate-200"
                              />
                              <div className="max-w-xs">
                                <Link
                                  to={`/product/${p.id}`}
                                  target="_blank"
                                  className="font-semibold text-slate-900 hover:text-indigo-600 line-clamp-1 flex items-center gap-1"
                                >
                                  {p.name} <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
                                </Link>
                                <span className="text-[10px] uppercase font-bold text-indigo-600">
                                  {p.brand}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {p.categoryName || p.category.replace(/-/g, ' ')}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-500">
                            <div>{p.sku}</div>
                            <div className="text-[10px] text-slate-400">
                              HSN: {p.hsnCode} • GST {p.gstRate}%
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900">
                              ₹{Number(p.sellingPrice).toLocaleString('en-IN')}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                isOut
                                  ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                  : isLow
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}
                            >
                              {p.stockQuantity} units {isOut ? '(Out)' : isLow ? '(Low)' : ''}
                            </span>
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              Alert ≤ {p.lowStockThreshold}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            {p.isActive ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium text-[11px]">
                                Inactive
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(p)}
                                className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer"
                                title="Edit Product"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {p.isActive ? (
                                <button
                                  type="button"
                                  onClick={() => requestDeactivateProduct(p)}
                                  className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded cursor-pointer"
                                  title="Deactivate Product"
                                >
                                  <Power className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleReactivateProduct(p)}
                                  className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                                  title="Activate Product"
                                >
                                  <CheckCircle className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => requestPermanentDeleteProduct(p)}
                                className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                                title="Delete Product"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-600">
                  <span>
                    Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({totalProducts} products)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              title="No Products Matched"
              description="Try broadening your search query or reset filters."
              actionText="Reset Filters"
              onAction={() => {
                setSearchQuery('');
                setSelectedCategory('all');
                setStatusFilter('all');
                setPage(1);
              }}
            />
          )}
        </>
      ) : (
        /* Categories Management Tab */
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          {categoriesLoading ? (
            <div className="p-12 flex flex-col items-center justify-center gap-3 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              <span className="text-xs font-medium">Loading categories from PostgreSQL...</span>
            </div>
          ) : categories.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase font-semibold">
                  <tr>
                    <th className="py-3 px-4">Category Name</th>
                    <th className="py-3 px-4">Slug</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Active Products</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-900">{cat.name}</td>
                      <td className="py-3 px-4 font-mono text-slate-500">{cat.slug}</td>
                      <td className="py-3 px-4 text-slate-600 max-w-sm truncate">
                        {cat.description || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold text-[11px]">
                          {cat.productCount} items
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {cat.isActive ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium text-[11px]">
                            Inactive
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEditCategoryModal(cat)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded cursor-pointer"
                            title="Edit Category"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleCategoryStatus(cat)}
                            className={`p-1.5 rounded cursor-pointer ${
                              cat.isActive
                                ? 'text-slate-500 hover:text-amber-600 hover:bg-amber-50'
                                : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                            }`}
                            title={cat.isActive ? 'Deactivate Category' : 'Activate Category'}
                          >
                            {cat.isActive ? (
                              <Power className="w-3.5 h-3.5" />
                            ) : (
                              <CheckCircle className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => requestDeleteCategory(cat)}
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                            title="Delete Category"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No Categories Found"
              description="Create your first product category to organize the catalog."
              actionText="Add Category"
              onAction={openAddCategoryModal}
            />
          )}
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingProduct ? 'Edit Stationery Product' : 'Add New Stationery Product'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-medium text-slate-700 block mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Classmate Pulse 6-Subject Spiral Notebook"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">SKU / Product Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. NB-CLS-001"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Category *</label>
                  <select
                    required
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="">-- Select Category --</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {!c.isActive ? '(Inactive)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">Brand *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Classmate / Reynolds / Faber-Castell"
                    value={formBrand}
                    onChange={(e) => setFormBrand(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">Product Description *</label>
                <textarea
                  rows={3}
                  required
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Key product specifications, dimensions, pack size, and usage..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              {/* Pricing & GST */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Selling Price (₹) *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    value={formPrice}
                    onChange={(e) => setFormPrice(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">GST Percentage</label>
                  <select
                    value={formGst}
                    onChange={(e) => setFormGst(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value={0}>0% (Exempt / Books)</option>
                    <option value={5}>5% (Educational)</option>
                    <option value={12}>12% (Standard Stationery)</option>
                    <option value={18}>18% (Office &amp; Instruments)</option>
                    <option value={28}>28% (Luxury)</option>
                  </select>
                </div>
              </div>

              {/* Stock, Alert Level & HSN */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">
                    Available Stock Quantity *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={formStock}
                    onChange={(e) => setFormStock(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">
                    Minimum Stock Alert Level *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={formLowStockThreshold}
                    onChange={(e) => setFormLowStockThreshold(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="font-medium text-slate-700 block mb-1">HSN Code</label>
                  <input
                    type="text"
                    value={formHsn}
                    onChange={(e) => setFormHsn(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Product Image Upload + Preview */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="font-medium text-slate-700">Product Image</label>
                  <span className="text-[11px] text-slate-400">JPG, PNG, WEBP, GIF up to 5MB</span>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <div className="w-16 h-16 rounded-lg border border-slate-200 bg-white overflow-hidden flex items-center justify-center shrink-0">
                    {formImageUrl ? (
                      <img
                        src={formImageUrl}
                        alt="Product preview"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = FALLBACK_IMAGE;
                        }}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-slate-300" />
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer transition-colors">
                        {isUploadingImage ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>{isUploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                          onChange={handleImageUpload}
                          disabled={isUploadingImage}
                          className="hidden"
                        />
                      </label>

                      {formImageUrl && (
                        <button
                          type="button"
                          onClick={() => setFormImageUrl('')}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100 cursor-pointer"
                        >
                          Remove Image
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      placeholder="Or paste an image URL / /uploads/products/..."
                      value={formImageUrl}
                      onChange={(e) => setFormImageUrl(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-[11px] bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Product Status */}
              <div className="flex items-center justify-between pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsActive}
                    onChange={(e) => setFormIsActive(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                  />
                  <span>Active (Visible on Customer Storefront)</span>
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
                  disabled={isSaving || isUploadingImage}
                  leftIcon={isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : undefined}
                >
                  {isSaving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Category Modal */}
      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingCategory ? 'Edit Category' : 'Add New Category'}
              </h3>
              <button
                type="button"
                onClick={() => setIsCatModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {catFormError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{catFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCategory} className="space-y-4 text-xs">
              <div>
                <label className="font-medium text-slate-700 block mb-1">Category Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Exam & Geometry Kits"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="Brief description of products in this category..."
                  value={catDescription}
                  onChange={(e) => setCatDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={catIsActive}
                  onChange={(e) => setCatIsActive(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                />
                <span>Active (Visible on Customer Storefront)</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCatModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSavingCategory}
                  leftIcon={
                    isSavingCategory ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : undefined
                  }
                >
                  {isSavingCategory
                    ? 'Saving...'
                    : editingCategory
                    ? 'Save Category'
                    : 'Create Category'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {confirmDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-full shrink-0 ${
                  confirmDialog.variant === 'danger'
                    ? 'bg-rose-100 text-rose-600'
                    : 'bg-amber-100 text-amber-600'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900">{confirmDialog.title}</h4>
                <p className="text-xs text-slate-600 mt-1">{confirmDialog.message}</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isConfirming}
                onClick={() => setConfirmDialog(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                disabled={isConfirming}
                onClick={executeConfirmAction}
                className={
                  confirmDialog.variant === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                }
              >
                {isConfirming ? 'Processing...' : confirmDialog.confirmLabel}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
