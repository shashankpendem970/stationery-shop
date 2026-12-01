export type Category = 
  | 'writing-supplies'
  | 'art-craft-drawing'
  | 'books-paper-educational-supplies'
  | 'adhesives-tapes'
  | 'office-supplies-tools'
  | 'files-id-products-accessories'
  | 'books-paper-educational'
  | 'files-id-accessories'
  | 'notebooks'
  | 'pens'
  | 'pencils'
  | 'school-supplies'
  | 'office-supplies'
  | 'art-supplies'
  | 'accessories'
  | string;

export interface CategoryInfo {
  id: Category;
  label: string;
  description: string;
  iconName: string;
  itemCount: number;
  popularBrands: string[];
}

export interface ProductReview {
  id: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
  verifiedPurchase: boolean;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  category: Category;
  brand: string;
  price: number; // in INR (₹)
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  stock: number;
  lowStockThreshold: number;
  sku: string;
  unit?: string;
  costPrice?: number;
  hsnCode: string;
  gstRate: number; // percentage, e.g. 12 or 18
  description: string;
  features: string[];
  specifications: Record<string, string>;
  images: string[];
  isActive?: boolean;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  reviews?: ProductReview[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
export type PaymentMethod = 'cash' | 'upi' | 'card_future';
export type PaymentStatus = 'paid' | 'pending' | 'refunded';

export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  image: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  createdAt: string;
  estimatedDelivery: string;
  notes?: string;
}

export interface InventoryItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  category: Category;
  currentStock: number;
  reorderLevel: number;
  unitCost: number; // in INR
  sellingPrice: number; // in INR
  supplierId: string;
  supplierName: string;
  lastRestocked: string;
  locationRack: string;
  status: 'in-stock' | 'low-stock' | 'out-of-stock';
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  gstin: string;
  city: string;
  state: string;
  categoriesSupplied: Category[];
  paymentTerms: string;
  activeOrdersCount: number;
  rating: number;
}

export interface InvoiceItem {
  productId: string;
  name: string;
  hsn: string;
  quantity: number;
  unitPrice: number;
  gstRate: number;
  gstAmount: number;
  totalAmount: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  date: string;
  customerName: string;
  customerPhone: string;
  items: InvoiceItem[];
  subtotal: number;
  gstTotal: number;
  discount: number;
  grandTotal: number;
  paymentMode: 'cash' | 'upi' | 'card';
  paymentReference?: string;
  cashierName: string;
}

export interface ReportMetric {
  totalRevenue: number;
  totalOrders: number;
  lowStockItems: number;
  activeCustomers: number;
  dailySales: { date: string; sales: number; orders: number }[];
  categoryBreakdown: { category: string; count: number; revenue: number }[];
  topSellingProducts: { name: string; unitsSold: number; revenue: number }[];
}

export interface ServiceCategory {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  serviceCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Service {
  id: string;
  name: string;
  slug: string;
  description: string;
  serviceCategoryId: string;
  category?: {
    id: string;
    name: string;
    slug: string;
    description?: string | null;
  } | null;
  categoryName?: string;
  categorySlug?: string;
  imageUrl?: string | null;
  isActive: boolean;
  enquiryCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type ServiceEnquiryStatus =
  | 'PENDING'
  | 'QUOTED'
  | 'ACCEPTED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export interface ServiceEnquiry {
  id: string;
  enquiryNumber: string;
  serviceId: string;
  serviceName?: string;
  serviceSlug?: string;
  serviceCategory?: string;
  serviceCategorySlug?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  quantity: number;
  requirements: string;
  attachmentUrl?: string | null;
  quotedPrice?: number | null;
  status: ServiceEnquiryStatus;
  adminNotes?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateEnquiryPayload {
  serviceId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  quantity?: number;
  requirements: string;
  attachment?: File | null;
  attachmentUrl?: string | null;
}

export interface UpdateEnquiryQuotePayload {
  quotedPrice?: number | string | null;
  status?: ServiceEnquiryStatus;
  adminNotes?: string | null;
}


