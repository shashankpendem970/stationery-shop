import {
  PrintingBinding,
  PrintingColorMode,
  PrintingOrderStatus,
  PrintingOrderType,
  PrintingPaperSize,
  PrintingPricingConfig,
  PrintingSide,
} from '@prisma/client';
import { prisma } from './prisma';

export interface FormattedPricingConfig {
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
  microXeroxBwA4: number;
  microXeroxColourA4: number;
  microXeroxBwA3: number;
  microXeroxColourA3: number;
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
  updatedAt: Date;
}

export function formatPricingConfig(cfg: PrintingPricingConfig): FormattedPricingConfig {
  return {
    id: cfg.id,
    key: cfg.key,
    bwPerPageA4: Number(cfg.bwPerPageA4),
    colourPerPageA4: Number(cfg.colourPerPageA4),
    mixedPerPageA4: Number(cfg.mixedPerPageA4),
    a3BwPerPage: Number(cfg.a3BwPerPage),
    a3ColourPerPage: Number(cfg.a3ColourPerPage),
    a3MixedPerPage: Number(cfg.a3MixedPerPage),
    letterBwPerPage: Number(cfg.letterBwPerPage),
    letterColourPerPage: Number(cfg.letterColourPerPage),
    letterMixedPerPage: Number(cfg.letterMixedPerPage),
    miniXeroxPhotoPerUnit: Number(cfg.miniXeroxPhotoPerUnit),
    microXeroxBwA4: Number(cfg.microXeroxBwA4),
    microXeroxColourA4: Number(cfg.microXeroxColourA4),
    microXeroxBwA3: Number(cfg.microXeroxBwA3),
    microXeroxColourA3: Number(cfg.microXeroxColourA3),
    doubleSidedDiscountPercent: Number(cfg.doubleSidedDiscountPercent),
    spiralBindingCharge: Number(cfg.spiralBindingCharge),
    thermalBindingCharge: Number(cfg.thermalBindingCharge),
    laminationCharge: Number(cfg.laminationCharge),
    stickFileCharge: Number(cfg.stickFileCharge),
    urgentPriorityCharge: Number(cfg.urgentPriorityCharge),
    bulkDiscountThresholdPages: cfg.bulkDiscountThresholdPages,
    bulkDiscountPercent: Number(cfg.bulkDiscountPercent),
    maxFileSizeMb: cfg.maxFileSizeMb,
    maxFilesPerOrder: cfg.maxFilesPerOrder,
    updatedAt: cfg.updatedAt,
  };
}

export async function getActivePricingConfig(): Promise<FormattedPricingConfig> {
  const existing = await prisma.printingPricingConfig.findUnique({
    where: { key: 'default' },
  });
  if (existing) {
    return formatPricingConfig(existing);
  }

  const created = await prisma.printingPricingConfig.upsert({
    where: { key: 'default' },
    update: {},
    create: { key: 'default' },
  });
  return formatPricingConfig(created);
}

export interface PriceCalculationInput {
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
}

export interface PriceBreakdownResult {
  totalPages: number;
  selectedPages: number;
  copies: number;
  totalPrintedPages: number;
  outputSheets: number;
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
  config: FormattedPricingConfig,
  orderType: PrintingOrderType,
  paperSize: PrintingPaperSize,
  colorMode: PrintingColorMode
): number {
  if (orderType === PrintingOrderType.MINI_XEROX_PHOTOS) {
    return paperSize === PrintingPaperSize.A3
      ? config.a3ColourPerPage
      : config.miniXeroxPhotoPerUnit;
  }

  if (orderType === PrintingOrderType.MICRO_XEROX) {
    if (paperSize === PrintingPaperSize.A3) {
      return colorMode === PrintingColorMode.COLOUR
        ? config.microXeroxColourA3
        : config.microXeroxBwA3;
    }
    return colorMode === PrintingColorMode.COLOUR
      ? config.microXeroxColourA4
      : config.microXeroxBwA4;
  }

  if (paperSize === PrintingPaperSize.A3) {
    if (colorMode === PrintingColorMode.COLOUR) return config.a3ColourPerPage;
    if (colorMode === PrintingColorMode.MIXED) return config.a3MixedPerPage;
    return config.a3BwPerPage;
  }

  if (paperSize === PrintingPaperSize.LETTER) {
    if (colorMode === PrintingColorMode.COLOUR) return config.letterColourPerPage;
    if (colorMode === PrintingColorMode.MIXED) return config.letterMixedPerPage;
    return config.letterBwPerPage;
  }

  // Default A4
  if (colorMode === PrintingColorMode.COLOUR) return config.colourPerPageA4;
  if (colorMode === PrintingColorMode.MIXED) return config.mixedPerPageA4;
  return config.bwPerPageA4;
}

