import React from 'react';
import { Link } from 'react-router-dom';
import { Star, ShoppingBag, Eye, AlertCircle } from 'lucide-react';
import type { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { Badge } from '../common/Badge';
import { handleProductImageError } from '../../utils/imageFallback';
import { formatInrPrice } from '../../utils/format';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onQuickView }) => {
  const { addToCart } = useCart();

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const isLowStock = product.stock <= product.lowStockThreshold && product.stock > 0;
  const isOutOfStock = product.stock === 0;
  const isDeactivated = product.isActive === false;

  return (
    <article className="group bg-white rounded-2xl border border-[#E2E8F0] overflow-hidden shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-full">
      {/* Product Image Container */}
      <div className="relative aspect-4/3 bg-[#F8FAFC] overflow-hidden border-b border-[#E2E8F0]/60">
        <img
          src={product.images[0]}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
          onError={handleProductImageError}
        />

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start">
          {product.isBestSeller && (
            <Badge variant="primary" size="sm">
              Best Seller
            </Badge>
          )}
          {discountPercent > 0 && (
            <span className="bg-[#2563EB] text-white text-[11px] font-bold px-2 py-0.5 rounded-full shadow-xs">
              {discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Quick View Overlay */}
        {onQuickView && (
          <div className="absolute inset-0 bg-[#173B68]/15 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-4">
            <button
              type="button"
              onClick={() => onQuickView(product)}
              className="bg-white/95 text-[#173B68] border border-[#E2E8F0] text-xs font-semibold px-3.5 py-2 rounded-xl shadow-md hover:bg-[#EFF6FF] flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            >
              <Eye className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>Quick View</span>
            </button>
          </div>
        )}
      </div>

      {/* Product Details */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] mb-1 min-w-0">
            <span className="font-semibold text-[#2563EB] uppercase tracking-wider text-[10px] shrink-0">
              {product.brand}
            </span>
            <span className="capitalize text-[#64748B] text-[11px] truncate text-right">
              {product.category.replaceAll('-', ' ')}
            </span>
          </div>

          <h3 className="font-semibold text-[#172033] text-sm line-clamp-2 hover:text-[#2563EB] transition-colors leading-snug">
            <Link
              to={`/product/${product.id}`}
              className="focus:outline-none focus-visible:underline"
            >
              {product.name}
            </Link>
          </h3>

          <div className="flex items-center gap-1.5 mt-2">
            <div className="flex items-center text-[#2563EB]">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span className="text-xs font-bold text-[#172033] ml-1">{product.rating}</span>
            </div>
            <span className="text-[#64748B] text-xs">({product.reviewCount})</span>

            {isLowStock && (
              <span className="ml-auto text-[11px] text-[#DC2626] font-medium flex items-center gap-0.5">
                <AlertCircle className="w-3 h-3" /> Only {product.stock} left
              </span>
            )}
          </div>
        </div>

        {/* Price & Add to Cart Action */}
        <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2 mt-auto">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1 flex-wrap">
              <span className="text-lg font-bold text-[#172033]">
                {formatInrPrice(product.price)}
              </span>
              {product.unit && (
                <span className="text-xs text-[#64748B] font-medium">/{product.unit}</span>
              )}
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-[#64748B] line-through">
                  {formatInrPrice(product.originalPrice)}
                </span>
              )}
            </div>
            <span className="text-[10px] text-[#64748B] block">Incl. of all taxes</span>
          </div>

          <button
            type="button"
            disabled={isOutOfStock || isDeactivated}
            onClick={() => addToCart(product, 1)}
            className="flex items-center justify-center gap-1.5 bg-[#173B68] hover:bg-[#122F54] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold px-3.5 py-2.5 sm:py-2 min-h-[38px] rounded-xl transition-all shadow-xs active:scale-[0.97] cursor-pointer disabled:cursor-not-allowed shrink-0 focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:ring-offset-1"
            aria-label={isDeactivated ? `${product.name} is unavailable` : `Add ${product.name} to cart`}
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>{isDeactivated ? 'Unavailable' : isOutOfStock ? 'Sold Out' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
