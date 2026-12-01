import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ShieldCheck, 
  CreditCard, 
  QrCode, 
  Banknote, 
  ArrowLeft, 
  Printer
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { PaymentMethod } from '../../types';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { SuccessState, EmptyState } from '../../components/common/StateView';
import { CUSTOMER_ORDERS_STORAGE_KEY, type StoredCustomerOrder } from './OrdersPage';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { items, subtotal, tax, shipping, discount, total, clearCart } = useCart();
  const { user } = useAuth();
  const { success } = useToast();

  // Form states
  const [fullName, setFullName] = useState(user?.name || 'Rahul Sharma');
  const [email, setEmail] = useState(user?.email || 'rahul.sharma@example.in');
  const [phone, setPhone] = useState(user?.phone || '+91 98450 12345');
  const [street, setStreet] = useState('Kandlakoya Road, Medchal');
  const [city, setCity] = useState('Hyderabad');
  const [state, setState] = useState('Telangana');
  const [pincode, setPincode] = useState('501401');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiId, setUpiId] = useState('rahul.sharma@okaxis');

  // Order submission states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completedOrderNumber, setCompletedOrderNumber] = useState<string | null>(null);

  if (items.length === 0 && !completedOrderNumber) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyState
          title="No Items to Checkout"
          description="Your cart is currently empty. Add products to proceed with checkout."
          actionText="Browse Catalog"
          onAction={() => navigate('/')}
        />
      </div>
    );
  }

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || items.length === 0) return;
    setIsSubmitting(true);

    setTimeout(() => {
      const orderNum = `LEK-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      try {
        const existingRaw = localStorage.getItem(CUSTOMER_ORDERS_STORAGE_KEY);
        const existing: StoredCustomerOrder[] = existingRaw ? JSON.parse(existingRaw) : [];
        const newOrder: StoredCustomerOrder = {
          orderNumber: orderNum,
          createdAt: new Date().toISOString(),
          customerName: fullName,
          total,
          paymentMethod,
          status: 'Confirmed',
          items: items.map((i) => ({
            name: i.product.name,
            quantity: i.quantity,
            price: i.product.price,
          })),
        };
        localStorage.setItem(
          CUSTOMER_ORDERS_STORAGE_KEY,
          JSON.stringify([newOrder, ...(Array.isArray(existing) ? existing : [])])
        );
      } catch {
        // Ignore storage quota errors
      }
      setCompletedOrderNumber(orderNum);
      clearCart();
      setIsSubmitting(false);
      success('Order Placed Successfully!', `Simulated order ${orderNum} confirmed.`);
    }, 1200);
  };

  // Order confirmation view
  if (completedOrderNumber) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <SuccessState
          title="Stationery Order Confirmed!"
          description={`Thank you, ${fullName}! Your order has been placed in our simulated store system. A receipt copy would normally be dispatched to ${email}.`}
          referenceNumber={completedOrderNumber}
          actionText="Continue Shopping"
          onAction={() => navigate('/')}
          secondaryActionText="View in Admin Orders"
          onSecondaryAction={() => navigate('/admin/orders')}
        />

        {/* Simulated Receipt Preview Card */}
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <span className="text-xs font-semibold uppercase text-[#64748B]">Order Summary Snapshot</span>
            <button
              type="button"
              onClick={() => window.print()}
              className="text-xs text-[#2563EB] hover:text-[#173B68] flex items-center gap-1 font-medium"
            >
              <Printer className="w-3.5 h-3.5" /> Print Receipt
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs text-[#64748B]">
            <div>
              <p className="font-semibold text-[#172033] mb-1">Delivery Address:</p>
              <p>{fullName}</p>
              <p>{street}</p>
              <p>{city}, {state} - {pincode}</p>
              <p className="mt-1">Phone: {phone}</p>
            </div>
            <div>
              <p className="font-semibold text-[#172033] mb-1">Payment Information:</p>
              <p className="capitalize">Method: <strong className="text-[#172033]">{paymentMethod === 'upi' ? 'UPI (Google Pay / PhonePe)' : paymentMethod}</strong></p>
              {paymentMethod === 'upi' && <p>VPA: {upiId}</p>}
              <p className="text-[#15803D] font-medium mt-1">Status: Simulated Paid</p>
              <p className="text-[#64748B] mt-1">Estimated Dispatch: Within 24 Hours</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      
      {/* Checkout Header */}
      <div>
        <Link to="/cart" className="inline-flex items-center gap-1.5 text-xs text-[#2563EB] hover:text-[#173B68] hover:underline mb-2 font-medium">
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Cart
        </Link>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#173B68]">
          Secure Checkout
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
          Provide your shipping details and select your preferred payment mode.
        </p>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Form Details */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Section 1: Customer Contact */}
          <div className="bg-white p-6 rounded-xl border border-[#E2E8F0] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#173B68] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#173B68] text-white text-xs flex items-center justify-center font-mono">1</span>
              Contact Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-[#172033] block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[#172033] block mb-1">Phone Number (SMS updates)</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] font-mono text-[#172033]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-[#172033] block mb-1">Email Address (for GST invoice)</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033]"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Delivery Address */}
          <div className="bg-white p-6 rounded-xl border border-[#E2E8F0] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#173B68] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#173B68] text-white text-xs flex items-center justify-center font-mono">2</span>
              Delivery Address (India)
            </h2>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[#172033] block mb-1">House / Flat / Office &amp; Street</label>
                <input
                  type="text"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-medium text-[#172033] block mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033]"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-[#172033] block mb-1">State</label>
                  <input
                    type="text"
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] text-[#172033]"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-[#172033] block mb-1">PIN Code</label>
                  <input
                    type="text"
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3 py-2 border border-[#E2E8F0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563EB] font-mono text-[#172033]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Payment Method Selection */}
          <div className="bg-white p-6 rounded-xl border border-[#E2E8F0] shadow-xs space-y-4">
            <h2 className="text-base font-bold text-[#173B68] flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-[#173B68] text-white text-xs flex items-center justify-center font-mono">3</span>
              Payment Method
            </h2>

            <div className="space-y-3">
              
              {/* Option: UPI */}
              <label 
                className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'upi'
                    ? 'border-[#2563EB] bg-[#EFF6FF] ring-2 ring-[#2563EB]/20'
                    : 'border-[#E2E8F0] hover:border-[#93C5FD]'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'upi'}
                  onChange={() => setPaymentMethod('upi')}
                  className="mt-1 text-[#2563EB] focus:ring-[#2563EB]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-[#172033] flex items-center gap-1.5">
                      <QrCode className="w-4 h-4 text-[#2563EB]" />
                      UPI (Google Pay / PhonePe / Paytm / BHIM)
                    </span>
                    <Badge variant="success" size="sm">Instant &bull; 0% Fee</Badge>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">
                    Pay using simulated UPI Virtual Payment Address or scan code.
                  </p>
                  
                  {paymentMethod === 'upi' && (
                    <div className="mt-3 pt-3 border-t border-[#DBEAFE] flex gap-2">
                      <input
                        type="text"
                        placeholder="yourname@upi"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="text-xs px-3 py-1.5 border border-[#E2E8F0] rounded-lg flex-1 bg-white font-mono text-[#172033] focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                      <span className="text-[11px] text-[#64748B] self-center">Demo VPA</span>
                    </div>
                  )}
                </div>
              </label>

              {/* Option: Cash on Delivery / Counter Pickup */}
              <label 
                className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'cash'
                    ? 'border-[#2563EB] bg-[#EFF6FF] ring-2 ring-[#2563EB]/20'
                    : 'border-[#E2E8F0] hover:border-[#93C5FD]'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'cash'}
                  onChange={() => setPaymentMethod('cash')}
                  className="mt-1 text-[#2563EB] focus:ring-[#2563EB]"
                />
                <div className="flex-1">
                  <span className="font-semibold text-sm text-[#172033] flex items-center gap-1.5">
                    <Banknote className="w-4 h-4 text-[#15803D]" />
                    Cash on Delivery / Store Counter Payment
                  </span>
                  <p className="text-xs text-[#64748B] mt-1">
                    Pay cash upon delivery at your doorstep or when picking up at our Medchal store counter.
                  </p>
                </div>
              </label>

              {/* Option: Card / Netbanking (Future Phase 2 placeholder) */}
              <div className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] opacity-80 flex items-start gap-3">
                <CreditCard className="w-4 h-4 text-[#64748B] mt-1" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm text-[#64748B]">
                      Credit / Debit Card &amp; Netbanking
                    </span>
                    <Badge variant="neutral" size="sm">Phase 2 Gateway</Badge>
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Razorpay / Cashfree integration planned for Phase 2 backend.
                  </p>
                </div>
              </div>

            </div>

            {/* Prototype notice in payment box */}
            <div className="p-3 bg-[#EFF6FF] rounded-lg border border-[#DBEAFE] text-xs text-[#173B68] flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
              <span>
                <strong>Frontend Prototype:</strong> No real bank charges or OTP deductions occur.
              </span>
            </div>

          </div>

        </div>

        {/* Right Column: Order Summary & Place Order */}
        <div className="lg:col-span-5 space-y-4">
          <div className="glass-panel bg-white/95 p-6 rounded-xl border border-[#E2E8F0] shadow-xs space-y-5 sticky top-24">
            <h2 className="text-lg font-bold text-[#173B68] border-b border-[#E2E8F0] pb-3">
              Order Breakdown
            </h2>

            {/* Items mini list */}
            <div className="max-h-60 overflow-y-auto divide-y divide-[#E2E8F0]/70 pr-1 space-y-2">
              {items.map((it) => (
                <div key={it.product.id} className="pt-2 first:pt-0 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 flex-1 min-w-0 pr-2">
                    <img
                      src={it.product.images[0]}
                      alt={it.product.name}
                      className="w-10 h-10 rounded object-cover bg-[#F8FAFC] border border-[#E2E8F0] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-[#172033] truncate">{it.product.name}</p>
                      <p className="text-[#64748B]">Qty: {it.quantity} &bull; ₹{it.product.price} each</p>
                    </div>
                  </div>
                  <span className="font-semibold text-[#172033] shrink-0">
                    ₹{(it.product.price * it.quantity).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            {/* Cost Summary */}
            <div className="pt-3 border-t border-[#E2E8F0] space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between text-[#64748B]">
                <span>Items Subtotal</span>
                <span className="text-[#172033]">₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>GST Tax</span>
                <span className="text-[#172033]">₹{tax.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-[#64748B]">
                <span>Delivery</span>
                <span>{shipping === 0 ? <strong className="text-[#15803D]">FREE</strong> : `₹${shipping}`}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#15803D] font-medium">
                  <span>Discount</span>
                  <span>-₹{discount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="pt-3 border-t border-[#E2E8F0] flex justify-between font-bold text-base sm:text-lg text-[#172033]">
                <span>Total Amount</span>
                <span className="text-[#173B68]">₹{total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              isLoading={isSubmitting}
            >
              {isSubmitting ? 'Placing Simulated Order...' : `Place Mock Order (₹${total.toLocaleString('en-IN')})`}
            </Button>

            <p className="text-[11px] text-center text-slate-400 leading-tight">
              By confirming, you test the Phase 1 simulated checkout pipeline.
            </p>
          </div>
        </div>

      </form>

    </div>
  );
};
