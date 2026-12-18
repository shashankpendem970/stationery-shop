import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Loader2,
  MapPin,
  PackageCheck,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import type { PrintingOrder, PrintingOrderStatus } from '../../types';
import { ApiError, printingApi, ordersApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { EmptyState } from '../../components/common/StateView';
import { InlineOtpAuthCard } from '../../components/store/InlineOtpAuthCard';
import {
  BINDING_LABELS,
  COLOR_MODE_LABELS,
  ORDER_TYPE_LABELS,
  PAPER_SIZE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  PRINTING_STATUS_META,
  SIDE_LABELS,
  formatFileSize,
} from '../../utils/printingPricing';

export interface StoredCustomerOrder {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  total: number;
  paymentMethod: string;
  status: string;
  items: {
    name: string;
    quantity: number;
    price: number;
  }[];
}

export const CUSTOMER_ORDERS_STORAGE_KEY = 'lekhani_customer_orders';

function loadSavedOrders(): StoredCustomerOrder[] {
  try {
    const raw = localStorage.getItem(CUSTOMER_ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const PROGRESS_STEPS: Array<{ status: PrintingOrderStatus; label: string }> = [
  { status: 'PENDING_REVIEW', label: 'Submitted' },
  { status: 'ACCEPTED', label: 'Accepted' },
  { status: 'PAID', label: 'Paid' },
  { status: 'PRINTING_IN_PROGRESS', label: 'Printing' },
  { status: 'READY_FOR_COLLECTION', label: 'Ready' },
  { status: 'COMPLETED', label: 'Collected' },
];

function getProgressIndex(status: PrintingOrderStatus, isPaid: boolean): number {
  switch (status) {
    case 'PENDING_REVIEW':
      return 0;
    case 'ACCEPTED':
    case 'PAYMENT_PENDING':
      return 1;
    case 'PAID':
      return 2;
    case 'PRINTING_IN_PROGRESS':
      return isPaid ? 3 : 3;
    case 'READY_FOR_COLLECTION':
      return 4;
    case 'COMPLETED':
      return 5;
    default:
      return -1;
  }
}

export const OrdersPage: React.FC = () => {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'printing' | 'stationery'>('printing');
  const [stationeryOrders, setStationeryOrders] = useState<StoredCustomerOrder[]>(() => loadSavedOrders());

  // Live Printing Orders from PostgreSQL
  const [printingOrders, setPrintingOrders] = useState<PrintingOrder[]>([]);
  const [loadingPrinting, setLoadingPrinting] = useState<boolean>(false);
  const [printingError, setPrintingError] = useState<string | null>(null);

  // Payment / Action state
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [upiRefInput, setUpiRefInput] = useState<string>('');
  const [submittingPayment, setSubmittingPayment] = useState<boolean>(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);
  const [orderIdSearch, setOrderIdSearch] = useState<string>('');

  const fetchMyPrintingOrders = useCallback(async () => {
    if (!isAuthenticated) {
      setPrintingOrders([]);
      return;
    }
    try {
      setLoadingPrinting(true);
      setPrintingError(null);
      const list = await printingApi.getMyOrders();
      setPrintingOrders(list);
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : 'Unable to load your printing orders right now.';
      setPrintingError(msg);
    } finally {
      setLoadingPrinting(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      void fetchMyPrintingOrders();
      ordersApi
        .getMyOrders()
        .then((remote) => {
          const mapped: StoredCustomerOrder[] = remote.map((ord) => ({
            orderNumber: ord.orderNumber,
            createdAt: ord.createdAt,
            customerName: ord.customerName,
            total: ord.total,
            paymentMethod: ord.paymentMethod,
            status: ord.status,
            items: ord.items.map((it) => ({
              name: it.name,
              quantity: it.quantity,
              price: it.price,
            })),
          }));
          setStationeryOrders((prev) => {
            const seen = new Set(mapped.map((m) => m.orderNumber));
            return [...mapped, ...prev.filter((p) => !seen.has(p.orderNumber))];
          });
        })
        .catch(() => {
          // Keep locally saved orders if API fails
        });
    }
  }, [authLoading, isAuthenticated, fetchMyPrintingOrders]);

  const handleSubmitUpiRef = async (orderId: string) => {
    const cleanRef = upiRefInput.trim();
    if (cleanRef.length < 4) {
      toastError('Invalid Reference', 'Please enter your UPI transaction ID / UTR (min 4 characters).');
      return;
    }
    try {
      setSubmittingPayment(true);
      const updated = await printingApi.payOrder(orderId, {
        paymentMethod: 'UPI',
        paymentReference: cleanRef,
      });
      setPrintingOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      setPayingOrderId(null);
      setUpiRefInput('');
      success(
        'UPI Reference Recorded',
        'Our store staff will verify your UPI transaction and mark the order Paid.'
      );
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Unable to submit payment reference.';
      toastError('Payment Update Failed', msg);
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleCancelOrder = async (order: PrintingOrder) => {
    if (!window.confirm(`Cancel printing order ${order.orderNumber}?`)) return;
    try {
      setCancellingId(order.id);
      const updated = await printingApi.cancelOrder(order.id, 'Cancelled by customer');
      setPrintingOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
      success('Order Cancelled', `${order.orderNumber} has been cancelled.`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to cancel order.';
      toastError('Cancel Failed', msg);
    } finally {
      setCancellingId(null);
    }
  };

  const handleDownloadDoc = async (docId: string, originalName: string) => {
    try {
      setDownloadingDocId(docId);
      await printingApi.downloadDocument(docId, originalName);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to download document.';
      toastError('Download Failed', msg);
    } finally {
      setDownloadingDocId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DFE6F0] pb-4">
        <div>
          <span className="text-xs font-semibold text-[#0D4380] uppercase tracking-wider">
            Order History &amp; Tracking
          </span>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#082B59] mt-1">
            My Orders
          </h1>
          <p className="text-xs sm:text-sm text-[#5B6E8C] mt-1">
            Track your digital printing &amp; binding jobs and view stationery orders on Maa Tarini Stationery &amp; Book House.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/printing-binding"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#082B59] hover:bg-[#0D4380] text-white text-xs font-semibold transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-[#F4B942]" />
            <span>New Print Order</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D4380] hover:text-[#082B59] shrink-0"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex p-1 rounded-xl bg-white border border-[#DFE6F0] shadow-xs text-xs font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab('printing')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg transition-all cursor-pointer ${
              activeTab === 'printing'
                ? 'bg-[#082B59] text-white shadow-xs'
                : 'text-[#5B6E8C] hover:text-[#082B59]'
            }`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Printing Orders</span>
            {printingOrders.length > 0 && (
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  activeTab === 'printing'
                    ? 'bg-[#F4B942] text-[#061D40]'
                    : 'bg-[#F5F7FB] text-[#082B59]'
                }`}
              >
                {printingOrders.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('stationery')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg transition-all cursor-pointer ${
              activeTab === 'stationery'
                ? 'bg-[#082B59] text-white shadow-xs'
                : 'text-[#5B6E8C] hover:text-[#082B59]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Stationery Orders</span>
            {stationeryOrders.length > 0 && (
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  activeTab === 'stationery'
                    ? 'bg-[#F4B942] text-[#061D40]'
                    : 'bg-[#F5F7FB] text-[#082B59]'
                }`}
              >
                {stationeryOrders.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'printing' && isAuthenticated && (
          <button
            type="button"
            onClick={() => void fetchMyPrintingOrders()}
            disabled={loadingPrinting}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#DFE6F0] hover:border-[#082B59] text-xs font-semibold text-[#082B59] cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingPrinting ? 'animate-spin' : ''}`} />
            <span>Refresh Status</span>
          </button>
        )}
      </div>

      {/* TAB 1: DIGITAL PRINTING ORDERS (PostgreSQL) */}
      {activeTab === 'printing' && (
        <>
          {authLoading ? (
            <div className="py-16 flex flex-col items-center justify-center text-[#5B6E8C]">
              <Loader2 className="w-7 h-7 animate-spin text-[#082B59] mb-2" />
              <p className="text-xs">Checking your account session...</p>
            </div>
          ) : !isAuthenticated ? (
            <div className="max-w-xl mx-auto">
              <InlineOtpAuthCard onAuthenticated={() => void fetchMyPrintingOrders()} />
            </div>
          ) : loadingPrinting ? (
            <div className="py-16 flex flex-col items-center justify-center text-[#5B6E8C]">
              <Loader2 className="w-7 h-7 animate-spin text-[#082B59] mb-2" />
              <p className="text-xs">Loading your digital printing orders...</p>
            </div>
          ) : printingError ? (
            <div className="p-6 rounded-2xl bg-[#DC2626]/5 border border-[#DC2626]/20 text-center space-y-2">
              <AlertCircle className="w-7 h-7 text-[#DC2626] mx-auto" />
              <p className="text-sm font-semibold text-[#DC2626]">{printingError}</p>
            </div>
          ) : printingOrders.length === 0 ? (
            <EmptyState
              icon={<Printer className="w-7 h-7" />}
              title="No Printing Orders Yet"
              description="Upload PDFs, Word, PowerPoint, Excel, or photos to configure and submit your first online printing order."
              actionText="Start Printing Order"
              onAction={() => navigate('/printing-binding')}
            />
          ) : (
            <div className="space-y-5">
              <div className="relative max-w-sm">
                <input
                  type="text"
                  value={orderIdSearch}
                  onChange={(e) => setOrderIdSearch(e.target.value)}
                  placeholder="Track by Order ID (e.g. PRT-2026-000001)"
                  aria-label="Track by Order ID"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#DFE6F0] rounded-xl text-[#142B4D] placeholder:text-[#5B6E8C] focus:outline-none focus:ring-2 focus:ring-[#082B59]"
                />
                <Search className="w-4 h-4 text-[#5B6E8C] absolute left-3 top-2.5 pointer-events-none" />
              </div>

              {printingOrders
                .filter((order) =>
                  orderIdSearch.trim()
                    ? order.orderNumber
                        .toLowerCase()
                        .includes(orderIdSearch.trim().toLowerCase())
                    : true
                )
                .map((order) => {
                const statusMeta = PRINTING_STATUS_META[order.status];
                const isPaid = order.paymentStatus === 'PAID';
                const stepIdx = getProgressIndex(order.status, isPaid);
                const canPayOnline =
                  !isPaid &&
                  order.status !== 'REJECTED' &&
                  order.status !== 'CANCELLED' &&
                  order.status !== 'COMPLETED';
                const canCancel =
                  !isPaid &&
                  (order.status === 'PENDING_REVIEW' ||
                    order.status === 'ACCEPTED' ||
                    order.status === 'PAYMENT_PENDING');

                return (
                  <article
                    key={order.id}
                    className="glass-panel bg-white/95 rounded-2xl border border-[#DFE6F0] shadow-xs p-4 sm:p-6 space-y-4"
                  >
                    {/* Header Row */}
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DFE6F0] pb-3.5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-base sm:text-lg font-bold text-[#082B59]">
                            {order.orderNumber}
                          </span>
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                              isPaid
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                          </span>
                        </div>
                        <p className="text-xs text-[#5B6E8C] flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-[#0D4380]" />
                            {new Date(order.createdAt).toLocaleString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          <span>&bull;</span>
                          <span>{ORDER_TYPE_LABELS[order.orderType]}</span>
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="text-[11px] uppercase tracking-wider text-[#5B6E8C] font-semibold block">
                          {order.isPriceConfirmed ? 'Confirmed Final Total' : 'Estimated Total'}
                        </span>
                        <span className="font-mono text-xl font-bold text-[#082B59]">
                          ₹{order.effectiveTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>

                    {/* Ready for Collection Highlight Banner */}
                    {order.status === 'READY_FOR_COLLECTION' && (
                      <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-900 text-xs flex items-start gap-2.5">
                        <MapPin className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
                        <div>
                          <strong className="block">Ready for Pickup at Store Counter!</strong>
                          <span>
                            Please collect order <strong>{order.orderNumber}</strong> at Maa Tarini Stationery &amp; Book House, Kandlakoya Road, Medchal.
                            {!isPaid && ' Counter payment is due upon collection.'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Rejection Banner */}
                    {order.status === 'REJECTED' && order.rejectionReason && (
                      <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                        <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          <strong className="block">Order Rejected</strong>
                          <span>{order.rejectionReason}</span>
                        </div>
                      </div>
                    )}

                    {/* Live Progress Stepper (when active / completed) */}
                    {stepIdx >= 0 && (
                      <div className="py-1 overflow-x-auto no-scrollbar">
                        <div className="flex items-center justify-between min-w-[460px] gap-1">
                          {PROGRESS_STEPS.map((step, idx) => {
                            const reached = idx <= stepIdx;
                            return (
                              <div key={step.status} className="flex-1 flex items-center gap-1.5">
                                <div
                                  className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0 ${
                                    reached
                                      ? 'bg-[#082B59] text-[#F4B942]'
                                      : 'bg-[#F5F7FB] text-[#5B6E8C] border border-[#DFE6F0]'
                                  }`}
                                >
                                  {reached ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                                </div>
                                <span
                                  className={`text-[11px] font-semibold whitespace-nowrap ${
                                    reached ? 'text-[#082B59]' : 'text-[#5B6E8C]'
                                  }`}
                                >
                                  {step.label}
                                </span>
                                {idx < PROGRESS_STEPS.length - 1 && (
                                  <div
                                    className={`flex-1 h-0.5 rounded ${
                                      idx < stepIdx ? 'bg-[#082B59]' : 'bg-[#DFE6F0]'
                                    }`}
                                  />
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Specs + Uploaded Files Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="rounded-xl bg-[#F5F7FB] border border-[#DFE6F0] p-3.5 space-y-1.5">
                        <span className="font-bold text-[#082B59] uppercase tracking-wider text-[11px] block">
                          Printing Specifications
                        </span>
                        <p className="text-[#142B4D]">
                          <strong>{order.totalPages} pages</strong> &times;{' '}
                          <strong>{order.copies} {order.copies === 1 ? 'copy' : 'copies'}</strong>{' '}
                          ({order.totalPages * order.copies} printed pages)
                        </p>
                        <p className="text-[#5B6E8C]">
                          {COLOR_MODE_LABELS[order.colorMode]} &bull; {PAPER_SIZE_LABELS[order.paperSize]} &bull;{' '}
                          {SIDE_LABELS[order.printingSide]} &bull; {BINDING_LABELS[order.binding]}
                        </p>
                        {order.orderType === 'MICRO_XEROX' && (
                          <p className="text-[#082B59] font-medium">
                            Reduction: <strong>{order.reductionPercent ?? 75}%</strong> &bull; Page Range:{' '}
                            <strong>{order.pageRange || 'All pages'}</strong>
                          </p>
                        )}
                        {(order.lamination || order.stickFile || order.urgentPriority) && (
                          <p className="text-[#0D4380] font-medium">
                            Add-ons:{' '}
                            {[
                              order.lamination ? 'Lamination' : null,
                              order.stickFile ? 'Stick File / Folder' : null,
                              order.urgentPriority ? 'Urgent Priority' : null,
                            ]
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                        )}
                        <p className="text-[#5B6E8C]">
                          Payment: <strong className="text-[#142B4D]">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</strong>
                          {order.paymentReference && (
                            <span className="ml-1 font-mono text-[11px]">
                              (Ref: {order.paymentReference})
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#F5F7FB] border border-[#DFE6F0] p-3.5 space-y-2">
                        <span className="font-bold text-[#082B59] uppercase tracking-wider text-[11px] block">
                          Uploaded Files ({order.documents.length})
                        </span>
                        <ul className="space-y-1.5">
                          {order.documents.map((doc) => (
                            <li
                              key={doc.id}
                              className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-[#DFE6F0]"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <FileText className="w-3.5 h-3.5 text-[#082B59] shrink-0" />
                                <span className="truncate font-medium text-[#142B4D]">
                                  {doc.originalName}
                                </span>
                                <span className="text-[10px] text-[#5B6E8C] shrink-0">
                                  ({doc.pageCount} pg &bull; {formatFileSize(doc.sizeBytes)})
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => void handleDownloadDoc(doc.id, doc.originalName)}
                                disabled={downloadingDocId === doc.id}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0D4380] hover:text-[#082B59] shrink-0 cursor-pointer"
                              >
                                {downloadingDocId === doc.id ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Download className="w-3 h-3" />
                                )}
                                <span>Download</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Customer Payment / Cancel Actions */}
                    {(canPayOnline || canCancel) && (
                      <div className="pt-3 border-t border-[#DFE6F0] flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {canPayOnline && payingOrderId !== order.id && (
                            <button
                              type="button"
                              onClick={() => {
                                setPayingOrderId(order.id);
                                setUpiRefInput(order.paymentReference || '');
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#082B59] hover:bg-[#0D4380] text-white text-xs font-semibold cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5 text-[#F4B942]" />
                              <span>
                                {order.paymentReference
                                  ? 'Update UPI Payment Reference'
                                  : 'Submit UPI Payment Reference'}
                              </span>
                            </button>
                          )}
                        </div>

                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => void handleCancelOrder(order)}
                            disabled={cancellingId === order.id}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold cursor-pointer"
                          >
                            {cancellingId === order.id && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            )}
                            <span>Cancel Order</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Inline UPI Reference Submission Box */}
                    {payingOrderId === order.id && (
                      <div className="p-4 rounded-xl bg-[#EFF6FF] border border-[#DBEAFE] space-y-3 text-xs">
                        <p className="font-semibold text-[#082B59]">
                          Pay ₹{order.effectiveTotal.toFixed(2)} via UPI at our shop UPI ID and enter the transaction / UTR reference below for staff verification:
                        </p>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            placeholder="Enter UPI Transaction ID / UTR (e.g. 432198765432)"
                            value={upiRefInput}
                            onChange={(e) => setUpiRefInput(e.target.value)}
                            className="flex-1 px-3 py-2 bg-white border border-[#DFE6F0] rounded-lg font-mono text-xs text-[#142B4D] focus:outline-none focus:ring-2 focus:ring-[#0D4380]"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleSubmitUpiRef(order.id)}
                              disabled={submittingPayment}
                              className="px-4 py-2 rounded-lg bg-[#082B59] hover:bg-[#0D4380] text-white font-semibold cursor-pointer"
                            >
                              {submittingPayment ? 'Saving...' : 'Submit Reference'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setPayingOrderId(null)}
                              className="px-3 py-2 rounded-lg border border-[#DFE6F0] bg-white text-[#5B6E8C] font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: EXISTING STATIONERY ORDERS (Preserved) */}
      {activeTab === 'stationery' && (
        <>
          {stationeryOrders.length === 0 ? (
            <EmptyState
              icon={<PackageCheck className="w-7 h-7" />}
              title="No Stationery Orders Placed Yet"
              description="You haven't placed any stationery orders in this session yet. Add items to your cart and complete checkout to track them here."
              actionText="Browse Stationery Catalog"
              onAction={() => navigate('/')}
            />
          ) : (
            <div className="space-y-4">
              {stationeryOrders.map((order) => (
                <article
                  key={order.orderNumber}
                  className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs p-4 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
                    <div className="space-y-0.5">
                      <span className="text-[11px] uppercase tracking-wider text-[#64748B] font-semibold block">
                        Order Reference
                      </span>
                      <span className="font-mono text-sm sm:text-base font-bold text-[#173B68]">
                        {order.orderNumber}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      <span className="inline-flex items-center gap-1 uppercase font-mono">
                        <CreditCard className="w-3.5 h-3.5 text-[#2563EB]" />
                        {order.paymentMethod}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#15803D]/10 text-[#15803D] border border-[#15803D]/25 font-semibold">
                        {order.status}
                      </span>
                    </div>
                  </div>

                  <ul className="divide-y divide-[#E2E8F0]/70 text-xs sm:text-sm">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="py-2 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <ShoppingBag className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                          <span className="font-medium text-[#172033] truncate">{item.name}</span>
                          <span className="text-[#64748B] shrink-0">&times; {item.quantity}</span>
                        </div>
                        <span className="font-semibold text-[#172033] shrink-0">
                          ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-sm font-bold text-[#172033]">
                    <span>Order Total</span>
                    <span className="text-[#173B68]">₹{order.total.toLocaleString('en-IN')}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
