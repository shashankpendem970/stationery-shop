import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileText,
  IndianRupee,
  Loader2,
  Mail,
  PackageCheck,
  Phone,
  Printer,
  RefreshCw,
  Save,
  Search,
  SlidersHorizontal,
  X,
  XCircle,
} from 'lucide-react';
import type {
  PrintingOrder,
  PrintingOrderStatus,
  PrintingPaymentMethod,
  PrintingPricingConfig,
} from '../../types';
import { ApiError, printingApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/StateView';
import {
  BINDING_LABELS,
  COLOR_MODE_LABELS,
  DEFAULT_PRINTING_PRICING,
  ORDER_TYPE_LABELS,
  PAPER_SIZE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PRINTING_STATUS_META,
  SIDE_LABELS,
  formatFileSize,
} from '../../utils/printingPricing';

const ALL_STATUS_TABS: Array<{ key: 'all' | PrintingOrderStatus; label: string }> = [
  { key: 'all', label: 'All Orders' },
  { key: 'PENDING_REVIEW', label: 'Pending Review' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'PAYMENT_PENDING', label: 'Payment Pending' },
  { key: 'PAID', label: 'Paid' },
  { key: 'PRINTING_IN_PROGRESS', label: 'Printing' },
  { key: 'READY_FOR_COLLECTION', label: 'Ready' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

export const AdminPrintingOrdersPage: React.FC = () => {
  const { isAdmin } = useAuth();
  const { success, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState<'orders' | 'pricing'>('orders');

  // Orders Queue State
  const [orders, setOrders] = useState<PrintingOrder[]>([]);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({});
  const [isLoadingOrders, setIsLoadingOrders] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Order Detail Modal State
  const [selectedOrder, setSelectedOrder] = useState<PrintingOrder | null>(null);
  const [confirmedPriceInput, setConfirmedPriceInput] = useState<string>('');
  const [adminNotesInput, setAdminNotesInput] = useState<string>('');
  const [rejectionReasonInput, setRejectionReasonInput] = useState<string>('');
  const [showRejectBox, setShowRejectBox] = useState<boolean>(false);
  const [payMethodInput, setPayMethodInput] =
    useState<PrintingPaymentMethod>('UPI');
  const [payProviderInput, setPayProviderInput] = useState<string>('');
  const [payRefInput, setPayRefInput] = useState<string>('');
  const [paidAtInput, setPaidAtInput] = useState<string>('');
  const [showRejectPaymentBox, setShowRejectPaymentBox] = useState<boolean>(false);
  const [paymentRejectionReasonInput, setPaymentRejectionReasonInput] = useState<string>('');
  const [isUpdatingOrder, setIsUpdatingOrder] = useState<boolean>(false);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);

  // Pricing Configuration State
  const [pricingForm, setPricingForm] = useState<PrintingPricingConfig>(
    DEFAULT_PRINTING_PRICING
  );
  const [isLoadingPricing, setIsLoadingPricing] = useState<boolean>(false);
  const [isSavingPricing, setIsSavingPricing] = useState<boolean>(false);

  const loadOrders = useCallback(async () => {
    try {
      setIsLoadingOrders(true);
      const data = await printingApi.getAdminOrders({
        status: statusFilter,
        search: searchQuery.trim() || undefined,
        limit: 100,
      });
      setOrders(data.orders);
      setStatusCounts(data.statusCounts || {});
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to load printing orders.';
      toastError('Fetch Error', msg);
    } finally {
      setIsLoadingOrders(false);
    }
  }, [statusFilter, searchQuery, toastError]);

  const loadPricing = useCallback(async () => {
    try {
      setIsLoadingPricing(true);
      const cfg = await printingApi.getPricing();
      setPricingForm(cfg);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to load printing rates.';
      toastError('Fetch Error', msg);
    } finally {
      setIsLoadingPricing(false);
    }
  }, [toastError]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (activeTab === 'pricing') {
      void loadPricing();
    }
  }, [activeTab, loadPricing]);

  const openOrderDetail = (order: PrintingOrder) => {
    setSelectedOrder(order);
    setConfirmedPriceInput(
      order.confirmedTotal !== null && order.confirmedTotal !== undefined
        ? String(order.confirmedTotal)
        : String(order.estimatedTotal)
    );
    setAdminNotesInput(order.adminNotes || '');
    setRejectionReasonInput(order.rejectionReason || '');
    setShowRejectBox(false);
    setPayMethodInput(
      order.paymentMethod === 'UPI' || order.paymentMethod === 'QR_CODE'
        ? order.paymentMethod
        : 'UPI'
    );
    setPayProviderInput(order.paymentProvider || '');
    setPayRefInput(order.paymentReference || '');
    setPaidAtInput('');
    setShowRejectPaymentBox(false);
    setPaymentRejectionReasonInput(order.paymentRejectionReason || '');
  };

  const applyUpdatedOrder = (updated: PrintingOrder, message: string) => {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    setSelectedOrder(updated);
    setConfirmedPriceInput(
      updated.confirmedTotal !== null && updated.confirmedTotal !== undefined
        ? String(updated.confirmedTotal)
        : String(updated.estimatedTotal)
    );
    setShowRejectBox(false);
    success('Order Updated', message);
    void loadOrders();
  };

  const handleSaveConfirmedPrice = async () => {
    if (!selectedOrder || isUpdatingOrder) return;
    const numeric = parseFloat(confirmedPriceInput);
    if (Number.isNaN(numeric) || numeric < 0) {
      toastError('Invalid Price', 'Please enter a valid non-negative confirmed price.');
      return;
    }

    try {
      setIsUpdatingOrder(true);
      const updated = await printingApi.adminUpdateOrder(selectedOrder.id, {
        confirmedTotal: numeric,
        isPriceConfirmed: true,
        adminNotes: adminNotesInput.trim() || null,
      });
      applyUpdatedOrder(
        updated,
        `Confirmed price updated to ₹${updated.effectiveTotal.toFixed(2)}.`
      );
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to update price.';
      toastError('Update Failed', msg);
    } finally {
      setIsUpdatingOrder(false);
    }
  };

  const handleStatusChange = async (
    nextStatus: PrintingOrderStatus,
    extra?: { markPaid?: boolean }
  ) => {
    if (!selectedOrder || isUpdatingOrder) return;

    if (nextStatus === 'REJECTED') {
      if (rejectionReasonInput.trim().length < 5) {
        setShowRejectBox(true);
        toastError(
          'Rejection Reason Required',
          'Please enter a clear reason (at least 5 characters) before rejecting.'
        );
        return;
      }
    }

    try {
      setIsUpdatingOrder(true);
      const payload: Parameters<typeof printingApi.adminUpdateOrder>[1] = {
        status: nextStatus,
        adminNotes: adminNotesInput.trim() || null,
      };

      if (nextStatus === 'REJECTED') {
        payload.rejectionReason = rejectionReasonInput.trim();
      }

      if (selectedOrder.canAdjustPrice && confirmedPriceInput.trim()) {
        const parsed = parseFloat(confirmedPriceInput);
        if (!Number.isNaN(parsed) && parsed >= 0) {
          payload.confirmedTotal = parsed;
          payload.isPriceConfirmed = true;
        }
      }

      if (extra?.markPaid) {
        payload.paymentStatus = 'PAID';
        payload.paymentMethod = payMethodInput;
        payload.paymentProvider = payProviderInput || null;
        payload.paymentReference = payRefInput.trim() || null;
        if (paidAtInput) {
          payload.paidAt = new Date(paidAtInput).toISOString();
        }
      }

      const updated = await printingApi.adminUpdateOrder(selectedOrder.id, payload);
      applyUpdatedOrder(
        updated,
        `${updated.orderNumber} updated to ${PRINTING_STATUS_META[updated.status].label}.`
      );
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to update order status.';
      toastError('Status Update Failed', msg);
    } finally {
      setIsUpdatingOrder(false);
    }
  };

  const handleConfirmPaymentOnly = async () => {
    if (!selectedOrder || isUpdatingOrder) return;
    try {
      setIsUpdatingOrder(true);
      const updated = await printingApi.adminUpdateOrder(selectedOrder.id, {
        paymentStatus: 'PAID',
        paymentMethod: payMethodInput,
        paymentProvider: payProviderInput || null,
        paymentReference: payRefInput.trim() || null,
        paidAt: paidAtInput ? new Date(paidAtInput).toISOString() : undefined,
        adminNotes: adminNotesInput.trim() || null,
      });
      applyUpdatedOrder(
        updated,
        `Payment confirmed for ${updated.orderNumber} (${PAYMENT_METHOD_LABELS[payMethodInput]}).`
      );
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to confirm payment.';
      toastError('Payment Update Failed', msg);
    } finally {
      setIsUpdatingOrder(false);
    }
  };

  const handleRejectPayment = async () => {
    if (!selectedOrder || isUpdatingOrder) return;
    if (!showRejectPaymentBox) {
      setShowRejectPaymentBox(true);
      return;
    }
    if (paymentRejectionReasonInput.trim().length < 5) {
      toastError(
        'Rejection Reason Required',
        'Please enter a clear payment rejection reason (at least 5 characters).'
      );
      return;
    }
    try {
      setIsUpdatingOrder(true);
      const updated = await printingApi.adminUpdateOrder(selectedOrder.id, {
        paymentStatus: 'FAILED',
        paymentRejectionReason: paymentRejectionReasonInput.trim(),
        paymentMethod: payMethodInput,
        paymentProvider: payProviderInput || selectedOrder.paymentProvider || null,
        paymentReference: payRefInput.trim() || selectedOrder.paymentReference || null,
        adminNotes: adminNotesInput.trim() || null,
      });
      setShowRejectPaymentBox(false);
      applyUpdatedOrder(
        updated,
        `Payment rejected for ${updated.orderNumber}. Transaction reference retained.`
      );
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to reject payment.';
      toastError('Payment Rejection Failed', msg);
    } finally {
      setIsUpdatingOrder(false);
    }
  };

  const handleDownloadDocument = async (docId: string, originalName: string) => {
    try {
      setDownloadingDocId(docId);
      await printingApi.downloadDocument(docId, originalName);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to download file.';
      toastError('Download Error', msg);
    } finally {
      setDownloadingDocId(null);
    }
  };

  const handleSavePricingConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || isSavingPricing) return;

    try {
      setIsSavingPricing(true);
      const updated = await printingApi.updatePricing({
        bwPerPageA4: Number(pricingForm.bwPerPageA4),
        colourPerPageA4: Number(pricingForm.colourPerPageA4),
        mixedPerPageA4: Number(pricingForm.mixedPerPageA4),
        a3BwPerPage: Number(pricingForm.a3BwPerPage),
        a3ColourPerPage: Number(pricingForm.a3ColourPerPage),
        a3MixedPerPage: Number(pricingForm.a3MixedPerPage),
        letterBwPerPage: Number(pricingForm.letterBwPerPage),
        letterColourPerPage: Number(pricingForm.letterColourPerPage),
        letterMixedPerPage: Number(pricingForm.letterMixedPerPage),
        miniXeroxPhotoPerUnit: Number(pricingForm.miniXeroxPhotoPerUnit),
        doubleSidedDiscountPercent: Number(pricingForm.doubleSidedDiscountPercent),
        spiralBindingCharge: Number(pricingForm.spiralBindingCharge),
        thermalBindingCharge: Number(pricingForm.thermalBindingCharge),
        laminationCharge: Number(pricingForm.laminationCharge),
        stickFileCharge: Number(pricingForm.stickFileCharge),
        urgentPriorityCharge: Number(pricingForm.urgentPriorityCharge),
        bulkDiscountThresholdPages: Number(pricingForm.bulkDiscountThresholdPages),
        bulkDiscountPercent: Number(pricingForm.bulkDiscountPercent),
        maxFileSizeMb: Number(pricingForm.maxFileSizeMb),
        maxFilesPerOrder: Number(pricingForm.maxFilesPerOrder),
      });
      setPricingForm(updated);
      success('Rates Updated', 'Digital printing price configuration saved to PostgreSQL.');
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to update pricing rates.';
      toastError('Save Error', msg);
    } finally {
      setIsSavingPricing(false);
    }
  };

  const kpiSummary = useMemo(() => {
    const pending = statusCounts.PENDING_REVIEW || 0;
    const active =
      (statusCounts.ACCEPTED || 0) +
      (statusCounts.PAYMENT_PENDING || 0) +
      (statusCounts.PAID || 0) +
      (statusCounts.PRINTING_IN_PROGRESS || 0);
    const ready = statusCounts.READY_FOR_COLLECTION || 0;
    const completed = statusCounts.COMPLETED || 0;
    return { pending, active, ready, completed };
  }, [statusCounts]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="min-w-0">
          <div className="flex items-center">
            <span className="inline-flex items-center text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-[#082B59] text-[#F4B942]">
              Digital Print Queue
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-2">
            Printing Orders Management
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Review customer documents, verify pricing, track print production, confirm payments, and complete counter pickups.
          </p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
          <nav
            aria-label="Printing orders navigation"
            className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 sm:flex-initial min-w-0"
          >
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              aria-current={activeTab === 'orders' ? 'page' : undefined}
              className={`flex-1 sm:flex-initial h-10 inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'orders'
                  ? 'bg-[#082B59] text-white border-[#082B59] shadow-xs'
                  : 'bg-slate-50 text-[#082B59] border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Printer
                className={`w-4 h-4 shrink-0 ${
                  activeTab === 'orders' ? 'text-white' : 'text-[#082B59]'
                }`}
              />
              <span>Printing Orders</span>
              {kpiSummary.pending > 0 && (
                <span
                  className={`text-[11px] leading-none px-1.5 py-0.5 rounded-full font-bold ${
                    activeTab === 'orders'
                      ? 'bg-[#F4B942] text-[#082B59]'
                      : 'bg-[#082B59] text-white'
                  }`}
                >
                  {kpiSummary.pending}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('pricing')}
              aria-current={activeTab === 'pricing' ? 'page' : undefined}
              className={`flex-1 sm:flex-initial h-10 inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'pricing'
                  ? 'bg-[#082B59] text-white border-[#082B59] shadow-xs'
                  : 'bg-slate-50 text-[#082B59] border-slate-200 hover:bg-slate-100'
              }`}
            >
              <SlidersHorizontal
                className={`w-4 h-4 shrink-0 ${
                  activeTab === 'pricing' ? 'text-white' : 'text-[#082B59]'
                }`}
              />
              <span>Rate Configuration</span>
            </button>
          </nav>

          <button
            type="button"
            onClick={() => (activeTab === 'orders' ? void loadOrders() : void loadPricing())}
            className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-[#082B59] hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
            title="Refresh"
            aria-label="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* TAB 1: ORDERS QUEUE */}
      {activeTab === 'orders' && (
        <div className="space-y-5">
          {/* KPI Summary Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Pending Review
              </span>
              <p className="text-2xl font-bold text-slate-900 mt-1">{kpiSummary.pending}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700 flex items-center gap-1.5">
                <Printer className="w-3.5 h-3.5" /> Active / Printing
              </span>
              <p className="text-2xl font-bold text-slate-900 mt-1">{kpiSummary.active}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-700 flex items-center gap-1.5">
                <PackageCheck className="w-3.5 h-3.5" /> Ready for Pickup
              </span>
              <p className="text-2xl font-bold text-slate-900 mt-1">{kpiSummary.ready}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Completed
              </span>
              <p className="text-2xl font-bold text-slate-900 mt-1">{kpiSummary.completed}</p>
            </div>
          </div>

          {/* Filters & Search */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex flex-col gap-3">
              <div className="relative w-full md:max-w-sm">
                <input
                  type="text"
                  placeholder="Search PRT-#, customer, phone, or filename..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#082B59]"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
              </div>

              <div className="flex items-center flex-wrap gap-1.5 text-xs">
                {ALL_STATUS_TABS.map((tab) => {
                  const count =
                    tab.key === 'all' ? undefined : statusCounts[tab.key] || 0;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setStatusFilter(tab.key)}
                      className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-colors font-medium cursor-pointer ${
                        statusFilter === tab.key
                          ? 'bg-[#082B59] text-white font-semibold'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                      {count !== undefined && count > 0 ? ` (${count})` : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Orders Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            {isLoadingOrders ? (
              <div className="p-12 text-center text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#082B59] mb-2" />
                <p className="text-xs">Loading printing orders...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title="No Printing Orders Found"
                  description="No customer printing jobs match your current status or search filter."
                  actionText="Reset Filters"
                  onAction={() => {
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                      <th className="py-3 px-3">Order Ref</th>
                      <th className="py-3 px-3">Customer</th>
                      <th className="py-3 px-3">Print Specs &amp; Files</th>
                      <th className="py-3 px-3">Amount</th>
                      <th className="py-3 px-3">Payment</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {orders.map((ord) => {
                      const statusMeta = PRINTING_STATUS_META[ord.status];
                      return (
                        <tr key={ord.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="font-mono font-bold text-[#082B59] block">
                              {ord.orderNumber}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(ord.createdAt).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {ord.urgentPriority && (
                              <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                                URGENT
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-3">
                            <p className="font-semibold text-slate-900">{ord.customerName}</p>
                            <p className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                              {ord.customerPhone}
                            </p>
                            <p className="text-[10px] text-slate-400 truncate max-w-[140px]">
                              {ord.customerEmail}
                            </p>
                          </td>

                          <td className="py-3 px-3">
                            <p className="font-semibold text-slate-800 flex items-center gap-1.5 flex-wrap">
                              <span
                                className={
                                  ord.orderType === 'MICRO_XEROX'
                                    ? 'px-1.5 py-0.5 rounded bg-purple-100 text-purple-800 text-[10px] font-bold'
                                    : ''
                                }
                              >
                                {ORDER_TYPE_LABELS[ord.orderType]}
                              </span>
                              <span>
                                &bull; {ord.totalPages} pg &times; {ord.copies}
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {COLOR_MODE_LABELS[ord.colorMode]} &bull;{' '}
                              {PAPER_SIZE_LABELS[ord.paperSize]} &bull;{' '}
                              {ord.orderType === 'MICRO_XEROX'
                                ? `${ord.reductionPercent ?? 75}% scale`
                                : BINDING_LABELS[ord.binding]}
                            </p>
                            <p className="text-[10px] text-[#0D4380] font-medium mt-0.5 truncate max-w-[190px]">
                              {ord.documents.length} file(s):{' '}
                              {ord.documents.map((d) => d.originalName).join(', ')}
                            </p>
                          </td>

                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="font-mono font-bold text-slate-900 text-sm block">
                              ₹{ord.effectiveTotal.toFixed(2)}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {ord.isPriceConfirmed ? 'Confirmed' : 'Estimated'}
                            </span>
                          </td>

                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                ord.paymentStatus === 'PAID'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {PAYMENT_STATUS_LABELS[ord.paymentStatus]}
                            </span>
                            <span className="block text-[10px] text-slate-400 mt-0.5">
                              {PAYMENT_METHOD_LABELS[ord.paymentMethod]}
                            </span>
                            {ord.paymentReference && (
                              <span className="block text-[10px] font-mono text-slate-500 mt-0.5 truncate max-w-[140px]">
                                UTR: {ord.paymentReference}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-3 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                          </td>

                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => openOrderDetail(ord)}
                              className="px-2.5 py-1.5 text-xs"
                            >
                              Manage Order
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PRICING CONFIGURATION */}
      {activeTab === 'pricing' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                Printing &amp; Finishing Rate Configuration
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Changes saved here apply immediately to the online customer calculator and server-side price validation.
              </p>
            </div>
            {!isAdmin && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                <AlertCircle className="w-3.5 h-3.5" /> Read-only (Admin role required to edit rates)
              </span>
            )}
          </div>

          {isLoadingPricing ? (
            <div className="py-12 text-center text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#082B59] mb-2" />
              <p className="text-xs">Loading printing pricing settings...</p>
            </div>
          ) : (
            <form onSubmit={handleSavePricingConfig} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                {(
                  [
                    { key: 'bwPerPageA4', label: 'B&W A4 (₹ / page)' },
                    { key: 'colourPerPageA4', label: 'Colour A4 (₹ / page)' },
                    { key: 'mixedPerPageA4', label: 'Mixed A4 (₹ / page)' },
                    { key: 'a3BwPerPage', label: 'B&W A3 (₹ / page)' },
                    { key: 'a3ColourPerPage', label: 'Colour A3 (₹ / page)' },
                    { key: 'a3MixedPerPage', label: 'Mixed A3 (₹ / page)' },
                    { key: 'letterBwPerPage', label: 'B&W Letter (₹ / page)' },
                    { key: 'letterColourPerPage', label: 'Colour Letter (₹ / page)' },
                    { key: 'letterMixedPerPage', label: 'Mixed Letter (₹ / page)' },
                    { key: 'miniXeroxPhotoPerUnit', label: 'Mini Xerox / Photo (₹ / unit)' },
                    { key: 'microXeroxBwA4', label: 'Micro Xerox B&W A4 (₹ / sheet)' },
                    { key: 'microXeroxColourA4', label: 'Micro Xerox Colour A4 (₹ / sheet)' },
                    { key: 'microXeroxBwA3', label: 'Micro Xerox B&W A3 (₹ / sheet)' },
                    { key: 'microXeroxColourA3', label: 'Micro Xerox Colour A3 (₹ / sheet)' },
                    { key: 'doubleSidedDiscountPercent', label: 'Double-Sided Savings (%)' },
                    { key: 'spiralBindingCharge', label: 'Spiral Binding (₹ / copy)' },
                    { key: 'thermalBindingCharge', label: 'Thermal Binding (₹ / copy)' },
                    { key: 'laminationCharge', label: 'Lamination (₹ / copy)' },
                    { key: 'stickFileCharge', label: 'Stick File / Folder (₹ / copy)' },
                    { key: 'urgentPriorityCharge', label: 'Urgent Priority Fee (₹ flat)' },
                    { key: 'bulkDiscountThresholdPages', label: 'Bulk Discount Min Pages' },
                    { key: 'bulkDiscountPercent', label: 'Bulk Discount (%)' },
                    { key: 'maxFileSizeMb', label: 'Max Upload File Size (MB)' },
                    { key: 'maxFilesPerOrder', label: 'Max Files Per Order' },
                  ] as Array<{ key: keyof PrintingPricingConfig; label: string }>
                ).map((field) => (
                  <div key={field.key}>
                    <label className="block font-semibold text-slate-700 mb-1">
                      {field.label}
                    </label>
                    <input
                      type="number"
                      step={
                        field.key === 'bulkDiscountThresholdPages' ||
                        field.key === 'maxFileSizeMb' ||
                        field.key === 'maxFilesPerOrder'
                          ? '1'
                          : '0.5'
                      }
                      min="0"
                      disabled={!isAdmin}
                      value={pricingForm[field.key] as number}
                      onChange={(e) =>
                        setPricingForm((prev) => ({
                          ...prev,
                          [field.key]: parseFloat(e.target.value) || 0,
                        }))
                      }
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#082B59] disabled:bg-slate-100"
                    />
                  </div>
                ))}
              </div>

              {isAdmin && (
                <div className="pt-4 border-t border-slate-200 flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={isSavingPricing}
                    leftIcon={
                      isSavingPricing ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4" />
                      )
                    }
                  >
                    {isSavingPricing ? 'Saving Rates...' : 'Save Pricing Configuration'}
                  </Button>
                </div>
              )}
            </form>
          )}
        </div>
      )}

      {/* ORDER DETAIL & WORKFLOW MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#082B59]">
                    {selectedOrder.orderNumber}
                  </span>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      PRINTING_STATUS_META[selectedOrder.status].badgeClass
                    }`}
                  >
                    {PRINTING_STATUS_META[selectedOrder.status].label}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Submitted {new Date(selectedOrder.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
                aria-label="Close order details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              {/* Customer & Print Specs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold uppercase tracking-wider text-slate-500 text-[10px] block">
                      Customer Details
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        (selectedOrder.customerAccountType || 'Registered') === 'Registered'
                          ? 'bg-indigo-100 text-indigo-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {selectedOrder.customerAccountType || 'Registered'}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">
                    {selectedOrder.customerFullName || selectedOrder.customerName}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Customer ID:{' '}
                    <span className="font-mono font-semibold text-slate-800">
                      {selectedOrder.customerUniqueId ||
                        selectedOrder.customerId ||
                        selectedOrder.userId ||
                        'Guest'}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5 text-slate-600 font-mono">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    {selectedOrder.customerRegisteredPhone || selectedOrder.customerPhone}
                  </p>
                  <p className="flex items-center gap-1.5 text-slate-600">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    {selectedOrder.customerRegisteredEmail || selectedOrder.customerEmail}
                  </p>
                  <p className="flex items-center gap-1.5 text-slate-600">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    Order Date &amp; Time:{' '}
                    <span className="font-medium text-slate-800">
                      {new Date(selectedOrder.createdAt).toLocaleString('en-IN')}
                    </span>
                  </p>
                  {selectedOrder.instructions && (
                    <div className="pt-2 mt-2 border-t border-slate-200">
                      <span className="font-semibold text-slate-600 block">
                        Customer Instructions:
                      </span>
                      <p className="text-slate-800 mt-0.5 bg-white p-2 rounded border border-slate-200">
                        {selectedOrder.instructions}
                      </p>
                    </div>
                  )}
                  {(selectedOrder.customerUniqueId ||
                    selectedOrder.customerId ||
                    selectedOrder.userId ||
                    selectedOrder.customerEmail) && (
                    <div className="pt-2 mt-2 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() => {
                          const target =
                            selectedOrder.customerUniqueId ||
                            selectedOrder.customerId ||
                            selectedOrder.userId ||
                            selectedOrder.customerEmail;
                          setStatusFilter('all');
                          setSearchQuery(target);
                          setSelectedOrder(null);
                        }}
                        className="text-[11px] font-semibold text-[#082B59] hover:underline"
                      >
                        View Customer&apos;s Order History &rarr;
                      </button>
                    </div>
                  )}
                </div>

                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold uppercase tracking-wider text-slate-500 text-[10px] block">
                      Printing Specifications
                    </span>
                    <span className="font-mono text-[10px] font-bold text-[#082B59]">
                      {selectedOrder.orderNumber}
                    </span>
                  </div>
                  <p className="font-bold text-slate-900">
                    {ORDER_TYPE_LABELS[selectedOrder.orderType]}
                  </p>
                  <p className="text-slate-700">
                    Pages: <strong>{selectedOrder.totalPages}</strong> &bull; Copies:{' '}
                    <strong>{selectedOrder.copies}</strong> ({selectedOrder.totalPages * selectedOrder.copies} printed)
                  </p>
                  <p className="text-slate-700">
                    Colour Mode: <strong>{COLOR_MODE_LABELS[selectedOrder.colorMode]}</strong>
                  </p>
                  <p className="text-slate-700">
                    Paper Size: <strong>{PAPER_SIZE_LABELS[selectedOrder.paperSize]}</strong>
                  </p>
                  <p className="text-slate-700">
                    Printing Sides: <strong>{SIDE_LABELS[selectedOrder.printingSide]}</strong>
                  </p>
                  {selectedOrder.orderType === 'MICRO_XEROX' && (
                    <>
                      <p className="text-slate-700">
                        Reduction Percentage: <strong>{selectedOrder.reductionPercent ?? 75}%</strong>
                      </p>
                      <p className="text-slate-700">
                        Page Range: <strong>{selectedOrder.pageRange || 'All pages'}</strong>
                      </p>
                    </>
                  )}
                  <p className="text-slate-700">
                    Binding: <strong>{BINDING_LABELS[selectedOrder.binding]}</strong>
                  </p>
                  <p className="text-slate-700">
                    Add-ons:{' '}
                    <strong>
                      {[
                        selectedOrder.lamination ? 'Lamination' : null,
                        selectedOrder.stickFile ? 'Stick File' : null,
                        selectedOrder.urgentPriority ? 'Urgent Priority' : null,
                      ]
                        .filter(Boolean)
                        .join(', ') || 'None'}
                    </strong>
                  </p>
                </div>
              </div>

              {/* Uploaded Documents (Authenticated Private Download) */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
                    Uploaded Documents ({selectedOrder.documents.length})
                  </h3>
                  <span className="text-[11px] text-emerald-700 font-semibold">
                    Private Authenticated Access
                  </span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {selectedOrder.documents.map((doc) => (
                    <li
                      key={doc.id}
                      className="py-2 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-4 h-4 text-[#082B59] shrink-0" />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {doc.originalName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {doc.pageCount} page(s) ({doc.pageCountSource}) &bull;{' '}
                            {formatFileSize(doc.sizeBytes)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDownloadDocument(doc.id, doc.originalName)
                        }
                        disabled={downloadingDocId === doc.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#082B59] hover:bg-[#0D4380] text-white font-semibold shrink-0 cursor-pointer"
                      >
                        {downloadingDocId === doc.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>Open / Download</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Pricing Review & Payment Confirmation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <IndianRupee className="w-3.5 h-3.5 text-[#082B59]" />
                    Pricing Verification
                  </h3>
                  <div className="space-y-1 text-slate-600">
                    <div className="flex justify-between">
                      <span>Printing Charges</span>
                      <span className="font-mono font-semibold text-slate-900">
                        ₹{selectedOrder.printingCharges.toFixed(2)}
                      </span>
                    </div>
                    {selectedOrder.bulkDiscountAmount > 0 && (
                      <div className="flex justify-between text-emerald-700 font-semibold">
                        <span>Bulk Discount</span>
                        <span className="font-mono">
                          -₹{selectedOrder.bulkDiscountAmount.toFixed(2)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Additional Charges</span>
                      <span className="font-mono font-semibold text-slate-900">
                        ₹{selectedOrder.additionalCharges.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-1.5 border-t border-slate-200 font-bold text-slate-900">
                      <span>System Estimate</span>
                      <span className="font-mono">
                        ₹{selectedOrder.estimatedTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 space-y-1.5">
                    <label className="block font-semibold text-slate-700">
                      Confirmed Final Price (₹)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        disabled={!selectedOrder.canAdjustPrice || isUpdatingOrder}
                        value={confirmedPriceInput}
                        onChange={(e) => setConfirmedPriceInput(e.target.value)}
                        className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg font-mono font-bold text-slate-900 disabled:bg-slate-100"
                      />
                      {selectedOrder.canAdjustPrice && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isUpdatingOrder}
                          onClick={() => void handleSaveConfirmedPrice()}
                        >
                          Confirm Price
                        </Button>
                      )}
                    </div>
                    {!selectedOrder.canAdjustPrice && (
                      <p className="text-[10px] text-slate-400">
                        Price locked after payment or order closure.
                      </p>
                    )}
                  </div>
                </div>

                {/* Payment Management */}
                <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                      <CreditCard className="w-3.5 h-3.5 text-[#082B59]" />
                      Payment &amp; Collection Status
                    </h3>
                    <span className="font-mono text-[10px] font-bold text-[#082B59]">
                      {selectedOrder.orderNumber}
                    </span>
                  </div>

                  <div className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
                    <span className="font-semibold text-slate-700">Current Payment</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        selectedOrder.paymentStatus === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800'
                          : selectedOrder.paymentStatus === 'FAILED'
                            ? 'bg-rose-100 text-rose-800'
                            : selectedOrder.paymentStatus === 'PENDING_VERIFICATION'
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {PAYMENT_STATUS_LABELS[selectedOrder.paymentStatus]}
                    </span>
                  </div>

                  {selectedOrder.paymentStatus !== 'PAID' &&
                    (selectedOrder.paymentReference ||
                      selectedOrder.paymentProvider ||
                      selectedOrder.paymentMethod) && (
                      <div className="text-[11px] text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-0.5">
                        <p>
                          Method: <strong>{PAYMENT_METHOD_LABELS[selectedOrder.paymentMethod]}</strong>
                          {selectedOrder.paymentProvider && (
                            <> &bull; Provider: <strong>{selectedOrder.paymentProvider}</strong></>
                          )}
                        </p>
                        {selectedOrder.paymentReference && (
                          <p>
                            Submitted UPI Transaction ID / UTR:{' '}
                            <strong className="font-mono">{selectedOrder.paymentReference}</strong>
                          </p>
                        )}
                      </div>
                    )}

                  {selectedOrder.paymentStatus === 'FAILED' &&
                    selectedOrder.paymentRejectionReason && (
                      <div className="text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-2.5 space-y-0.5">
                        <p>
                          <strong>Rejection Reason:</strong> {selectedOrder.paymentRejectionReason}
                        </p>
                        {(selectedOrder.paymentVerifiedByName || selectedOrder.paymentRejectedAt) && (
                          <p className="text-[10px] text-rose-700">
                            Rejected
                            {selectedOrder.paymentVerifiedByName &&
                              ` by ${selectedOrder.paymentVerifiedByName}`}
                            {selectedOrder.paymentRejectedAt &&
                              ` on ${new Date(selectedOrder.paymentRejectedAt).toLocaleString('en-IN')}`}
                          </p>
                        )}
                      </div>
                    )}

                  {isAdmin &&
                    selectedOrder.paymentStatus !== 'PAID' &&
                    selectedOrder.status !== 'REJECTED' &&
                    selectedOrder.status !== 'CANCELLED' && (
                      <div className="space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            aria-label="Payment Method"
                            value={payMethodInput}
                            onChange={(e) =>
                              setPayMethodInput(e.target.value as PrintingPaymentMethod)
                            }
                            className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-800"
                          >
                            <option value="UPI">UPI</option>
                            <option value="QR_CODE">QR Code</option>
                          </select>
                          <select
                            aria-label="Payment Provider"
                            value={payProviderInput}
                            onChange={(e) => setPayProviderInput(e.target.value)}
                            className="px-2.5 py-1.5 border border-slate-300 rounded-lg bg-white text-slate-800"
                          >
                            <option value="">Provider (optional)</option>
                            <option value="Google Pay">Google Pay</option>
                            <option value="PhonePe">PhonePe</option>
                            <option value="BHIM">BHIM</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="UPI Transaction ID / UTR"
                            value={payRefInput}
                            onChange={(e) => setPayRefInput(e.target.value)}
                            className="px-2.5 py-1.5 border border-slate-300 rounded-lg font-mono text-slate-800"
                          />
                          <input
                            type="datetime-local"
                            aria-label="Payment Date and Time"
                            value={paidAtInput}
                            onChange={(e) => setPaidAtInput(e.target.value)}
                            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-slate-800"
                          />
                        </div>

                        {showRejectPaymentBox && (
                          <input
                            type="text"
                            placeholder="Enter payment rejection reason (min 5 chars)..."
                            value={paymentRejectionReasonInput}
                            onChange={(e) => setPaymentRejectionReasonInput(e.target.value)}
                            className="w-full px-2.5 py-1.5 border border-rose-300 rounded-lg bg-rose-50/40 text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                          />
                        )}

                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            className="flex-1"
                            disabled={isUpdatingOrder}
                            onClick={() => void handleConfirmPaymentOnly()}
                          >
                            Confirm Payment Received
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isUpdatingOrder}
                            onClick={() => void handleRejectPayment()}
                            className="text-rose-700 border-rose-300 hover:bg-rose-50"
                          >
                            {showRejectPaymentBox ? 'Submit Rejection' : 'Reject Payment'}
                          </Button>
                        </div>
                      </div>
                    )}

                  {selectedOrder.paymentStatus === 'PAID' && (
                    <div className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 space-y-0.5">
                      <p>
                        Paid via <strong>{PAYMENT_METHOD_LABELS[selectedOrder.paymentMethod]}</strong>
                        {selectedOrder.paymentProvider && (
                          <> &bull; Provider: <strong>{selectedOrder.paymentProvider}</strong></>
                        )}
                      </p>
                      {selectedOrder.paymentReference && (
                        <p>
                          UPI Transaction ID / UTR:{' '}
                          <strong className="font-mono">{selectedOrder.paymentReference}</strong>
                        </p>
                      )}
                      {selectedOrder.paidAt && (
                        <p>
                          Payment Date &amp; Time:{' '}
                          <strong>{new Date(selectedOrder.paidAt).toLocaleString('en-IN')}</strong>
                        </p>
                      )}
                      {selectedOrder.paymentVerifiedByName && (
                        <p>
                          Verified by: <strong>{selectedOrder.paymentVerifiedByName}</strong>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Staff Notes & Workflow Action Buttons */}
              <div className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Internal Workshop / Staff Notes
                  </label>
                  <textarea
                    rows={2}
                    value={adminNotesInput}
                    onChange={(e) => setAdminNotesInput(e.target.value)}
                    placeholder="Add production notes, rack number, or payment remarks..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#082B59]"
                  />
                </div>

                {(showRejectBox || selectedOrder.status === 'PENDING_REVIEW') && (
                  <div className="space-y-1.5">
                    <label className="block font-semibold text-slate-700">
                      Rejection Reason (required if rejecting)
                    </label>
                    <input
                      type="text"
                      value={rejectionReasonInput}
                      onChange={(e) => setRejectionReasonInput(e.target.value)}
                      placeholder="e.g. Document is unreadable or password-protected"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                    />
                  </div>
                )}

                {selectedOrder.allowedNextStatuses.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <span className="font-bold text-slate-700 block">
                      Workflow Actions:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {selectedOrder.allowedNextStatuses.includes('ACCEPTED') && (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={isUpdatingOrder}
                          onClick={() => void handleStatusChange('ACCEPTED')}
                        >
                          Accept Order
                        </Button>
                      )}
                      {selectedOrder.allowedNextStatuses.includes('PAYMENT_PENDING') && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isUpdatingOrder}
                          onClick={() => void handleStatusChange('PAYMENT_PENDING')}
                        >
                          Request Payment
                        </Button>
                      )}
                      {selectedOrder.allowedNextStatuses.includes('PRINTING_IN_PROGRESS') && (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={isUpdatingOrder}
                          leftIcon={<Printer className="w-3.5 h-3.5" />}
                          onClick={() => void handleStatusChange('PRINTING_IN_PROGRESS')}
                        >
                          Start Printing
                        </Button>
                      )}
                      {selectedOrder.allowedNextStatuses.includes('READY_FOR_COLLECTION') && (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={isUpdatingOrder}
                          leftIcon={<PackageCheck className="w-3.5 h-3.5" />}
                          onClick={() => void handleStatusChange('READY_FOR_COLLECTION')}
                        >
                          Mark Ready for Collection
                        </Button>
                      )}
                      {selectedOrder.allowedNextStatuses.includes('COMPLETED') && (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={isUpdatingOrder}
                          leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                          onClick={() =>
                            void handleStatusChange('COMPLETED', {
                              markPaid: selectedOrder.paymentStatus !== 'PAID',
                            })
                          }
                        >
                          {selectedOrder.paymentStatus === 'PAID'
                            ? 'Mark Collected & Completed'
                            : 'Confirm UPI/QR Payment & Complete'}
                        </Button>
                      )}
                      {selectedOrder.allowedNextStatuses.includes('REJECTED') && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isUpdatingOrder}
                          leftIcon={<XCircle className="w-3.5 h-3.5 text-rose-600" />}
                          onClick={() => void handleStatusChange('REJECTED')}
                        >
                          Reject Order
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Status Audit History */}
              {selectedOrder.statusHistory.length > 0 && (
                <div className="rounded-xl border border-slate-200 p-4 space-y-2">
                  <h3 className="font-bold text-slate-900 uppercase tracking-wider text-[11px]">
                    Status History
                  </h3>
                  <ul className="space-y-1.5 text-[11px] text-slate-600">
                    {selectedOrder.statusHistory.map((h) => (
                      <li
                        key={h.id}
                        className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-2.5 py-1.5 rounded-lg"
                      >
                        <span>
                          <strong className="text-[#082B59]">
                            {PRINTING_STATUS_META[h.toStatus]?.label || h.toStatus}
                          </strong>
                          {h.note ? ` — ${h.note}` : ''}
                          {h.changedByName ? ` (${h.changedByName})` : ''}
                        </span>
                        <span className="text-slate-400 font-mono">
                          {new Date(h.createdAt).toLocaleString('en-IN')}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
