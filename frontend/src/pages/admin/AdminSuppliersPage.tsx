import React, { useState } from 'react';
import { 
  Search, 
  Plus, 
  Phone, 
  Mail, 
  MapPin, 
  Star, 
  X, 
  FileText
} from 'lucide-react';
import { MOCK_SUPPLIERS } from '../../data/mockData';
import type { Supplier } from '../../types';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';

export const AdminSuppliersPage: React.FC = () => {
  const { success } = useToast();
  const [suppliers, setSuppliers] = useState<Supplier[]>(MOCK_SUPPLIERS);
  const [searchQuery, setSearchQuery] = useState('');

  // Add supplier modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newContactPerson, setNewContactPerson] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newGstin, setNewGstin] = useState('');
  const [newCity, setNewCity] = useState('Bengaluru');

  // Purchase Order PO modal
  const [selectedSupplierForPO, setSelectedSupplierForPO] = useState<Supplier | null>(null);
  const [poNotes, setPoNotes] = useState('Urgent restock of notebooks and drawing pads.');

  const filteredSuppliers = suppliers.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.contactPerson.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.gstin.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.city.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleCreateSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    const newSup: Supplier = {
      id: `sup-${Date.now()}`,
      name: newSupplierName,
      contactPerson: newContactPerson,
      phone: newPhone,
      email: newEmail,
      gstin: newGstin,
      city: newCity,
      state: 'Karnataka',
      categoriesSupplied: ['notebooks', 'pens'],
      paymentTerms: 'Net 30 Days',
      activeOrdersCount: 0,
      rating: 4.8,
    };

    setSuppliers((prev) => [newSup, ...prev]);
    setIsAddModalOpen(false);
    success('Supplier Added', `${newSupplierName} registered in vendor database.`);
  };

  const handleGeneratePO = () => {
    if (!selectedSupplierForPO) return;
    success('Purchase Order Generated', `PO sent to ${selectedSupplierForPO.name} (${selectedSupplierForPO.email}).`);
    setSelectedSupplierForPO(null);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Suppliers &amp; Stationery Distributors
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Maintain wholesale vendor contracts, GSTIN verification, and issue replenishment purchase orders.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setIsAddModalOpen(true)}
        >
          Add New Supplier
        </Button>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Search vendor name, GSTIN, or contact..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
        </div>
      </div>

      {/* Suppliers Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSuppliers.map((sup) => (
          <div key={sup.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between space-y-4">
            
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-slate-900 text-sm leading-snug">{sup.name}</h3>
                  <span className="text-[11px] text-slate-400 font-mono">GSTIN: {sup.gstin}</span>
                </div>
                <div className="flex items-center text-amber-500 text-xs font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
                  <Star className="w-3.5 h-3.5 fill-current mr-0.5" />
                  {sup.rating}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                <p className="font-medium text-slate-800">{sup.contactPerson}</p>
                <p className="flex items-center gap-1.5 font-mono">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> {sup.phone}
                </p>
                <p className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" /> {sup.email}
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" /> {sup.city}, {sup.state}
                </p>
              </div>

              {/* Supplied categories */}
              <div className="pt-2 flex flex-wrap gap-1">
                {sup.categoriesSupplied.map((cat) => (
                  <span key={cat} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded capitalize">
                    {cat.replace('-', ' ')}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-400 font-mono text-[11px]">{sup.paymentTerms}</span>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<FileText className="w-3.5 h-3.5 text-indigo-600" />}
                onClick={() => setSelectedSupplierForPO(sup)}
              >
                Create PO
              </Button>
            </div>

          </div>
        ))}
      </div>

      {/* Add Supplier Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">Add Wholesale Supplier</h3>
              <button type="button" onClick={() => setIsAddModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleCreateSupplier} className="space-y-3 text-xs">
              <div>
                <label className="font-medium text-slate-700 block mb-1">Company / Distributor Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kokuyo Camlin Regional Logistics"
                  value={newSupplierName}
                  onChange={(e) => setNewSupplierName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Contact Person *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ramesh Patil"
                    value={newContactPerson}
                    onChange={(e) => setNewContactPerson(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-medium text-slate-700 block mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98000 00000"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="font-medium text-slate-700 block mb-1">GSTIN Number</label>
                  <input
                    type="text"
                    placeholder="29AAACK1234F1Z1"
                    value={newGstin}
                    onChange={(e) => setNewGstin(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="orders@supplier.in"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button variant="outline" size="sm" onClick={() => setIsAddModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit">
                  Save Supplier
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PO Simulation Modal */}
      {selectedSupplierForPO && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Generate Purchase Order</h3>
                <p className="text-xs text-slate-400">{selectedSupplierForPO.name}</p>
              </div>
              <button type="button" onClick={() => setSelectedSupplierForPO(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
                <p><strong>Vendor Email:</strong> {selectedSupplierForPO.email}</p>
                <p><strong>Payment Terms:</strong> {selectedSupplierForPO.paymentTerms}</p>
              </div>

              <div>
                <label className="font-medium text-slate-700 block mb-1">Order Notes &amp; Item Indent</label>
                <textarea
                  rows={4}
                  value={poNotes}
                  onChange={(e) => setPoNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button variant="outline" size="sm" onClick={() => setSelectedSupplierForPO(null)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" onClick={handleGeneratePO}>
                  Dispatch PO (Simulation)
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
