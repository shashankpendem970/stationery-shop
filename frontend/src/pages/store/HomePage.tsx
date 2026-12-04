import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  ArrowRight,
  SlidersHorizontal,
  ShieldCheck,
  Layers,
  Sparkles,
  Loader2,
  Printer,
  Stamp,
  BookMarked,
  Send,
  Search,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import type { Product, Service } from '../../types';
import { ProductCard } from '../../components/store/ProductCard';
import { QuickViewModal } from '../../components/store/QuickViewModal';
import { ServiceEnquiryModal } from '../../components/store/ServiceEnquiryModal';
import { BrandLogo } from '../../components/common/BrandLogo';
import { EmptyState, ErrorState } from '../../components/common/StateView';
import {
  productsApi,
  categoriesApi,
  servicesApi,
  toFrontendProduct,
  type ApiCategory,
} from '../../api/client';
import {
  STOREFRONT_CATEGORY_GROUPS,
  resolveCategoryFilter,
  getCategoryGroupCount,
} from '../../data/storefrontNavigation';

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

const MandalaCornerPattern: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 220 220"
    fill="none"
    className={`pointer-events-none select-none ${className}`}
  >
    <circle cx="110" cy="110" r="102" stroke="#F4B942" strokeWidth="1" strokeDasharray="4 6" />
    <circle cx="110" cy="110" r="82" stroke="#FFFFFF" strokeWidth="0.9" strokeOpacity="0.6" />
    <circle cx="110" cy="110" r="62" stroke="#F4B942" strokeWidth="1" strokeDasharray="2 4" />
    <circle cx="110" cy="110" r="40" stroke="#FFFFFF" strokeWidth="0.8" strokeOpacity="0.5" />
    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
      <g key={deg} transform={`rotate(${deg} 110 110)`}>
        <ellipse
          cx="110"
          cy="34"
          rx="9"
          ry="20"
          stroke="#F4B942"
          strokeWidth="0.9"
          strokeOpacity="0.7"
        />
        <circle cx="110" cy="14" r="2.2" fill="#F4B942" fillOpacity="0.7" />
      </g>
    ))}
  </svg>
);

