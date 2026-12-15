import type {
  PrintingBinding,
  PrintingColorMode,
  PrintingOrderStatus,
  PrintingOrderType,
  PrintingPaperSize,
  PrintingPaymentMethod,
  PrintingPaymentStatus,
  PrintingPriceBreakdown,
  PrintingPricingConfig,
  PrintingSide,
} from '../types';

export const DEFAULT_PRINTING_PRICING: PrintingPricingConfig = {
  id: 'default',
  key: 'default',
  bwPerPageA4: 2,
  colourPerPageA4: 5,
  mixedPerPageA4: 3.5,
  a3BwPerPage: 4,
  a3ColourPerPage: 10,
  a3MixedPerPage: 7,
  letterBwPerPage: 2,
  letterColourPerPage: 5,
  letterMixedPerPage: 3.5,
  miniXeroxPhotoPerUnit: 10,
  microXeroxBwA4: 5,
  microXeroxColourA4: 10,
  microXeroxBwA3: 5,
  microXeroxColourA3: 10,
  doubleSidedDiscountPercent: 10,
  spiralBindingCharge: 20,
  thermalBindingCharge: 50,
  laminationCharge: 40,
  stickFileCharge: 20,
  urgentPriorityCharge: 20,
  bulkDiscountThresholdPages: 100,
  bulkDiscountPercent: 10,
  maxFileSizeMb: 50,
  maxFilesPerOrder: 10,
};

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function parsePageRangeCount(
  pageRange: string | null | undefined,
  maxPages: number
): number {
  const safeMax = Math.max(1, Math.floor(maxPages));
  if (!pageRange || !pageRange.trim() || pageRange.trim().toUpperCase() === 'ALL') {
    return safeMax;
  }

  const pages = new Set<number>();
  const parts = pageRange.split(',');
  for (const rawPart of parts) {
    const part = rawPart.trim();
    if (!part) continue;
    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(part);
    if (rangeMatch) {
      const start = Math.max(1, Math.min(safeMax, parseInt(rangeMatch[1], 10)));
      const end = Math.max(1, Math.min(safeMax, parseInt(rangeMatch[2], 10)));
      const lo = Math.min(start, end);
      const hi = Math.max(start, end);
      for (let p = lo; p <= hi; p++) {
        pages.add(p);
      }
      continue;
    }
    const singleMatch = /^(\d+)$/.exec(part);
    if (singleMatch) {
      const p = parseInt(singleMatch[1], 10);
      if (p >= 1 && p <= safeMax) {
        pages.add(p);
      }
    }
  }

  return pages.size > 0 ? pages.size : safeMax;
}

export function resolveBaseRatePerPage(
  config: PrintingPricingConfig,
  orderType: PrintingOrderType,
  paperSize: PrintingPaperSize,
  colorMode: PrintingColorMode
): number {
  if (orderType === 'MINI_XEROX_PHOTOS') {
    return paperSize === 'A3' ? config.a3ColourPerPage : config.miniXeroxPhotoPerUnit;
  }

  if (orderType === 'MICRO_XEROX') {
    if (paperSize === 'A3') {
      return colorMode === 'COLOUR'
        ? config.microXeroxColourA3 ?? 8
        : config.microXeroxBwA3 ?? 3;
    }
    return colorMode === 'COLOUR'
      ? config.microXeroxColourA4 ?? 4
      : config.microXeroxBwA4 ?? 1.5;
  }

  if (paperSize === 'A3') {
    if (colorMode === 'COLOUR') return config.a3ColourPerPage;
    if (colorMode === 'MIXED') return config.a3MixedPerPage;
    return config.a3BwPerPage;
  }

  if (paperSize === 'LETTER') {
    if (colorMode === 'COLOUR') return config.letterColourPerPage;
    if (colorMode === 'MIXED') return config.letterMixedPerPage;
    return config.letterBwPerPage;
  }

  if (colorMode === 'COLOUR') return config.colourPerPageA4;
  if (colorMode === 'MIXED') return config.mixedPerPageA4;
  return config.bwPerPageA4;
}

