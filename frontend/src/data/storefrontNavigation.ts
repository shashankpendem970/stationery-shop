import type React from 'react';
import {
  Home,
  LayoutGrid,
  BookOpen,
  PenTool,
  Palette,
  Briefcase,
  FolderOpen,
  Printer,
  Stamp,
  Globe,
  PackageCheck,
  User,
  ShoppingCart,
  Info,
  PhoneCall,
  Layers,
  Tag,
} from 'lucide-react';
import type { ApiCategory } from '../api/client';

export interface StorefrontCategoryGroup {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  dbSlugs: string[];
  icon: React.ComponentType<{ className?: string }>;
}

/**
 * Six storefront category cards mapped cleanly to the live PostgreSQL category slugs
 * so every category displays real database products without altering the database schema.
 */
export const STOREFRONT_CATEGORY_GROUPS: StorefrontCategoryGroup[] = [
  {
    id: 'writing-supplies',
    label: 'Writing Supplies',
    shortLabel: 'Writing Supplies',
    description: 'Ball pens, gel pens, markers, highlighters, and pencils',
    dbSlugs: ['writing-instruments', 'pens', 'pencils', 'writing-supplies'],
    icon: PenTool,
  },
  {
    id: 'art-craft-drawing',
    label: 'Art, Craft & Drawing',
    shortLabel: 'Art & Craft',
    description: 'Sketch pens, oil pastels, crayons, colour pencils, and craft kits',
    dbSlugs: ['art-craft', 'art-supplies', 'art-craft-drawing'],
    icon: Palette,
  },
  {
    id: 'books-paper-educational-supplies',
    label: 'Books, Paper & Educational Supplies',
    shortLabel: 'Books & Paper',
    description: 'Notebooks, registers, photo papers, exam pads, and school supplies',
    dbSlugs: [
      'paper-products',
      'notebooks-registers',
      'notebooks',
      'school-supplies',
      'books-paper-educational-supplies',
    ],
    icon: BookOpen,
  },
  {
    id: 'adhesives-tapes',
    label: 'Adhesives & Tapes',
    shortLabel: 'Adhesives & Tapes',
    description: 'Fevicol, Fevistick, Fevikwik, and packaging or double-sided tapes',
    dbSlugs: ['adhesives-tapes'],
    icon: Layers,
  },
  {
    id: 'office-supplies-tools',
    label: 'Office Supplies & Tools',
    shortLabel: 'Office Supplies',
    description: 'Staplers, punch machines, scissors, cutters, and desk essentials',
    dbSlugs: ['office-supplies', 'office-supplies-tools'],
    icon: Briefcase,
  },
  {
    id: 'files-id-products-accessories',
    label: 'Files, ID Products & Accessories',
    shortLabel: 'Files & ID',
    description: 'Cobra files, sheet protectors, lamination pouches, lanyards, and pouches',
    dbSlugs: [
      'files-folders',
      'school-accessories',
      'lamination-supplies',
      'accessories',
      'files-id-products-accessories',
    ],
    icon: FolderOpen,
  },
];

export interface SidebarNavEntry {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

/**
 * Ten primary Amazon-inspired left sidebar navigation items.
 */
export const SIDEBAR_PRIMARY_LINKS: SidebarNavEntry[] = [
  { label: 'Home', to: '/', icon: Home },
  { label: 'All Products', to: '/?view=all', icon: LayoutGrid },
  { label: 'Printing & Binding', to: '/printing-binding', icon: Printer },
  { label: 'Stamps & Seals', to: '/services?category=stamps-seals', icon: Stamp },
  { label: 'Online Services', to: '/online-services', icon: Globe },
  { label: 'My Orders', to: '/orders', icon: PackageCheck },
  { label: 'My Account', to: '/account', icon: User },
  { label: 'Cart', to: '/cart', icon: ShoppingCart },
  { label: 'About Us', to: '/about', icon: Info },
  { label: 'Contact Us', to: '/contact', icon: PhoneCall },
];

/**
 * Resolves a URL ?category=... value (either one of the 6 curated group IDs or a raw DB slug)
 * into matching PostgreSQL category slugs and display metadata.
 */
export function resolveCategoryFilter(
  categoryParam: string | null,
  apiCategories: ApiCategory[]
): {
  label: string;
  matchingSlugs: string[] | null;
  groupId: string | null;
} {
  if (!categoryParam) {
    return { label: 'All Products', matchingSlugs: null, groupId: null };
  }

  const groupMatch = STOREFRONT_CATEGORY_GROUPS.find(
    (g) => g.id === categoryParam || g.dbSlugs.includes(categoryParam)
  );

  // If URL exactly equals one of the 6 curated group IDs, match all its mapped DB slugs
  const exactGroup = STOREFRONT_CATEGORY_GROUPS.find((g) => g.id === categoryParam);
  if (exactGroup) {
    return {
      label: exactGroup.label,
      matchingSlugs: exactGroup.dbSlugs,
      groupId: exactGroup.id,
    };
  }

  // Otherwise match the exact DB slug (e.g. from footer links) while highlighting its parent group if any
  const apiCat = apiCategories.find((c) => c.slug === categoryParam);
  return {
    label: apiCat?.name || groupMatch?.label || categoryParam.replaceAll('-', ' '),
    matchingSlugs: [categoryParam],
    groupId: groupMatch?.id || null,
  };
}

/**
 * Computes live product count for one of the 6 storefront category groups from API categories.
 */
export function getCategoryGroupCount(
  group: StorefrontCategoryGroup,
  apiCategories: ApiCategory[]
): number {
  if (apiCategories.length === 0) return 0;
  return apiCategories
    .filter((cat) => group.dbSlugs.includes(cat.slug))
    .reduce((sum, cat) => sum + (cat.productCount || 0), 0);
}

/**
 * Merges the 6 core storefront category groups with any new dynamic categories
 * created by the admin in PostgreSQL so new categories appear automatically.
 */
export function buildDynamicCategoryCards(
  apiCategories: ApiCategory[]
): StorefrontCategoryGroup[] {
  if (apiCategories.length === 0) {
    return STOREFRONT_CATEGORY_GROUPS;
  }

  const activeSlugs = new Set(apiCategories.filter((c) => c.isActive !== false).map((c) => c.slug));
  const coveredSlugs = new Set<string>();

  const baseCards = STOREFRONT_CATEGORY_GROUPS.filter((group) => {
    const hasAnyActive = group.dbSlugs.some((slug) => activeSlugs.has(slug));
    if (hasAnyActive) {
      group.dbSlugs.forEach((slug) => coveredSlugs.add(slug));
    }
    return hasAnyActive;
  });

  const extraCards: StorefrontCategoryGroup[] = apiCategories
    .filter(
      (cat) =>
        cat.isActive !== false &&
        cat.slug !== 'test-supplies' &&
        !coveredSlugs.has(cat.slug)
    )
    .map((cat) => ({
      id: cat.slug,
      label: cat.name,
      shortLabel: cat.name,
      description: cat.description || `Browse ${cat.name} products`,
      dbSlugs: [cat.slug],
      icon: Tag,
    }));

  return [...baseCards, ...extraCards];
}
