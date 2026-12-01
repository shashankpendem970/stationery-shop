import React, { useState } from 'react';
import { X, Star, ShoppingBag, Check, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { Button } from '../common/Button';
import { handleProductImageError } from '../../utils/imageFallback';
import { formatInrPrice } from '../../utils/format';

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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F294A]/55 backdrop-blur-xs animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div 
        className="glass-panel bg-white/95 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl border border-[#E2E8F0] relative animate-in zoom-in-95 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-white border border-[#E2E8F0] flex items-center justify-center text-[#64748B] hover:text-[#173B68] hover:bg-[#EFF6FF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="overflow-y-auto p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {/* Image */}
          <div className="aspect-square rounded-xl overflow-hidden bg-white border border-[#E2E8F0] p-2">
            <img
              src={product.images[0]}
              alt={product.name}
              onError={handleProductImageError}
              className="w-full h-full object-cover rounded-lg"
            />
          </div>

          {/* Details */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#2563EB] font-semibold uppercase tracking-wider mb-1">
                <span>{product.brand}</span>
                <span>•</span>
                <span className="capitalize">{product.category.replace('-', ' ')}</span>
              </div>

              <h2 id="modal-title" className="text-lg font-bold text-[#172033] mb-2 leading-snug">
                {product.name}
              </h2>

              <div className="flex items-center gap-2 mb-3">
                <div className="flex items-center text-[#2563EB]">
                  <Star className="w-4 h-4 fill-current" />
                  <span className="text-sm font-bold text-[#172033] ml-1">{product.rating}</span>
                </div>
                <span className="text-xs text-[#64748B]">({product.reviewCount} customer reviews)</span>
              </div>

              <div className="flex items-baseline gap-2 mb-4">
                <span className="text-2xl font-bold text-[#173B68]">
                  {formatInrPrice(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-sm text-[#64748B] line-through">
                    {formatInrPrice(product.originalPrice)}
                  </span>
                )}
                <span className="text-xs text-[#15803D] font-medium">Inclusive of GST</span>
              </div>

              <p className="text-xs text-[#64748B] leading-relaxed mb-4">
                {product.description}
              </p>

              {/* Key Features List */}
              <div className="mb-4">
                <p className="text-xs font-semibold text-[#172033] mb-1.5">Highlights:</p>
                <ul className="text-xs text-[#64748B] space-y-1">
                  {product.features.slice(0, 3).map((feat, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-[#15803D] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Quantity Selector & Add to Cart */}
            <div className="pt-4 border-t border-[#E2E8F0] space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center border border-[#E2E8F0] bg-white rounded-lg">
                  <button
                    type="button"
                    disabled={quantity <= 1 || isOutOfStock || isDeactivated}
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="px-3 py-1.5 text-[#173B68] hover:bg-[#EFF6FF] disabled:opacity-40 rounded-l-lg transition-colors"
                  >
                    -
                  </button>
                  <span className="px-3 py-1.5 text-sm font-semibold text-[#172033] min-w-[32px] text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= product.stock || isOutOfStock || isDeactivated}
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    className="px-3 py-1.5 text-[#173B68] hover:bg-[#EFF6FF] disabled:opacity-40 rounded-r-lg transition-colors"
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

              <div className="flex items-center justify-between text-[11px] text-[#64748B] pt-1">
                <span className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-[#2563EB]" /> Free delivery over ₹499
                </span>
                <Link
                  to={`/product/${product.id}`}
                  onClick={onClose}
                  className="text-[#2563EB] hover:text-[#173B68] hover:underline font-medium"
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