export function calculateClientPrintingPrice(
  input: {
    orderType: PrintingOrderType;
    totalPages: number;
    copies: number;
    colorMode: PrintingColorMode;
    paperSize: PrintingPaperSize;
    printingSide: PrintingSide;
    binding: PrintingBinding;
    lamination: boolean;
    stickFile: boolean;
    urgentPriority: boolean;
    hasManualPageCount?: boolean;
    reductionPercent?: number | null;
    pageRange?: string | null;
  },
  config: PrintingPricingConfig
): PrintingPriceBreakdown {
  const totalPages = Math.max(1, Math.floor(input.totalPages || 1));
  const selectedPages =
    input.orderType === 'MICRO_XEROX'
      ? parsePageRangeCount(input.pageRange, totalPages)
      : totalPages;
  const copies = Math.max(1, Math.floor(input.copies || 1));
  const totalPrintedPages = selectedPages * copies;
  const outputSheets =
    input.printingSide === 'DOUBLE_SIDED'
      ? Math.ceil(selectedPages / 2) * copies
      : totalPrintedPages;

  const baseRatePerPage = resolveBaseRatePerPage(
    config,
    input.orderType,
    input.paperSize,
    input.colorMode
  );

  const billableUnits =
    input.orderType === 'MICRO_XEROX' ? outputSheets : totalPrintedPages;
  const grossPrintingCharges = roundMoney(baseRatePerPage * billableUnits);

  const doubleSidedApplicable =
    input.orderType === 'DOCUMENT_PRINTING' &&
    input.printingSide === 'DOUBLE_SIDED' &&
    config.doubleSidedDiscountPercent > 0;

  const doubleSidedSavings = doubleSidedApplicable
    ? roundMoney(grossPrintingCharges * (config.doubleSidedDiscountPercent / 100))
    : 0;

  const printingCharges = roundMoney(Math.max(0, grossPrintingCharges - doubleSidedSavings));
  const effectiveRatePerPage = roundMoney(printingCharges / totalPrintedPages);

  const bulkDiscountApplied = totalPrintedPages >= config.bulkDiscountThresholdPages;
  const bulkDiscountAmount = bulkDiscountApplied
    ? roundMoney(printingCharges * (config.bulkDiscountPercent / 100))
    : 0;

  let bindingCharge = 0;
  if (input.binding === 'SPIRAL') {
    bindingCharge = roundMoney(config.spiralBindingCharge * copies);
  } else if (input.binding === 'THERMAL') {
    bindingCharge = roundMoney(config.thermalBindingCharge * copies);
  }

  const laminationCharge = input.lamination ? roundMoney(config.laminationCharge * copies) : 0;
  const stickFileCharge = input.stickFile ? roundMoney(config.stickFileCharge * copies) : 0;
  const urgentCharge = input.urgentPriority ? roundMoney(config.urgentPriorityCharge) : 0;

  const additionalCharges = roundMoney(
    bindingCharge + laminationCharge + stickFileCharge + urgentCharge
  );

  const estimatedTotal = roundMoney(
    Math.max(0, printingCharges - bulkDiscountAmount + additionalCharges)
  );

  const reviewReasons: string[] = [];
  if (input.colorMode === 'MIXED') {
    reviewReasons.push('Mixed Colour + B&W page breakdown verified by workshop staff');
  }
  if (input.hasManualPageCount) {
    reviewReasons.push('Document page count for non-PDF files verified by workshop staff');
  }

  return {
    totalPages,
    selectedPages,
    copies,
    totalPrintedPages,
    outputSheets,
    baseRatePerPage,
    effectiveRatePerPage,
    grossPrintingCharges,
    doubleSidedSavings,
    printingCharges,
    bulkDiscountApplied,
    bulkDiscountPercent: bulkDiscountApplied ? config.bulkDiscountPercent : 0,
    bulkDiscountAmount,
    bindingCharge,
    laminationCharge,
    stickFileCharge,
    urgentCharge,
    additionalCharges,
    estimatedTotal,
    requiresStaffReview: reviewReasons.length > 0,
    reviewReason: reviewReasons.length > 0 ? reviewReasons.join('; ') : null,
  };
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const PRINTING_STATUS_META: Record<
  PrintingOrderStatus,
  { label: string; badgeClass: string; description: string }
> = {
  PENDING_REVIEW: {
    label: 'Pending Review',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
    description: 'Workshop staff are checking your documents and print configuration.',
  },
  ACCEPTED: {
    label: 'Accepted',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-200',
    description: 'Your printing job has been accepted and scheduled.',
  },
  PAYMENT_PENDING: {
    label: 'Payment Pending',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
    description: 'Awaiting payment verification or counter payment confirmation.',
  },
  PAID: {
    label: 'Paid',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Payment confirmed. Queued for production.',
  },
  PRINTING_IN_PROGRESS: {
    label: 'Printing in Progress',
    badgeClass: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    description: 'Your documents are currently being printed and finished.',
  },
  READY_FOR_COLLECTION: {
    label: 'Ready for Collection',
    badgeClass: 'bg-teal-100 text-teal-800 border-teal-200',
    description: 'Ready for pickup at Maa Tarini Stationery & Book House, Medchal.',
  },
  COMPLETED: {
    label: 'Completed',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Collected by customer. Thank you for printing with us!',
  },
  REJECTED: {
    label: 'Rejected',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
    description: 'Order could not be processed. See reason below.',
  },
  CANCELLED: {
    label: 'Cancelled',
    badgeClass: 'bg-slate-200 text-slate-700 border-slate-300',
    description: 'This printing order was cancelled.',
  },
};

export const ORDER_TYPE_LABELS: Record<PrintingOrderType, string> = {
  DOCUMENT_PRINTING: 'Document Print',
  MINI_XEROX_PHOTOS: 'Mini Xerox (Photos)',
  MICRO_XEROX: 'Micro Xerox',
};

export const COLOR_MODE_LABELS: Record<PrintingColorMode, string> = {
  BW: 'Black & White',
  COLOUR: 'Colour',
  MIXED: 'Mixed (Colour + B&W)',
};

export const PAPER_SIZE_LABELS: Record<PrintingPaperSize, string> = {
  A4: 'A4',
  A3: 'A3',
  LETTER: 'Letter',
};

export const SIDE_LABELS: Record<PrintingSide, string> = {
  SINGLE_SIDED: 'Single-sided',
  DOUBLE_SIDED: 'Double-sided',
};

export const BINDING_LABELS: Record<PrintingBinding, string> = {
  NONE: 'No Binding',
  SPIRAL: 'Spiral Binding',
  THERMAL: 'Thermal Binding',
};

export const PAYMENT_METHOD_LABELS: Record<PrintingPaymentMethod, string> = {
  COUNTER_CASH: 'Pay at Store Counter',
  UPI: 'UPI (GPay / PhonePe / BHIM)',
  QR_CODE: 'QR Code',
  CARD: 'Card at Counter',
};

export const PAYMENT_STATUS_LABELS: Record<PrintingPaymentStatus, string> = {
  PENDING: 'Payment Pending',
  PENDING_VERIFICATION: 'Pending Verification',
  PAID: 'Paid',
  FAILED: 'Payment Rejected',
  REFUNDED: 'Refunded',
};
