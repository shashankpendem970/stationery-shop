import React, { useState } from 'react';
import { X, Star, ShoppingBag, Check, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { Button } from '../common/Button';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({ product, onClose }) => {
  const { addToCart } = useCart();
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const isOutOfStock = product.stock <= 0;
  const isDeactivated = product.isActive === false;

  const handleAdd = () => {
    if (isOutOfStock || isDeactivated) return;
    addToCart(product, quantity);
    onClose();
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div 
        className="bg-white rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-200 relative animate-in zoom-in-95 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white/90 border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-850 hover:bg-slate-100 transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Image */}
          <div className="aspect-square rounded-xl overflow-hidden bg-slate-100 border border-slate-100">
            <img
              src={product.images[0]}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Details */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-indigo-600 font-semibold uppercase tracking-wider mb-1">
                <span>{product.brand}</span>
                <span>•</span>
                <span className="capitalize">{product.category.replace('-', ' ')}</span>
              </div>

              <h2 id="modal-title" className="text-lg font-bold text-slate-900 mb-2 leading-snug">
                {product.name}
              </h2>

              <div className="flex items-center gap-2 mb-3">
                <div className="flex items-center text-amber-500">
                  <Star className="w-4 h-4 fill-current" />
                  <span className="text-sm font-bold text-slate-800 ml-1">{product.rating}</span>
                </div>
                <span className="text-xs text-slate-400">({product.reviewCount} customer reviews)</span>
              </div>

              <div className="flex items-baseline gap-2 mb-4">
                <span className="text-2xl font-bold text-slate-900">
                  ₹{product.price.toLocaleString('en-IN')}
                </span>
                {product.originalPrice && (
                  <span className="text-sm text-slate-400 line-through">
                    ₹{product.originalPrice.toLocaleString('en-IN')}
                  </span>
                )}
                <span className="text-xs text-emerald-600 font-medium">Inclusive of GST</span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                {product.description}
              </p>

              {/* Key Features List */}
              <div className="mb-4">
                <p className="text-xs font-semibold text-slate-700 mb-1.5">Highlights:</p>
                <ul className="text-xs text-slate-600 space-y-1">
                  {product.features.slice(0, 3).map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Quantity Selector & Add to Cart */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-slate-300 rounded-lg">
                  <button
                    type="button"
                    disabled={quantity <= 1 || isOutOfStock || isDeactivated}
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 rounded-l-lg transition-colors"
                  >
                    -
                  </button>
                  <span className="px-3 py-1.5 text-sm font-semibold text-slate-800 min-w-[32px] text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= product.stock || isOutOfStock || isDeactivated}
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 rounded-r-lg transition-colors"
                  >
                    +
                  </button>
                </div>

                <Button
                  variant="primary"
                  className="flex-1"
                  disabled={isOutOfStock || isDeactivated}
                  leftIcon={<ShoppingBag className="w-4 h-4" />}
                  onClick={handleAdd}
                >
                  {isOutOfStock
                    ? 'Out of Stock'
                    : isDeactivated
                    ? 'Item Unavailable'
                    : `Add to Cart (₹${(product.price * quantity).toLocaleString('en-IN')})`}
                </Button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-indigo-500" /> Free delivery over ₹499
                </span>
                <Link
                  to={`/product/${product.id}`}
                  onClick={onClose}
                  className="text-indigo-600 hover:underline font-medium"
                >
                  View full specifications &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