export const HomePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [sortBy, setSortBy] = useState<'featured' | 'price-low' | 'price-high' | 'rating'>('featured');

  const [allCatalogProducts, setAllCatalogProducts] = useState<Product[]>([]);
  const [apiCategories, setApiCategories] = useState<ApiCategory[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [productsLoading, setProductsLoading] = useState<boolean>(true);
  const [servicesLoading, setServicesLoading] = useState<boolean>(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [servicesError, setServicesError] = useState<string | null>(null);

  const activeCategory = searchParams.get('category');
  const searchQuery = searchParams.get('q') || '';
  const viewMode = searchParams.get('view');

  useEffect(() => {
    if (viewMode === 'all') {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
    } else if (viewMode === 'categories') {
      document.getElementById('categories-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [viewMode]);

  // Load Categories from PostgreSQL API
  useEffect(() => {
    let isMounted = true;
    categoriesApi
      .getAll()
      .then((data) => {
        if (!isMounted || !data) return;
        setApiCategories(data.filter((c) => !c.slug.includes('test')));
      })
      .catch(() => {
        // Keep empty array; group counts fall back cleanly
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Load Business Services from PostgreSQL API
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

  // Load active products from PostgreSQL API (live inventory, zero mock products)
  useEffect(() => {
    let isMounted = true;
    productsApi
      .getAll({
        isActive: true,
        limit: 200,
        sortBy,
      })
      .then((res) => {
        if (!isMounted) return;
        setAllCatalogProducts(res.products.map(toFrontendProduct));
        setApiError(null);
      })
      .catch((err) => {
        if (!isMounted) return;
        console.warn('API error loading products:', err);
        setApiError('Unable to load live catalog from PostgreSQL.');
      })
      .finally(() => {
        if (isMounted) setProductsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [sortBy]);

  const resolvedCategory = useMemo(
    () => resolveCategoryFilter(activeCategory, apiCategories),
    [activeCategory, apiCategories]
  );

  // Popular Products: top 6 live database products with verified product photography
  const popularProducts = useMemo(() => {
    const score = (p: Product): number => {
      const url = p.images[0] || '';
      if (url.startsWith('http') && !url.includes('photo-1579783902614-a3fb3927b675')) return 2;
      if (url.startsWith('http')) return 1;
      return 0;
    };
    return [...allCatalogProducts].sort((a, b) => score(b) - score(a)).slice(0, 6);
  }, [allCatalogProducts]);

  // Live filtered products for Category Cards, Sidebar Filters, and Top Search
  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allCatalogProducts.filter((prod) => {
      if (resolvedCategory.matchingSlugs) {
        const matchesCat = resolvedCategory.matchingSlugs.includes(prod.category);
        if (!matchesCat) return false;
      }
      if (query) {
        const hay = `${prod.name} ${prod.brand} ${prod.sku} ${prod.description} ${prod.category}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [allCatalogProducts, resolvedCategory.matchingSlugs, searchQuery]);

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

  const setCategoryFilter = (catSlug: string | null) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('view');
    if (catSlug) {
      newParams.set('category', catSlug);
    } else {
      newParams.delete('category');
    }
    setSearchParams(newParams);
    if (catSlug) {
      window.setTimeout(() => {
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  };

  return (
    <div className="space-y-8 sm:space-y-10 pb-12">
      {/* Devotional Navy & Saffron Hero Banner */}
      <section aria-labelledby="hero-heading" className="max-w-[1280px] mx-auto px-3 sm:px-6 pt-4 sm:pt-6">
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#061D40] via-[#082B59] to-[#0D4380] text-white border border-white/15 shadow-[0_18px_50px_rgba(6,29,64,0.28)] px-5 py-6 sm:px-8 sm:py-8 lg:px-12 lg:py-10">
          {/* Subtle Mandala Corner Patterns */}
          <MandalaCornerPattern className="absolute -top-16 -left-16 w-44 h-44 sm:w-56 sm:h-56 opacity-20" />
          <MandalaCornerPattern className="absolute -bottom-20 -right-16 w-52 h-52 sm:w-64 sm:h-64 opacity-20" />

          {/* Warm Saffron & Orange Aura Behind Goddess Artwork */}
          <div
            aria-hidden="true"
            className="absolute right-[-10%] sm:right-[2%] lg:right-[6%] top-1/2 -translate-y-1/2 w-[320px] h-[320px] sm:w-[420px] sm:h-[420px] rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(255,140,36,0.48) 0%, rgba(244,185,66,0.26) 40%, rgba(8,43,89,0) 72%)',
            }}
          />

          <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-center">
            {/* Left Side: Welcome Copy, 3 Feature Pills, Shop Now CTA */}
            <div className="md:col-span-7 lg:col-span-7 space-y-4 sm:space-y-5 text-center md:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-[#F4B942]/45 text-[#F4B942] text-[11px] font-bold uppercase tracking-[0.2em]">
                <span>WELCOME TO</span>
              </div>

              <div className="space-y-1">
                <h1
                  id="hero-heading"
                  className="font-serif text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-white leading-[1.12]"
                >
                  Maa Tarini
                  <span className="block text-xl sm:text-2xl lg:text-[28px] font-semibold text-white/95 mt-1">
                    Stationery &amp; Book House
                  </span>
                </h1>
              </div>

              <p className="text-white/85 text-xs sm:text-sm lg:text-base max-w-xl mx-auto md:mx-0 leading-relaxed">
                Your trusted destination for stationery, books and printing services in Medchal.
              </p>

              {/* Three Glassmorphic Feature Indicators */}
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-1">
                <span className="glass-hero-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-white">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#F4B942] shrink-0" />
                  <span>Trusted Shop</span>
                </span>
                <span className="glass-hero-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-white">
                  <Layers className="w-3.5 h-3.5 text-[#F4B942] shrink-0" />
                  <span>Wide Range</span>
                </span>
                <span className="glass-hero-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-white">
                  <Sparkles className="w-3.5 h-3.5 text-[#F4B942] shrink-0" />
                  <span>Great Service</span>
                </span>
              </div>

              {/* White Rounded Shop Now CTA */}
              <div className="pt-1 flex flex-wrap items-center justify-center md:justify-start gap-3">
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById('popular-products-section')?.scrollIntoView({
                      behavior: 'smooth',
                    });
                  }}
                  className="inline-flex items-center justify-center gap-2 bg-white hover:bg-[#F5F7FB] text-[#082B59] font-bold text-xs sm:text-sm px-6 py-3 rounded-full shadow-lg transition-all active:scale-[0.98] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#F4B942] focus:ring-offset-2 focus:ring-offset-[#082B59]"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right Side: Official Maa Tarini Goddess Artwork */}
            <div className="md:col-span-5 lg:col-span-5 flex items-center justify-center">
              <div className="relative flex items-center justify-center py-1">
                <BrandLogo
                  heightClassName="h-48 sm:h-60 md:h-64 lg:h-[300px]"
                  tone="dark"
                  className="drop-shadow-[0_10px_28px_rgba(255,150,45,0.42)]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Six Storefront Category Cards */}
      <section
        id="categories-section"
        aria-labelledby="categories-heading"
        className="max-w-[1280px] mx-auto px-3 sm:px-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2
            id="categories-heading"
            className="text-lg sm:text-xl font-serif font-bold text-[#082B59]"
          >
            Shop by Category
          </h2>
          {activeCategory && (
            <button
              type="button"
              onClick={() => setCategoryFilter(null)}
              className="text-xs text-[#0D4380] hover:text-[#082B59] hover:underline font-semibold cursor-pointer"
            >
              Clear Filter &times;
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {STOREFRONT_CATEGORY_GROUPS.map((group) => {
            const Icon = group.icon;
            const isSelected = resolvedCategory.groupId === group.id;
            const count = getCategoryGroupCount(group, apiCategories);
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setCategoryFilter(isSelected ? null : group.id)}
                className={`glass-card rounded-2xl p-3.5 sm:p-4 text-left flex flex-col justify-between gap-3 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0D4380] ${
                  isSelected
                    ? '!bg-[#082B59] !text-white !border-[#F4B942] ring-2 ring-[#F4B942]/50 shadow-md'
                    : 'hover:border-[#0D4380]/50 hover:-translate-y-0.5'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                    isSelected ? 'bg-white/15 text-[#F4B942]' : 'bg-[#082B59]/[0.07] text-[#082B59]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="min-w-0">
                  <h3
                    className={`font-semibold text-xs sm:text-[13px] leading-snug line-clamp-2 ${
                      isSelected ? 'text-white' : 'text-[#142B4D]'
                    }`}
                  >
                    {group.label}
                  </h3>
                  {count > 0 && (
                    <span
                      className={`text-[11px] mt-1 block ${
                        isSelected ? 'text-[#F4B942]' : 'text-[#5B6E8C]'
                      }`}
                    >
                      {count} Products
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Products (6 Cards in 1 Row on Desktop) */}
      <section
        id="popular-products-section"
        aria-labelledby="popular-products-heading"
        className="max-w-[1280px] mx-auto px-3 sm:px-6"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2
              id="popular-products-heading"
              className="text-lg sm:text-2xl font-serif font-bold text-[#082B59]"
            >
              Popular Products
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.delete('category');
              next.delete('q');
              next.set('view', 'all');
              setSearchParams(next);
              document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-[#082B59] text-[#082B59] hover:text-white border border-[#DFE6F0] hover:border-[#082B59] text-xs font-semibold shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            <span>View All Products</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {productsLoading ? (
          <div className="min-h-[180px] flex flex-col items-center justify-center gap-2 text-[#5B6E8C]">
            <Loader2 className="w-7 h-7 animate-spin text-[#082B59]" />
            <span className="text-xs font-medium">Loading popular products from PostgreSQL...</span>
          </div>
        ) : apiError ? (
          <ErrorState title="Catalog Unavailable" message={apiError} />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
            {popularProducts.map((prod) => (
              <ProductCard
                key={prod.id}
                product={prod}
                variant="compact"
                onQuickView={setSelectedProduct}
              />
            ))}
          </div>
        )}
      </section>

      {/* Complete Live Store Catalog (Filterable & Searchable) */}
      <section
        id="catalog-section"
        className="max-w-[1280px] mx-auto px-3 sm:px-6"
        aria-labelledby="products-heading"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
          <div>
            <span className="text-[11px] font-semibold text-[#0D4380] uppercase tracking-wider">
              Live Store Inventory
            </span>
            <h2
              id="products-heading"
              className="text-lg sm:text-2xl font-serif font-bold text-[#082B59] mt-0.5"
            >
              {activeCategory ? resolvedCategory.label : 'All Stationery & Books'}
            </h2>
          </div>
        </div>

        {/* Glass Filter & Search Controls Bar */}
        <div className="glass-panel p-3.5 sm:p-4 mb-5 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <SlidersHorizontal className="w-4 h-4 text-[#082B59] shrink-0" />
              <span className="text-xs font-semibold uppercase text-[#082B59]">
                {productsLoading
                  ? 'Loading catalog...'
                  : `Showing ${filteredProducts.length} Products`}
              </span>
              {searchQuery && (
                <span className="text-xs bg-[#F5F7FB] text-[#082B59] px-2.5 py-0.5 rounded-full border border-[#DFE6F0] truncate max-w-full">
                  query: &ldquo;{searchQuery}&rdquo;
                </span>
              )}
              {activeCategory && (
                <span className="text-xs bg-[#082B59] text-white px-2.5 py-0.5 rounded-full truncate max-w-full">
                  {resolvedCategory.label}
                </span>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
              <div className="relative group">
                <Search className="w-3.5 h-3.5 text-[#5B6E8C] group-focus-within:text-[#082B59] transition-colors absolute left-3 top-2.5 pointer-events-none z-10" />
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
                  className="w-full sm:w-52 pl-8 pr-7 py-1.5 text-xs glass-search rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D4380] focus:bg-white text-[#142B4D] placeholder-[#5B6E8C]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = new URLSearchParams(searchParams);
                      next.delete('q');
                      setSearchParams(next);
                    }}
                    className="absolute right-2 top-1.5 text-xs text-[#5B6E8C] hover:text-[#082B59] font-bold cursor-pointer"
                    aria-label="Clear product filter"
                  >
                    &times;
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 justify-between sm:justify-end">
                <label htmlFor="sort-select" className="text-xs text-[#5B6E8C] shrink-0">
                  Sort by:
                </label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="text-xs bg-white border border-[#DFE6F0] rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[#0D4380] text-[#142B4D] font-medium cursor-pointer flex-1 sm:flex-none"
                >
                  <option value="featured">Featured First</option>
                  <option value="price-low">Price: Low to High (₹)</option>
                  <option value="price-high">Price: High to Low (₹)</option>
                  <option value="rating">Top Customer Rating</option>
                </select>
              </div>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-[#DFE6F0] text-xs">
            <button
              type="button"
              onClick={() => setCategoryFilter(null)}
              className={`px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] ${
                !activeCategory
                  ? 'bg-[#082B59] text-white shadow-xs'
                  : 'bg-white text-[#142B4D] border border-[#DFE6F0] hover:border-[#0D4380]'
              }`}
            >
              All Products
            </button>
            {STOREFRONT_CATEGORY_GROUPS.map((group) => {
              const active = resolvedCategory.groupId === group.id;
              const count = getCategoryGroupCount(group, apiCategories);
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => setCategoryFilter(active ? null : group.id)}
                  className={`px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4380] ${
                    active
                      ? 'bg-[#082B59] text-white shadow-xs'
                      : 'bg-white text-[#142B4D] border border-[#DFE6F0] hover:border-[#0D4380]'
                  }`}
                >
                  {group.shortLabel}
                  {count > 0 ? ` (${count})` : ''}
                </button>
              );
            })}
          </div>
        </div>

        {productsLoading ? (
          <div className="min-h-[220px] flex flex-col items-center justify-center gap-3 text-[#5B6E8C]">
            <Loader2 className="w-8 h-8 animate-spin text-[#082B59]" />
            <span className="text-xs font-medium">
              Fetching real-time stationery stock from PostgreSQL...
            </span>
          </div>
        ) : apiError ? (
          <ErrorState title="Catalog Unavailable" message={apiError} />
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {filteredProducts.map((prod) => (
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
            className="max-w-[1280px] mx-auto px-3 sm:px-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D4380] uppercase tracking-wider">
                  <Icon className="w-3.5 h-3.5" />
                  {section.eyebrow}
                </span>
                <h2
                  id={`${section.id}-heading`}
                  className="text-lg sm:text-2xl font-serif font-bold text-[#082B59] mt-1"
                >
                  {section.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#5B6E8C] mt-1 max-w-2xl">
                  {section.subtitle}
                </p>
              </div>

              <Link
                to={`/services?category=${section.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D4380] hover:text-[#082B59] shrink-0 self-start sm:self-auto"
              >
                <span>View all {sectionItems.length > 0 ? `(${sectionItems.length})` : ''}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {servicesLoading ? (
              <div className="bg-white rounded-xl border border-[#DFE6F0] p-8 flex items-center justify-center gap-2 text-xs text-[#5B6E8C]">
                <Loader2 className="w-4 h-4 animate-spin text-[#082B59]" />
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
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {previewItems.map((srv) => (
                  <article
                    key={srv.id}
                    className="bg-white rounded-2xl border border-[#DFE6F0] p-4 sm:p-5 shadow-xs hover:shadow-md hover:border-[#0D4380]/50 transition-all flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border bg-[#F5F7FB] text-[#082B59] border-[#DFE6F0]">
                          <Icon className="w-3 h-3 text-[#0D4380]" />
                          <span>{section.title}</span>
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B6E8C] bg-[#F5F7FB] px-2 py-0.5 rounded">
                          Custom Quote
                        </span>
                      </div>

                      <h3 className="font-bold text-sm sm:text-base text-[#142B4D] leading-snug">
                        {srv.name}
                      </h3>
                      <p className="mt-1.5 text-xs text-[#5B6E8C] leading-relaxed line-clamp-3">
                        {srv.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#DFE6F0] flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#5B6E8C] font-medium">
                        Tailored estimate
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedService(srv)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#082B59] hover:bg-[#0D4380] text-white text-xs font-semibold transition-all active:scale-[0.98] cursor-pointer shrink-0 focus:outline-none focus:ring-2 focus:ring-[#0D4380]"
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
      <section className="max-w-[1280px] mx-auto px-3 sm:px-6">
        <div className="bg-gradient-to-br from-[#061D40] via-[#082B59] to-[#0D4380] text-white rounded-2xl p-5 sm:p-8 border border-white/15 shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <span className="text-xs font-mono uppercase text-[#F4B942] font-semibold tracking-wider">
              Serving Medchal since 2020
            </span>
            <h2 className="text-xl sm:text-2xl font-serif font-bold text-white">
              Visit Maa Tarini Stationery &amp; Book House in Medchal
            </h2>
            <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
              Drop by for school notebooks, art supplies, spiral binding, lamination, or custom stamps. Instant UPI QR and GST invoices available at the counter.
            </p>
            <div className="pt-1">
              <a
                href="https://share.google/pXV6b5kSFfxvo5ix6"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-start gap-1.5 text-xs text-white/90 hover:text-[#F4B942] underline underline-offset-2 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#F4B942]" />
                <span>
                  Kandlakoya Road, Medchal, Kandlakoya, Hyderabad, Telangana – 501401, India
                </span>
                <ExternalLink className="w-3 h-3 shrink-0 mt-0.5 text-[#F4B942]" />
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/services"
              className="bg-white hover:bg-[#F5F7FB] text-[#082B59] text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2"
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
