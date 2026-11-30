import React from 'react';
import { Link } from 'react-router-dom';
import { Star, ShoppingBag, Eye, AlertCircle } from 'lucide-react';
import type { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { Badge } from '../common/Badge';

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
    <article className="group bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all duration-200 flex flex-col h-full">
      {/* Product Image Container */}
      <div className="relative aspect-4/3 bg-slate-100 overflow-hidden">
        <img
          src={product.images[0]}
          alt={product.name}
          loading="lazy"
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            // High-reliability SVG fallback if external image fails
            (e.target as HTMLImageElement).src = 
              'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=600&q=80';
          }}
        />

        {/* Badges on top of image */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 items-start">
          {product.isBestSeller && (
            <Badge variant="warning" size="sm">
              ★ Best Seller
            </Badge>
          )}
          {discountPercent > 0 && (
            <span className="bg-rose-600 text-white text-[11px] font-bold px-2 py-0.5 rounded-full shadow-xs">
              {discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Quick View Overlay Button */}
        {onQuickView && (
          <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-4">
            <button
              type="button"
              onClick={() => onQuickView(product)}
              className="bg-white/95 text-slate-800 text-xs font-semibold px-3 py-2 rounded-lg shadow-md hover:bg-white flex items-center gap-1.5 transition-transform active:scale-95"
            >
              <Eye className="w-3.5 h-3.5 text-indigo-600" /> Quick View
            </button>
          </div>
        )}
      </div>

      {/* Product Content Details */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          {/* Brand & Category */}
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span className="font-semibold text-indigo-600 uppercase tracking-wider text-[10px]">
              {product.brand}
            </span>
            <span className="capitalize text-slate-400 text-[11px]">
              {product.category.replace('-', ' ')}
            </span>
          </div>

          {/* Product Name */}
          <h3 className="font-medium text-slate-900 text-sm line-clamp-2 hover:text-indigo-600 transition-colors leading-snug">
            <Link to={`/product/${product.id}`}>
              {product.name}
            </Link>
          </h3>

          {/* Rating */}
          <div className="flex items-center gap-1.5 mt-2">
            <div className="flex items-center text-amber-500">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span className="text-xs font-bold text-slate-700 ml-1">{product.rating}</span>
            </div>
            <span className="text-slate-400 text-xs">({product.reviewCount})</span>

            {isLowStock && (
              <span className="ml-auto text-[11px] text-amber-600 font-medium flex items-center gap-0.5">
                <AlertCircle className="w-3 h-3" /> Only {product.stock} left
              </span>
            )}
          </div>
        </div>

        {/* Price & Add to Cart Action */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 mt-auto">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-900">
                ₹{product.price.toLocaleString('en-IN')}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-xs text-slate-400 line-through">
                  ₹{product.originalPrice.toLocaleString('en-IN')}
                </span>
              )}
            </div>
            <span className="text-[10px] text-slate-400 block">Incl. of all taxes</span>
          </div>

          <button
            type="button"
            disabled={isOutOfStock || isDeactivated}
            onClick={() => addToCart(product, 1)}
            className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-xs font-medium px-3 py-2 rounded-lg transition-colors shadow-xs active:scale-95 cursor-pointer disabled:cursor-not-allowed"
            aria-label={isDeactivated ? `${product.name} is unavailable` : `Add ${product.name} to cart`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span className="hidden xs:inline">{isDeactivated ? 'Unavailable' : isOutOfStock ? 'Sold Out' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
};
