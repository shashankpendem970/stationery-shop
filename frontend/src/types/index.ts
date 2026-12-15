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

// =============================================================
// Digital Printing Order Management System Types
// =============================================================

export type PrintingOrderType =
  | 'DOCUMENT_PRINTING'
  | 'MINI_XEROX_PHOTOS'
  | 'MICRO_XEROX';
export type PrintingColorMode = 'BW' | 'COLOUR' | 'MIXED';
export type PrintingPaperSize = 'A4' | 'A3' | 'LETTER';
export type PrintingSide = 'SINGLE_SIDED' | 'DOUBLE_SIDED';
export type PrintingBinding = 'NONE' | 'SPIRAL' | 'THERMAL';

export type PrintingOrderStatus =
  | 'PENDING_REVIEW'
  | 'ACCEPTED'
  | 'PAYMENT_PENDING'
  | 'PAID'
  | 'PRINTING_IN_PROGRESS'
  | 'READY_FOR_COLLECTION'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED';

export type PrintingPaymentMethod = 'COUNTER_CASH' | 'UPI' | 'QR_CODE' | 'CARD';
export type PrintingPaymentStatus =
  | 'PENDING'
  | 'PENDING_VERIFICATION'
  | 'PAID'
  | 'FAILED'
  | 'REFUNDED';

export interface PrintingPricingConfig {
  id: string;
  key: string;
  bwPerPageA4: number;
  colourPerPageA4: number;
  mixedPerPageA4: number;
  a3BwPerPage: number;
  a3ColourPerPage: number;
  a3MixedPerPage: number;
  letterBwPerPage: number;
  letterColourPerPage: number;
  letterMixedPerPage: number;
  miniXeroxPhotoPerUnit: number;
  microXeroxBwA4?: number;
  microXeroxColourA4?: number;
  microXeroxBwA3?: number;
  microXeroxColourA3?: number;
  doubleSidedDiscountPercent: number;
  spiralBindingCharge: number;
  thermalBindingCharge: number;
  laminationCharge: number;
  stickFileCharge: number;
  urgentPriorityCharge: number;
  bulkDiscountThresholdPages: number;
  bulkDiscountPercent: number;
  maxFileSizeMb: number;
  maxFilesPerOrder: number;
  updatedAt?: string;
}

export interface PrintingPriceBreakdown {
  totalPages: number;
  selectedPages?: number;
  copies: number;
  totalPrintedPages: number;
  outputSheets?: number;
  baseRatePerPage: number;
  effectiveRatePerPage: number;
  grossPrintingCharges: number;
  doubleSidedSavings: number;
  printingCharges: number;
  bulkDiscountApplied: boolean;
  bulkDiscountPercent: number;
  bulkDiscountAmount: number;
  bindingCharge: number;
  laminationCharge: number;
  stickFileCharge: number;
  urgentCharge: number;
  additionalCharges: number;
  estimatedTotal: number;
  requiresStaffReview: boolean;
  reviewReason: string | null;
}

export interface StagedPrintingDocument {
  id: string;
  originalName: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  detectedPages: number | null;
  pageCount: number;
  pageCountSource: 'AUTO_PDF' | 'IMAGE_SINGLE' | 'MANUAL';
  uploadToken: string;
  createdAt?: string;
}

export interface PrintingOrderDocument {
  id: string;
  orderId: string;
  originalName: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  detectedPages: number | null;
  pageCount: number;
  pageCountSource: 'AUTO_PDF' | 'IMAGE_SINGLE' | 'MANUAL';
  createdAt: string;
}

export interface PrintingOrderStatusHistoryItem {
  id: string;
  fromStatus: PrintingOrderStatus | null;
  toStatus: PrintingOrderStatus;
  note: string | null;
  changedByUserId: string | null;
  changedByName: string | null;
  createdAt: string;
}

export interface PrintingOrder {
  id: string;
  orderNumber: string;
  userId: string;
  customerId: string | null;
  customerUniqueId?: string | null;
  customerAccountType?: 'Registered' | 'Guest';
  customerFullName?: string;
  customerRegisteredEmail?: string;
  customerRegisteredPhone?: string;
  orderType: PrintingOrderType;
  copies: number;
  totalPages: number;
  colorMode: PrintingColorMode;
  paperSize: PrintingPaperSize;
  printingSide: PrintingSide;
  reductionPercent?: number | null;
  pageRange?: string | null;
  binding: PrintingBinding;
  lamination: boolean;
  stickFile: boolean;
  urgentPriority: boolean;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  instructions: string | null;
  fulfilmentMethod: string;
  printingCharges: number;
  additionalCharges: number;
  bulkDiscountAmount: number;
  estimatedTotal: number;
  confirmedTotal: number | null;
  effectiveTotal: number;
  isPriceConfirmed: boolean;
  requiresStaffReview: boolean;
  pricingSnapshot: PrintingPriceBreakdown;
  status: PrintingOrderStatus;
  allowedNextStatuses: PrintingOrderStatus[];
  canAdjustPrice: boolean;
  rejectionReason: string | null;
  adminNotes: string | null;
  paymentMethod: PrintingPaymentMethod;
  paymentStatus: PrintingPaymentStatus;
  paymentProvider?: string | null;
  paymentReference: string | null;
  paymentVerifiedByUserId?: string | null;
  paymentVerifiedByName?: string | null;
  paymentRejectionReason?: string | null;
  paymentRejectedAt?: string | null;
  paidAt: string | null;
  readyAt: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  documents: PrintingOrderDocument[];
  statusHistory: PrintingOrderStatusHistoryItem[];
}

export interface CreatePrintingOrderPayload {
  idempotencyKey?: string;
  orderType: PrintingOrderType;
  copies: number;
  colorMode: PrintingColorMode;
  paperSize: PrintingPaperSize;
  printingSide: PrintingSide;
  reductionPercent?: number | null;
  pageRange?: string | null;
  binding: PrintingBinding;
  lamination: boolean;
  stickFile: boolean;
  urgentPriority: boolean;
  customerName: string;
  customerPhone: string;
  instructions?: string;
  paymentMethod: PrintingPaymentMethod;
  documents: Array<{
    documentId: string;
    uploadToken: string;
    pageCount?: number;
  }>;
}



