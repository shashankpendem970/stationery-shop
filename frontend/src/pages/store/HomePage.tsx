import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { 
  Sparkles, 
  ArrowRight, 
  SlidersHorizontal, 
  BookOpen, 
  PenTool, 
  Pencil, 
  GraduationCap, 
  Briefcase, 
  Palette, 
  Paperclip, 
  Clock, 
  ShieldCheck, 
  Truck,
  Loader2
} from 'lucide-react';
import { CATEGORIES_LIST } from '../../data/mockData';
import type { Category, Product, CategoryInfo } from '../../types';
import { ProductCard } from '../../components/store/ProductCard';
import { QuickViewModal } from '../../components/store/QuickViewModal';
import { EmptyState } from '../../components/common/StateView';
import { productsApi, categoriesApi, toFrontendProduct } from '../../api/client';

export const HomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high' | 'rating'>('featured');
  
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryInfo[]>(CATEGORIES_LIST);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);

  const activeCategory = searchParams.get('category') as Category | null;
  const searchQuery = searchParams.get('q') || '';

  // Load Categories from Backend
  useEffect(() => {
    let isMounted = true;
    categoriesApi.getAll()
      .then((data) => {
        if (!isMounted || !data || data.length === 0) return;
        const mapped: CategoryInfo[] = data.map((cat) => {
          const match = CATEGORIES_LIST.find((c) => c.id === cat.slug);
          return {
            id: cat.slug as Category,
            label: cat.name,
            description: cat.description || match?.description || '',
            iconName: match?.iconName || 'BookOpen',
            itemCount: cat.productCount,
            popularBrands: match?.popularBrands || ['Maa Tarini'],
          };
        });
        setCategories(mapped);
      })
      .catch(() => {
        // Fallback to CATEGORIES_LIST is already set
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch Products from Backend API whenever category, search, or sort changes
  useEffect(() => {
    let isMounted = true;

    productsApi.getAll({
      category: activeCategory || undefined,
      search: searchQuery || undefined,
      sortBy,
      isActive: true,
      limit: 50,
    })
      .then((res) => {
        if (!isMounted) return;
        const converted = res.products.map(toFrontendProduct);
        setProducts(converted);
        setApiError(null);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.warn('API error loading products, using fallback:', err);
        setApiError('Unable to load live catalog from database.');
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [activeCategory, searchQuery, sortBy]);


  const setCategoryFilter = (cat: Category | null) => {
    const newParams = new URLSearchParams(searchParams);
    if (cat) {
      newParams.set('category', cat);
    } else {
      newParams.delete('category');
    }
    setSearchParams(newParams);
  };

  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'BookOpen': return <BookOpen className="w-6 h-6 text-indigo-600" />;
      case 'PenTool': return <PenTool className="w-6 h-6 text-indigo-600" />;
      case 'Pencil': return <Pencil className="w-6 h-6 text-indigo-600" />;
      case 'GraduationCap': return <GraduationCap className="w-6 h-6 text-indigo-600" />;
      case 'Briefcase': return <Briefcase className="w-6 h-6 text-indigo-600" />;
      case 'Palette': return <Palette className="w-6 h-6 text-indigo-600" />;
      default: return <Paperclip className="w-6 h-6 text-indigo-600" />;
    }
  };

  return (
    <div className="space-y-12 pb-16">
      
      {/* Hero Section */}
      <section className="bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-900 text-white pt-12 pb-16 px-4 sm:px-6 relative overflow-hidden">
        {/* Subtle decorative grid background */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#818cf8_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 bg-indigo-500/20 text-indigo-300 px-3 py-1 rounded-full text-xs font-semibold border border-indigo-500/30">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Bengaluru's Trusted Fine Stationery &amp; Office Hub
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold tracking-tight text-white leading-tight">
                Every Great Idea Starts on <span className="text-indigo-300 underline decoration-indigo-500/50">Paper</span>.
              </h1>

              <p className="text-slate-300 text-sm sm:text-base max-w-xl leading-relaxed">
                Explore authentic Classmate notebooks, handcrafted Parker &amp; Pilot pens, archival Brustro watercolour sheets, and ergonomic office essentials backed by our real PostgreSQL inventory.
              </p>

              {/* Quick Action Badges */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('catalog-section');
                    el?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold px-5 py-3 rounded-xl shadow-lg shadow-indigo-900/50 transition-all flex items-center gap-2"
                >
                  Explore Store Catalog <ArrowRight className="w-4 h-4" />
                </button>
                <Link
                  to="/admin"
                  className="bg-slate-800/80 hover:bg-slate-800 text-slate-200 text-sm font-medium px-4 py-3 rounded-xl border border-slate-700 transition-colors flex items-center gap-2"
                >
                  <Briefcase className="w-4 h-4 text-indigo-400" /> Store Management ERP
                </Link>
              </div>

              {/* Assurance Trust Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-800/80 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>100% Genuine Brands</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>Free Delivery &gt; ₹499</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Counter Pickup in 1 Hr</span>
                </div>
              </div>
            </div>

            {/* Hero Visual Card */}
            <div className="lg:col-span-5 hidden lg:block">
              <div className="relative">
                <div className="relative rounded-2xl overflow-hidden border border-slate-700 shadow-2xl aspect-4/3">
                  <img
                    src="https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80"
                    alt="Fine stationery display"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex flex-col justify-end p-6">
                    <span className="text-xs font-mono uppercase text-indigo-300">New Semester &amp; Office Arrival</span>
                    <h3 className="text-lg font-bold text-white">Classmate Pulse &amp; Parker Fountain Pens</h3>
                    <p className="text-xs text-slate-300 mt-1">Starting from ₹185 &bull; Bulk student packs available</p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Categories Visual Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-6">
          <div>
            <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">Browse by Need</span>
            <h2 className="text-2xl font-serif font-bold text-slate-900 mt-1">
              Stationery Categories
            </h2>
          </div>
          {activeCategory && (
            <button
              onClick={() => setCategoryFilter(null)}
              className="text-xs text-indigo-600 hover:underline font-semibold"
            >
              Clear Category Filter &times;
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 sm:gap-4">
          {categories.map((cat) => {
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(isSelected ? null : cat.id)}
                className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between group ${
                  isSelected
                    ? 'bg-indigo-50 border-indigo-500 shadow-xs ring-2 ring-indigo-500/20'
                    : 'bg-white border-slate-200 hover:border-indigo-300 hover:shadow-xs'
                }`}
              >
                <div className="p-2.5 rounded-lg bg-slate-50 w-fit mb-3 group-hover:bg-indigo-50 transition-colors">
                  {getCategoryIcon(cat.iconName)}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 text-xs sm:text-sm line-clamp-1">
                    {cat.label}
                  </h3>
                  <span className="text-[11px] text-slate-500 mt-0.5 block">
                    {cat.itemCount} Items
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Catalog & Filter Section */}
      <section id="catalog-section" className="max-w-7xl mx-auto px-4 sm:px-6">
        
        {/* Controls Bar */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <SlidersHorizontal className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-semibold uppercase text-slate-600">
              {isLoading ? 'Loading catalog...' : `Showing ${products.length} Products`}
            </span>
            {searchQuery && (
              <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-100">
                query: "{searchQuery}"
              </span>
            )}
            {activeCategory && (
              <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-100">
                category: {activeCategory}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <label htmlFor="sort-select" className="text-xs text-slate-500 shrink-0">
              Sort by:
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="text-xs bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 font-medium cursor-pointer"
            >
              <option value="featured">Featured First</option>
              <option value="price-low">Price: Low to High (₹)</option>
              <option value="price-high">Price: High to Low (₹)</option>
              <option value="rating">Top Customer Rating</option>
            </select>
          </div>

        </div>

        {/* Loading Spinner */}
        {isLoading ? (
          <div className="min-h-[300px] flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            <span className="text-xs font-medium">Fetching real-time stationery stock from PostgreSQL...</span>
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {products.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                onQuickView={setSelectedProduct}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No stationery products found"
            description={apiError || "We couldn't find any items matching your active search or category filters. Try resetting the filters."}
            actionText="View All Products"
            onAction={() => {
              setSearchParams({});
            }}
          />
        )}
      </section>

      {/* Physical Store & Counter Services Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl text-center lg:text-left">
            <span className="text-xs font-mono uppercase text-indigo-400 font-semibold tracking-wider">
              Walk-in Store &amp; Institutional Supplies
            </span>
            <h3 className="text-xl sm:text-2xl font-serif font-bold text-white">
              Visiting Indiranagar, Bengaluru?
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Drop by for customized thesis spiral binding, bulk notebook indenting for schools, or test writing pens with our nib tuning specialist. Instant UPI QR and GST invoices provided.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/admin/billing"
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold px-4 py-2.5 rounded-lg transition-colors flex items-center gap-2"
            >
              <Briefcase className="w-4 h-4" /> Try Staff Counter POS
            </Link>
            <a
              href="#store-info"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
              }}
              className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-4 py-2.5 rounded-lg border border-slate-700 transition-colors"
            >
              Store Hours &amp; Location
            </a>
          </div>
        </div>
      </section>

      {/* Quick View Modal */}
      <QuickViewModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />

    </div>
  );
};
