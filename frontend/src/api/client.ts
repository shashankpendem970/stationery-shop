import type {
  Service,
  ServiceCategory,
  ServiceEnquiry,
  CreateEnquiryPayload,
  UpdateEnquiryQuotePayload,
  PrintingPricingConfig,
  PrintingPriceBreakdown,
  StagedPrintingDocument,
  PrintingOrder,
  CreatePrintingOrderPayload,
  PrintingOrderStatus,
  PrintingPaymentMethod,
  PrintingPaymentStatus,
} from '../types';

/**
 * Centralized API Client for Maa Tarini Stationery & Book House
 * Communicates with the Node.js/Express REST backend under /api/v1.
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api/v1';
const BACKEND_ORIGIN = BASE_URL.replace(/\/api\/v1\/?$/, '');

export function resolveBackendAssetUrl(assetPath: string): string {
  if (/^https?:\/\//i.test(assetPath)) {
    return assetPath;
  }
  const normalizedPath = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${BACKEND_ORIGIN}${normalizedPath}`;
}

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

export interface RequestOtpResponse {
  email: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
}

export type VerifyOtpResponse =
  | {
      status: 'AUTHENTICATED';
      user: AuthUser;
      token: string;
      csrfToken: string;
      redirectTo: string;
    }
  | {
      status: 'REGISTRATION_REQUIRED';
      email: string;
      registrationToken: string;
    };

export interface CompleteRegistrationPayload {
  email: string;
  registrationToken: string;
  name: string;
  preferredCategory?: 'student' | 'artist' | 'business' | 'general';
  password?: string;
}

function persistAuthTokens(token?: string, csrfToken?: string) {
  if (token) setAuthToken(token);
  if (csrfToken) setCsrfToken(csrfToken);
}

export const authApi = {
  login: async (credentials: { email: string; password: string }) => {
    const res = await request<{
      success: boolean;
      data: { user: AuthUser; token: string; csrfToken: string; redirectTo?: string };
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    persistAuthTokens(res.data?.token, res.data?.csrfToken);
    return res.data;
  },

  requestOtp: async (email: string, mode?: 'login' | 'register') => {
    const res = await request<{
      success: boolean;
      message: string;
      data: RequestOtpResponse;
    }>('/auth/request-otp', {
      method: 'POST',
      body: JSON.stringify(mode ? { email, mode } : { email }),
    });
    return res;
  },

  verifyOtp: async (email: string, otp: string) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: VerifyOtpResponse;
    }>('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    });
    if (res.data?.status === 'AUTHENTICATED') {
      persistAuthTokens(res.data.token, res.data.csrfToken);
    }
    return res.data;
  },

  completeRegistration: async (payload: CompleteRegistrationPayload) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: {
        status: 'AUTHENTICATED';
        user: AuthUser;
        token: string;
        csrfToken: string;
        redirectTo: string;
      };
    }>('/auth/complete-registration', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    persistAuthTokens(res.data?.token, res.data?.csrfToken);
    return res.data;
  },

  customerForgotPasswordRequestOtp: async (email: string) => {
    return request<{
      success: boolean;
      message: string;
      data: RequestOtpResponse;
    }>('/auth/forgot-password/request-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  customerForgotPasswordVerifyOtp: async (email: string, otp: string) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: {
        email: string;
        resetToken: string;
        expiresInSeconds: number;
      };
    }>('/auth/forgot-password/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    });
    return res.data;
  },

  customerResetPassword: async (payload: {
    email: string;
    resetToken: string;
    newPassword: string;
  }) => {
    return request<{
      success: boolean;
      message: string;
    }>('/auth/forgot-password/reset', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  adminRequestOtp: async (phone: string) => {
    return request<{
      success: boolean;
      message: string;
      data: {
        phone: string;
        expiresInSeconds: number;
        resendCooldownSeconds: number;
      };
    }>('/auth/admin/request-otp', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  },

  adminVerifyOtp: async (phone: string, otp: string) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: {
        user: AuthUser;
        token: string;
        csrfToken: string;
        redirectTo: string;
      };
    }>('/auth/admin/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ phone, otp }),
    });
    persistAuthTokens(res.data?.token, res.data?.csrfToken);
    return res.data;
  },

  adminForgotPasswordRequestOtp: async (phone: string) => {
    return request<{
      success: boolean;
      message: string;
      data: {
        phone: string;
        expiresInSeconds: number;
        resendCooldownSeconds: number;
      };
    }>('/auth/admin/forgot-password/request-otp', {
      method: 'POST',
      body: JSON.stringify({ phone }),
    });
  },

  adminForgotPasswordVerifyOtp: async (phone: string, otp: string) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: {
        phone: string;
        resetToken: string;
        expiresInSeconds: number;
      };
    }>('/auth/admin/forgot-password/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ phone, otp }),
    });
    return res.data;
  },

  adminResetPassword: async (payload: {
    phone: string;
    resetToken: string;
    newPassword: string;
  }) => {
    return request<{
      success: boolean;
      message: string;
    }>('/auth/admin/forgot-password/reset', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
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

  getProfile: async () => {
    const res = await request<{
      success: boolean;
      data: {
        id: string;
        name: string;
        email: string;
        phone: string;
        createdAt: string;
        address: {
          street: string;
          city: string;
          state: string;
          pincode: string;
        };
      };
    }>('/auth/profile');
    return res.data;
  },

  updateProfile: async (payload: {
    name?: string;
    phone?: string | null;
    street?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
  }) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: {
        id: string;
        name: string;
        email: string;
        phone: string;
        createdAt: string;
        address: {
          street: string;
          city: string;
          state: string;
          pincode: string;
        };
      };
    }>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res;
  },

  changePassword: async (payload: { currentPassword: string; newPassword: string }) => {
    return request<{ success: boolean; message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  createAdminAccount: async (payload: { name: string; email: string; password: string }) => {
    return request<{ success: boolean; message: string }>('/auth/admin/create', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  verifyAdminEmailOtp: async (payload: { email: string; otp: string }) => {
    return request<{ success: boolean; message: string }>('/auth/admin/verify-email-otp', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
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
  isActive: boolean;
  productCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateCategoryPayload {
  name: string;
  slug?: string;
  description?: string | null;
  isActive?: boolean;
}

export const categoriesApi = {
  getAll: async (isActive?: boolean | 'all') => {
    const query = isActive !== undefined ? `?isActive=${String(isActive)}` : '';
    const res = await request<{ success: boolean; data: ApiCategory[] }>(`/categories${query}`);
    return res.data;
  },

  create: async (payload: CreateCategoryPayload) => {
    const res = await request<{ success: boolean; message: string; data: ApiCategory }>(
      '/categories',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  update: async (id: string, payload: Partial<CreateCategoryPayload>) => {
    const res = await request<{ success: boolean; message: string; data: ApiCategory }>(
      `/categories/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  delete: async (id: string) => {
    const res = await request<{ success: boolean; message: string; data: { id: string } }>(
      `/categories/${id}`,
      {
        method: 'DELETE',
      }
    );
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
  costPrice?: number | string;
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

  delete: async (id: string, permanent = false) => {
    const query = permanent ? '?permanent=true' : '';
    const res = await request<{
      success: boolean;
      message: string;
      data: { id: string; isActive?: boolean; deleted?: boolean };
    }>(`/products/${id}${query}`, {
      method: 'DELETE',
    });
    return res.data;
  },

  uploadImage: async (file: File) => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await request<{
      success: boolean;
      message: string;
      data: { imageUrl: string; filename: string; size: number; mimetype: string };
    }>('/products/upload-image', {
      method: 'POST',
      body: formData,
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
    costPrice: api.costPrice || api.price,
    originalPrice: api.price,
    unit: (api as any).unit || 'Pcs',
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
      Unit: (api as any).unit || 'Pcs',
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

export const servicesApi = {
  getAll: async (params?: { category?: string; search?: string; isActive?: boolean | string }) => {
    const searchParams = new URLSearchParams();
    if (params?.category) searchParams.append('category', params.category);
    if (params?.search) searchParams.append('search', params.search);
    if (params?.isActive !== undefined) searchParams.append('isActive', String(params.isActive));

    const qs = searchParams.toString();
    const endpoint = `/services${qs ? `?${qs}` : ''}`;
    const res = await request<{ success: boolean; data: Service[] }>(endpoint);
    return res.data;
  },

  getCategories: async () => {
    const res = await request<{ success: boolean; data: ServiceCategory[] }>('/services/categories');
    return res.data;
  },

  getById: async (idOrSlug: string) => {
    const res = await request<{ success: boolean; data: Service }>(`/services/${idOrSlug}`);
    return res.data;
  },

  create: async (payload: {
    name: string;
    slug?: string;
    description: string;
    serviceCategoryId: string;
    imageUrl?: string;
    isActive?: boolean;
  }) => {
    const res = await request<{ success: boolean; message: string; data: Service }>('/services', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  update: async (
    id: string,
    payload: Partial<{
      name: string;
      slug?: string;
      description: string;
      serviceCategoryId: string;
      imageUrl?: string;
      isActive?: boolean;
    }>
  ) => {
    const res = await request<{ success: boolean; message: string; data: Service }>(
      `/services/${id}`,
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
      data: { id: string; isActive?: boolean };
    }>(`/services/${id}`, {
      method: 'DELETE',
    });
    return res.data;
  },
};

export const enquiriesApi = {
  create: async (payload: CreateEnquiryPayload) => {
    // If an attachment file is provided, submit as multipart FormData
    if (payload.attachment) {
      const formData = new FormData();
      formData.append('serviceId', payload.serviceId);
      formData.append('customerName', payload.customerName);
      formData.append('customerEmail', payload.customerEmail);
      formData.append('customerPhone', payload.customerPhone);
      formData.append('quantity', String(payload.quantity || 1));
      formData.append('requirements', payload.requirements);
      formData.append('attachment', payload.attachment);

      const res = await request<{ success: boolean; message: string; data: ServiceEnquiry }>(
        '/enquiries',
        {
          method: 'POST',
          body: formData,
        }
      );
      return res.data;
    }

    // Otherwise submit as regular JSON
    const res = await request<{ success: boolean; message: string; data: ServiceEnquiry }>(
      '/enquiries',
      {
        method: 'POST',
        body: JSON.stringify({
          serviceId: payload.serviceId,
          customerName: payload.customerName,
          customerEmail: payload.customerEmail,
          customerPhone: payload.customerPhone,
          quantity: payload.quantity || 1,
          requirements: payload.requirements,
          attachmentUrl: payload.attachmentUrl,
        }),
      }
    );
    return res.data;
  },

  getAll: async (params?: {
    status?: string;
    serviceId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append('status', params.status);
    if (params?.serviceId) searchParams.append('serviceId', params.serviceId);
    if (params?.search) searchParams.append('search', params.search);
    if (params?.page) searchParams.append('page', String(params.page));
    if (params?.limit) searchParams.append('limit', String(params.limit));

    const qs = searchParams.toString();
    const endpoint = `/enquiries${qs ? `?${qs}` : ''}`;
    const res = await request<{
      success: boolean;
      data: { enquiries: ServiceEnquiry[]; pagination: any };
    }>(endpoint);
    return res.data;
  },

  getById: async (idOrNumber: string) => {
    const res = await request<{ success: boolean; data: ServiceEnquiry }>(
      `/enquiries/${idOrNumber}`
    );
    return res.data;
  },

  updateQuote: async (id: string, payload: UpdateEnquiryQuotePayload) => {
    const res = await request<{ success: boolean; message: string; data: ServiceEnquiry }>(
      `/enquiries/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },
};

// -------------------------------------------------------------
// Digital Printing Order Management API
// -------------------------------------------------------------
export const printingApi = {
  getPricing: async () => {
    const res = await request<{ success: boolean; data: PrintingPricingConfig }>(
      '/printing/pricing'
    );
    return res.data;
  },

  updatePricing: async (payload: Partial<PrintingPricingConfig>) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: PrintingPricingConfig;
    }>('/printing/pricing', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  calculatePrice: async (payload: {
    orderType: string;
    totalPages: number;
    copies: number;
    colorMode: string;
    paperSize: string;
    printingSide: string;
    binding: string;
    lamination: boolean;
    stickFile: boolean;
    urgentPriority: boolean;
    hasManualPageCount?: boolean;
  }) => {
    const res = await request<{ success: boolean; data: PrintingPriceBreakdown }>(
      '/printing/calculate',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
    return res.data;
  },

  uploadDocument: (
    file: File,
    onProgress?: (percent: number) => void
  ): Promise<StagedPrintingDocument> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append('file', file);

      xhr.open('POST', `${BASE_URL}/printing/documents/upload`, true);
      xhr.withCredentials = true;

      const token = getAuthToken();
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }
      const csrf = getCsrfToken() || getCsrfTokenFromCookie();
      if (csrf) {
        xhr.setRequestHeader('X-CSRF-Token', csrf);
      }

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && onProgress) {
          const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
          onProgress(pct);
        }
      };

      xhr.onload = () => {
        let parsed: any = null;
        try {
          parsed = JSON.parse(xhr.responseText);
        } catch {
          parsed = null;
        }

        if (xhr.status >= 200 && xhr.status < 300 && parsed?.data) {
          if (onProgress) onProgress(100);
          resolve(parsed.data as StagedPrintingDocument);
        } else {
          const msg =
            parsed?.error?.message || `Upload failed with status ${xhr.status}`;
          const code = parsed?.error?.code || 'UPLOAD_ERROR';
          reject(new ApiError(msg, xhr.status, code, parsed?.error?.details));
        }
      };

      xhr.onerror = () => {
        reject(
          new ApiError(
            'Network error while uploading document. Please check your connection.',
            0,
            'NETWORK_ERROR'
          )
        );
      };

      xhr.send(formData);
    });
  },

  deleteStagedDocument: async (documentId: string, uploadToken: string) => {
    const res = await request<{ success: boolean; data: { id: string } }>(
      `/printing/documents/${documentId}`,
      {
        method: 'DELETE',
        headers: {
          'X-Upload-Token': uploadToken,
        },
        body: JSON.stringify({ uploadToken }),
      }
    );
    return res.data;
  },

  downloadDocument: async (documentId: string, originalName: string) => {
    const url = `${BASE_URL}/printing/documents/${documentId}/download`;
    const headers: Record<string, string> = {};
    const token = getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers,
      credentials: 'include',
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => null);
      throw new ApiError(
        errData?.error?.message || `Unable to download file (${response.status})`,
        response.status,
        errData?.error?.code || 'DOWNLOAD_ERROR'
      );
    }

    const blob = await response.blob();
    const objectUrl = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = originalName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 15000);
  },

  createOrder: async (payload: CreatePrintingOrderPayload) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: PrintingOrder;
    }>('/printing/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  getMyOrders: async () => {
    const res = await request<{ success: boolean; data: PrintingOrder[] }>(
      '/printing/orders/my'
    );
    return res.data;
  },

  getOrderById: async (idOrNumber: string) => {
    const res = await request<{ success: boolean; data: PrintingOrder }>(
      `/printing/orders/${idOrNumber}`
    );
    return res.data;
  },

  payOrder: async (
    id: string,
    payload: { paymentMethod: PrintingPaymentMethod; paymentReference?: string }
  ) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: PrintingOrder;
    }>(`/printing/orders/${id}/pay`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  cancelOrder: async (id: string, reason?: string) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: PrintingOrder;
    }>(`/printing/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    return res.data;
  },

  getAdminOrders: async (params?: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await request<{
      success: boolean;
      data: {
        orders: PrintingOrder[];
        statusCounts: Record<string, number>;
        pagination: { total: number; page: number; limit: number; totalPages: number };
      };
    }>(`/printing/admin/orders${suffix}`);
    return res.data;
  },

  adminUpdateOrder: async (
    id: string,
    payload: {
      status?: PrintingOrderStatus;
      confirmedTotal?: number | null;
      isPriceConfirmed?: boolean;
      rejectionReason?: string | null;
      adminNotes?: string | null;
      paymentStatus?: PrintingPaymentStatus;
      paymentMethod?: PrintingPaymentMethod;
      paymentProvider?: string | null;
      paymentReference?: string | null;
      paymentRejectionReason?: string | null;
      paidAt?: string | null;
    }
  ) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: PrintingOrder;
    }>(`/printing/admin/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.data;
  },
};

export interface CustomerOrderItemInput {
  productId: string;
  name: string;
  sku?: string;
  price: number;
  quantity: number;
  imageUrl?: string | null;
}

export interface CreateCustomerOrderPayload {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingStreet: string;
  shippingCity: string;
  shippingState: string;
  shippingPincode: string;
  shippingLandmark?: string;
  paymentMethod: 'upi' | 'cash' | 'card';
  notes?: string;
  items: CustomerOrderItemInput[];
}

export interface CustomerOrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  shippingStreet?: string;
  shippingCity?: string;
  shippingState?: string;
  shippingPincode?: string;
  shippingLandmark?: string | null;
  notes?: string | null;
  total: number;
  subtotal: number;
  tax: number;
  shipping: number;
  paymentMethod: string;
  paymentStatus?: string;
  status: string;
  createdAt: string;
  updatedAt?: string;
  items: Array<{
    id: string;
    name: string;
    sku?: string;
    quantity: number;
    price: number;
    imageUrl?: string | null;
  }>;
}

export const ordersApi = {
  create: async (payload: CreateCustomerOrderPayload) => {
    const res = await request<{
      success: boolean;
      message: string;
      data: CustomerOrderRecord;
    }>('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  getMyOrders: async () => {
    const res = await request<{
      success: boolean;
      data: CustomerOrderRecord[];
    }>('/orders/my');
    return res.data;
  },

  getAdminOrders: async (params?: { status?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await request<{
      success: boolean;
      data: CustomerOrderRecord[];
    }>(`/orders/admin${suffix}`);
    return res.data;
  },

  updateAdminOrderStatus: async (
    id: string,
    payload: { status?: string; paymentStatus?: string }
  ) => {
    return request<{
      success: boolean;
      message: string;
      data: { id: string; orderNumber: string; status: string; paymentStatus: string; updatedAt: string };
    }>(`/orders/admin/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
};

export interface AdminOverviewMetrics {
  totalProducts: number;
  activeProducts: number;
  lowStockCount: number;
  totalServices: number;
  pendingEnquiries: number;
  totalCustomers: number;
  totalOrders: number;
  pendingOrders: number;
  totalPrintingOrders: number;
  pendingPrintingOrders: number;
  totalRevenue: number;
}

export interface AdminCustomerRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  isActive: boolean;
  orderCount: number;
  printingOrderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
  createdAt: string;
}

export interface AdminStaffRecord {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: 'ADMIN' | 'CASHIER';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export const adminApi = {
  getOverview: async () => {
    const res = await request<{ success: boolean; data: AdminOverviewMetrics }>('/admin/overview');
    return res.data;
  },

  getCustomers: async (search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    const res = await request<{ success: boolean; data: AdminCustomerRecord[] }>(`/admin/customers${qs}`);
    return res.data;
  },

  getStaff: async () => {
    const res = await request<{ success: boolean; data: AdminStaffRecord[] }>('/admin/staff');
    return res.data;
  },

  updateStaff: async (id: string, payload: { role?: 'ADMIN' | 'CASHIER'; isActive?: boolean }) => {
    return request<{ success: boolean; message: string; data: AdminStaffRecord }>(
      `/admin/staff/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    );
  },
};




