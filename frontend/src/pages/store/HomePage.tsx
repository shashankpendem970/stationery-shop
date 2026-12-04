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
import { AssistedServicesSection } from '../../components/store/AssistedServicesSection';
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
    <div className="space-y-5 sm:space-y-7 md:space-y-9 pb-12">
      {/* Devotional Navy, Temple & Gold Hero Banner */}
      <section aria-labelledby="hero-heading" className="max-w-[1280px] mx-auto px-3 sm:px-6 pt-2.5 sm:pt-5 lg:pt-6">
        <div
          style={{
            backgroundImage: "url('/images/maa-tarini-hero-bg.jpg')",
            backgroundSize: 'cover',
          }}
          className="relative overflow-hidden rounded-[16px] bg-[#082B59] bg-center bg-no-repeat text-white border border-[#F4B942]/30 shadow-[0_14px_40px_rgba(6,29,64,0.24)] px-3.5 py-4 sm:px-6 sm:py-5 md:px-8 md:py-7 lg:px-10 lg:py-6 min-h-[195px] sm:min-h-[230px] md:min-h-[360px] lg:min-h-[400px] flex items-center"
        >
          {/* Subtle text-side gradient only for crisp text legibility without obscuring the temple artwork */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(6,29,64,0.42)_0%,rgba(6,29,64,0.16)_46%,transparent_66%)]"
          />

          <div className="relative z-10 w-full flex flex-row items-center gap-2 sm:gap-4 md:gap-6 lg:gap-8">
            {/* Left Side (49% on mobile, 55% on tablet/desktop): Welcome Copy, Heading, Description, Shop Now CTA */}
            <div className="w-[49%] sm:w-[48%] md:w-[55%] min-w-0 space-y-1.5 sm:space-y-2.5 md:space-y-4 text-left">
              <div className="inline-flex items-center gap-1.5 md:px-3 md:py-1 md:rounded-full md:bg-[#061D40]/75 md:border md:border-[#F4B942]/55 text-[#F4B942] text-[9px] sm:text-[10px] md:text-[11px] font-bold uppercase tracking-[0.14em] md:tracking-[0.2em]">
                <span className="h-px w-3.5 md:hidden bg-[#F4B942]/65 shrink-0" />
                <span>WELCOME TO</span>
                <span className="h-px w-3.5 md:hidden bg-[#F4B942]/65 shrink-0" />
              </div>

              <div className="space-y-0.5 md:space-y-1">
                <h1
                  id="hero-heading"
                  className="font-serif text-[21px] min-[390px]:text-[23px] min-[430px]:text-[25px] sm:text-3xl md:text-4xl lg:text-[40px] xl:text-[44px] font-bold tracking-tight text-white leading-[1.08] drop-shadow-[0_2px_10px_rgba(6,29,64,0.55)]"
                >
                  Maa Tarini
                  <span className="block text-[13px] min-[390px]:text-[14px] min-[430px]:text-[15px] sm:text-lg md:text-2xl lg:text-[24px] xl:text-[28px] font-semibold text-white/95 mt-0.5 md:mt-1 leading-[1.15]">
                    Stationery &amp; Book House
                  </span>
                </h1>
                <span
                  aria-hidden="true"
                  className="hidden md:block w-16 h-[2px] bg-gradient-to-r from-[#F4B942] via-[#F4B942]/80 to-transparent rounded-full mt-2.5"
                />
              </div>

              <p className="text-white/90 text-[10.5px] min-[390px]:text-[11px] min-[430px]:text-[11.5px] sm:text-xs md:text-sm lg:text-[15px] max-w-xl leading-[1.35] md:leading-relaxed drop-shadow-[0_1px_6px_rgba(6,29,64,0.55)]">
                Your trusted destination for stationery, books and printing services in Medchal.
              </p>

              {/* Three Trust Indicators (Tablet & Desktop) */}
              <div className="hidden md:flex flex-wrap items-center justify-start gap-2.5 pt-0.5">
                <span className="glass-hero-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-white border-[#F4B942]/35">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#F4B942] shrink-0" />
                  <span>Trusted Shop</span>
                </span>
                <span className="glass-hero-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-white border-[#F4B942]/35">
                  <Layers className="w-3.5 h-3.5 text-[#F4B942] shrink-0" />
                  <span>Wide Range</span>
                </span>
                <span className="glass-hero-pill inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium text-white border-[#F4B942]/35">
                  <Sparkles className="w-3.5 h-3.5 text-[#F4B942] shrink-0" />
                  <span>Great Service</span>
                </span>
              </div>

              {/* White Rounded Shop Now CTA with Navy Arrow */}
              <div className="pt-1 flex items-center justify-start">
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById('popular-products-section')?.scrollIntoView({
                      behavior: 'smooth',
                    });
                  }}
                  className="inline-flex items-center justify-center gap-1.5 md:gap-2 bg-white hover:bg-[#F5F7FB] text-[#082B59] font-bold text-[11px] sm:text-xs md:text-sm px-3.5 py-1.5 sm:px-4 sm:py-2 md:px-6 md:py-3 rounded-full shadow-lg transition-all active:scale-[0.98] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#F4B942] focus:ring-offset-2 focus:ring-offset-[#082B59]"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="w-3.5 h-3.5 md:w-4 md:h-4 text-[#082B59]" />
                </button>
              </div>
            </div>

            {/* Right Side (51% on mobile, 45% on tablet/desktop): Maa Tarini Goddess Artwork over glowing golden area */}
            <div className="w-[51%] sm:w-[52%] md:w-[45%] flex items-center justify-center">
              <div className="relative flex items-center justify-center w-full">
                <img
                  src="/images/maa-tarini-hero.png"
                  alt="Maa Tarini Goddess sacred artwork with crown, horses, and flower decorations"
                  loading="eager"
                  className="relative z-10 block w-auto h-auto max-w-full max-h-[168px] min-[390px]:max-h-[182px] min-[430px]:max-h-[200px] sm:max-h-[225px] md:max-h-[310px] lg:max-h-[352px] object-contain object-center select-none drop-shadow-[0_0_24px_rgba(244,185,66,0.45)]"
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
        <div className="sr-only md:not-sr-only md:flex flex-wrap items-center justify-between gap-2 mb-4">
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

        <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3 lg:gap-4">
          {STOREFRONT_CATEGORY_GROUPS.map((group) => {
            const Icon = group.icon;
            const isSelected = resolvedCategory.groupId === group.id;
            const count = getCategoryGroupCount(group, apiCategories);
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setCategoryFilter(isSelected ? null : group.id)}
                className={`bg-white border border-[#E2E8F0] shadow-[0_2px_10px_rgba(8,43,89,0.05)] rounded-xl sm:rounded-2xl p-2.5 sm:p-3.5 md:p-4 text-center md:text-left flex flex-col items-center md:items-start justify-center md:justify-between gap-2 md:gap-3 h-full min-h-[86px] sm:min-h-[100px] md:min-h-0 cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-[#0D4380] ${
                  isSelected
                    ? '!bg-[#082B59] !text-white !border-[#F4B942] ring-2 ring-[#F4B942]/50 shadow-md'
                    : 'hover:border-[#0D4380]/50 hover:-translate-y-0.5'
                }`}
              >
                <div
                  className={`w-9 h-9 md:w-10 md:h-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                    isSelected ? 'bg-white/15 text-[#F4B942]' : 'bg-[#082B59]/[0.07] text-[#082B59]'
                  }`}
                >
                  <Icon className="w-4 h-4 md:w-5 md:h-5" />
                </div>

                <div className="min-w-0 w-full">
                  <h3
                    className={`font-semibold text-[11px] sm:text-xs md:text-[13px] leading-tight md:leading-snug line-clamp-2 ${
                      isSelected ? 'text-white' : 'text-[#142B4D]'
                    }`}
                  >
                    {group.label}
                  </h3>
                  {count > 0 && (
                    <span
                      className={`hidden md:block text-[11px] mt-1 ${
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

      {/* Popular Products (6 Cards in 1 Row on Desktop, 2-Column on Mobile) */}
      <section
        id="popular-products-section"
        aria-labelledby="popular-products-heading"
        className="max-w-[1280px] mx-auto px-3 sm:px-6"
      >
        <div className="flex items-center justify-between gap-3 mb-3 sm:mb-4">
          <div className="border-l-[3px] border-[#082B59] pl-2.5 md:border-l-0 md:pl-0">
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
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 rounded-full bg-white hover:bg-[#082B59] text-[#082B59] hover:text-white border border-[#DFE6F0] hover:border-[#082B59] text-xs font-semibold shadow-xs transition-colors shrink-0 cursor-pointer"
          >
            <span className="sm:hidden">View All</span>
            <span className="hidden sm:inline">View All Products</span>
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
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-4">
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

      {/* Government & Online Assistance Services (Assisted Counter Support) */}
      <AssistedServicesSection id="assisted-services" />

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
