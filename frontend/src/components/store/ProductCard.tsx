import React from 'react';
import { Link } from 'react-router-dom';
import { Star, ShoppingBag, Eye, AlertCircle } from 'lucide-react';
import type { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { handleProductImageError } from '../../utils/imageFallback';
import { formatInrPrice } from '../../utils/format';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
  /** Compact layout for 6-column Popular Products desktop row & 2-col mobile grid */
  variant?: 'default' | 'compact';
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onQuickView,
  variant = 'default',
}) => {
  const { addToCart } = useCart();

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const isLowStock = product.stock <= product.lowStockThreshold && product.stock > 0;
  const isOutOfStock = product.stock === 0;
  const isDeactivated = product.isActive === false;
  const isCompact = variant === 'compact';

  return (
    <article className="group bg-white rounded-2xl border border-[#DFE6F0] overflow-hidden shadow-[0_4px_14px_rgba(8,43,89,0.04)] hover:shadow-[0_10px_28px_rgba(8,43,89,0.10)] hover:border-[#0D4380]/45 hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-full min-w-0">
      {/* Product Image */}
      <div
        className={`relative ${
          isCompact ? 'aspect-square' : 'aspect-4/3'
        } bg-[#F5F7FB] overflow-hidden border-b border-[#DFE6F0]/70`}
      >
        <Link to={`/product/${product.id}`} className="block w-full h-full">
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover object-center group-hover:scale-[1.04] transition-transform duration-300"
            onError={handleProductImageError}
          />
        </Link>

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1 items-start pointer-events-none">
          {product.isBestSeller && (
            <span className="bg-[#082B59] text-white text-[10px] font-semibold px-2 py-0.5 rounded-full shadow-xs">
              Popular
            </span>
          )}
          {discountPercent > 0 && (
            <span className="bg-[#F4B942] text-[#061D40] text-[10px] font-bold px-2 py-0.5 rounded-full shadow-xs">
              {discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Quick View Overlay */}
        {onQuickView && (
          <div className="absolute inset-0 bg-[#082B59]/15 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex items-center justify-center p-3 pointer-events-none">
            <button
              type="button"
              onClick={() => onQuickView(product)}
              className="pointer-events-auto bg-white/95 text-[#082B59] border border-[#DFE6F0] text-xs font-semibold px-3 py-1.5 rounded-xl shadow-md hover:bg-[#F5F7FB] flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0D4380]"
            >
              <Eye className="w-3.5 h-3.5 text-[#0D4380]" />
              <span>Quick View</span>
            </button>
          </div>
        )}
      </div>

      {/* Product Details */}
      <div
        className={`${
          isCompact ? 'p-2.5 sm:p-3 gap-2' : 'p-3 sm:p-4 gap-2.5'
        } flex flex-col flex-1 justify-between min-w-0`}
      >
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-1.5 text-[10px] text-[#5B6E8C] mb-1 min-w-0">
            <span className="font-semibold text-[#0D4380] uppercase tracking-wider truncate">
              {product.brand}
            </span>
            {!isCompact && (
              <span className="capitalize text-[#5B6E8C] truncate text-right hidden sm:inline">
                {product.category.replaceAll('-', ' ')}
              </span>
            )}
          </div>

          <h3
            className={`font-semibold text-[#142B4D] ${
              isCompact ? 'text-xs sm:text-[13px]' : 'text-xs sm:text-sm'
            } line-clamp-2 hover:text-[#0D4380] transition-colors leading-snug`}
          >
            <Link
              to={`/product/${product.id}`}
              className="focus:outline-none focus-visible:underline"
            >
              {product.name}
            </Link>
          </h3>

          {!isCompact && (
            <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
              <div className="flex items-center text-[#F4B942]">
                <Star className="w-3 h-3 fill-current" />
                <span className="text-[11px] font-bold text-[#142B4D] ml-0.5">
                  {product.rating}
                </span>
              </div>
              <span className="text-[#5B6E8C] text-[11px]">({product.reviewCount})</span>

              {isLowStock && (
                <span className="ml-auto text-[10px] text-[#DC2626] font-medium flex items-center gap-0.5">
                  <AlertCircle className="w-3 h-3 shrink-0" /> {product.stock} left
                </span>
              )}
            </div>
          )}
        </div>

        {/* Price & Add to Cart Action */}
        <div className="pt-2 border-t border-[#DFE6F0] flex flex-wrap items-center justify-between gap-1.5 mt-auto">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1 flex-wrap">
              <span
                className={`${
                  isCompact ? 'text-sm sm:text-base' : 'text-sm sm:text-lg'
                } font-bold text-[#082B59]`}
              >
                {formatInrPrice(product.price)}
              </span>
              {product.unit && !isCompact && (
                <span className="text-[11px] text-[#5B6E8C] font-medium">/{product.unit}</span>
              )}
            </div>
            {!isCompact && (
              <span className="text-[10px] text-[#5B6E8C] block">Incl. of GST</span>
            )}
          </div>

          <button
            type="button"
            disabled={isOutOfStock || isDeactivated}
            onClick={() => addToCart(product, 1)}
            className={`flex items-center justify-center gap-1 bg-[#082B59] hover:bg-[#0D4380] disabled:bg-slate-200 disabled:text-slate-400 text-white text-[11px] sm:text-xs font-semibold ${
              isCompact ? 'px-2.5 py-1.5 rounded-lg' : 'px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl'
            } transition-all shadow-xs active:scale-[0.97] cursor-pointer disabled:cursor-not-allowed shrink-0 focus:outline-none focus:ring-2 focus:ring-[#0D4380]`}
            aria-label={
              isDeactivated ? `${product.name} is unavailable` : `Add ${product.name} to cart`
            }
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>{isDeactivated ? 'N/A' : isOutOfStock ? 'Sold' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
