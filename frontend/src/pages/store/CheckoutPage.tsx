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

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { items, subtotal, tax, shipping, discount, total, clearCart } = useCart();
  const { user } = useAuth();
  const { success } = useToast();

  // Form states
  const [fullName, setFullName] = useState(user?.name || 'Rahul Sharma');
  const [email, setEmail] = useState(user?.email || 'rahul.sharma@example.in');
  const [phone, setPhone] = useState(user?.phone || '+91 98450 12345');
  const [street, setStreet] = useState('Flat 402, Green Glen Layout, Bellandur');
  const [city, setCity] = useState('Bengaluru');
  const [state, setState] = useState('Karnataka');
  const [pincode, setPincode] = useState('560103');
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
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-semibold uppercase text-slate-500">Order Summary Snapshot</span>
            <button
              type="button"
              onClick={() => window.print()}
              className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-medium"
            >
              <Printer className="w-3.5 h-3.5" /> Print Receipt
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs text-slate-600">
            <div>
              <p className="font-semibold text-slate-800 mb-1">Delivery Address:</p>
              <p>{fullName}</p>
              <p>{street}</p>
              <p>{city}, {state} - {pincode}</p>
              <p className="mt-1">Phone: {phone}</p>
            </div>
            <div>
              <p className="font-semibold text-slate-800 mb-1">Payment Information:</p>
              <p className="capitalize">Method: <strong>{paymentMethod === 'upi' ? 'UPI (Google Pay / PhonePe)' : paymentMethod}</strong></p>
              {paymentMethod === 'upi' && <p>VPA: {upiId}</p>}
              <p className="text-emerald-600 font-medium mt-1">Status: Simulated Paid</p>
              <p className="text-slate-400 mt-1">Estimated Dispatch: Within 24 Hours</p>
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
        <Link to="/cart" className="inline-flex items-center gap-1.5 text-xs text-indigo-600 hover:underline mb-2 font-medium">
          <ArrowLeft className="w-3.5 h-3.5" /> Return to Cart
        </Link>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
          Secure Checkout
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          Provide your shipping details and select your preferred payment mode.
        </p>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Form Details */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Section 1: Customer Contact */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs flex items-center justify-center font-mono">1</span>
              Contact Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">Phone Number (SMS updates)</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-slate-700 block mb-1">Email Address (for GST invoice)</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Delivery Address */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs flex items-center justify-center font-mono">2</span>
              Delivery Address (India)
            </h2>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">House / Flat / Office &amp; Street</label>
                <input
                  type="text"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">State</label>
                  <input
                    type="text"
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">PIN Code</label>
                  <input
                    type="text"
                    required
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="w-full text-xs sm:text-sm px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Payment Method Selection */}
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs flex items-center justify-center font-mono">3</span>
              Payment Method
            </h2>

            <div className="space-y-3">
              
              {/* Option: UPI */}
              <label 
                className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'upi'
                    ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'upi'}
                  onChange={() => setPaymentMethod('upi')}
                  className="mt-1 text-indigo-600 focus:ring-indigo-500"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-slate-800 flex items-center gap-1.5">
                      <QrCode className="w-4 h-4 text-indigo-600" />
                      UPI (Google Pay / PhonePe / Paytm / BHIM)
                    </span>
                    <Badge variant="success" size="sm">Instant &bull; 0% Fee</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Pay using simulated UPI Virtual Payment Address or scan code.
                  </p>
                  
                  {paymentMethod === 'upi' && (
                    <div className="mt-3 pt-3 border-t border-indigo-100 flex gap-2">
                      <input
                        type="text"
                        placeholder="yourname@upi"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="text-xs px-3 py-1.5 border border-slate-300 rounded-lg flex-1 bg-white font-mono"
                      />
                      <span className="text-[11px] text-slate-400 self-center">Demo VPA</span>
                    </div>
                  )}
                </div>
              </label>

              {/* Option: Cash on Delivery / Counter Pickup */}
              <label 
                className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'cash'
                    ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  checked={paymentMethod === 'cash'}
                  onChange={() => setPaymentMethod('cash')}
                  className="mt-1 text-indigo-600 focus:ring-indigo-500"
                />
                <div className="flex-1">
                  <span className="font-semibold text-sm text-slate-800 flex items-center gap-1.5">
                    <Banknote className="w-4 h-4 text-emerald-600" />
                    Cash on Delivery / Store Counter Payment
                  </span>
                  <p className="text-xs text-slate-500 mt-1">
                    Pay cash upon delivery at your doorstep or when picking up at our Indiranagar store counter.
                  </p>
                </div>
              </label>

              {/* Option: Card / Netbanking (Future Phase 2 placeholder) */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 opacity-80 flex items-start gap-3">
                <CreditCard className="w-4 h-4 text-slate-400 mt-1" />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm text-slate-600">
                      Credit / Debit Card &amp; Netbanking
                    </span>
                    <Badge variant="neutral" size="sm">Phase 2 Gateway</Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Razorpay / Cashfree integration planned for Phase 2 backend.
                  </p>
                </div>
              </div>

            </div>

            {/* Prototype notice in payment box */}
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Frontend Prototype:</strong> No real bank charges or OTP deductions occur.
              </span>
            </div>

          </div>

        </div>

        {/* Right Column: Order Summary & Place Order */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-xs space-y-5 sticky top-24">
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
              Order Breakdown
            </h2>

            {/* Items mini list */}
            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 pr-1 space-y-2">
              {items.map((it) => (
                <div key={it.product.id} className="pt-2 first:pt-0 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 flex-1 min-w-0 pr-2">
                    <img
                      src={it.product.images[0]}
                      alt={it.product.name}
                      className="w-10 h-10 rounded object-cover bg-slate-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 truncate">{it.product.name}</p>
                      <p className="text-slate-400">Qty: {it.quantity} &bull; ₹{it.product.price} each</p>
                    </div>
                  </div>
                  <span className="font-semibold text-slate-800 shrink-0">
                    ₹{(it.product.price * it.quantity).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            {/* Cost Summary */}
            <div className="pt-3 border-t border-slate-100 space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>GST Tax</span>
                <span>₹{tax.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span>{shipping === 0 ? <strong className="text-emerald-600">FREE</strong> : `₹${shipping}`}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Discount</span>
                  <span>-₹{discount.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="pt-3 border-t border-slate-200 flex justify-between font-bold text-base sm:text-lg text-slate-900">
                <span>Total Amount</span>
                <span className="text-indigo-700">₹{total.toLocaleString('en-IN')}</span>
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
