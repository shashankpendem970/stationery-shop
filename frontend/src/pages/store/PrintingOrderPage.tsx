import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Edit3,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Lightbulb,
  Loader2,
  MapPin,
  PackageCheck,
  Printer,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import type {
  PrintingBinding,
  PrintingColorMode,
  PrintingOrder,
  PrintingOrderType,
  PrintingPaperSize,
  PrintingPaymentMethod,
  PrintingPricingConfig,
  PrintingSide,
  StagedPrintingDocument,
} from '../../types';
import { ApiError, printingApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { InlineOtpAuthCard } from '../../components/store/InlineOtpAuthCard';
import {
  BINDING_LABELS,
  COLOR_MODE_LABELS,
  DEFAULT_PRINTING_PRICING,
  ORDER_TYPE_LABELS,
  PAPER_SIZE_LABELS,
  PAYMENT_METHOD_LABELS,
  SIDE_LABELS,
  calculateClientPrintingPrice,
  formatFileSize,
} from '../../utils/printingPricing';

type UploadQueueItem = {
  localId: string;
  fileName: string;
  sizeBytes: number;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  errorMessage?: string;
  document?: StagedPrintingDocument;
};

type WizardPhase = 'configure' | 'customer' | 'review' | 'confirmed';

const ORDER_PROGRESS_STEPS = [
  { id: 1, label: 'Order' },
  { id: 2, label: 'Upload' },
  { id: 3, label: 'Details' },
] as const;

const OrderProgressStepper: React.FC<{
  activeStep: 1 | 2 | 3 | 4;
}> = ({ activeStep }) => (
  <nav aria-label="Printing order progress" className="w-full py-1">
    <ol className="inline-flex items-start">
      {ORDER_PROGRESS_STEPS.map((step, index) => {
        const isCompleted = activeStep > step.id;
        const isActive = activeStep === step.id;
        const isHighlighted = isCompleted || isActive;
        const lineCompleted = activeStep > step.id;

        return (
          <React.Fragment key={step.id}>
            {index > 0 && (
              <li aria-hidden="true" className="flex items-center h-7 mx-1 sm:mx-2">
                <span
                  className={`block w-6 sm:w-10 h-[1.5px] transition-colors duration-200 ${
                    lineCompleted ? 'bg-[#004799]' : 'bg-[#CBD5E1]'
                  }`}
                />
              </li>
            )}
            <li
              aria-current={isActive ? 'step' : undefined}
              className="flex flex-col items-center shrink-0 min-w-[44px]"
            >
              <span
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 ${
                  isHighlighted
                    ? 'bg-[#004799] text-white shadow-xs'
                    : 'bg-[#E2E8F0] text-[#64748B]'
                }`}
              >
                {step.id}
              </span>
              <span
                className={`mt-1.5 text-[11px] leading-tight text-center transition-colors duration-200 ${
                  isActive
                    ? 'text-[#0F172A] font-semibold'
                    : isCompleted
                      ? 'text-[#004799] font-semibold'
                      : 'text-[#64748B] font-medium'
                }`}
              >
                {step.label}
              </span>
            </li>
          </React.Fragment>
        );
      })}
    </ol>
  </nav>
);

const ACCEPTED_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.xls',
  '.xlsx',
  '.jpg',
  '.jpeg',
  '.png',
  '.heic',
  '.heif',
]);

const ACCEPT_ATTR =
  '.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png,.heic,.heif';

function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `prt-${crypto.randomUUID()}`;
  }
  return `prt-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function getFileIcon(ext: string) {
  const lower = ext.toLowerCase();
  if (lower === '.jpg' || lower === '.jpeg' || lower === '.png' || lower === '.heic' || lower === '.heif') {
    return <ImageIcon className="w-4 h-4 text-[#0D4380]" />;
  }
  if (lower === '.xls' || lower === '.xlsx') {
    return <FileSpreadsheet className="w-4 h-4 text-[#15803D]" />;
  }
  return <FileText className="w-4 h-4 text-[#082B59]" />;
}

export const PrintingOrderPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { success, error: toastError } = useToast();

  const initialBinding: PrintingBinding =
    searchParams.get('category') === 'binding-services' ? 'SPIRAL' : 'NONE';

  // Live Pricing Configuration from PostgreSQL
  const [pricingConfig, setPricingConfig] = useState<PrintingPricingConfig>(
    DEFAULT_PRINTING_PRICING
  );

  // Step 1: Order Type
  const [orderType, setOrderType] = useState<PrintingOrderType>('DOCUMENT_PRINTING');

  // Step 2: Uploaded Documents
  const [uploads, setUploads] = useState<UploadQueueItem[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Step 3: Print Configuration
  const [copies, setCopies] = useState<number>(1);
  const [colorMode, setColorMode] = useState<PrintingColorMode>('BW');
  const [paperSize, setPaperSize] = useState<PrintingPaperSize>('A4');
  const [printingSide, setPrintingSide] = useState<PrintingSide>('SINGLE_SIDED');
  const [binding, setBinding] = useState<PrintingBinding>(initialBinding);
  const [lamination, setLamination] = useState<boolean>(false);
  const [stickFile, setStickFile] = useState<boolean>(false);
  const [urgentPriority, setUrgentPriority] = useState<boolean>(false);

  // Micro Xerox specific configuration
  const [reductionPercent, setReductionPercent] = useState<number>(75);
  const [isCustomReduction, setIsCustomReduction] = useState<boolean>(false);
  const [pageRangeMode, setPageRangeMode] = useState<'ALL' | 'CUSTOM'>('ALL');
  const [customPageRange, setCustomPageRange] = useState<string>('');

  // Step 5: Customer Details (undefined falls back cleanly to authenticated user profile)
  const [customerName, setCustomerName] = useState<string | undefined>(undefined);
  const [customerPhone, setCustomerPhone] = useState<string | undefined>(undefined);
  const [manualFallbackPages, setManualFallbackPages] = useState<number>(1);
  const [instructions, setInstructions] = useState<string>('');
  const [paymentMethod, setPaymentMethod] =
    useState<PrintingPaymentMethod>('COUNTER_CASH');
  const [customerError, setCustomerError] = useState<string | null>(null);

  const resolvedCustomerName = customerName ?? user?.name ?? '';
  const resolvedCustomerPhone = customerPhone ?? user?.phone ?? '';

  // Step Navigation & Submission
  const [phase, setPhase] = useState<WizardPhase>('configure');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    createIdempotencyKey()
  );
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<PrintingOrder | null>(null);
  const [copiedRef, setCopiedRef] = useState<boolean>(false);

  // Fetch live printing pricing config
  useEffect(() => {
    let mounted = true;
    printingApi
      .getPricing()
      .then((cfg) => {
        if (mounted && cfg) {
          setPricingConfig(cfg);
        }
      })
      .catch(() => {
        // Fallback defaults remain active if offline
      });
    return () => {
      mounted = false;
    };
  }, []);

  // When switching order types, apply sensible defaults
  const handleSelectOrderType = (nextType: PrintingOrderType) => {
    setOrderType(nextType);
    if (nextType === 'MINI_XEROX_PHOTOS') {
      setColorMode('COLOUR');
      setPrintingSide('SINGLE_SIDED');
      setBinding('NONE');
    } else if (nextType === 'MICRO_XEROX') {
      if (colorMode === 'MIXED') setColorMode('BW');
      if (paperSize === 'LETTER') setPaperSize('A4');
      setBinding('NONE');
    }
  };

  const completedDocs = useMemo(
    () =>
      uploads
        .filter((u) => u.status === 'done' && u.document)
        .map((u) => u.document!),
    [uploads]
  );

  const isUploadingAny = useMemo(
    () => uploads.some((u) => u.status === 'uploading'),
    [uploads]
  );

  const activeStepperStep: 1 | 2 | 3 | 4 =
    phase === 'confirmed'
      ? 4
      : phase === 'customer' || phase === 'review'
        ? 3
        : uploads.some((u) => u.status === 'done' || u.status === 'uploading')
          ? 2
          : 1;

  const totalPages = useMemo(() => {
    if (completedDocs.length === 0) return manualFallbackPages;
    return completedDocs.reduce((sum, doc) => sum + Math.max(1, doc.pageCount || 1), 0);
  }, [completedDocs, manualFallbackPages]);

  const allUploadedAreAutoPdf = useMemo(
    () =>
      completedDocs.length > 0 &&
      completedDocs.every((doc) => doc.pageCountSource === 'AUTO_PDF'),
    [completedDocs]
  );

  const hasManualPageCount = useMemo(
    () => completedDocs.some((doc) => doc.pageCountSource === 'MANUAL'),
    [completedDocs]
  );

  const activePageRange =
    orderType === 'MICRO_XEROX' && pageRangeMode === 'CUSTOM' && customPageRange.trim()
      ? customPageRange.trim()
      : null;

  const priceBreakdown = useMemo(
    () =>
      calculateClientPrintingPrice(
        {
          orderType,
          totalPages: Math.max(1, totalPages || 1),
          copies,
          colorMode,
          paperSize,
          printingSide,
          binding,
          lamination,
          stickFile,
          urgentPriority,
          hasManualPageCount,
          reductionPercent: orderType === 'MICRO_XEROX' ? reductionPercent : null,
          pageRange: activePageRange,
        },
        pricingConfig
      ),
    [
      orderType,
      totalPages,
      copies,
      colorMode,
      paperSize,
      printingSide,
      binding,
      lamination,
      stickFile,
      urgentPriority,
      hasManualPageCount,
      reductionPercent,
      activePageRange,
      pricingConfig,
    ]
  );

  const processFiles = useCallback(
    async (fileList: FileList | File[]) => {
      setUploadError(null);
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const currentValidCount = uploads.filter((u) => u.status !== 'error').length;
      if (currentValidCount + files.length > pricingConfig.maxFilesPerOrder) {
        setUploadError(
          `Maximum ${pricingConfig.maxFilesPerOrder} files allowed per order.`
        );
        return;
      }

      const maxBytes = pricingConfig.maxFileSizeMb * 1024 * 1024;

      for (const file of files) {
        const dotIdx = file.name.lastIndexOf('.');
        const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : '';

        if (!ACCEPTED_EXTENSIONS.has(ext)) {
          setUploadError(
            `"${file.name}" is not a supported format. Supported: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, JPG, JPEG, PNG, HEIC.`
          );
          continue;
        }

        if (file.size === 0) {
          setUploadError(`"${file.name}" is empty (0 bytes).`);
          continue;
        }

        if (file.size > maxBytes) {
          setUploadError(
            `"${file.name}" (${formatFileSize(file.size)}) exceeds the ${pricingConfig.maxFileSizeMb} MB per-file limit.`
          );
          continue;
        }

        const alreadyAdded = uploads.some(
          (u) =>
            u.status !== 'error' &&
            u.fileName === file.name &&
            u.sizeBytes === file.size
        );
        if (alreadyAdded) {
          setUploadError(`"${file.name}" is already uploaded in this order.`);
          continue;
        }

        const localId = `up-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        setUploads((prev) => [
          ...prev,
          {
            localId,
            fileName: file.name,
            sizeBytes: file.size,
            progress: 5,
            status: 'uploading',
          },
        ]);

        try {
          const uploadedDoc = await printingApi.uploadDocument(file, (pct) => {
            setUploads((prev) =>
              prev.map((item) =>
                item.localId === localId ? { ...item, progress: pct } : item
              )
            );
          });

          setUploads((prev) =>
            prev.map((item) =>
              item.localId === localId
                ? {
                    ...item,
                    progress: 100,
                    status: 'done',
                    document: uploadedDoc,
                  }
                : item
            )
          );
        } catch (err) {
          const msg =
            err instanceof ApiError
              ? err.message
              : `Failed to upload "${file.name}". Please try again.`;
          setUploads((prev) =>
            prev.map((item) =>
              item.localId === localId
                ? {
                    ...item,
                    status: 'error',
                    errorMessage: msg,
                  }
                : item
            )
          );
          setUploadError(msg);
        }
      }
    },
    [uploads, pricingConfig.maxFileSizeMb, pricingConfig.maxFilesPerOrder]
  );

  const handleRemoveUpload = async (item: UploadQueueItem) => {
    setUploads((prev) => prev.filter((u) => u.localId !== item.localId));
    if (item.document) {
      try {
        await printingApi.deleteStagedDocument(
          item.document.id,
          item.document.uploadToken
        );
      } catch {
        // Non-blocking cleanup
      }
    }
  };

  const handleManualPageCountChange = (docId: string, nextCount: number) => {
    const safePages = Math.max(1, Math.min(5000, Math.floor(nextCount || 1)));
    setUploads((prev) =>
      prev.map((item) =>
        item.document?.id === docId
          ? {
              ...item,
              document: {
                ...item.document,
                pageCount: safePages,
              },
            }
          : item
      )
    );
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void processFiles(e.dataTransfer.files);
    }
  };

  const handleProceedToCustomer = () => {
    if (completedDocs.length === 0) {
      setUploadError('Please upload at least one document or photo to continue.');
      return;
    }
    if (isUploadingAny) {
      setUploadError('Please wait for all active file uploads to complete.');
      return;
    }
    setUploadError(null);
    setPhase('customer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomerError(null);

    if (!isAuthenticated || !user) {
      setCustomerError('Please sign in with your email OTP to continue.');
      return;
    }
    if (resolvedCustomerName.trim().length < 2) {
      setCustomerError('Please enter your full name (minimum 2 characters).');
      return;
    }
    const digitsOnly = resolvedCustomerPhone.replace(/\D/g, '');
    if (digitsOnly.length < 8) {
      setCustomerError('Please enter a valid 10-digit mobile / WhatsApp number.');
      return;
    }

    setPhase('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitOrder = async () => {
    if (isSubmitting || completedDocs.length === 0) return;
    setSubmitError(null);

    try {
      setIsSubmitting(true);
      const order = await printingApi.createOrder({
        idempotencyKey,
        orderType,
        copies,
        colorMode,
        paperSize,
        printingSide,
        reductionPercent: orderType === 'MICRO_XEROX' ? reductionPercent : null,
        pageRange:
          orderType === 'MICRO_XEROX'
            ? activePageRange || 'All pages'
            : null,
        binding,
        lamination,
        stickFile,
        urgentPriority,
        customerName: resolvedCustomerName.trim(),
        customerPhone: resolvedCustomerPhone.trim(),
        instructions: instructions.trim() || undefined,
        paymentMethod,
        documents: completedDocs.map((doc) => ({
          documentId: doc.id,
          uploadToken: doc.uploadToken,
          pageCount: doc.pageCount,
        })),
      });

      setCreatedOrder(order);
      setPhase('confirmed');
      success(
        'Printing Order Submitted!',
        `Order ${order.orderNumber} received by Maa Tarini workshop.`
      );
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Failed to submit printing order. Please try again.';
      setSubmitError(msg);
      toastError('Order Submission Failed', msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartNewOrder = () => {
    setUploads([]);
    setCopies(1);
    setColorMode('BW');
    setPaperSize('A4');
    setPrintingSide('SINGLE_SIDED');
    setBinding('NONE');
    setLamination(false);
    setStickFile(false);
    setUrgentPriority(false);
    setInstructions('');
    setCreatedOrder(null);
    setSubmitError(null);
    setUploadError(null);
    setIdempotencyKey(createIdempotencyKey());
    setPhase('configure');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCopyOrderNumber = () => {
    if (!createdOrder?.orderNumber) return;
    navigator.clipboard?.writeText(createdOrder.orderNumber);
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#FCFBF8] pb-16 overflow-x-hidden">
      {/* Main Content Container */}
      <div className="max-w-[1160px] mx-auto px-3 sm:px-6 pt-5 sm:pt-8">
        {/* Clean Page Header */}
        <header className="mb-6">
          <h1 className="text-2xl sm:text-[32px] font-extrabold tracking-tight text-[#0F172A] leading-tight">
            Place your print order
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B]">
            Upload your files, choose your options, and collect at the counter.
          </p>
        </header>

        {/* PHASE 1: CONFIGURE (TWO-COLUMN LAYOUT) */}
        {phase === 'configure' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: ORDER TYPE + PROGRESS STEPPER + UPLOAD YOUR FILES */}
            <div className="lg:col-span-6 space-y-5 min-w-0">
              {/* ORDER TYPE */}
              <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:px-6 sm:py-5">
                <h2 className="text-[15px] font-bold text-[#0F172A] mb-3">
                  Order type
                </h2>

                <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => handleSelectOrderType('DOCUMENT_PRINTING')}
                    aria-pressed={orderType === 'DOCUMENT_PRINTING'}
                    className={`px-3 sm:px-5 py-2.5 rounded-xl border text-[13px] sm:text-sm text-center transition-all cursor-pointer flex items-center justify-center min-h-[42px] ${
                      orderType === 'DOCUMENT_PRINTING'
                        ? 'bg-[#004799] text-white border-[#004799] font-semibold shadow-xs'
                        : 'bg-[#F8FAFC] text-[#0F172A] border-[#CBD5E1] hover:border-[#94A3B8] font-medium'
                    }`}
                  >
                    Document Print
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectOrderType('MINI_XEROX_PHOTOS')}
                    aria-pressed={orderType === 'MINI_XEROX_PHOTOS'}
                    className={`px-3 sm:px-5 py-2.5 rounded-xl border text-[13px] sm:text-sm text-center transition-all cursor-pointer flex items-center justify-center min-h-[42px] ${
                      orderType === 'MINI_XEROX_PHOTOS'
                        ? 'bg-[#004799] text-white border-[#004799] font-semibold shadow-xs'
                        : 'bg-[#F8FAFC] text-[#0F172A] border-[#CBD5E1] hover:border-[#94A3B8] font-medium'
                    }`}
                  >
                    Mini Xerox (Photos)
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectOrderType('MICRO_XEROX')}
                    aria-pressed={orderType === 'MICRO_XEROX'}
                    className={`col-span-2 sm:col-span-1 sm:w-auto px-3.5 sm:px-4 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-center gap-1 ${
                      orderType === 'MICRO_XEROX'
                        ? 'bg-[#004799] text-white border-[#004799] ring-2 ring-[#004799]/20 shadow-xs'
                        : 'bg-[#F0F6FF] text-[#0F172A] border-[#93C5FD] hover:border-[#004799] hover:bg-[#E6F0FF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2.5 w-full">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Copy
                          className={`w-3.5 h-3.5 shrink-0 ${
                            orderType === 'MICRO_XEROX' ? 'text-white' : 'text-[#004799]'
                          }`}
                        />
                        <span className="text-[13px] sm:text-sm font-semibold whitespace-nowrap">
                          Micro Xerox
                        </span>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap ${
                            orderType === 'MICRO_XEROX'
                              ? 'bg-white/20 text-white'
                              : 'bg-[#DBEAFE] text-[#1E40AF]'
                          }`}
                        >
                          Popular
                        </span>
                      </div>
                      <span
                        className={`text-[11px] sm:text-xs font-semibold whitespace-nowrap shrink-0 ${
                          orderType === 'MICRO_XEROX' ? 'text-white/95' : 'text-[#004799]'
                        }`}
                      >
                        ₹{pricingConfig.microXeroxBwA4} / sheet
                      </span>
                    </div>
                    <span
                      className={`text-[11px] leading-snug ${
                        orderType === 'MICRO_XEROX' ? 'text-white/85' : 'text-[#475569]'
                      }`}
                    >
                      Compact copies for study notes and revision material.
                    </span>
                  </button>
                </div>
              </section>

              {/* CONNECTED 3-STEP PROGRESS INDICATOR */}
              <div className="px-1">
                <OrderProgressStepper activeStep={activeStepperStep} />
              </div>

              {/* UPLOAD YOUR FILES */}
              <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#004799] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    1
                  </span>
                  <h2 className="text-[15px] font-bold text-[#0F172A]">
                    Upload your files
                  </h2>
                </div>

                {/* Light Blue Tip Card */}
                <div className="rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] px-4 py-3 flex items-start gap-2.5 text-xs text-[#1E3A8A] leading-relaxed">
                  <Lightbulb className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
                  <p>
                    <span className="font-bold text-[#0F172A]">Tip:</span> For faster processing, convert all your files into{' '}
                    <span className="font-bold text-[#0F172A]">one PDF</span> before uploading.
                  </p>
                </div>

                {/* Drag & Drop Upload Box */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                  }}
                  onDrop={handleDrop}
                  className={`relative rounded-xl border-[1.5px] border-dashed px-5 py-11 sm:py-12 text-center transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#004799] ${
                    isDragging
                      ? 'border-[#004799] bg-[#EFF6FF]/80'
                      : 'border-[#CBD5E1] bg-white hover:border-[#004799]/60 hover:bg-[#F8FAFC]'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={ACCEPT_ATTR}
                    onChange={(e) => {
                      if (e.target.files) {
                        void processFiles(e.target.files);
                      }
                      e.target.value = '';
                    }}
                    className="hidden"
                    aria-label="Upload documents for printing"
                  />

                  <div className="w-12 h-12 rounded-full bg-[#EBF2FA] text-[#004799] flex items-center justify-center mx-auto mb-3.5">
                    <Upload className="w-5 h-5" />
                  </div>

                  <p className="text-sm font-bold text-[#0F172A]">
                    Tap or drag &amp; drop files
                  </p>
                  <p className="text-xs text-[#64748B] mt-1.5">
                    PDF, Word, PowerPoint, Excel, JPG, PNG, HEIC &amp; more
                  </p>
                  <p className="text-xs text-[#64748B] mt-1">
                    Max {pricingConfig.maxFileSizeMb}MB per file
                  </p>
                </div>

                {uploadError && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-[#DC2626]/5 border border-[#DC2626]/25 text-[#DC2626] text-xs flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{uploadError}</span>
                  </div>
                )}

                {/* Uploaded Files Queue */}
                {uploads.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#142B4D]">
                      <span>Uploaded Files ({completedDocs.length} verified)</span>
                      {completedDocs.length > 0 && (
                        <span className="text-[#082B59] font-bold">
                          Total Document Pages: {totalPages}
                        </span>
                      )}
                    </div>

                    <ul className="space-y-2.5">
                      {uploads.map((item) => {
                        const doc = item.document;
                        const isAutoPdf = doc?.pageCountSource === 'AUTO_PDF';
                        return (
                          <li
                            key={item.localId}
                            className={`rounded-xl border p-3.5 transition-all ${
                              item.status === 'error'
                                ? 'bg-[#DC2626]/5 border-[#DC2626]/25'
                                : 'bg-white border-[#DFE6F0]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                <div className="w-9 h-9 rounded-lg bg-[#F5F7FB] border border-[#DFE6F0] flex items-center justify-center shrink-0 mt-0.5">
                                  {getFileIcon(doc?.extension || item.fileName)}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs sm:text-sm font-semibold text-[#142B4D] truncate">
                                    {item.fileName}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[#5B6E8C]">
                                    <span>{formatFileSize(item.sizeBytes)}</span>
                                    {item.status === 'uploading' && (
                                      <span className="inline-flex items-center gap-1 text-[#0D4380] font-semibold">
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                        Uploading ({item.progress}%)...
                                      </span>
                                    )}
                                    {item.status === 'done' && doc && (
                                      <>
                                        <span className="inline-flex items-center gap-1 text-[#15803D] font-semibold">
                                          <FileCheck2 className="w-3 h-3" />
                                          Stored &amp; Verified
                                        </span>
                                        {isAutoPdf && doc.detectedPages && (
                                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#082B59]/10 text-[#082B59] font-bold">
                                            {doc.detectedPages}{' '}
                                            {doc.detectedPages === 1 ? 'page' : 'pages'} (Auto-detected)
                                          </span>
                                        )}
                                      </>
                                    )}
                                    {item.status === 'error' && (
                                      <span className="text-[#DC2626] font-medium">
                                        {item.errorMessage || 'Upload failed'}
                                      </span>
                                    )}
                                  </div>

                                  {/* Upload Progress Bar */}
                                  {item.status === 'uploading' && (
                                    <div className="mt-2 w-full h-1.5 bg-[#DFE6F0] rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-[#082B59] transition-all duration-150"
                                        style={{ width: `${item.progress}%` }}
                                      />
                                    </div>
                                  )}

                                  {/* Manual Page Input for non-PDF formats */}
                                  {item.status === 'done' && doc && !isAutoPdf && (
                                    <div className="mt-2.5 flex flex-wrap items-center gap-2 bg-[#F5F7FB] border border-[#DFE6F0] rounded-lg px-2.5 py-1.5">
                                      <label
                                        htmlFor={`pages-${doc.id}`}
                                        className="text-[11px] font-semibold text-[#142B4D]"
                                      >
                                        {doc.pageCountSource === 'IMAGE_SINGLE'
                                          ? 'Sheets / Pages:'
                                          : 'Enter Page Count (staff will verify):'}
                                      </label>
                                      <input
                                        id={`pages-${doc.id}`}
                                        type="number"
                                        min={1}
                                        max={5000}
                                        value={doc.pageCount}
                                        onChange={(e) =>
                                          handleManualPageCountChange(
                                            doc.id,
                                            parseInt(e.target.value, 10)
                                          )
                                        }
                                        className="w-20 px-2 py-1 text-xs font-mono font-bold bg-white border border-[#DFE6F0] rounded-md text-[#082B59] focus:outline-none focus:ring-2 focus:ring-[#0D4380]"
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => void handleRemoveUpload(item)}
                                aria-label={`Remove ${item.fileName}`}
                                className="p-1.5 text-[#5B6E8C] hover:text-[#DC2626] hover:bg-[#DC2626]/10 rounded-lg transition-colors shrink-0 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </section>
            </div>

            {/* RIGHT COLUMN: PRINT OPTIONS + ADDITIONAL SERVICES + CORE SERVICES + NEXT CTA */}
            <div className="lg:col-span-6 space-y-5 min-w-0">
              {/* PRINT OPTIONS CARD */}
              <section className="bg-white rounded-2xl border border-[#E2E8F0] shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-4 sm:p-6 space-y-5">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-[#004799] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    2
                  </span>
                  <h2 className="text-[15px] font-bold text-[#0F172A]">
                    Print options
                  </h2>
                </div>

                {/* Pages in file & Copies */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                  <div>
                    <label
                      htmlFor="pages-in-file-input"
                      className="text-[13px] font-semibold text-[#0F172A] mb-1.5 block"
                    >
                      Pages in file
                    </label>
                    <input
                      id="pages-in-file-input"
                      type="number"
                      min={1}
                      max={5000}
                      disabled={allUploadedAreAutoPdf}
                      value={totalPages}
                      onChange={(e) => {
                        const val = Math.max(1, Math.min(5000, parseInt(e.target.value, 10) || 1));
                        if (completedDocs.length === 0) {
                          setManualFallbackPages(val);
                        } else if (completedDocs.length === 1 && !allUploadedAreAutoPdf) {
                          handleManualPageCountChange(completedDocs[0].id, val);
                        }
                      }}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#004799] focus:border-[#004799] disabled:bg-[#F8FAFC] disabled:text-[#475569]"
                    />
                    <p className="text-[11px] text-[#64748B] mt-1.5 leading-snug">
                      {allUploadedAreAutoPdf
                        ? 'Auto-detected from your uploaded PDF.'
                        : 'Automatically calculated from your uploaded file.'}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="copies-input"
                      className="text-[13px] font-semibold text-[#0F172A] mb-1.5 block"
                    >
                      Copies
                    </label>
                    <input
                      id="copies-input"
                      type="number"
                      min={1}
                      max={1000}
                      value={copies}
                      onChange={(e) =>
                        setCopies(Math.max(1, Math.min(1000, parseInt(e.target.value, 10) || 1)))
                      }
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#004799] focus:border-[#004799]"
                    />
                  </div>
                </div>

                {/* Micro Xerox: Reduction Percentage & Page Range */}
                {orderType === 'MICRO_XEROX' && (
                  <div className="space-y-4 pt-1 border-t border-[#E2E8F0]">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[13px] font-semibold text-[#0F172A]">
                          Reduction Percentage
                        </span>
                        <span className="text-xs font-mono font-bold text-[#004799]">
                          {reductionPercent}% scale
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {[50, 60, 70, 75, 80].map((pct) => {
                          const active = !isCustomReduction && reductionPercent === pct;
                          return (
                            <button
                              key={pct}
                              type="button"
                              onClick={() => {
                                setIsCustomReduction(false);
                                setReductionPercent(pct);
                              }}
                              aria-pressed={active}
                              className={`px-3.5 py-2 rounded-xl border text-[13px] transition-all cursor-pointer ${
                                active
                                  ? 'bg-[#004799] text-white border-[#004799] font-semibold shadow-xs'
                                  : 'bg-white text-[#0F172A] border-[#CBD5E1] hover:border-[#94A3B8] font-medium'
                              }`}
                            >
                              {pct}%
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setIsCustomReduction(true)}
                          aria-pressed={isCustomReduction}
                          className={`px-3.5 py-2 rounded-xl border text-[13px] transition-all cursor-pointer ${
                            isCustomReduction
                              ? 'bg-[#004799] text-white border-[#004799] font-semibold shadow-xs'
                              : 'bg-white text-[#0F172A] border-[#CBD5E1] hover:border-[#94A3B8] font-medium'
                          }`}
                        >
                          Custom
                        </button>
                      </div>
                      {isCustomReduction && (
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="number"
                            min={20}
                            max={95}
                            aria-label="Custom reduction percentage"
                            value={reductionPercent}
                            onChange={(e) =>
                              setReductionPercent(
                                Math.max(20, Math.min(95, parseInt(e.target.value, 10) || 75))
                              )
                            }
                            className="w-28 px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#004799]"
                          />
                          <span className="text-xs text-[#64748B]">
                            Enter custom scale (20% – 95%)
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <span className="text-[13px] font-semibold text-[#0F172A] block">
                        Page Range
                      </span>
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={() => setPageRangeMode('ALL')}
                          aria-pressed={pageRangeMode === 'ALL'}
                          className={`px-4 py-2 rounded-xl border text-[13px] transition-all cursor-pointer ${
                            pageRangeMode === 'ALL'
                              ? 'bg-[#004799] text-white border-[#004799] font-semibold shadow-xs'
                              : 'bg-white text-[#0F172A] border-[#CBD5E1] hover:border-[#94A3B8] font-medium'
                          }`}
                        >
                          All pages ({totalPages})
                        </button>
                        <button
                          type="button"
                          onClick={() => setPageRangeMode('CUSTOM')}
                          aria-pressed={pageRangeMode === 'CUSTOM'}
                          className={`px-4 py-2 rounded-xl border text-[13px] transition-all cursor-pointer ${
                            pageRangeMode === 'CUSTOM'
                              ? 'bg-[#004799] text-white border-[#004799] font-semibold shadow-xs'
                              : 'bg-white text-[#0F172A] border-[#CBD5E1] hover:border-[#94A3B8] font-medium'
                          }`}
                        >
                          Custom page range
                        </button>
                      </div>
                      {pageRangeMode === 'CUSTOM' && (
                        <div className="pt-1 space-y-1">
                          <input
                            type="text"
                            value={customPageRange}
                            onChange={(e) => setCustomPageRange(e.target.value)}
                            placeholder="e.g. 1-5, 8, 10-12"
                            aria-label="Custom page range"
                            className="w-full px-3.5 py-2 text-sm bg-white border border-[#CBD5E1] rounded-xl text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#004799]"
                          />
                          <p className="text-[11px] text-[#64748B]">
                            Selected pages: <strong>{priceBreakdown.selectedPages ?? totalPages}</strong> of {totalPages} &bull; Output sheets:{' '}
                            <strong>{priceBreakdown.outputSheets ?? priceBreakdown.totalPrintedPages}</strong>
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Colour mode */}
                <div className="space-y-2">
                  <span className="text-[13px] font-semibold text-[#0F172A] block">
                    Colour mode
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {(
                      orderType === 'MICRO_XEROX'
                        ? [
                            { id: 'BW' as PrintingColorMode, label: 'Black & white' },
                            { id: 'COLOUR' as PrintingColorMode, label: 'Colour' },
                          ]
                        : [
                            { id: 'BW' as PrintingColorMode, label: 'Black & white' },
                            { id: 'COLOUR' as PrintingColorMode, label: 'Colour' },
                            { id: 'MIXED' as PrintingColorMode, label: 'Mixed (Colour + B&W)' },
                          ]
                    ).map((opt) => {
                      const active = colorMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setColorMode(opt.id)}
                          aria-pressed={active}
                          className={`px-4 py-2 rounded-xl border text-[13px] transition-all cursor-pointer ${
                            active
                              ? 'bg-[#004799] text-white border-[#004799] font-semibold shadow-xs'
                              : 'bg-white text-[#0F172A] border-[#CBD5E1] hover:border-[#94A3B8] font-medium'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Paper size */}
                <div className="space-y-2">
                  <span className="text-[13px] font-semibold text-[#0F172A] block">
                    Paper size
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {(
                      (orderType === 'MICRO_XEROX'
                        ? ['A4', 'A3']
                        : ['A4', 'A3', 'LETTER']) as PrintingPaperSize[]
                    ).map((size) => {
                      const active = paperSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setPaperSize(size)}
                          aria-pressed={active}
                          className={`px-4 py-2 rounded-xl border text-[13px] transition-all cursor-pointer ${
                            active
                              ? 'bg-[#004799] text-white border-[#004799] font-semibold shadow-xs'
                              : 'bg-white text-[#0F172A] border-[#CBD5E1] hover:border-[#94A3B8] font-medium'
                          }`}
                        >
                          {PAPER_SIZE_LABELS[size]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sides */}
                <div className="space-y-2">
                  <span className="text-[13px] font-semibold text-[#0F172A] block">
                    Sides
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {(['SINGLE_SIDED', 'DOUBLE_SIDED'] as PrintingSide[]).map((side) => {
                      const active = printingSide === side;
                      return (
                        <button
                          key={side}
                          type="button"
                          onClick={() => setPrintingSide(side)}
                          aria-pressed={active}
                          className={`px-4 py-2 rounded-xl border text-[13px] transition-all cursor-pointer ${
                            active
                              ? 'bg-[#004799] text-white border-[#004799] font-semibold shadow-xs'
                              : 'bg-white text-[#0F172A] border-[#CBD5E1] hover:border-[#94A3B8] font-medium'
                          }`}
                        >
                          {SIDE_LABELS[side]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Micro Xerox Reduced-Size Print Preview */}
                {orderType === 'MICRO_XEROX' && (
                  <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#0F172A]">
                        Reduced-Size Print Preview ({reductionPercent}% on {paperSize})
                      </span>
                      <span className="text-[11px] font-medium text-[#004799]">
                        Proportional &bull; No Clipping
                      </span>
                    </div>
                    <div className="flex items-center justify-center py-2">
                      <div
                        className="relative bg-white border-2 border-[#CBD5E1] shadow-xs flex items-center justify-center overflow-hidden"
                        style={{
                          width: paperSize === 'A3' ? '160px' : '132px',
                          height: paperSize === 'A3' ? '226px' : '186px',
                        }}
                      >
                        <div
                          className={`border border-dashed border-[#004799]/60 bg-[#EFF6FF]/60 flex flex-col items-center justify-center p-2 text-center transition-all ${
                            colorMode === 'BW' ? 'grayscale' : ''
                          }`}
                          style={{
                            width: `${reductionPercent}%`,
                            height: `${reductionPercent}%`,
                          }}
                        >
                          <FileText className="w-5 h-5 text-[#004799] shrink-0 mb-1" />
                          <span className="text-[9px] font-bold text-[#0F172A] leading-tight line-clamp-2 break-all">
                            {completedDocs[0]?.originalName || 'Uploaded Document'}
                          </span>
                          <span className="text-[8px] font-mono text-[#475569] mt-0.5">
                            {reductionPercent}% scale
                          </span>
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] text-[#64748B] text-center">
                      Original file preserved at 100% for workshop printing &bull;{' '}
                      {priceBreakdown.outputSheets ?? priceBreakdown.totalPrintedPages} output sheet(s)
                    </p>
                  </div>
                )}

                {/* Binding Option */}
                <div className="space-y-2">
                  <span className="text-[13px] font-semibold text-[#0F172A] block">
                    Binding Option
                  </span>
                  <div className="flex flex-wrap sm:grid sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'NONE' as PrintingBinding, label: 'No Binding', priceLabel: 'Free' },
                        {
                          id: 'SPIRAL' as PrintingBinding,
                          label: 'Spiral',
                          priceLabel: `+₹${pricingConfig.spiralBindingCharge} INR`,
                        },
                        {
                          id: 'THERMAL' as PrintingBinding,
                          label: 'Thermal (Book)',
                          priceLabel: `+₹${pricingConfig.thermalBindingCharge} INR`,
                        },
                      ]
                    ).map((opt) => {
                      const active = binding === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setBinding(opt.id)}
                          aria-pressed={active}
                          className={`flex-1 min-w-[100px] sm:min-w-0 px-2.5 py-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                            active
                              ? 'bg-[#004799] text-white border-[#004799] shadow-xs'
                              : 'bg-white text-[#0F172A] border-[#CBD5E1] hover:border-[#94A3B8]'
                          }`}
                        >
                          <span className="text-[12.5px] sm:text-[13px] font-semibold block leading-tight">
                            {opt.label}
                          </span>
                          <span
                            className={`text-[11px] mt-0.5 block ${
                              active ? 'text-white/90' : 'text-[#475569]'
                            }`}
                          >
                            {opt.priceLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Additional Services Toggle Cards */}
                <div className="space-y-3 pt-1">
                  {[
                    {
                      id: 'lamination',
                      label: 'Lamination',
                      note: `₹${pricingConfig.laminationCharge} INR per copy`,
                      checked: lamination,
                      onToggle: () => setLamination((v) => !v),
                    },
                    {
                      id: 'stick-file',
                      label: 'Project Stick File / Folder',
                      note: `+ ₹${pricingConfig.stickFileCharge} INR per copy`,
                      checked: stickFile,
                      onToggle: () => setStickFile((v) => !v),
                    },
                    {
                      id: 'urgent-priority',
                      label: 'Urgent Priority Order',
                      note: `+ ₹${pricingConfig.urgentPriorityCharge} INR · handled first`,
                      checked: urgentPriority,
                      onToggle: () => setUrgentPriority((v) => !v),
                    },
                  ].map((svc) => (
                    <div
                      key={svc.id}
                      className={`flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border transition-all ${
                        svc.checked
                          ? 'bg-[#EFF6FF]/60 border-[#004799]'
                          : 'bg-white border-[#CBD5E1] hover:border-[#94A3B8]'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-[13.5px] font-semibold text-[#0F172A] block leading-snug">
                          {svc.label}
                        </span>
                        <span className="text-xs text-[#64748B] block mt-0.5">
                          {svc.note}
                        </span>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={svc.checked}
                        aria-label={`Toggle ${svc.label}`}
                        onClick={svc.onToggle}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#004799] focus:ring-offset-1 ${
                          svc.checked ? 'bg-[#004799]' : 'bg-[#CBD5E1]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ${
                            svc.checked ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Our 5 Core Services Information Card */}
                <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 text-xs text-[#475569] space-y-2 leading-relaxed">
                  <p className="font-bold text-[#0F172A]">Our 5 Core Services:</p>
                  <p>
                    1. <strong className="text-[#0F172A]">Xerox</strong> (Colour &amp; B/W) · 2.{' '}
                    <strong className="text-[#0F172A]">Lamination</strong> · 3.{' '}
                    <strong className="text-[#0F172A]">Stationery Items</strong> (Files, pens, pads) · 4.{' '}
                    <strong className="text-[#0F172A]">Spiral Binding</strong> · 5.{' '}
                    <strong className="text-[#0F172A]">Thermal Binding</strong> (Book-finish thesis &amp; reports)
                  </p>
                  <p>
                    Need additional stationery or Assisted Online Services (Job Applications / EPFO)? Mention them in your order notes or WhatsApp us!
                  </p>
                </div>
              </section>

              {/* FULL-WIDTH NEXT BUTTON BELOW PRINT OPTIONS CARD */}
              <button
                type="button"
                onClick={handleProceedToCustomer}
                disabled={isUploadingAny}
                className="w-full py-3.5 px-6 rounded-xl bg-[#004799] hover:bg-[#00397A] active:bg-[#002D62] disabled:bg-slate-300 text-white text-[15px] font-bold shadow-[0_2px_6px_rgba(0,71,153,0.22)] transition-all cursor-pointer disabled:cursor-not-allowed text-center"
              >
                {isUploadingAny ? 'Waiting for Uploads...' : 'Next: Details & Payment'}
              </button>
            </div>
          </div>
        )}

        {/* PHASE 2: STEP 5 — CUSTOMER DETAILS & EMAIL OTP AUTH */}
        {phase === 'customer' && (
          <div className="space-y-4">
            <div className="max-w-[420px] mx-auto">
              <OrderProgressStepper activeStep={activeStepperStep} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-5 min-w-0">
              {!isAuthenticated || !user ? (
                <div className="space-y-4">
                  <InlineOtpAuthCard />
                  <button
                    type="button"
                    onClick={() => setPhase('configure')}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D4380] hover:text-[#082B59] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Upload &amp; Print Configuration</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleProceedToReview}
                  className="glass-panel bg-white/95 rounded-2xl border border-[#DFE6F0] p-5 sm:p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#DFE6F0]">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-full bg-[#082B59] text-[#F4B942] text-xs font-bold flex items-center justify-center shrink-0">
                        6
                      </span>
                      <div>
                        <h2 className="font-serif text-lg font-bold text-[#082B59]">
                          Order Details &amp; Payment
                        </h2>
                        <p className="text-xs text-[#5B6E8C]">
                          Confirm contact information, collection preference &amp; workshop instructions
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#15803D]/10 text-[#15803D] border border-[#15803D]/25 text-xs font-semibold">
                      <User className="w-3.5 h-3.5" />
                      <span>Signed in: {user.email}</span>
                    </span>
                  </div>

                  {customerError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-[#DC2626]/5 border border-[#DC2626]/25 text-[#DC2626] text-xs flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{customerError}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="cust-name"
                        className="block text-xs font-semibold text-[#142B4D] mb-1.5"
                      >
                        Full Name <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        id="cust-name"
                        type="text"
                        required
                        value={resolvedCustomerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Rajesh Mohapatra"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DFE6F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0D4380] text-[#142B4D]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cust-phone"
                        className="block text-xs font-semibold text-[#142B4D] mb-1.5"
                      >
                        Phone / WhatsApp Number <span className="text-[#DC2626]">*</span>
                      </label>
                      <input
                        id="cust-phone"
                        type="tel"
                        required
                        value={resolvedCustomerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="+91 98480 12345"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DFE6F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0D4380] font-mono text-[#142B4D]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="cust-instructions"
                      className="block text-xs font-semibold text-[#142B4D] mb-1.5"
                    >
                      Order Instructions <span className="text-[#5B6E8C] font-normal">(Optional)</span>
                    </label>
                    <textarea
                      id="cust-instructions"
                      rows={3}
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="e.g. Print pages 1-5 in colour and rest B&W, use navy blue spiral cover, or specific pickup time..."
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DFE6F0] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0D4380] text-[#142B4D]"
                    />
                  </div>

                  {/* Collection & Payment Preference */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div className="p-3.5 rounded-xl bg-[#F5F7FB] border border-[#DFE6F0] space-y-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#082B59] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#0D4380]" />
                        Collection Method
                      </span>
                      <p className="text-xs font-semibold text-[#142B4D]">
                        Shop Counter Pickup
                      </p>
                      <p className="text-[11px] text-[#5B6E8C]">
                        Maa Tarini Stationery &amp; Book House, Kandlakoya Road, Medchal
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#F5F7FB] border border-[#DFE6F0] space-y-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#082B59] block">
                        Preferred Payment Mode
                      </span>
                      <div className="space-y-1.5 text-xs">
                        {(['COUNTER_CASH', 'UPI'] as PrintingPaymentMethod[]).map(
                          (method) => (
                            <label
                              key={method}
                              className="flex items-center gap-2 cursor-pointer text-[#142B4D]"
                            >
                              <input
                                type="radio"
                                name="print-payment-method"
                                checked={paymentMethod === method}
                                onChange={() => setPaymentMethod(method)}
                                className="text-[#082B59]"
                              />
                              <span className="font-medium">
                                {PAYMENT_METHOD_LABELS[method]}
                              </span>
                            </label>
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#DFE6F0]">
                    <button
                      type="button"
                      onClick={() => setPhase('configure')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DFE6F0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold text-[#142B4D] cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back to Config</span>
                    </button>

                    <button
                      type="submit"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#082B59] hover:bg-[#0D4380] text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
                    >
                      <span>Continue to Order Review</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Right: Compact Config Snapshot */}
            <aside className="lg:col-span-5 glass-panel bg-white/95 rounded-2xl border border-[#DFE6F0] p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#DFE6F0] pb-3">
                <h3 className="font-serif text-base font-bold text-[#082B59]">
                  Selected Files &amp; Estimate
                </h3>
                <button
                  type="button"
                  onClick={() => setPhase('configure')}
                  className="text-xs font-semibold text-[#0D4380] hover:underline cursor-pointer"
                >
                  Edit
                </button>
              </div>
              <ul className="space-y-1.5 text-xs">
                {completedDocs.map((doc) => (
                  <li
                    key={doc.id}
                    className="flex items-center justify-between gap-2 text-[#142B4D]"
                  >
                    <span className="truncate">{doc.originalName}</span>
                    <span className="font-mono text-[#5B6E8C] shrink-0">
                      {doc.pageCount} pg
                    </span>
                  </li>
                ))}
              </ul>
              <div className="pt-3 border-t border-[#DFE6F0] text-xs space-y-1 text-[#5B6E8C]">
                <p>
                  <strong className="text-[#142B4D]">{ORDER_TYPE_LABELS[orderType]}</strong> &bull;{' '}
                  {copies} {copies === 1 ? 'copy' : 'copies'} &bull; {COLOR_MODE_LABELS[colorMode]}
                </p>
                <p>
                  {PAPER_SIZE_LABELS[paperSize]} &bull; {SIDE_LABELS[printingSide]} &bull;{' '}
                  {BINDING_LABELS[binding]}
                </p>
              </div>
              <div className="pt-3 border-t border-[#DFE6F0] flex items-center justify-between">
                <span className="text-xs font-bold text-[#142B4D]">Estimated Total</span>
                <span className="text-xl font-mono font-bold text-[#082B59]">
                  ₹{priceBreakdown.estimatedTotal.toFixed(2)}
                </span>
              </div>
            </aside>
          </div>
          </div>
        )}

        {/* PHASE 3: STEP 6 — ORDER REVIEW & SUBMISSION */}
        {phase === 'review' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="max-w-[420px] mx-auto">
              <OrderProgressStepper activeStep={activeStepperStep} />
            </div>
            <div className="glass-panel bg-white/95 rounded-2xl border border-[#DFE6F0] p-5 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFE6F0] pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-[#082B59] text-[#F4B942] text-sm font-bold flex items-center justify-center shrink-0">
                    6
                  </span>
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#082B59]">
                      Review &amp; Submit Printing Order
                    </h2>
                    <p className="text-xs text-[#5B6E8C]">
                      Verify your documents, configuration, and contact details before submitting
                    </p>
                  </div>
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-[#DC2626]/5 border border-[#DC2626]/25 text-[#DC2626] text-xs flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Summary Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Configuration & Files */}
                <div className="rounded-2xl border border-[#DFE6F0] bg-[#F5F7FB]/70 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#082B59]">
                      Print Specifications &amp; Files
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPhase('configure')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D4380] hover:underline cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>

                  <dl className="grid grid-cols-2 gap-y-2 gap-x-3 text-xs">
                    <dt className="text-[#5B6E8C]">Order Type</dt>
                    <dd className="font-semibold text-[#142B4D] text-right">
                      {ORDER_TYPE_LABELS[orderType]}
                    </dd>
                    <dt className="text-[#5B6E8C]">Total Pages</dt>
                    <dd className="font-semibold text-[#142B4D] text-right">
                      {totalPages} {totalPages === 1 ? 'page' : 'pages'}
                    </dd>
                    <dt className="text-[#5B6E8C]">Copies</dt>
                    <dd className="font-semibold text-[#142B4D] text-right">{copies}</dd>
                    <dt className="text-[#5B6E8C]">Colour Mode</dt>
                    <dd className="font-semibold text-[#142B4D] text-right">
                      {COLOR_MODE_LABELS[colorMode]}
                    </dd>
                    <dt className="text-[#5B6E8C]">Paper Size</dt>
                    <dd className="font-semibold text-[#142B4D] text-right">
                      {PAPER_SIZE_LABELS[paperSize]}
                    </dd>
                    <dt className="text-[#5B6E8C]">Printing Sides</dt>
                    <dd className="font-semibold text-[#142B4D] text-right">
                      {SIDE_LABELS[printingSide]}
                    </dd>
                    <dt className="text-[#5B6E8C]">Binding</dt>
                    <dd className="font-semibold text-[#142B4D] text-right">
                      {BINDING_LABELS[binding]}
                    </dd>
                    <dt className="text-[#5B6E8C]">Additional Services</dt>
                    <dd className="font-semibold text-[#142B4D] text-right">
                      {[
                        lamination ? 'Lamination' : null,
                        stickFile ? 'Stick File / Folder' : null,
                        urgentPriority ? 'Urgent Priority' : null,
                      ]
                        .filter(Boolean)
                        .join(', ') || 'None'}
                    </dd>
                  </dl>

                  <div className="pt-2.5 border-t border-[#DFE6F0]">
                    <span className="text-[11px] font-bold text-[#5B6E8C] block mb-1.5">
                      Uploaded Documents ({completedDocs.length})
                    </span>
                    <ul className="space-y-1 text-xs">
                      {completedDocs.map((doc) => (
                        <li
                          key={doc.id}
                          className="flex items-center justify-between gap-2 text-[#142B4D] bg-white px-2.5 py-1.5 rounded-lg border border-[#DFE6F0]"
                        >
                          <span className="truncate font-medium">{doc.originalName}</span>
                          <span className="font-mono text-[11px] text-[#082B59] shrink-0">
                            {doc.pageCount} pg
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Customer Info & Price Summary */}
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#DFE6F0] bg-[#F5F7FB]/70 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#082B59]">
                        Customer &amp; Collection Details
                      </h3>
                      <button
                        type="button"
                        onClick={() => setPhase('customer')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D4380] hover:underline cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </div>

                    <div className="text-xs space-y-1.5 text-[#142B4D]">
                      <p>
                        <span className="text-[#5B6E8C]">Name:</span>{' '}
                        <strong>{resolvedCustomerName}</strong>
                      </p>
                      <p>
                        <span className="text-[#5B6E8C]">Email:</span>{' '}
                        <strong>{user?.email}</strong>
                      </p>
                      <p>
                        <span className="text-[#5B6E8C]">Phone:</span>{' '}
                        <strong className="font-mono">{resolvedCustomerPhone}</strong>
                      </p>
                      <p>
                        <span className="text-[#5B6E8C]">Collection:</span>{' '}
                        <strong>Shop Counter Pickup (Medchal)</strong>
                      </p>
                      <p>
                        <span className="text-[#5B6E8C]">Payment Mode:</span>{' '}
                        <strong>{PAYMENT_METHOD_LABELS[paymentMethod]}</strong>
                      </p>
                      {instructions.trim() && (
                        <p className="pt-1 text-[#5B6E8C]">
                          Instructions: <span className="text-[#142B4D]">{instructions}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Final Price Card */}
                  <div className="rounded-2xl border border-[#082B59]/20 bg-[#082B59]/[0.03] p-4 space-y-2 text-xs">
                    <div className="flex justify-between text-[#5B6E8C]">
                      <span>
                        Printing Charges (
                        {orderType === 'MICRO_XEROX'
                          ? `${priceBreakdown.outputSheets ?? priceBreakdown.totalPrintedPages} sheets`
                          : `${priceBreakdown.totalPrintedPages} pages`}
                        )
                      </span>
                      <span className="font-semibold text-[#142B4D]">
                        ₹{priceBreakdown.printingCharges.toFixed(2)}
                      </span>
                    </div>
                    {priceBreakdown.bulkDiscountApplied && (
                      <div className="flex justify-between text-[#15803D] font-semibold">
                        <span>Bulk Discount ({priceBreakdown.bulkDiscountPercent}%)</span>
                        <span>-₹{priceBreakdown.bulkDiscountAmount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#5B6E8C]">
                      <span>Additional Services</span>
                      <span className="font-semibold text-[#142B4D]">
                        ₹{priceBreakdown.additionalCharges.toFixed(2)}
                      </span>
                    </div>
                    <div className="pt-2.5 border-t border-[#DFE6F0] flex items-baseline justify-between">
                      <div>
                        <span className="text-sm font-bold text-[#082B59] block">
                          Estimated Order Total
                        </span>
                        <span className="text-[11px] text-[#5B6E8C]">
                          Final price confirmed by shop staff
                        </span>
                      </div>
                      <span className="text-2xl font-mono font-bold text-[#082B59]">
                        ₹{priceBreakdown.estimatedTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#DFE6F0] flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setPhase('customer')}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DFE6F0] bg-white hover:bg-[#F5F7FB] text-xs font-semibold text-[#142B4D] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Customer Details</span>
                </button>

                <button
                  type="button"
                  onClick={handleSubmitOrder}
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#082B59] hover:bg-[#0D4380] disabled:bg-slate-400 text-white text-sm font-bold shadow-md transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting Printing Order...</span>
                    </>
                  ) : (
                    <>
                      <ClipboardCheck className="w-4 h-4 text-[#F4B942]" />
                      <span>Submit Printing Order</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PHASE 4: ORDER CONFIRMATION */}
        {phase === 'confirmed' && createdOrder && (
          <div className="max-w-2xl mx-auto">
            <div className="max-w-[420px] mx-auto">
              <OrderProgressStepper activeStep={activeStepperStep} />
            </div>
            <div className="glass-panel bg-white/95 rounded-3xl border border-[#DFE6F0] p-6 sm:p-10 text-center space-y-6 shadow-sm">
              <div className="w-16 h-16 rounded-full bg-[#15803D]/10 text-[#15803D] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold mb-2">
                  Status: Pending Review
                </span>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#082B59]">
                  Printing Order Submitted!
                </h2>
                <p className="text-xs sm:text-sm text-[#5B6E8C] mt-1.5 max-w-md mx-auto">
                  Thank you, <strong className="text-[#142B4D]">{createdOrder.customerName}</strong>. Your documents are stored securely and queued for our Maa Tarini workshop team.
                </p>
              </div>

              {/* Order Reference Card */}
              <div className="bg-[#F5F7FB] border border-[#DFE6F0] rounded-2xl p-4 max-w-md mx-auto flex items-center justify-between gap-3">
                <div className="text-left">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#5B6E8C] block">
                    Order Reference Number
                  </span>
                  <span className="font-mono text-lg font-bold text-[#082B59]">
                    {createdOrder.orderNumber}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyOrderNumber}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#DFE6F0] hover:border-[#082B59] text-xs font-semibold text-[#082B59] cursor-pointer"
                >
                  {copiedRef ? (
                    <Check className="w-3.5 h-3.5 text-[#15803D]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedRef ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              {/* Next Steps */}
              <div className="bg-[#082B59]/[0.04] border border-[#DFE6F0] rounded-2xl p-4 sm:p-5 text-left space-y-2.5 text-xs">
                <h3 className="font-bold text-[#082B59] text-sm">
                  Next Steps for Processing &amp; Collection
                </h3>
                <ol className="list-decimal list-inside space-y-1.5 text-[#5B6E8C]">
                  <li>
                    Our staff reviews your uploaded files ({createdOrder.documents.length} file
                    {createdOrder.documents.length === 1 ? '' : 's'}, {createdOrder.totalPages}{' '}
                    pages) and confirms the final amount (Estimated:{' '}
                    <strong className="text-[#142B4D]">
                      ₹{createdOrder.estimatedTotal.toFixed(2)}
                    </strong>
                    ).
                  </li>
                  <li>
                    Once accepted, you can track live printing status and submit UPI payment (or pay at counter) from <strong>My Orders</strong>.
                  </li>
                  <li>
                    Collect your printed &amp; bound documents at{' '}
                    <strong className="text-[#142B4D]">
                      Maa Tarini Stationery &amp; Book House, Kandlakoya Road, Medchal
                    </strong>{' '}
                    once status updates to <strong>Ready for Collection</strong>.
                  </li>
                </ol>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/orders')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#082B59] hover:bg-[#0D4380] text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  <PackageCheck className="w-4 h-4 text-[#F4B942]" />
                  <span>Track in My Orders</span>
                </button>
                <button
                  type="button"
                  onClick={handleStartNewOrder}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#DFE6F0] bg-white hover:bg-[#F5F7FB] text-[#142B4D] text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-[#082B59]" />
                  <span>Start Another Print Order</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
