import ControlIcon from '../components/ControlIcon';
import { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import RelatedProducts from '../components/RelatedProducts';
import ProductItem from '../components/ProductItem';
import SizeGuideModal from '../components/SizeGuideModal';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { PRODUCT_IMAGE_FALLBACK, handleProductImageError } from '../assets/assets';
import { siteConfig } from '../config/siteConfig';

const Product = () => {
  const { productId } = useParams();
  const {
    products,
    productsLoading,
    formatPrice,
    addToCart,
    wishlist,
    toggleWishlist,
    navigate,
    recentlyViewed,
    recordProductView,
  } = useContext(ShopContext);

  const productData = useMemo(
    () => (products || []).find((item) => item._id === productId) || null,
    [products, productId]
  );

  const [selectedImage, setSelectedImage] = useState('');
  const [size, setSize] = useState('');
  const [zoomOpen, setZoomOpen] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  useDocumentTitle(productData?.name || 'Product');

  useEffect(() => {
    if (productData) {
      const imgs = Array.isArray(productData.image)
        ? productData.image.filter(Boolean)
        : [productData.image].filter(Boolean);
      setSelectedImage(imgs[0] || '');
      setSize('');
      recordProductView(productData._id);
    }
  }, [productData, recordProductView]);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setZoomOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomOpen]);

  const recentProducts = useMemo(() => {
    return (recentlyViewed || [])
      .filter((id) => id !== productId)
      .map((id) => (products || []).find((p) => p._id === id))
      .filter(Boolean)
      .slice(0, 4);
  }, [recentlyViewed, products, productId]);

  if (productsLoading) {
    return (
      <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-[3/4] luxury-skeleton" />
          <div className="lg:col-span-5 space-y-5">
            <div className="h-4 w-24 luxury-skeleton" />
            <div className="h-9 w-3/4 luxury-skeleton" />
            <div className="h-6 w-28 luxury-skeleton" />
            <div className="h-24 w-full luxury-skeleton" />
            <div className="h-12 w-full luxury-skeleton" />
          </div>
        </div>
      </div>
    );
  }

  if (!productData) {
    return (
      <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-20 text-center space-y-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#5B6472]">404 · Unavailable</p>
        <h1 className="font-serif text-4xl font-medium text-[#111827]">Product Not Found</h1>
        <p className="text-sm text-[#5B6472] max-w-md mx-auto">
          The requested garment could not be located or is no longer available in the catalog.
        </p>
        <Link
          to="/collection"
          className="inline-flex items-center justify-center min-h-[44px] px-7 bg-[#111827] text-white text-xs font-medium tracking-[0.14em] uppercase"
        >
          Browse Collection
        </Link>
      </div>
    );
  }

  const images = Array.isArray(productData.image)
    ? productData.image.filter(Boolean)
    : [productData.image].filter(Boolean);
  const activeImg = selectedImage || images[0] || PRODUCT_IMAGE_FALLBACK;
  const isWishlisted = wishlist.includes(productData._id);
  const isSoldOut = Boolean(productData.soldOut);

  const handleBuyNow = async () => {
    if (isSoldOut) return;
    const added = await addToCart(productData._id, size, { openDrawer: false });
    if (added) {
      navigate('/cart');
      window.scrollTo(0, 0);
    }
  };

  return (
    <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#5B6472] mb-6 overflow-x-auto whitespace-nowrap"
      >
        <Link to="/" className="hover:text-[#111827]">Home</Link>
        <span aria-hidden="true">/</span>
        <Link to="/collection" className="hover:text-[#111827]">Collections</Link>
        {productData.category && (
          <>
            <span aria-hidden="true">/</span>
            <Link
              to={`/collection?category=${encodeURIComponent(productData.category)}`}
              className="hover:text-[#111827]"
            >
              {productData.category}
            </Link>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="text-[#111827] truncate max-w-[240px]">{productData.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Gallery + Thumbnails */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-12 gap-4">
          {images.length > 1 && (
            <div className="sm:col-span-2 flex sm:flex-col gap-3 order-2 sm:order-1 overflow-x-auto pb-1">
              {images.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(imgUrl)}
                  aria-label={`View image ${idx + 1} of ${productData.name}`}
                  className={`w-16 sm:w-full aspect-[3/4] shrink-0 bg-[#F1EDE5] border overflow-hidden cursor-pointer transition-opacity ${
                    activeImg === imgUrl
                      ? 'border-[#111827] opacity-100'
                      : 'border-[#DED6CB] opacity-65 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${productData.name} thumbnail ${idx + 1}`}
                    onError={handleProductImageError}
                    className="w-full h-full object-cover object-top"
                  />
                </button>
              ))}
            </div>
          )}

          <div
            className={`${
              images.length > 1 ? 'sm:col-span-10' : 'sm:col-span-12'
            } order-1 sm:order-2 relative bg-[#F1EDE5] aspect-[3/4] overflow-hidden`}
          >
            {activeImg && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Enlarge product image"
                className="block w-full h-full cursor-zoom-in"
              >
                <img
                  src={activeImg}
                  alt={productData.name}
                  onError={handleProductImageError}
                  className={`w-full h-full object-cover object-top ${
                    isSoldOut ? 'opacity-65 grayscale-[30%]' : ''
                  }`}
                />
              </button>
            )}
            {isSoldOut && (
              <span className="absolute top-4 left-4 bg-white/95 border border-[#DED6CB] px-3 py-1 text-[11px] font-medium tracking-[0.14em] uppercase text-[#111827]">
                Sold Out
              </span>
            )}
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label="Zoom image"
              className="absolute bottom-3 right-3 min-w-[44px] min-h-[44px] px-3 bg-white/90 border border-[#DED6CB] text-[11px] uppercase tracking-[0.12em] text-[#111827] hover:border-[#111827] cursor-pointer"
            >
              Zoom
            </button>
          </div>
        </div>

        {/* Right: Product Information */}
        <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
          <div className="space-y-3 border-b border-[#DED6CB] pb-5">
            <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-[#5B6472]">
              <span>{productData.category}</span>
              {productData.subCategory && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{productData.subCategory}</span>
                </>
              )}
              {isSoldOut && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#991B1B] font-medium">Out of Stock</span>
                </>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#111827] leading-tight">
              {productData.name}
            </h1>

            <p className="text-xl font-medium text-[#111827] tabular-nums">
              {formatPrice(productData.price)}
            </p>
          </div>

          {productData.description && (
            <p className="text-sm text-[#5B6472] leading-relaxed">{productData.description}</p>
          )}

          {/* Size Selection */}
          {Array.isArray(productData.sizes) && productData.sizes.length > 0 && (
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#111827]">
                  Select Size {size ? `— ${size}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="text-[11px] uppercase tracking-[0.12em] text-[#111827] underline underline-offset-4 cursor-pointer py-1"
                >
                  Size Guide
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {productData.sizes.map((item) => {
                  const selected = size === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      disabled={isSoldOut}
                      onClick={() => setSize(item)}
                      aria-pressed={selected}
                      className={`min-w-[48px] min-h-[44px] px-3.5 border text-xs font-medium tracking-[0.06em] transition-colors ${
                        isSoldOut
                          ? 'border-[#DED6CB] bg-[#F1EDE5] text-[#5B6472]/50 cursor-not-allowed'
                          : selected
                          ? 'border-[#111827] bg-[#111827] text-white cursor-pointer'
                          : 'border-[#DED6CB] bg-white text-[#111827] hover:border-[#111827] cursor-pointer'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex gap-3">
              <button
                type="button"
                disabled={isSoldOut}
                onClick={() => addToCart(productData._id, size, { openDrawer: true })}
                className={`flex-1 min-h-[48px] px-6 text-xs font-medium tracking-[0.16em] uppercase transition-colors ${
                  isSoldOut
                    ? 'bg-[#DED6CB] text-[#5B6472] cursor-not-allowed'
                    : 'bg-[#111827] hover:bg-[#303744] text-white cursor-pointer'
                }`}
              >
                {isSoldOut ? 'Unavailable' : 'Add to Bag'}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(productData._id)}
                aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                aria-pressed={isWishlisted}
                className="min-w-[48px] min-h-[48px] border border-[#DED6CB] hover:border-[#111827] flex items-center justify-center cursor-pointer transition-colors"
              >
                <svg
                  className={`w-5 h-5 ${
                    isWishlisted ? 'text-[#111827] fill-[#111827]' : 'text-[#111827] fill-none'
                  }`}
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="square"
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
              </button>
            </div>

            {!isSoldOut && (
              <button
                type="button"
                onClick={handleBuyNow}
                className="w-full min-h-[46px] border border-[#111827] text-xs font-medium tracking-[0.16em] uppercase text-[#111827] hover:bg-[#F1EDE5] transition-colors cursor-pointer"
              >
                Proceed Directly to Bag
              </button>
            )}
          </div>

          {/* Genuine Delivery & Payment Details */}
          <div className="border-t border-[#DED6CB] pt-5 space-y-3 text-xs text-[#5B6472]">
            <div className="flex justify-between gap-4">
              <span className="text-[#111827] font-medium">Availability</span>
              <span>{isSoldOut ? 'Currently Sold Out' : 'Available for dispatch'}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#111827] font-medium">Delivery Fee</span>
              <span>
                Flat {siteConfig.currency}
                {siteConfig.standardDeliveryFee} standard delivery
              </span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#111827] font-medium">Payment Methods</span>
              <span>COD, Stripe Card, Razorpay</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#111827] font-medium">Cancellations</span>
              <span>Available before delivery via Orders</span>
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      <RelatedProducts
        category={productData.category}
        subCategory={productData.subCategory}
        currentProductId={productData._id}
      />

      {/* Recently Viewed Products */}
      {recentProducts.length > 0 && (
        <section
          aria-labelledby="recently-viewed-heading"
          className="mt-16 pt-12 border-t border-[#DED6CB] space-y-8"
        >
          <div>
            <p className="text-[11px] font-medium tracking-[0.2em] text-[#5B6472] uppercase">
              Your Browsing History
            </p>
            <h2
              id="recently-viewed-heading"
              className="font-serif text-3xl font-medium text-[#111827] mt-1"
            >
              Recently Viewed
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6">
            {recentProducts.map((item) => (
              <ProductItem
                key={item._id}
                id={item._id}
                name={item.name}
                price={item.price}
                image={item.image}
                category={item.category}
                soldOut={item.soldOut}
              />
            ))}
          </div>
        </section>
      )}

      {/* Zoom Lightbox Modal */}
      {zoomOpen && activeImg && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 bg-white/95 flex items-center justify-center p-4 sm:p-8"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${productData.name} enlarged view`}
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full max-h-[90vh] flex flex-col items-center"
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Close zoomed image"
              className="self-end mb-3 min-w-[44px] min-h-[44px] border border-[#DED6CB] bg-white text-[#111827] flex items-center justify-center cursor-pointer"
            >
              <ControlIcon />
            </button>
            <img
              src={activeImg}
              alt={productData.name}
              className="max-h-[78vh] w-auto object-contain bg-[#F1EDE5]"
            />
          </div>
        </div>
      )}

      <SizeGuideModal isOpen={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
    </div>
  );
};

export default Product;
