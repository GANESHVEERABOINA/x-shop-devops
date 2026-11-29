import { useContext, useEffect, useMemo, useRef } from 'react';
import { ShopContext } from '../context/shopContext';
import { PRODUCT_IMAGE_FALLBACK, handleProductImageError } from '../assets/assets';

const CartDrawer = () => {
  const {
    isBagOpen,
    closeBag,
    products,
    cartItems,
    updateQuantity,
    getCartAmount,
    formatPrice,
    navigate,
    token,
  } = useContext(ShopContext);

  const closeBtnRef = useRef(null);

  useEffect(() => {
    if (!isBagOpen) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeBag();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isBagOpen, closeBag]);

  const bagLines = useMemo(() => {
    const list = [];
    for (const itemId of Object.keys(cartItems)) {
      const product = products.find((p) => p._id === itemId);
      if (!product) continue;
      const sizesMap = cartItems[itemId];
      if (!sizesMap || typeof sizesMap !== 'object') continue;
      for (const size of Object.keys(sizesMap)) {
        const quantity = Number(sizesMap[size] || 0);
        if (quantity > 0) {
          list.push({ product, size, quantity });
        }
      }
    }
    return list;
  }, [cartItems, products]);

  if (!isBagOpen) return null;

  const subtotal = getCartAmount();

  const handleCheckout = () => {
    closeBag();
    if (!token && !localStorage.getItem('token')) {
      navigate('/login', { state: { from: '/place-order' } });
      return;
    }
    navigate('/place-order');
    window.scrollTo(0, 0);
  };

  const handleViewBag = () => {
    closeBag();
    navigate('/cart');
    window.scrollTo(0, 0);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={closeBag}
        className="fixed inset-0 bg-[#14243D]/35"
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
        className="relative z-10 w-full max-w-md bg-white h-full border-l border-[#E5E5E5] flex flex-col justify-between"
      >
        <div className="flex items-center justify-between px-6 h-16 border-b border-[#E5E5E5] shrink-0">
          <h2 className="font-serif text-xl font-medium text-[#262626]">
            Shopping Bag ({bagLines.reduce((acc, l) => acc + l.quantity, 0)})
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={closeBag}
            aria-label="Close shopping bag"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-[#262626] hover:text-[#14243D] cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {bagLines.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16 space-y-4">
              <p className="font-serif text-2xl text-[#262626]">Your bag is empty</p>
              <p className="text-xs text-[#666666] max-w-xs leading-relaxed">
                Explore the latest silhouettes across Women, Men, and Kids ready-to-wear.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeBag();
                  navigate('/collection');
                }}
                className="min-h-[44px] px-6 bg-[#14243D] text-white text-xs font-medium tracking-[0.12em] uppercase hover:bg-[#0F1C30] transition-colors cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E5E5E5]">
              {bagLines.map(({ product, size, quantity }) => {
                const thumb = Array.isArray(product.image) ? product.image[0] : product.image;
                return (
                  <li key={`${product._id}-${size}`} className="py-4 flex gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        closeBag();
                        navigate(`/product/${product._id}`);
                      }}
                      className="w-20 aspect-[3/4] bg-[#F5F5F3] shrink-0 overflow-hidden cursor-pointer"
                    >
                      <img
                        src={thumb || PRODUCT_IMAGE_FALLBACK}
                        alt={product.name}
                        onError={handleProductImageError}
                        className="w-full h-full object-cover object-top"
                      />
                    </button>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-medium text-[#262626] leading-snug line-clamp-2">
                            {product.name}
                          </p>
                          <button
                            type="button"
                            onClick={() => updateQuantity(product._id, size, 0)}
                            aria-label={`Remove ${product.name} size ${size}`}
                            className="text-[11px] text-[#666666] hover:text-[#991B1B] shrink-0 px-1 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                        <p className="text-[11px] text-[#666666] uppercase tracking-[0.08em]">
                          Size {size}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3">
                        <div className="inline-flex items-center border border-[#E5E5E5]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(product._id, size, quantity - 1)}
                            aria-label={`Decrease quantity of ${product.name}`}
                            className="w-9 h-9 flex items-center justify-center text-sm text-[#262626] hover:bg-[#F5F5F3] cursor-pointer"
                          >
                            −
                          </button>
                          <span className="w-8 text-center text-xs font-medium tabular-nums">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(product._id, size, quantity + 1)}
                            aria-label={`Increase quantity of ${product.name}`}
                            className="w-9 h-9 flex items-center justify-center text-sm text-[#262626] hover:bg-[#F5F5F3] cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                        <p className="text-xs font-medium text-[#262626] tabular-nums">
                          {formatPrice(Number(product.price || 0) * quantity)}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {bagLines.length > 0 && (
          <div className="border-t border-[#E5E5E5] bg-[#F5F5F3] p-6 space-y-4 shrink-0">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#666666]">Subtotal</span>
              <span className="font-semibold text-[#262626] tabular-nums">
                {formatPrice(subtotal)}
              </span>
            </div>
            <p className="text-[11px] text-[#666666]">
              Shipping calculated at checkout (flat ₹10 across India).
            </p>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={handleCheckout}
                className="min-h-[46px] w-full bg-[#14243D] hover:bg-[#0F1C30] text-white text-xs font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
              <button
                type="button"
                onClick={handleViewBag}
                className="min-h-[44px] w-full border border-[#E5E5E5] bg-white hover:border-[#262626] text-[#262626] text-xs font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer"
              >
                View Full Bag
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};

export default CartDrawer;
