import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Search,
  Trash2,
  Edit3,
  X,
  Loader2,
  RefreshCw,
  Sparkles,
  DollarSign,
  Download,
  CheckCircle2,
  Clock,
  Layers,
  ClipboardList,
} from 'lucide-react';
import type {
  Service,
  ServiceCategory,
  ServiceEnquiry,
  ServiceEnquiryStatus,
} from '../../types';
import { servicesApi, enquiriesApi, ApiError } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/StateView';

const STAMPS_CATEGORY_SLUG = 'stamps-seals';

export const AdminServicesPage: React.FC = () => {
  const { success, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState<'catalog' | 'enquiries'>('catalog');

  // --- Services Catalog State ---
  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [isLoadingServices, setIsLoadingServices] = useState(true);
  const [serviceSearch, setServiceSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Service Modal State (Add / Edit)
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formIsActive, setFormIsActive] = useState(true);
  const [isSavingService, setIsSavingService] = useState(false);

  // --- Enquiries State ---
  const [enquiries, setEnquiries] = useState<ServiceEnquiry[]>([]);
  const [isLoadingEnquiries, setIsLoadingEnquiries] = useState(false);
  const [enquirySearch, setEnquirySearch] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');

  // Quotation Management Modal State
  const [selectedEnquiry, setSelectedEnquiry] = useState<ServiceEnquiry | null>(null);
  const [isQuoteModalOpen, setIsQuoteModalOpen] = useState(false);
  const [quotePrice, setQuotePrice] = useState<string>('');
  const [quoteStatus, setQuoteStatus] = useState<ServiceEnquiryStatus>('QUOTED');
  const [quoteAdminNotes, setQuoteAdminNotes] = useState<string>('');
  const [isUpdatingQuote, setIsUpdatingQuote] = useState(false);

  // Load Categories & Services
  const loadServices = useCallback(async () => {
    try {
      setIsLoadingServices(true);
      const [cats, servs] = await Promise.all([
        servicesApi.getCategories(),
        servicesApi.getAll({
          category: selectedCategory !== 'all' ? selectedCategory : STAMPS_CATEGORY_SLUG,
          search: serviceSearch || undefined,
          isActive: 'all',
        }),
      ]);
      const stampCategories = cats.filter((cat) => cat.slug === STAMPS_CATEGORY_SLUG);
      setCategories(stampCategories);
      setServices(servs);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to fetch services';
      toastError('Fetch Error', msg);
    } finally {
      setIsLoadingServices(false);
    }
  }, [selectedCategory, serviceSearch, toastError]);

  // Load Enquiries
  const loadEnquiries = useCallback(async () => {
    try {
      setIsLoadingEnquiries(true);
      const res = await enquiriesApi.getAll({
        status: selectedStatusFilter !== 'all' ? selectedStatusFilter : undefined,
        search: enquirySearch || undefined,
        limit: 100,
      });
      setEnquiries(
        res.enquiries.filter(
          (enq) => !enq.serviceCategorySlug || enq.serviceCategorySlug === STAMPS_CATEGORY_SLUG
        )
      );
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to fetch enquiries';
      toastError('Fetch Error', msg);
    } finally {
      setIsLoadingEnquiries(false);
    }
  }, [selectedStatusFilter, enquirySearch, toastError]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  useEffect(() => {
    if (activeTab === 'enquiries') {
      loadEnquiries();
    }
  }, [activeTab, loadEnquiries]);

  // Handle Open Add Service Modal
  const openAddServiceModal = () => {
    setEditingService(null);
    setFormName('');
    setFormCategoryId(categories[0]?.id || '');
    setFormDescription('');
    setFormImageUrl('');
    setFormIsActive(true);
    setIsServiceModalOpen(true);
  };

  // Handle Open Edit Service Modal
  const openEditServiceModal = (srv: Service) => {
    setEditingService(srv);
    setFormName(srv.name);
    setFormCategoryId(srv.serviceCategoryId);
    setFormDescription(srv.description);
    setFormImageUrl(srv.imageUrl || '');
    setFormIsActive(srv.isActive);
    setIsServiceModalOpen(true);
  };

  // Handle Save Service (Create / Update)
  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingService) return;

    if (!formName.trim() || !formCategoryId || !formDescription.trim()) {
      toastError('Validation Error', 'Service name, category, and description are required.');
      return;
    }

    try {
      setIsSavingService(true);
      if (editingService) {
        await servicesApi.update(editingService.id, {
          name: formName.trim(),
          serviceCategoryId: formCategoryId,
          description: formDescription.trim(),
          imageUrl: formImageUrl.trim() || undefined,
          isActive: formIsActive,
        });
        success('Service Updated', `"${formName}" updated successfully.`);
      } else {
        await servicesApi.create({
          name: formName.trim(),
          serviceCategoryId: formCategoryId,
          description: formDescription.trim(),
          imageUrl: formImageUrl.trim() || undefined,
          isActive: formIsActive,
        });
        success('Service Created', `"${formName}" added to services catalog.`);
      }

      setIsServiceModalOpen(false);
      loadServices();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to save service.';
      toastError('Save Error', msg);
    } finally {
      setIsSavingService(false);
    }
  };

  // Handle Delete Service
  const handleDeleteService = async (service: Service) => {
    if (!window.confirm(`Are you sure you want to delete or deactivate "${service.name}"?`)) {
      return;
    }

    try {
      const res = await servicesApi.delete(service.id);
      if (res.isActive === false) {
        success('Service Deactivated', `Service deactivated to preserve quotation audit history.`);
      } else {
        success('Service Deleted', `"${service.name}" was permanently removed.`);
      }
      loadServices();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to delete service.';
      toastError('Delete Error', msg);
    }
  };

  // Handle Open Quotation Management Modal
  const openQuoteModal = (enquiry: ServiceEnquiry) => {
    setSelectedEnquiry(enquiry);
    setQuotePrice(enquiry.quotedPrice !== null && enquiry.quotedPrice !== undefined ? String(enquiry.quotedPrice) : '');
    setQuoteStatus(enquiry.status);
    setQuoteAdminNotes(enquiry.adminNotes || '');
    setIsQuoteModalOpen(true);
  };

  // Handle Submit Quote Update
  const handleUpdateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnquiry || isUpdatingQuote) return;

    try {
      setIsUpdatingQuote(true);
      const parsedPrice = quotePrice.trim() ? parseFloat(quotePrice.trim()) : null;

      await enquiriesApi.updateQuote(selectedEnquiry.id, {
        quotedPrice: parsedPrice,
        status: quoteStatus,
        adminNotes: quoteAdminNotes.trim() || null,
      });

      success('Quotation Updated', `Quotation for ${selectedEnquiry.enquiryNumber} updated successfully.`);
      setIsQuoteModalOpen(false);
      loadEnquiries();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to update quotation.';
      toastError('Update Error', msg);
    } finally {
      setIsUpdatingQuote(false);
    }
  };

  const getStatusBadge = (status: ServiceEnquiryStatus) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
            <Clock className="w-3 h-3" /> Pending Review
          </span>
        );
      case 'QUOTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
            <DollarSign className="w-3 h-3" /> Quoted
          </span>
        );
      case 'ACCEPTED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">
            <CheckCircle2 className="w-3 h-3" /> Customer Accepted
          </span>
        );
      case 'IN_PROGRESS':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
            <Sparkles className="w-3 h-3" /> In Workshop
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3 h-3" /> Completed
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-200 text-slate-700">
            Cancelled
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="min-w-0">
          <div className="flex items-center">
            <span className="inline-flex items-center text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-[#102B4C] text-[#D9AD55]">
              Commercial Services
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-2">
            Service Management Console
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage custom rubber stamps &amp; seals catalog, plus incoming customer quotation requests.
          </p>
        </div>

        {/* Navigation Tabs & Primary Actions */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
          <nav
            aria-label="Services management navigation"
            className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 sm:flex-initial min-w-0"
          >
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              aria-current={activeTab === 'catalog' ? 'page' : undefined}
              className={`flex-1 sm:flex-initial h-10 inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'catalog'
                  ? 'bg-[#193F67] text-white border-[#193F67] shadow-xs'
                  : 'bg-slate-50 text-[#102B4C] border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Layers
                className={`w-4 h-4 shrink-0 ${
                  activeTab === 'catalog' ? 'text-white' : 'text-[#102B4C]'
                }`}
              />
              <span>Services Catalog</span>
              <span
                className={`text-[11px] leading-none px-1.5 py-0.5 rounded-full font-bold ${
                  activeTab === 'catalog'
                    ? 'bg-[#D9AD55] text-[#102B4C]'
                    : 'bg-[#102B4C] text-white'
                }`}
              >
                {services.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('enquiries')}
              aria-current={activeTab === 'enquiries' ? 'page' : undefined}
              className={`flex-1 sm:flex-initial h-10 inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'enquiries'
                  ? 'bg-[#193F67] text-white border-[#193F67] shadow-xs'
                  : 'bg-slate-50 text-[#102B4C] border-slate-200 hover:bg-slate-100'
              }`}
            >
              <ClipboardList
                className={`w-4 h-4 shrink-0 ${
                  activeTab === 'enquiries' ? 'text-white' : 'text-[#102B4C]'
                }`}
              />
              <span>Quotation Enquiries</span>
              {enquiries.length > 0 && (
                <span
                  className={`text-[11px] leading-none px-1.5 py-0.5 rounded-full font-bold ${
                    activeTab === 'enquiries'
                      ? 'bg-[#D9AD55] text-[#102B4C]'
                      : 'bg-[#102B4C] text-white'
                  }`}
                >
                  {enquiries.length}
                </span>
              )}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {activeTab === 'catalog' && (
              <button
                type="button"
                onClick={openAddServiceModal}
                className="h-10 inline-flex items-center justify-center gap-1.5 px-4 rounded-xl bg-[#102B4C] hover:bg-[#193F67] active:bg-[#0B1F3A] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Add Service</span>
              </button>
            )}

            <button
              type="button"
              onClick={activeTab === 'catalog' ? loadServices : loadEnquiries}
              className="h-10 w-10 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-[#102B4C] hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
              title="Refresh"
              aria-label="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: SERVICES CATALOG */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          {/* Search & Category Filter */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                  selectedCategory === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                All Categories ({services.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    selectedCategory === cat.slug
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat.name} ({cat.serviceCount ?? 0})
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64 shrink-0">
              <input
                type="text"
                placeholder="Search services..."
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2 pointer-events-none" />
            </div>
          </div>

          {/* Services Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            {isLoadingServices ? (
              <div className="p-12 text-center text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-indigo-600 mb-2" />
                <p className="text-xs">Loading services...</p>
              </div>
            ) : services.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title="No Services Found"
                  description="No business services match your current category or search filter."
                  actionText="Clear Filters"
                  onAction={() => {
                    setSelectedCategory('all');
                    setServiceSearch('');
                  }}
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                      <th className="py-3 px-4">Service Name</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Description</th>
                      <th className="py-3 px-4 text-center">Enquiries</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {services.map((srv) => (
                      <tr key={srv.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                          {srv.name}
                          <span className="block font-mono text-[10px] text-slate-400 font-normal">
                            /{srv.slug}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                            {srv.categoryName || 'General'}
                          </span>
                        </td>
                        <td className="py-3 px-4 max-w-md">
                          <p className="line-clamp-2 text-slate-600 text-[11px]">
                            {srv.description}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-indigo-600">
                          {srv.enquiryCount ?? 0}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              srv.isActive
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {srv.isActive ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditServiceModal(srv)}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              title="Edit Service"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteService(srv)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Delete / Deactivate"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: QUOTATION ENQUIRIES CONSOLE */}
      {activeTab === 'enquiries' && (
        <div className="space-y-4">
          {/* Status & Search Filter */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto no-scrollbar">
              {['all', 'PENDING', 'QUOTED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSelectedStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    selectedStatusFilter === st
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {st === 'all' ? 'All Enquiries' : st}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64 shrink-0">
              <input
                type="text"
                placeholder="Search enquiry # or customer..."
                value={enquirySearch}
                onChange={(e) => setEnquirySearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2 pointer-events-none" />
            </div>
          </div>

          {/* Enquiries Table */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            {isLoadingEnquiries ? (
              <div className="p-12 text-center text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-indigo-600 mb-2" />
                <p className="text-xs">Loading customer enquiries...</p>
              </div>
            ) : enquiries.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title="No Enquiries Found"
                  description="No customer quotation requests match your current filter."
                  actionText="Clear Filter"
                  onAction={() => {
                    setSelectedStatusFilter('all');
                    setEnquirySearch('');
                  }}
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider">
                      <th className="py-3 px-4">Enquiry #</th>
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Service &amp; Qty</th>
                      <th className="py-3 px-4">Requirements &amp; Reference</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Quoted Price</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {enquiries.map((enq) => (
                      <tr key={enq.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-indigo-700 whitespace-nowrap">
                          {enq.enquiryNumber}
                          <span className="block font-sans text-[10px] text-slate-400 font-normal">
                            {new Date(enq.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <p className="font-semibold text-slate-900">{enq.customerName}</p>
                          <p className="text-[11px] text-slate-500">{enq.customerPhone}</p>
                          <p className="text-[10px] text-slate-400 truncate max-w-[150px]">
                            {enq.customerEmail}
                          </p>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <p className="font-bold text-slate-800">{enq.serviceName}</p>
                          <span className="inline-block text-[11px] text-slate-500">
                            Qty: <strong className="text-slate-800">{enq.quantity}</strong>
                          </span>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <p className="line-clamp-2 text-slate-600 text-[11px]">{enq.requirements}</p>
                          {enq.attachmentUrl && (
                            <a
                              href={enq.attachmentUrl.startsWith('http') ? enq.attachmentUrl : `http://localhost:5001${enq.attachmentUrl}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-indigo-600 hover:text-indigo-800 font-medium mt-1"
                            >
                              <Download className="w-3 h-3" /> View Attachment
                            </a>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          {getStatusBadge(enq.status)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap font-bold">
                          {enq.quotedPrice !== null && enq.quotedPrice !== undefined ? (
                            <span className="text-emerald-700 font-mono text-sm">
                              ₹{Number(enq.quotedPrice).toLocaleString('en-IN')}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-normal italic">Unquoted</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => openQuoteModal(enq)}
                            className="px-2.5 py-1 text-xs"
                          >
                            Manage Quote
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT SERVICE */}
      {isServiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                {editingService ? 'Edit Business Service' : 'Add New Business Service'}
              </h2>
              <button
                type="button"
                onClick={() => setIsServiceModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveService} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Service Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bilingual Brass Seal Engraving"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Service Category <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={formCategoryId}
                  onChange={(e) => setFormCategoryId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description &amp; Specifications <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe material, manufacturing method, turnaround speed, and options..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Image URL <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formImageUrl}
                  onChange={(e) => setFormImageUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="srv-active"
                  checked={formIsActive}
                  onChange={(e) => setFormIsActive(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="srv-active" className="text-xs font-medium text-slate-700">
                  Service is active and visible in customer storefront
                </label>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsServiceModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSavingService}
                  className="flex items-center gap-1.5"
                >
                  {isSavingService && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingService ? 'Update Service' : 'Create Service'}</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MANAGE QUOTATION & ENQUIRY */}
      {isQuoteModalOpen && selectedEnquiry && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold text-indigo-700 uppercase block">
                  {selectedEnquiry.enquiryNumber}
                </span>
                <h2 className="text-base font-bold text-slate-900">
                  Quotation &amp; Order Console
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsQuoteModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpdateQuote} className="p-6 space-y-4">
              {/* Customer & Service Summary Box */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-slate-400 text-[10px] block">Customer</span>
                    <strong className="text-slate-800">{selectedEnquiry.customerName}</strong>
                    <span className="text-slate-500 block">
                      {selectedEnquiry.customerPhone} &bull; {selectedEnquiry.customerEmail}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 text-[10px] block">Requested Service</span>
                    <strong className="text-indigo-700">{selectedEnquiry.serviceName}</strong>
                    <span className="text-slate-600 block font-medium">Qty: {selectedEnquiry.quantity}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/80">
                  <span className="text-slate-400 text-[10px] block">Requirements</span>
                  <p className="text-slate-700 mt-0.5 leading-relaxed bg-white p-2 rounded border border-slate-200/60">
                    {selectedEnquiry.requirements}
                  </p>
                </div>

                {selectedEnquiry.attachmentUrl && (
                  <div className="pt-1">
                    <a
                      href={selectedEnquiry.attachmentUrl.startsWith('http') ? selectedEnquiry.attachmentUrl : `http://localhost:5001${selectedEnquiry.attachmentUrl}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-semibold text-xs hover:bg-indigo-100 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" /> Download / View Reference Attachment
                    </a>
                  </div>
                )}
              </div>

              {/* Quotation Price ₹ */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Custom Quotation Price (₹ INR)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-xs font-bold text-slate-400">₹</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Enter quoted price (e.g. 350.00)"
                    value={quotePrice}
                    onChange={(e) => setQuotePrice(e.target.value)}
                    className="w-full pl-7 pr-3 py-2 text-xs font-mono font-bold bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
                  />
                </div>
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  Setting a price updates status to QUOTED automatically if currently pending.
                </span>
              </div>

              {/* Status Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Enquiry / Job Status
                </label>
                <select
                  value={quoteStatus}
                  onChange={(e) => setQuoteStatus(e.target.value as ServiceEnquiryStatus)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 font-semibold"
                >
                  <option value="PENDING">PENDING — Under Review</option>
                  <option value="QUOTED">QUOTED — Quotation Sent to Customer</option>
                  <option value="ACCEPTED">ACCEPTED — Customer Accepted Quote</option>
                  <option value="IN_PROGRESS">IN_PROGRESS — Manufacturing in Workshop</option>
                  <option value="COMPLETED">COMPLETED — Ready for Pickup / Delivered</option>
                  <option value="CANCELLED">CANCELLED — Dropped</option>
                </select>
              </div>

              {/* Admin Internal Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Internal Workshop Notes &amp; Specifications
                </label>
                <textarea
                  rows={2}
                  placeholder="Record rubber polymer type, ink refill batch, or courier tracking number..."
                  value={quoteAdminNotes}
                  onChange={(e) => setQuoteAdminNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800"
                />
              </div>

              {/* Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsQuoteModalOpen(false)}
                >
                  Close
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isUpdatingQuote}
                  className="flex items-center gap-1.5"
                >
                  {isUpdatingQuote && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Quotation &amp; Status</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
