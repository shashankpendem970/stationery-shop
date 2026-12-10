import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  ArrowRight,
  SlidersHorizontal,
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
import { HeroCarousel } from '../../components/store/HeroCarousel';
import { ProductCard } from '../../components/store/ProductCard';
import { QuickViewModal } from '../../components/store/QuickViewModal';
import { ServiceEnquiryModal } from '../../components/store/ServiceEnquiryModal';
import { AssistedServicesSection } from '../../components/store/AssistedServicesSection';
import { EmptyState, ErrorState } from '../../components/common/StateView';
import { useStoreNavigation } from '../../context/StoreNavigationContext';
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
  const {
    setActiveScrollTarget,
    isScrollSpySuppressed,
    suppressScrollSpy,
    prefersReducedMotion,
  } = useStoreNavigation();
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
    const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
    if (viewMode === 'all') {
      suppressScrollSpy(800);
      setActiveScrollTarget('/?view=all');
      document.getElementById('catalog-section')?.scrollIntoView({ behavior });
    } else if (viewMode === 'categories') {
      suppressScrollSpy(800);
      setActiveScrollTarget('/');
      document.getElementById('categories-section')?.scrollIntoView({ behavior });
    }
  }, [viewMode, prefersReducedMotion, suppressScrollSpy, setActiveScrollTarget]);

  // IntersectionObserver scroll-spy for Home sections mapped to sidebar links
  useEffect(() => {
    const sectionMappings: Array<{ id: string; target: string }> = [
      { id: 'hero-section', target: '/' },
      { id: 'categories-section', target: '/' },
      { id: 'catalog-section', target: '/?view=all' },
      { id: 'printing-services', target: '/printing-binding' },
      { id: 'stamps-seals', target: '/services?category=stamps-seals' },
      { id: 'binding-services', target: '/printing-binding' },
      { id: 'assisted-services', target: '/online-services' },
    ];

    const elementToTarget = new Map<Element, string>();
    sectionMappings.forEach(({ id, target }) => {
      const el = document.getElementById(id);
      if (el) elementToTarget.set(el, target);
    });

    if (elementToTarget.size === 0) return;

    const intersectingElements = new Set<Element>();
    let observer: IntersectionObserver | null = null;
    let headerResizeObserver: ResizeObserver | null = null;
    let deferredTimer: number | null = null;
    let resizeRaf: number | null = null;

    const getHeaderHeight = () => {
      const header = document.querySelector('header');
      return Math.round(header?.getBoundingClientRect().height ?? 96);
    };

    const resolveActiveSection = () => {
      if (isScrollSpySuppressed()) {
        if (deferredTimer === null) {
          deferredTimer = window.setTimeout(() => {
            deferredTimer = null;
            resolveActiveSection();
          }, 220);
        }
        return;
      }

      if (window.scrollY < 40) {
        setActiveScrollTarget('/');
        return;
      }

      const topOffset = getHeaderHeight() + 16;
      const bandBottom = Math.max(topOffset + 120, Math.round(window.innerHeight * 0.58));

      let bestTarget: string | null = null;
      let maxOverlap = 0;

      intersectingElements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        const overlap = Math.max(
          0,
          Math.min(rect.bottom, bandBottom) - Math.max(rect.top, topOffset)
        );
        if (overlap > maxOverlap) {
          maxOverlap = overlap;
          bestTarget = elementToTarget.get(el) ?? null;
        }
      });

      if (bestTarget) {
        setActiveScrollTarget(bestTarget);
      }
    };

    const setupObserver = () => {
      if (observer) {
        observer.disconnect();
        intersectingElements.clear();
      }

      const topOffset = getHeaderHeight() + 16;
      const bottomMarginPct = 42;

      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              intersectingElements.add(entry.target);
            } else {
              intersectingElements.delete(entry.target);
            }
          });
          resolveActiveSection();
        },
        {
          root: null,
          rootMargin: `-${topOffset}px 0px -${bottomMarginPct}% 0px`,
          threshold: [0, 0.05, 0.15, 0.3, 0.5, 0.75, 1],
        }
      );

      elementToTarget.forEach((_, el) => observer?.observe(el));
    };

    setupObserver();

    const handleResize = () => {
      if (resizeRaf !== null) window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = null;
        setupObserver();
      });
    };

    window.addEventListener('resize', handleResize);
    const headerEl = document.querySelector('header');
    if (headerEl && typeof ResizeObserver !== 'undefined') {
      headerResizeObserver = new ResizeObserver(handleResize);
      headerResizeObserver.observe(headerEl);
    }

    return () => {
      observer?.disconnect();
      headerResizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      if (deferredTimer !== null) window.clearTimeout(deferredTimer);
      if (resizeRaf !== null) window.cancelAnimationFrame(resizeRaf);
    };
  }, [isScrollSpySuppressed, setActiveScrollTarget]);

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
      {/* Two-Slide Automatic Hero Carousel */}
      <HeroCarousel
        onShopNow={() => {
          document.getElementById('catalog-section')?.scrollIntoView({
            behavior: 'smooth',
          });
        }}
      />

      {/* Six Storefront Category Cards */}
      <section
        id="categories-section"
        aria-labelledby="categories-heading"
        className="max-w-[1280px] mx-auto px-3 sm:px-6 scroll-mt-[114px] md:scroll-mt-[106px]"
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

      {/* Complete Live Store Catalog (Filterable & Searchable) */}
      <section
        id="catalog-section"
        className="max-w-[1280px] mx-auto px-3 sm:px-6 scroll-mt-[114px] md:scroll-mt-[106px]"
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
            className="max-w-[1280px] mx-auto px-3 sm:px-6 scroll-mt-[114px] md:scroll-mt-[106px]"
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
                to={
                  section.slug === 'stamps-seals'
                    ? '/services?category=stamps-seals'
                    : `/printing-binding?category=${section.slug}`
                }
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
      <section id="store-visit-banner" className="max-w-[1280px] mx-auto px-3 sm:px-6">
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
              to="/printing-binding"
              className="bg-white hover:bg-[#F5F7FB] text-[#082B59] text-xs sm:text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2"
            >
              <Printer className="w-4 h-4" />
              <span>Printing &amp; Binding</span>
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
