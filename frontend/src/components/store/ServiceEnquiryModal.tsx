import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  X, 
  Send, 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Copy, 
  Check, 
  Sparkles,
  Lock,
  LogIn,
  UserPlus
} from 'lucide-react';
import type { Service, ServiceEnquiry } from '../../types';
import { enquiriesApi } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const SERVICE_ENQUIRY_DRAFT_KEY = 'maa_tarini_service_enquiry_draft_v1';

interface ServiceEnquiryModalProps {
  service: Service | null;
  isOpen: boolean;
  onClose: () => void;
  /** Optional list of workshop services so callers like /pricing can switch service inside the modal */
  servicesList?: Service[];
  onSelectService?: (service: Service) => void;
}

const PAGE_PRINTING_SLUGS = new Set([
  'bw-xerox-photocopying',
  'digital-colour-printing',
]);

export const ServiceEnquiryModal: React.FC<ServiceEnquiryModalProps> = ({
  service,
  isOpen,
  onClose,
  servicesList,
  onSelectService,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const savedDraft = (() => {
    try {
      const raw = sessionStorage.getItem(SERVICE_ENQUIRY_DRAFT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  })();

  const [customerName, setCustomerName] = useState(savedDraft?.customerName || user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(savedDraft?.customerEmail || user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(savedDraft?.customerPhone || user?.phone || '');
  const [quantity, setQuantity] = useState<number>(savedDraft?.quantity || 1);
  const [requirements, setRequirements] = useState(savedDraft?.requirements || '');
  const [attachment, setAttachment] = useState<File | null>(null);

  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.name);
      if (!customerEmail) setCustomerEmail(user.email);
      if (!customerPhone && user.phone) setCustomerPhone(user.phone);
    }
  }, [user, customerName, customerEmail, customerPhone]);

  const saveDraftAndRedirect = (path: '/login' | '/register') => {
    try {
      sessionStorage.setItem(
        SERVICE_ENQUIRY_DRAFT_KEY,
        JSON.stringify({
          serviceId: service?.id,
          customerName,
          customerEmail,
          customerPhone,
          quantity,
          requirements,
        })
      );
    } catch {
      // Ignore storage errors
    }
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    navigate(`${path}?redirect=${redirect}`);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdEnquiry, setCreatedEnquiry] = useState<ServiceEnquiry | null>(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen || !service) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 15 * 1024 * 1024) {
        setErrorMsg('File size exceeds 15MB limit. Please upload a smaller reference document or image.');
        return;
      }
      setAttachment(file);
      setErrorMsg(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !user) {
      setErrorMsg('Please log in or create an account to submit your order.');
      return;
    }
    if (!customerName.trim() || !customerEmail.trim() || !customerPhone.trim() || !requirements.trim()) {
      setErrorMsg('Please fill in all required customer details and requirements.');
      return;
    }

    if (requirements.trim().length < 5) {
      setErrorMsg('Requirements description must have at least 5 characters.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg(null);

      const res = await enquiriesApi.create({
        serviceId: service.id,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerPhone: customerPhone.trim(),
        quantity: Math.max(1, Number(quantity) || 1),
        requirements: requirements.trim(),
        attachment: attachment || null,
      });

      setCreatedEnquiry(res);
      try {
        sessionStorage.removeItem(SERVICE_ENQUIRY_DRAFT_KEY);
      } catch {
        // Ignore storage errors
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to submit quotation enquiry. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyNumber = () => {
    if (!createdEnquiry?.enquiryNumber) return;
    navigator.clipboard.writeText(createdEnquiry.enquiryNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleResetAndClose = () => {
    setCustomerName('');
    setCustomerEmail('');
    setCustomerPhone('');
    setQuantity(1);
    setRequirements('');
    setAttachment(null);
    setErrorMsg(null);
    setCreatedEnquiry(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0F294A]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div 
        className="glass-panel bg-white/95 rounded-2xl shadow-2xl max-w-xl w-full border border-[#E2E8F0] overflow-hidden animate-in fade-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#EFF6FF] border-b border-[#DBEAFE] flex items-center justify-between gap-2 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#DBEAFE] text-[#173B68]">
                {service.categoryName || 'Business Service'}
              </span>
              <span className="text-xs text-[#64748B]">Custom Quotation Request</span>
            </div>
            <h2 className="text-lg font-bold text-[#172033] mt-1">
              {service.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="p-1.5 text-[#64748B] hover:text-[#173B68] hover:bg-[#DBEAFE] rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto bg-white">
          {createdEnquiry ? (
            /* Success confirmation screen */
            <div className="text-center py-4 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#15803D]/10 text-[#15803D] flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <h3 className="text-xl font-bold text-[#172033]">Quotation Enquiry Submitted!</h3>
                <p className="text-sm text-[#64748B] mt-1 max-w-md mx-auto">
                  Thank you, <span className="font-semibold text-[#172033]">{createdEnquiry.customerName}</span>. 
                  Our Maa Tarini workshop has received your specifications and will provide an accurate quotation promptly.
                </p>
              </div>

              {/* Reference Number Pill */}
              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 max-w-sm mx-auto flex items-center justify-between">
                <div>
                  <span className="text-xs text-[#64748B] uppercase tracking-wider block font-medium">Reference Enquiry Number</span>
                  <span className="font-mono text-base font-bold text-[#173B68]">{createdEnquiry.enquiryNumber}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyNumber}
                  className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#EFF6FF] text-[#173B68] transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#15803D]" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="text-xs text-[#172033] bg-[#EFF6FF] border border-[#DBEAFE] rounded-lg p-3 text-left">
                <p className="font-semibold text-[#173B68] flex items-center gap-1.5 mb-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" /> What happens next?
                </p>
                <p className="text-[#64748B]">
                  Our printing &amp; stamp specialists will review your uploaded requirements, compute material costs, and reach out via phone (<strong className="text-[#172033]">{createdEnquiry.customerPhone}</strong>) or email (<strong className="text-[#172033]">{createdEnquiry.customerEmail}</strong>).
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="w-full sm:w-auto px-6 py-2.5 bg-[#173B68] hover:bg-[#102A4C] text-white rounded-xl font-medium text-sm transition-colors shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                >
                  Done &amp; Close
                </button>
              </div>
            </div>
          ) : (
            /* Enquiry Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="bg-[#EFF6FF] border border-[#DBEAFE] rounded-xl p-3 text-xs text-[#172033] flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
                <span>
                  Business services at Maa Tarini are custom tailored to your exact size, ink, and binding specifications. 
                  Submit your details below to receive a personalized, no-obligation quotation from our workshop.
                </span>
              </div>

              {errorMsg && (
                <div className="bg-[#DC2626]/5 border border-[#DC2626]/20 text-[#DC2626] p-3 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {servicesList && servicesList.length > 1 && onSelectService && (
                <div>
                  <label
                    htmlFor="enquiry-service-select"
                    className="block text-xs font-semibold text-[#172033] mb-1"
                  >
                    Select Printing / Workshop Service
                  </label>
                  <select
                    id="enquiry-service-select"
                    value={service.id}
                    onChange={(e) => {
                      const next = servicesList.find((s) => s.id === e.target.value);
                      if (next) onSelectService(next);
                    }}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033]"
                  >
                    {servicesList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {PAGE_PRINTING_SLUGS.has(service.slug) && quantity >= 100 && (
                <div className="bg-[#F4B942]/15 border border-[#F4B942]/50 text-[#082B59] rounded-xl p-3 text-xs font-medium">
                  <strong>BULK DISCOUNT:</strong> Your {quantity}-page printing request qualifies for 10% off automatically at billing.
                </div>
              )}

              {/* Customer Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">
                    Your Full Name <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rajesh Mohapatra"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">
                    Phone / WhatsApp <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 94370 12345"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033]"
                  />
                </div>
              </div>

              {/* Customer Email & Quantity */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#172033] mb-1">
                    Email Address <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#172033] mb-1">
                    Quantity / Copies <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033]"
                  />
                </div>
              </div>

              {/* Requirements & Specifications */}
              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1">
                  Specifications &amp; Requirements <span className="text-[#DC2626]">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Specify stamp text, layout, ink color (blue/black/red/green), paper GSM, binding format, or dimensions..."
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033] placeholder-[#64748B]/70"
                />
              </div>

              {/* File Attachment Upload */}
              <div>
                <label className="block text-xs font-semibold text-[#172033] mb-1">
                  Reference Document / Design Image <span className="text-[#64748B] font-normal">(Optional, max 15MB)</span>
                </label>

                {attachment ? (
                  <div className="flex items-center justify-between p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-xs text-[#172033]">
                    <div className="flex items-center gap-2 truncate">
                      <FileText className="w-4 h-4 text-[#2563EB] shrink-0" />
                      <span className="truncate font-medium">{attachment.name}</span>
                      <span className="text-[#64748B] shrink-0">
                        ({(attachment.size / 1024).toFixed(0)} KB)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAttachment(null)}
                      className="text-[#DC2626] hover:text-[#B91C1C] font-medium px-2 py-0.5 rounded hover:bg-[#DC2626]/10"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#E2E8F0] hover:border-[#2563EB] rounded-xl p-4 cursor-pointer bg-[#F8FAFC] hover:bg-[#EFF6FF] transition-all">
                    <UploadCloud className="w-7 h-7 text-[#64748B] mb-1" />
                    <span className="text-xs font-medium text-[#172033]">
                      Click to upload stamp artwork, PDF, or sample image
                    </span>
                    <span className="text-[10px] text-[#64748B] mt-0.5">
                      Supports PDF, PNG, JPG, JPEG, WEBP, DOCX (Up to 15MB)
                    </span>
                    <input
                      type="file"
                      onChange={handleFileChange}
                      accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.docx,.doc,.txt"
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Submit / Authentication Gate */}
              {!isAuthenticated ? (
                <div className="p-3.5 rounded-xl bg-[#082B59]/5 border border-[#082B59]/20 space-y-2.5">
                  <div className="flex items-start gap-2">
                    <Lock className="w-4 h-4 text-[#082B59] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-[#082B59]">
                        Sign in required to submit service order
                      </p>
                      <p className="text-[11px] text-[#475569] mt-0.5">
                        Your entered details will be saved while you log in or create an account.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => saveDraftAndRedirect('/login')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#082B59] hover:bg-[#0D4380] text-white rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Login</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => saveDraftAndRedirect('/register')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#082B59]/30 hover:bg-[#EFF6FF] text-[#082B59] rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Create Account</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={handleResetAndClose}
                    className="px-4 py-2 text-xs font-semibold text-[#64748B] hover:text-[#173B68] hover:bg-[#EFF6FF] rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex items-center gap-2 px-5 py-2.5 bg-[#173B68] hover:bg-[#102A4C] disabled:bg-[#CBD5E1] text-white rounded-xl text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting Enquiry...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Request Custom Quotation</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
