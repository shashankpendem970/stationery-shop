import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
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
  Loader2,
  Printer,
  Stamp,
  BookMarked,
  Send,
  Search,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import { CATEGORIES_LIST } from '../../data/mockData';
import type { Category, Product, CategoryInfo, Service } from '../../types';
import { ProductCard } from '../../components/store/ProductCard';
import { QuickViewModal } from '../../components/store/QuickViewModal';
import { ServiceEnquiryModal } from '../../components/store/ServiceEnquiryModal';
import { EmptyState, ErrorState } from '../../components/common/StateView';
import { productsApi, categoriesApi, servicesApi, toFrontendProduct } from '../../api/client';

interface ServiceSectionConfig {
  id: string;
  slug: 'printing-services' | 'stamps-seals' | 'binding-services';
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

const HOMEPAGE_SERVICE_SECTIONS: ServiceSectionConfig[] = [
  {
    id: 'printing-services',
    slug: 'printing-services',
    eyebrow: 'Digital & Offset Workshop',
    title: 'Printing Services',
    subtitle:
      'Colour laser printing, blueprints, visiting cards, ID cards, and fast Xerox copying.',
    icon: Printer,
  },
  {
    id: 'stamps-seals',
    slug: 'stamps-seals',
    eyebrow: 'Custom Stamp Fabrication',
    title: 'Stamps & Seals',
    subtitle:
      'Self-inking, pre-inked flash, company round seals, and pocket stamps made to order.',
    icon: Stamp,
  },
  {
    id: 'binding-services',
    slug: 'binding-services',
    eyebrow: 'Academic & Office Finishing',
    title: 'Binding Services',
    subtitle:
      'Spiral, wire-o, soft-cover, and hardbound thesis binding with clean lamination.',
    icon: BookMarked,
  },
];

export const HomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high' | 'rating'>('featured');

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategoryInfo[]>(CATEGORIES_LIST.slice(0, 11));
  const [services, setServices] = useState<Service[]>([]);
  const [loadedQueryKey, setLoadedQueryKey] = useState<string>('');
  const [servicesLoading, setServicesLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [servicesError, setServicesError] = useState<string | null>(null);

  const activeCategory = searchParams.get('category') as Category | null;
  const searchQuery = searchParams.get('q') || '';
  const viewMode = searchParams.get('view');
  const currentQueryKey = `${activeCategory ?? ''}|${searchQuery}|${sortBy}`;
  const isLoading = loadedQueryKey !== currentQueryKey && !apiError;

  useEffect(() => {
    if (viewMode === 'all') {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [viewMode]);

  // Load Categories from Backend
  useEffect(() => {
    let isMounted = true;
    categoriesApi
      .getAll()
      .then((data) => {
        if (!isMounted || !data || data.length === 0) return;
        const filtered = data.filter((c) => !c.slug.includes('test') && c.productCount > 0);
        const mainSlugs = [
          'writing-instruments',
          'art-craft',
          'adhesives-tapes',
          'office-supplies',
          'school-supplies',
          'paper-products',
          'files-folders',
          'school-accessories',
          'lamination-supplies',
          'notebooks-registers',
          'accessories',
        ];
        filtered.sort((a, b) => {
          const idxA = mainSlugs.indexOf(a.slug);
          const idxB = mainSlugs.indexOf(b.slug);
          if (idxA !== -1 && idxB !== -1) return idxA - idxB;
          if (idxA !== -1) return -1;
          if (idxB !== -1) return 1;
          return a.name.localeCompare(b.name);
        });

        const mapped: CategoryInfo[] = filtered.map((cat) => {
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
        // Fallback already initialized
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Load Business Services from Backend
  useEffect(() => {
    let isMounted = true;
    servicesApi
      .getAll({ isActive: true })
      .then((data) => {
        if (!isMounted) return;
        setServices(data);
        setServicesError(null);
      })
      .catch(() => {
        if (!isMounted) return;
        setServicesError('Unable to load workshop services right now.');
      })
      .finally(() => {
        if (isMounted) setServicesLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch Products from Backend API whenever category, search, or sort changes
  useEffect(() => {
    let isMounted = true;

    productsApi
      .getAll({
        category: activeCategory || undefined,
        search: searchQuery || undefined,
        sortBy,
        isActive: true,
        limit: 200,
      })
      .then((res) => {
        if (!isMounted) return;
        const converted = res.products.map(toFrontendProduct);
        setProducts(converted);
        setApiError(null);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.warn('API error loading products:', err);
        setApiError('Unable to load live catalog from database.');
      })
      .finally(() => {
        if (isMounted) setLoadedQueryKey(currentQueryKey);
      });

    return () => {
      isMounted = false;
    };
  }, [activeCategory, searchQuery, sortBy, currentQueryKey]);

  const servicesByCategory = useMemo(() => {
    const grouped: Record<string, Service[]> = {
      'printing-services': [],
      'stamps-seals': [],
      'binding-services': [],
    };
    services.forEach((srv) => {
      const slug = srv.categorySlug || '';
      if (grouped[slug]) {
        grouped[slug].push(srv);
      }
    });
    return grouped;
  }, [services]);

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
      case 'BookOpen':
        return <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-[#173B68]" />;
      case 'PenTool':
        return <PenTool className="w-5 h-5 sm:w-6 sm:h-6 text-[#173B68]" />;
      case 'Pencil':
        return <Pencil className="w-5 h-5 sm:w-6 sm:h-6 text-[#173B68]" />;
      case 'GraduationCap':
        return <GraduationCap className="w-5 h-5 sm:w-6 sm:h-6 text-[#173B68]" />;
      case 'Briefcase':
        return <Briefcase className="w-5 h-5 sm:w-6 sm:h-6 text-[#173B68]" />;
      case 'Palette':
        return <Palette className="w-5 h-5 sm:w-6 sm:h-6 text-[#173B68]" />;
      default:
        return <Paperclip className="w-5 h-5 sm:w-6 sm:h-6 text-[#173B68]" />;
    }
  };

  return (
    <div className="space-y-10 sm:space-y-12 pb-14">
      {/* Storefront Hero Section */}
      <section
        aria-labelledby="hero-heading"
        className="bg-gradient-to-br from-[#EFF6FF] via-[#F8FAFC] to-[#DBEAFE]/60 border-b border-[#E2E8F0] py-8 sm:py-10 lg:py-12 px-3 sm:px-6"
      >
        <div className="max-w-7xl mx-auto">
          <div className="glass-panel p-5 sm:p-8 lg:p-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
              <div className="lg:col-span-7 space-y-4 sm:space-y-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                  Maa Tarini Stationery &amp; Book House
                </p>

                <h1
                  id="hero-heading"
                  className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold tracking-tight text-[#173B68] leading-snug"
                >
                  Your Everyday Stationery Store
                </h1>

                <p className="text-[#64748B] text-sm sm:text-base max-w-xl leading-relaxed">
                  From notebooks and pens to school supplies and art materials, find everything you need for school, college, office and creative work at Maa Tarini Stationery &amp; Book House.
                </p>

                {/* Primary & Secondary Actions */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="h-11 px-5 rounded-lg bg-[#173B68] hover:bg-[#122F54] text-white text-sm font-semibold shadow-xs transition-all duration-150 inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2"
                  >
                    <span>Shop Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      document.getElementById('categories-section')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="h-11 px-5 rounded-lg bg-white hover:bg-[#DBEAFE] text-[#173B68] border border-[#173B68] text-sm font-semibold transition-all duration-150 inline-flex items-center justify-center cursor-pointer active:scale-[0.99] focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-2"
                  >
                    Explore Categories
                  </button>
                </div>

                {/* Store Highlights */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#E2E8F0] text-xs text-[#64748B]">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <span>Genuine Stationery Brands</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <span>Free Delivery Over ₹499</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#2563EB] shrink-0" />
                    <span>Same-Day Counter Pickup</span>
                  </div>
                </div>
              </div>

              {/* Glass Store Showcase Panel */}
              <div className="lg:col-span-5">
                <div className="glass-panel bg-white/75 border border-[#DBEAFE] p-5 sm:p-6 flex flex-col sm:flex-row lg:flex-col items-center gap-4 text-center sm:text-left lg:text-center">
                  <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-white border border-[#E2E8F0] p-2 shrink-0 flex items-center justify-center shadow-xs">
                    <img
                      src="/images/maa-tarini-logo.png"
                      alt="Maa Tarini Stationery & Book House"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="space-y-2">
                    <h2 className="font-serif text-lg font-bold text-[#173B68]">
                      Books, Stationery &amp; Print Services
                    </h2>
                    <p className="text-xs text-[#64748B] leading-relaxed">
                      School books, registers, pens, art supplies, lamination, and custom stamp &amp; printing services under one roof.
                    </p>
                    <div className="flex flex-wrap justify-center sm:justify-start lg:justify-center gap-1.5 pt-1 text-[11px] font-medium text-[#173B68]">
                      <span className="bg-[#EFF6FF] border border-[#DBEAFE] px-2.5 py-1 rounded-md">
                        School &amp; College
                      </span>
                      <span className="bg-[#EFF6FF] border border-[#DBEAFE] px-2.5 py-1 rounded-md">
                        Office Supplies
                      </span>
                      <span className="bg-[#EFF6FF] border border-[#DBEAFE] px-2.5 py-1 rounded-md">
                        Xerox &amp; Stamps
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop by Category */}
      <section
        id="categories-section"
        className="max-w-7xl mx-auto px-3 sm:px-6"
        aria-labelledby="categories-heading"
      >
        <div className="flex flex-wrap items-end justify-between gap-2 mb-5">
          <div>
            <span className="text-xs font-semibold text-[#2563EB] uppercase tracking-wider">
              Browse by Need
            </span>
            <h2
              id="categories-heading"
              className="text-xl sm:text-2xl font-serif font-bold text-[#173B68] mt-1"
            >
              Shop by Category
            </h2>
          </div>
          {activeCategory && (
            <button
              type="button"
              onClick={() => setCategoryFilter(null)}
              className="text-xs text-[#2563EB] hover:underline font-semibold cursor-pointer"
            >
              Clear Category Filter &times;
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 sm:gap-4">
          {categories.map((cat) => {
            const isSelected = activeCategory === cat.id;
            const itemLabel = cat.itemCount === 1 ? '1 Item' : `${cat.itemCount} Items`;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(isSelected ? null : cat.id)}
                className={`p-3.5 sm:p-4 rounded-xl border text-left transition-all duration-150 flex flex-col justify-between group cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                  isSelected
                    ? 'bg-[#EFF6FF] border-[#2563EB] shadow-xs ring-2 ring-[#2563EB]/20'
                    : 'bg-white border-[#E2E8F0] hover:border-[#2563EB] hover:bg-[#EFF6FF]/40 hover:shadow-xs'
                }`}
              >
                <div
                  className={`p-2 rounded-lg w-fit mb-2.5 transition-colors ${
                    isSelected
                      ? 'bg-[#DBEAFE]'
                      : 'bg-[#EFF6FF] group-hover:bg-[#DBEAFE]'
                  }`}
                >
                  {getCategoryIcon(cat.iconName)}
                </div>
                <div>
                  <h3 className="font-semibold text-[#172033] text-xs sm:text-sm leading-snug line-clamp-2">
                    {cat.label}
                  </h3>
                  <span className="text-[11px] text-[#64748B] mt-1 block">{itemLabel}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Stationery Products */}
      <section
        id="catalog-section"
        className="max-w-7xl mx-auto px-3 sm:px-6"
        aria-labelledby="products-heading"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
          <div>
            <span className="text-xs font-semibold text-[#2563EB] uppercase tracking-wider">
              Live Store Inventory
            </span>
            <h2
              id="products-heading"
              className="text-xl sm:text-2xl font-serif font-bold text-[#173B68] mt-1"
            >
              Popular Stationery Products
            </h2>
          </div>
        </div>

        {/* Glass Filter & Search Controls Bar */}
        <div className="glass-panel p-3.5 sm:p-4 mb-6 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <SlidersHorizontal className="w-4 h-4 text-[#173B68] shrink-0" />
              <span className="text-xs font-semibold uppercase text-[#173B68]">
                {isLoading ? 'Loading catalog...' : `Showing ${products.length} Products`}
              </span>
              {searchQuery && (
                <span className="text-xs bg-[#EFF6FF] text-[#173B68] px-2.5 py-0.5 rounded-full border border-[#DBEAFE] truncate max-w-full">
                  query: &ldquo;{searchQuery}&rdquo;
                </span>
              )}
              {activeCategory && (
                <span className="text-xs bg-[#EFF6FF] text-[#173B68] px-2.5 py-0.5 rounded-full border border-[#DBEAFE] truncate max-w-full">
                  category: {categories.find((c) => c.id === activeCategory)?.label || activeCategory}
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
              <div className="relative group">
                <Search className="w-3.5 h-3.5 text-[#173B68] group-focus-within:text-[#2563EB] transition-colors absolute left-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    const next = new URLSearchParams(searchParams);
                    if (e.target.value) {
                      next.set('q', e.target.value);
                    } else {
                      next.delete('q');
                    }
                    setSearchParams(next);
                  }}
                  placeholder="Filter products by name..."
                  aria-label="Filter products by name"
                  className="w-full sm:w-52 pl-8 pr-7 py-1.5 text-xs glass-search rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] focus:bg-white text-[#172033] placeholder-[#64748B]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = new URLSearchParams(searchParams);
                      next.delete('q');
                      setSearchParams(next);
                    }}
                    className="absolute right-2 top-1.5 text-xs text-[#64748B] hover:text-[#173B68] font-bold cursor-pointer"
                    aria-label="Clear product filter"
                  >
                    &times;
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 justify-between sm:justify-end">
                <label htmlFor="sort-select" className="text-xs text-[#64748B] shrink-0">
                  Sort by:
                </label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] text-[#172033] font-medium cursor-pointer flex-1 sm:flex-none"
                >
                  <option value="featured">Featured First</option>
                  <option value="price-low">Price: Low to High (₹)</option>
                  <option value="price-high">Price: High to Low (₹)</option>
                  <option value="rating">Top Customer Rating</option>
                </select>
              </div>
            </div>
          </div>

          {/* Consistent Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-[#E2E8F0] text-xs">
            <button
              type="button"
              onClick={() => setCategoryFilter(null)}
              className={`px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                !activeCategory
                  ? 'bg-[#173B68] text-white shadow-xs'
                  : 'bg-white text-[#173B68] border border-[#E2E8F0] hover:bg-[#DBEAFE] hover:text-[#173B68]'
              }`}
            >
              All Products
            </button>
            {categories.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(active ? null : cat.id)}
                  className={`px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                    active
                      ? 'bg-[#173B68] text-white shadow-xs'
                      : 'bg-white text-[#173B68] border border-[#E2E8F0] hover:bg-[#DBEAFE] hover:text-[#173B68]'
                  }`}
                >
                  {cat.label} ({cat.itemCount})
                </button>
              );
            })}
          </div>
        </div>

        {isLoading ? (
          <div className="min-h-[260px] flex flex-col items-center justify-center gap-3 text-[#64748B]">
            <Loader2 className="w-8 h-8 animate-spin text-[#173B68]" />
            <span className="text-xs font-medium">
              Fetching real-time stationery stock from PostgreSQL...
            </span>
          </div>
        ) : apiError ? (
          <ErrorState title="Catalog Unavailable" message={apiError} />
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 min-[1360px]:grid-cols-4 gap-4 sm:gap-5">
            {products.map((prod) => (
              <ProductCard key={prod.id} product={prod} onQuickView={setSelectedProduct} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No stationery products found"
            description="We couldn't find any items matching your active search or category filters. Try resetting the filters."
            actionText="View All Products"
            onAction={() => {
              setSearchParams({});
            }}
          />
        )}
      </section>

      {/* Printing Services, Stamps & Seals, and Binding Services */}
      {HOMEPAGE_SERVICE_SECTIONS.map((section) => {
        const Icon = section.icon;
        const sectionItems = servicesByCategory[section.slug] || [];
        const previewItems = sectionItems.slice(0, 3);

        return (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`${section.id}-heading`}
            className="max-w-7xl mx-auto px-3 sm:px-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] uppercase tracking-wider">
                  <Icon className="w-3.5 h-3.5" />
                  {section.eyebrow}
                </span>
                <h2
                  id={`${section.id}-heading`}
                  className="text-xl sm:text-2xl font-serif font-bold text-[#173B68] mt-1"
                >
                  {section.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#64748B] mt-1 max-w-2xl">
                  {section.subtitle}
                </p>
              </div>

              <Link
                to={`/services?category=${section.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#173B68] shrink-0 self-start sm:self-auto"
              >
                <span>View all {sectionItems.length > 0 ? `(${sectionItems.length})` : ''}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {servicesLoading ? (
              <div className="bg-white rounded-xl border border-[#E2E8F0] p-8 flex items-center justify-center gap-2 text-xs text-[#64748B]">
                <Loader2 className="w-4 h-4 animate-spin text-[#173B68]" />
                <span>Loading {section.title.toLowerCase()}...</span>
              </div>
            ) : servicesError ? (
              <ErrorState title={`${section.title} Unavailable`} message={servicesError} />
            ) : previewItems.length === 0 ? (
              <EmptyState
                title={`No ${section.title} Listed`}
                description="Check the full services catalog for custom workshop requests."
                actionText="Explore Services"
                onAction={() => {}}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
                {previewItems.map((srv) => (
                  <article
                    key={srv.id}
                    className="bg-white rounded-2xl border border-[#E2E8F0] p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-[#2563EB] transition-all flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border bg-[#EFF6FF] text-[#173B68] border-[#DBEAFE]">
                          <Icon className="w-3 h-3 text-[#2563EB]" />
                          <span>{section.title}</span>
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] bg-slate-100 px-2 py-0.5 rounded">
                          Custom Quote
                        </span>
                      </div>

                      <h3 className="font-bold text-sm sm:text-base text-[#172033] leading-snug">
                        {srv.name}
                      </h3>
                      <p className="mt-1.5 text-xs text-[#64748B] leading-relaxed line-clamp-3">
                        {srv.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#64748B] font-medium">
                        Tailored estimate
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedService(srv)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#173B68] hover:bg-[#122F54] text-white text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer shrink-0 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Request Quote</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        );
      })}

      {/* Physical Store & Counter Services Banner */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6">
        <div className="bg-[#0F294A] text-white rounded-2xl p-5 sm:p-8 border border-[#1E3A63] shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <span className="text-xs font-mono uppercase text-[#93C5FD] font-semibold tracking-wider">
              Serving Medchal since 2020
            </span>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-white">
              Visit Maa Tarini Stationery &amp; Book House in Medchal
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Drop by for school notebooks, art supplies, spiral binding, lamination, or custom stamps. Instant UPI QR and GST invoices available at the counter.
            </p>
            <div className="pt-1">
              <a
                href="https://share.google/pXV6b5kSFfxvo5ix6"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-start gap-1.5 text-xs text-[#DBEAFE] hover:text-white underline underline-offset-2 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#60A5FA]" />
                <span>
                  Kandlakoya Road, Medchal, Kandlakoya, Hyderabad, Telangana – 501401, India
                </span>
                <ExternalLink className="w-3 h-3 shrink-0 mt-0.5 text-[#60A5FA]" />
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/services"
              className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Browse All 30 Services</span>
            </Link>
            <Link
              to="/admin/billing"
              className="bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium px-4 py-2.5 rounded-xl border border-white/20 transition-colors"
            >
              Staff Counter POS
            </Link>
          </div>
        </div>
      </section>

      {/* Modals */}
      <QuickViewModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
      <ServiceEnquiryModal
        service={selectedService}
        isOpen={!!selectedService}
        onClose={() => setSelectedService(null)}
      />
    </div>
  );
};