export function calculatePrintingPrice(
  input: PriceCalculationInput,
  config: FormattedPricingConfig
): PriceBreakdownResult {
  const totalPages = Math.max(1, Math.floor(input.totalPages));
  const selectedPages =
    input.orderType === PrintingOrderType.MICRO_XEROX
      ? parsePageRangeCount(input.pageRange, totalPages)
      : totalPages;
  const copies = Math.max(1, Math.floor(input.copies));
  const totalPrintedPages = selectedPages * copies;
  const outputSheets =
    input.printingSide === PrintingSide.DOUBLE_SIDED
      ? Math.ceil(selectedPages / 2) * copies
      : totalPrintedPages;

  const baseRatePerPage = resolveBaseRatePerPage(
    config,
    input.orderType,
    input.paperSize,
    input.colorMode
  );

  // Micro Xerox bills strictly by output sheet count: Output Sheet Count × Colour Mode Rate × Copies
  const billableUnits =
    input.orderType === PrintingOrderType.MICRO_XEROX ? outputSheets : totalPrintedPages;
  const grossPrintingCharges = roundMoney(baseRatePerPage * billableUnits);

  // Double-sided discount applies to multi-page Document Printing when DOUBLE_SIDED is selected
  const doubleSidedApplicable =
    input.orderType === PrintingOrderType.DOCUMENT_PRINTING &&
    input.printingSide === PrintingSide.DOUBLE_SIDED &&
    config.doubleSidedDiscountPercent > 0;

  const doubleSidedSavings = doubleSidedApplicable
    ? roundMoney(grossPrintingCharges * (config.doubleSidedDiscountPercent / 100))
    : 0;

  const printingCharges = roundMoney(Math.max(0, grossPrintingCharges - doubleSidedSavings));
  const effectiveRatePerPage = roundMoney(printingCharges / totalPrintedPages);

  // Bulk discount (10% off printing charges when 100+ pages are printed)
  const bulkDiscountApplied = totalPrintedPages >= config.bulkDiscountThresholdPages;
  const bulkDiscountAmount = bulkDiscountApplied
    ? roundMoney(printingCharges * (config.bulkDiscountPercent / 100))
    : 0;

  // Additional services
  let bindingCharge = 0;
  if (input.binding === PrintingBinding.SPIRAL) {
    bindingCharge = roundMoney(config.spiralBindingCharge * copies);
  } else if (input.binding === PrintingBinding.THERMAL) {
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
  if (input.colorMode === PrintingColorMode.MIXED) {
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

const ALLOWED_TRANSITIONS: Record<PrintingOrderStatus, PrintingOrderStatus[]> = {
  PENDING_REVIEW: [
    PrintingOrderStatus.ACCEPTED,
    PrintingOrderStatus.PAYMENT_PENDING,
    PrintingOrderStatus.REJECTED,
    PrintingOrderStatus.CANCELLED,
  ],
  ACCEPTED: [
    PrintingOrderStatus.PAYMENT_PENDING,
    PrintingOrderStatus.PAID,
    PrintingOrderStatus.PRINTING_IN_PROGRESS,
    PrintingOrderStatus.CANCELLED,
  ],
  PAYMENT_PENDING: [
    PrintingOrderStatus.PAID,
    PrintingOrderStatus.PRINTING_IN_PROGRESS,
    PrintingOrderStatus.CANCELLED,
  ],
  PAID: [
    PrintingOrderStatus.PRINTING_IN_PROGRESS,
    PrintingOrderStatus.READY_FOR_COLLECTION,
  ],
  PRINTING_IN_PROGRESS: [
    PrintingOrderStatus.READY_FOR_COLLECTION,
    PrintingOrderStatus.COMPLETED,
  ],
  READY_FOR_COLLECTION: [
    PrintingOrderStatus.PAID,
    PrintingOrderStatus.COMPLETED,
  ],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

export function isValidStatusTransition(
  from: PrintingOrderStatus,
  to: PrintingOrderStatus
): boolean {
  if (from === to) return true;
  return (ALLOWED_TRANSITIONS[from] || []).includes(to);
}

export function getAllowedNextStatuses(current: PrintingOrderStatus): PrintingOrderStatus[] {
  return ALLOWED_TRANSITIONS[current] || [];
}

export function canAdjustOrderPrice(
  status: PrintingOrderStatus,
  paymentStatus: string
): boolean {
  if (paymentStatus === 'PAID') return false;
  return (
    status === PrintingOrderStatus.PENDING_REVIEW ||
    status === PrintingOrderStatus.ACCEPTED ||
    status === PrintingOrderStatus.PAYMENT_PENDING
  );
}
