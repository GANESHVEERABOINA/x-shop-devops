import ControlIcon from './ControlIcon';
import { useModalFocus } from '../hooks/useModalFocus';
import { useContext, useMemo, useRef } from 'react';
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

  const panelRef = useRef(null);
  useModalFocus(isBagOpen, panelRef, closeBtnRef, closeBag);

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
        className="fixed inset-0 bg-black/65"
        aria-hidden="true"
      />
      <aside
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
        className="relative z-10 w-full max-w-md bg-[#090D16] text-[#F8FAFC] h-full border-l border-[#F59E0B]/40 flex flex-col justify-between"
      >
        <div className="flex items-center justify-between px-6 h-16 border-b border-[#F59E0B]/35 shrink-0">
          <h2 className="font-serif text-xl font-medium text-[#FDE68A]">
            Shopping Bag ({bagLines.reduce((acc, l) => acc + l.quantity, 0)})
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={closeBag}
            aria-label="Close shopping bag"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center text-[#F8FAFC] hover:text-[#FBBF24] cursor-pointer"
          >
            <ControlIcon />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {bagLines.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16 space-y-4">
              <p className="font-serif text-2xl text-[#FDE68A]">Your bag is empty</p>
              <p className="text-xs text-[#CBD5E1] max-w-xs leading-relaxed">
                Explore the latest silhouettes across Women, Men, and Kids ready-to-wear.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeBag();
                  navigate('/collection');
                }}
                className="min-h-[44px] px-6 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.12em] uppercase transition-colors cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#F59E0B]/25">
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
                      className="w-20 aspect-[3/4] bg-[#111827] border border-[#F59E0B]/30 shrink-0 overflow-hidden cursor-pointer"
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
                          <p className="text-xs font-medium text-[#F8FAFC] leading-snug line-clamp-2">
                            {product.name}
                          </p>
                          <button
                            type="button"
                            onClick={() => updateQuantity(product._id, size, 0)}
                            aria-label={`Remove ${product.name} size ${size}`}
                            className="text-[11px] text-[#CBD5E1] hover:text-[#FDA4AF] shrink-0 px-1 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                        <p className="text-[11px] text-[#FBBF24] uppercase tracking-[0.08em]">
                          Size {size}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-3">
                        <div className="inline-flex items-center border border-[#F59E0B]/35 bg-[#111827]">
                          <button
                            type="button"
                            onClick={() => updateQuantity(product._id, size, quantity - 1)}
                            aria-label={`Decrease quantity of ${product.name}`}
                            className="w-9 h-9 flex items-center justify-center text-sm text-[#F8FAFC] hover:bg-[#1E293B] cursor-pointer"
                          >
                            <ControlIcon name="minus" />
                          </button>
                          <span className="w-8 text-center text-xs font-medium tabular-nums text-[#F8FAFC]">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(product._id, size, quantity + 1)}
                            aria-label={`Increase quantity of ${product.name}`}
                            className="w-9 h-9 flex items-center justify-center text-sm text-[#F8FAFC] hover:bg-[#1E293B] cursor-pointer"
                          >
                            <ControlIcon name="plus" />
                          </button>
                        </div>
                        <p className="text-xs font-medium text-[#FDE68A] tabular-nums">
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
          <div className="border-t border-[#F59E0B]/35 bg-[#111827] p-6 space-y-4 shrink-0">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#CBD5E1]">Subtotal</span>
              <span className="font-semibold text-[#FDE68A] tabular-nums">
                {formatPrice(subtotal)}
              </span>
            </div>
            <p className="text-[11px] text-[#CBD5E1]">
              Shipping calculated at checkout (flat ₹10 across India).
            </p>
            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={handleCheckout}
                className="min-h-[46px] w-full bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase transition-colors cursor-pointer"
              >
                Proceed to Checkout
              </button>
              <button
                type="button"
                onClick={handleViewBag}
                className="min-h-[44px] w-full border border-[#F59E0B]/40 bg-[#1E293B] hover:border-[#FBBF24] text-[#F8FAFC] text-xs font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer"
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
