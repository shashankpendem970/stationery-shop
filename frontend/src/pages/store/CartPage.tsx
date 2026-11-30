import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Trash2, 
  ArrowRight, 
  Truck, 
  ShieldCheck, 
  ArrowLeft,
  CheckCircle2
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/StateView';

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { 
    items, 
    cartCount, 
    subtotal, 
    tax, 
    shipping, 
    discount, 
    couponCode, 
    total, 
    updateQuantity, 
    removeFromCart, 
    clearCart,
    applyCoupon,
    removeCoupon
  } = useCart();

  const { success, error } = useToast();
  const [couponInput, setCouponInput] = useState('');

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;

    const ok = applyCoupon(couponInput.trim());
    if (ok) {
      success('Coupon Applied!', `Promo code ${couponInput.toUpperCase()} activated.`);
      setCouponInput('');
    } else {
      error('Invalid Coupon Code', 'Try using demo codes: STUDENT10 or TARINI50');
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <EmptyState
          title="Your Shopping Cart is Empty"
          description="You haven't added any stationery items, notebooks, or pens to your cart yet."
          actionText="Explore Stationery Catalog"
          onAction={() => navigate('/')}
        />
      </div>
    );
  }

  const freeShippingThreshold = 499;
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900">
            Shopping Cart
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Review your selected stationery items and apply student or bulk discount coupons.
          </p>
        </div>

        <button
          type="button"
          onClick={clearCart}
          className="text-xs text-rose-600 hover:text-rose-700 underline font-medium self-start sm:self-auto"
        >
          Clear entire cart
        </button>
      </div>

      {/* Free Shipping Progress Indicator */}
      <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 flex items-center justify-between text-xs sm:text-sm">
        <div className="flex items-center gap-2">
          <Truck className="w-4 h-4 text-indigo-600 shrink-0" />
          {remainingForFreeShipping > 0 ? (
            <span className="text-slate-700">
              Add stationery worth <strong className="text-indigo-700">₹{remainingForFreeShipping}</strong> more to qualify for <strong>Free Delivery</strong>!
            </span>
          ) : (
            <span className="text-emerald-700 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 inline" /> You have qualified for Free Delivery across India!
            </span>
          )}
        </div>
      </div>

      {/* Main Grid: Cart Items & Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Cart Items List */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 shadow-xs overflow-hidden">
            {items.map((item) => (
              <div key={item.product.id} className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                
                {/* Product Thumbnail & Details */}
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                    <img
                      src={item.product.images[0]}
                      alt={item.product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider">
                      {item.product.brand}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-900 leading-snug line-clamp-1">
                      <Link to={`/product/${item.product.id}`} className="hover:text-indigo-600">
                        {item.product.name}
                      </Link>
                    </h3>
                    <p className="text-xs text-slate-400 font-mono">
                      ₹{item.product.price} each &bull; GST {item.product.gstRate}%
                    </p>
                  </div>
                </div>

                {/* Quantity Controls & Line Total */}
                <div className="flex items-center justify-between w-full sm:w-auto gap-6 pl-22 sm:pl-0">
                  <div className="flex items-center border border-slate-300 rounded-lg">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                      className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded-l transition-colors"
                      aria-label="Decrease quantity"
                    >
                      -
                    </button>
                    <span className="px-3 py-1 text-xs font-semibold text-slate-800 min-w-[28px] text-center">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={item.quantity >= item.product.stock}
                      onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                      className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded-r transition-colors disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  <div className="text-right min-w-[80px]">
                    <span className="text-sm font-bold text-slate-900 block">
                      ₹{(item.product.price * item.quantity).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.product.id)}
                    className="text-slate-400 hover:text-rose-600 p-1.5 transition-colors"
                    aria-label={`Remove ${item.product.name} from cart`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

              </div>
            ))}
          </div>

          <div className="flex justify-between items-center pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-indigo-600 hover:text-indigo-800"
            >
              <ArrowLeft className="w-4 h-4" /> Continue Shopping
            </Link>
          </div>
        </div>

        {/* Right Column: Order Summary & Checkout */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
            
            <h2 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">
              Order Summary
            </h2>

            {/* Calculations Breakdown */}
            <div className="space-y-3 text-xs sm:text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({cartCount} items)</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>Estimated GST</span>
                <span>₹{tax.toLocaleString('en-IN')}</span>
              </div>

              <div className="flex justify-between text-slate-600">
                <span>Estimated Shipping</span>
                <span>{shipping === 0 ? <strong className="text-emerald-600">FREE</strong> : `₹${shipping}`}</span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Promo Discount ({couponCode})</span>
                  <span>-₹{discount.toLocaleString('en-IN')}</span>
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline font-bold text-base sm:text-lg text-slate-900">
                <span>Grand Total</span>
                <span className="text-indigo-700">₹{total.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Promo Code Input */}
            <div className="pt-2 border-t border-slate-100">
              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <label htmlFor="coupon-input" className="text-xs font-medium text-slate-700 block">
                  Have a Promo / Student Code?
                </label>
                <div className="flex gap-2">
                  <input
                    id="coupon-input"
                    type="text"
                    placeholder="e.g. STUDENT10"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="flex-1 uppercase text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                  />
                  <Button type="submit" variant="outline" size="sm">
                    Apply
                  </Button>
                </div>
                {couponCode && (
                  <div className="flex items-center justify-between text-[11px] text-emerald-700 bg-emerald-50 p-2 rounded border border-emerald-200">
                    <span>Applied: <strong>{couponCode}</strong></span>
                    <button type="button" onClick={removeCoupon} className="text-rose-600 hover:underline">
                      Remove
                    </button>
                  </div>
                )}
                <p className="text-[11px] text-slate-400">
                  Tip: Use <strong>STUDENT10</strong> for 10% off or <strong>TARINI50</strong> for ₹50 off.
                </p>
              </form>
            </div>

            {/* Checkout Action */}
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              rightIcon={<ArrowRight className="w-4 h-4" />}
              onClick={() => navigate('/checkout')}
            >
              Proceed to Checkout
            </Button>

            <div className="flex items-center justify-center gap-2 text-slate-400 text-xs pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Simulated Prototype Checkout</span>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
};
