/**
 * Centralized API Client for Maa Tarini Stationery & Book House
 * Communicates with the Node.js/Express REST backend under /api/v1.
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api/v1';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: any;

  constructor(message: string, status: number, code = 'API_ERROR', details?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function getCsrfTokenFromCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^|;\\s*)lekhani_csrf=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
}

const TOKEN_STORAGE_KEY = 'lekhani_auth_token';
const CSRF_STORAGE_KEY = 'lekhani_csrf_token';

let inMemoryAuthToken: string | null =
  typeof window !== 'undefined' ? localStorage.getItem(TOKEN_STORAGE_KEY) : null;

export function setAuthToken(token: string | null) {
  inMemoryAuthToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken || (typeof window !== 'undefined' ? localStorage.getItem(TOKEN_STORAGE_KEY) : null);
}

// Stored CSRF token in memory & persisted locally across reloads
let inMemoryCsrfToken: string | null =
  typeof window !== 'undefined' ? localStorage.getItem(CSRF_STORAGE_KEY) : null;

export function setCsrfToken(token: string | null) {
  inMemoryCsrfToken = token;
  if (typeof window !== 'undefined') {
    if (token) {
      localStorage.setItem(CSRF_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(CSRF_STORAGE_KEY);
    }
  }
}

export function getCsrfToken(): string | null {
  return inMemoryCsrfToken || (typeof window !== 'undefined' ? localStorage.getItem(CSRF_STORAGE_KEY) : null);
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const method = (options.method || 'GET').toUpperCase();

  const headers: Record<string, string> = {
    'Accept': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (options.body && typeof options.body === 'string' && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  // Attach Authorization Bearer header if token exists
  const token = getAuthToken();
  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Attach CSRF token on state-changing requests
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrf = getCsrfToken() || getCsrfTokenFromCookie();
    if (csrf) {
      headers['X-CSRF-Token'] = csrf;
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      credentials: 'include', // Include HttpOnly session and CSRF cookies
    });
  } catch {
    throw new ApiError(
      `Unable to connect to the backend API at ${BASE_URL}. Please verify the backend server is running.`,
      0,
      'NETWORK_ERROR'
    );
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMsg = data?.error?.message || `Request failed with status ${response.status}`;
    const errorCode = data?.error?.code || 'HTTP_ERROR';
    throw new ApiError(errorMsg, response.status, errorCode, data?.error?.details);
  }

  return data;
}

// -------------------------------------------------------------
// Authentication API
// -------------------------------------------------------------
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: 'CUSTOMER' | 'ADMIN' | 'CASHIER';
}

export const authApi = {
  login: async (credentials: { email: string; password: string }) => {
    const res = await request<{
      success: boolean;
      data: { user: AuthUser; token: string; csrfToken: string };
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    if (res.data?.token) {
      setAuthToken(res.data.token);
    }
    if (res.data?.csrfToken) {
      setCsrfToken(res.data.csrfToken);
    }
    return res.data;
  },

  logout: async () => {
    try {
      await request<{ success: boolean; message: string }>('/auth/logout', {
        method: 'POST',
      });
    } finally {
      setAuthToken(null);
      setCsrfToken(null);
    }
  },


  getMe: async () => {
    const res = await request<{
      success: boolean;
      data: { user: AuthUser; csrfToken: string };
    }>('/auth/me');
    if (res.data?.csrfToken) {
      setCsrfToken(res.data.csrfToken);
    }
    return res.data;
  },
};

// -------------------------------------------------------------
// Categories API
// -------------------------------------------------------------
export interface ApiCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  productCount: number;
}

export const categoriesApi = {
  getAll: async () => {
    const res = await request<{ success: boolean; data: ApiCategory[] }>('/categories');
    return res.data;
  },
};

// -------------------------------------------------------------
// Products API
// -------------------------------------------------------------
export interface ProductQueryFilters {
  category?: string;
  search?: string;
  isActive?: boolean | 'all';
  page?: number;
  limit?: number;
  sortBy?: 'featured' | 'price-low' | 'price-high' | 'rating' | 'name' | 'createdAt';
}

export interface ApiProduct {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  sellingPrice: number;
  costPrice: number;
  price: number;
  originalPrice: number;
  stockQuantity: number;
  stock: number;
  lowStockThreshold: number;
  imageUrl: string | null;
  images: string[];
  isActive: boolean;
  categoryId: string;
  category: string;
  categoryName: string;
  brand: string;
  hsnCode: string;
  gstRate: number;
  rating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductsResponse {
  products: ApiProduct[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CreateProductPayload {
  name: string;
  sku: string;
  description: string;
  sellingPrice: number | string;
  costPrice: number | string;
  stockQuantity: number;
  lowStockThreshold?: number;
  imageUrl?: string;
  isActive?: boolean;
  categoryId: string;
  brand?: string;
  hsnCode?: string;
  gstRate?: number;
}

export interface StockAdjustmentPayload {
  movementType: 'INWARD' | 'OUTWARD' | 'AUDIT_ADJUSTMENT' | 'SALE' | 'RETURN';
  quantityDelta: number;
  reason: string;
  referenceId?: string;
}

export const productsApi = {
  getAll: async (filters: ProductQueryFilters = {}) => {
    const query = new URLSearchParams();
    if (filters.category && filters.category !== 'all') query.set('category', filters.category);
    if (filters.search) query.set('search', filters.search);
    if (filters.isActive !== undefined) query.set('isActive', String(filters.isActive));
    if (filters.page) query.set('page', String(filters.page));
    if (filters.limit) query.set('limit', String(filters.limit));
    if (filters.sortBy) query.set('sortBy', filters.sortBy);

    const queryString = query.toString();
    const endpoint = `/products${queryString ? `?${queryString}` : ''}`;
    const res = await request<{ success: boolean; data: ProductsResponse }>(endpoint);
    return res.data;
  },

  getById: async (idOrSlug: string) => {
    const res = await request<{ success: boolean; data: ApiProduct }>(`/products/${idOrSlug}`);
    return res.data;
  },

  create: async (payload: CreateProductPayload) => {
    const res = await request<{ success: boolean; message: string; data: ApiProduct }>('/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  update: async (id: string, payload: Partial<CreateProductPayload>) => {
    const res = await request<{ success: boolean; message: string; data: ApiProduct }>(
      `/products/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  delete: async (id: string) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: { id: string; isActive: boolean };
    }>(`/products/${id}`, {
      method: 'DELETE',
    });
    return res.data;
  },

  adjustStock: async (id: string, payload: StockAdjustmentPayload) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: { product: ApiProduct; movement: any };
    }>(`/products/${id}/stock`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },
};

export function toFrontendProduct(api: ApiProduct): any {
  return {
    id: api.id,
    name: api.name,
    slug: api.slug,
    category: api.category,
    brand: api.brand,
    price: api.price,
    originalPrice: api.originalPrice,
    rating: api.rating || 5.0,
    reviewCount: api.reviewCount || 1,
    stock: api.stockQuantity ?? api.stock,
    lowStockThreshold: api.lowStockThreshold,
    sku: api.sku,
    hsnCode: api.hsnCode,
    gstRate: api.gstRate,
    description: api.description,
    features: [
      'Genuine manufacturer quality assured',
      'Maa Tarini store inspected and barcoded',
    ],
    specifications: {
      Brand: api.brand,
      SKU: api.sku,
      'HSN Code': api.hsnCode,
      'GST Tax Slab': `${api.gstRate}%`,
    },
    images:
      api.images && api.images.length > 0 && api.images[0]
        ? api.images
        : ['https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=600&q=80'],
    isActive: api.isActive,
    isFeatured: true,
  };
}

