import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  Star, 
  ShoppingBag, 
  Check, 
  Truck, 
  ShieldCheck, 
  RotateCcw, 
  AlertCircle,
  Loader2
} from 'lucide-react';
import { MOCK_PRODUCTS } from '../../data/mockData';
import { useCart } from '../../context/CartContext';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ProductCard } from '../../components/store/ProductCard';
import { EmptyState } from '../../components/common/StateView';
import { productsApi, toFrontendProduct } from '../../api/client';
import type { Product } from '../../types';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'specs' | 'reviews' | 'shipping'>('specs');

  useEffect(() => {
    let isMounted = true;
    if (!id) return;

    productsApi.getById(id)

      .then((data) => {
        if (!isMounted) return;
        const converted = toFrontendProduct(data);
        setProduct(converted);
        setSelectedImage(converted.images[0] || '');

        // Fetch related products in the same category
        productsApi.getAll({ category: converted.category, limit: 5 })
          .then((res) => {
            if (!isMounted) return;
            setRelatedProducts(
              res.products
                .filter((p) => p.id !== data.id)
                .slice(0, 4)
                .map(toFrontendProduct)
            );
          })
          .catch(() => {});
      })
      .catch(() => {
        if (!isMounted) return;
        const fallback = MOCK_PRODUCTS.find((p) => p.id === id || p.slug === id);
        if (fallback) {
          setProduct(fallback);
          setSelectedImage(fallback.images[0] || '');
        } else {
          setProduct(null);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <span className="text-sm font-medium">Loading stationery specifications...</span>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <EmptyState
          title="Product Not Found"
          description="The stationery item you are looking for does not exist or has been discontinued."
          actionText="Back to Storefront"
          onAction={() => navigate('/')}
        />
      </div>
    );
  }

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  const isLowStock = product.stock <= product.lowStockThreshold && product.stock > 0;
  const isOutOfStock = product.stock === 0;
  const isDeactivated = product.isActive === false;

  const handleAddToCart = () => {
    if (isOutOfStock || isDeactivated) return;
    addToCart(product, quantity);
  };

  const handleBuyNow = () => {
    if (isOutOfStock || isDeactivated) return;
    addToCart(product, quantity);
    navigate('/checkout');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-12">
      
      {/* Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-indigo-600 transition-colors">Home</Link>
        <span>/</span>
        <Link to={`/?category=${product.category}`} className="capitalize hover:text-indigo-600 transition-colors">
          {product.category.replace('-', ' ')}
        </Link>
        <span>/</span>
        <span className="text-slate-800 font-medium truncate max-w-xs">{product.name}</span>
      </nav>

      {/* Main Product Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-xs">
        
        {/* Left Column: Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-square bg-slate-50 rounded-xl overflow-hidden border border-slate-200 relative group">
            <img
              src={selectedImage || product.images[0]}
              alt={product.name}
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            {discountPercent > 0 && (
              <span className="absolute top-4 left-4 bg-rose-600 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-sm">
                {discountPercent}% OFF
              </span>
            )}
          </div>

          {/* Thumbnails */}
          {product.images.length > 1 && (
            <div className="flex gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                    (selectedImage || product.images[0]) === img
                      ? 'border-indigo-600 ring-2 ring-indigo-100'
                      : 'border-slate-200 hover:border-slate-300 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`Thumbnail ${idx}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Information & Actions */}
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            
            {/* Brand & Category badges */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
                {product.brand}
              </span>
              <span className="text-xs text-slate-400 font-mono">
                SKU: {product.sku}
              </span>
            </div>

            {/* Product Title */}
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 leading-snug">
              {product.name}
            </h1>

            {/* Ratings & Stock */}
            <div className="flex items-center gap-3">
              <div className="flex items-center text-amber-500">
                <Star className="w-4 h-4 fill-current" />
                <span className="text-sm font-bold text-slate-800 ml-1">{product.rating}</span>
              </div>
              <span className="text-xs text-slate-400">({product.reviewCount} verified reviews)</span>
              <span className="text-slate-300">|</span>
              
              {isDeactivated ? (
                <Badge variant="neutral" size="sm">Discontinued</Badge>
              ) : isOutOfStock ? (
                <Badge variant="danger" size="sm">Out of Stock</Badge>
              ) : isLowStock ? (
                <Badge variant="warning" size="sm" className="gap-1">
                  <AlertCircle className="w-3 h-3" /> Only {product.stock} units left
                </Badge>
              ) : (
                <Badge variant="success" size="sm">In Stock ({product.stock} units)</Badge>
              )}
            </div>

            {/* Price Block */}
            <div className="flex items-baseline gap-3 pt-2">
              <span className="text-3xl font-bold text-slate-900">
                ₹{product.price}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-base text-slate-400 line-through">
                  ₹{product.originalPrice}
                </span>
              )}
              <span className="text-xs text-slate-500">
                (Inclusive of {product.gstRate}% GST &bull; HSN: {product.hsnCode})
              </span>
            </div>

            {/* Short Description */}
            <p className="text-slate-600 text-sm leading-relaxed border-t border-slate-100 pt-3">
              {product.description}
            </p>

            {/* Key Features Bullets */}
            {product.features && product.features.length > 0 && (
              <div className="space-y-1.5 pt-2">
                <span className="text-xs font-semibold text-slate-700 uppercase tracking-wider block">
                  Product Highlights
                </span>
                <ul className="text-xs text-slate-600 space-y-1">
                  {product.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

          </div>

          {/* Quantity Selector & Action Buttons */}
          <div className="space-y-4 pt-6 border-t border-slate-200">
            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold text-slate-700">Quantity:</span>
              <div className="flex items-center border border-slate-300 rounded-lg">
                <button
                  type="button"
                  disabled={quantity <= 1 || isOutOfStock || isDeactivated}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 rounded-l-lg"
                >
                  -
                </button>
                <span className="px-4 py-1.5 text-xs font-bold text-slate-800">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={quantity >= product.stock || isOutOfStock || isDeactivated}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="px-3 py-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40 rounded-r-lg"
                >
                  +
                </button>
              </div>
              <span className="text-xs text-slate-400">
                Max {product.stock} units per customer
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Button
                variant="outline"
                size="lg"
                disabled={isOutOfStock || isDeactivated}
                onClick={handleAddToCart}
                leftIcon={<ShoppingBag className="w-4 h-4" />}
              >
                {isDeactivated ? 'Item Unavailable' : 'Add to Cart'}
              </Button>
              <Button
                variant="primary"
                size="lg"
                disabled={isOutOfStock || isDeactivated}
                onClick={handleBuyNow}
              >
                {isDeactivated ? 'Item Unavailable' : 'Buy Now'}
              </Button>
            </div>

            {/* Delivery Assurance */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center text-[11px] text-slate-500">
              <div className="flex flex-col items-center gap-1">
                <Truck className="w-4 h-4 text-indigo-600" />
                <span>Pan-India Courier</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Genuine Brand</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <RotateCcw className="w-4 h-4 text-amber-600" />
                <span>7-Day Replacement</span>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Tabs Section: Specifications, Reviews, Shipping */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <div className="flex border-b border-slate-200 gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => setActiveTab('specs')}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === 'specs'
                ? 'border-indigo-600 text-indigo-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Technical Specifications
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === 'reviews'
                ? 'border-indigo-600 text-indigo-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Customer Reviews ({product.reviewCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('shipping')}
            className={`pb-3 border-b-2 transition-colors ${
              activeTab === 'shipping'
                ? 'border-indigo-600 text-indigo-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Shipping &amp; In-Store Pickup
          </button>
        </div>

        <div className="pt-6">
          {activeTab === 'specs' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-3 gap-x-8 text-xs">
              {product.specifications && Object.entries(product.specifications).map(([key, value]) => (
                <div key={key} className="flex justify-between py-2 border-b border-slate-100">
                  <span className="font-semibold text-slate-500">{key}</span>
                  <span className="text-slate-900 font-medium">{value}</span>
                </div>
              ))}
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="font-semibold text-slate-500">HSN Code</span>
                <span className="text-slate-900 font-medium font-mono">{product.hsnCode}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="font-semibold text-slate-500">GST Slab</span>
                <span className="text-slate-900 font-medium">{product.gstRate}%</span>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-500 italic">
                Verified customer reviews for {product.name} are synchronized with verified order receipts.
              </p>
            </div>
          )}

          {activeTab === 'shipping' && (
            <div className="space-y-3 text-xs text-slate-600 leading-relaxed max-w-2xl">
              <p>
                <strong>Bengaluru Local Delivery:</strong> Same-day dispatch for orders received before 2:00 PM IST. Delivery within 24-48 hours via local logistics partners.
              </p>
              <p>
                <strong>Counter Pickup:</strong> Walk into our Indiranagar store (100ft Road) with your order confirmation reference to collect items in 1 hour with zero shipping charges.
              </p>
              <p>
                <strong>Pan-India Shipping:</strong> Dispatched via India Post Speed Post or DTDC air courier. Flat ₹49 fee on orders under ₹499; completely free above ₹499.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Related Products Section */}
      {relatedProducts.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-serif font-bold text-slate-900">
            Frequently Bought Together in {product.category.replace('-', ' ')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

    </div>
  );
};
