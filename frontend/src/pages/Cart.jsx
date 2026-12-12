import ControlIcon from '../components/ControlIcon';
import { useContext, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import CartTotal from '../components/CartTotal';
import { toast } from 'react-toastify';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { PRODUCT_IMAGE_FALLBACK, handleProductImageError } from '../assets/assets';

const Cart = () => {
  const { products, cartItems, updateQuantity, navigate, token, formatPrice } =
    useContext(ShopContext);

  useDocumentTitle('Shopping Bag');

  const cartLines = useMemo(() => {
    const temp = [];
    for (const itemId of Object.keys(cartItems)) {
      const product = products.find((p) => p._id === itemId);
      if (!product) continue;
      const sizesMap = cartItems[itemId];
      if (!sizesMap || typeof sizesMap !== 'object') continue;
      for (const size of Object.keys(sizesMap)) {
        const quantity = Number(sizesMap[size] || 0);
        if (quantity > 0) {
          temp.push({ product, size, quantity });
        }
      }
    }
    return temp;
  }, [cartItems, products]);

  const handleProceedToCheckout = () => {
    const isLoggedIn = Boolean(token || localStorage.getItem('token'));
    if (!isLoggedIn) {
      toast.info('Please sign in to proceed to checkout');
      navigate('/login', { state: { from: '/place-order' } });
      window.scrollTo(0, 0);
      return;
    }
    navigate('/place-order');
    window.scrollTo(0, 0);
  };

  return (
    <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#DED6CB] pb-5 mb-8">
        <div>
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#5B6472]">
            Bag
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#111827] mt-1">
            Your Shopping Bag
          </h1>
        </div>
        {cartLines.length > 0 && (
          <p className="text-xs text-[#5B6472] tabular-nums">
            {cartLines.reduce((acc, item) => acc + item.quantity, 0)} item(s)
          </p>
        )}
      </div>

      {cartLines.length === 0 ? (
        <div className="border border-[#DED6CB] bg-[#F1EDE5] py-20 px-6 text-center space-y-5 max-w-2xl mx-auto">
          <div className="space-y-2">
            <h2 className="font-serif text-3xl font-medium text-[#111827]">
              Your shopping bag is empty
            </h2>
            <p className="text-xs text-[#5B6472]">
              Browse our ready-to-wear collections to add garments to your bag.
            </p>
          </div>
          <Link
            to="/collection"
            onClick={() => window.scrollTo(0, 0)}
            className="inline-flex items-center justify-center min-h-[46px] px-7 bg-[#111827] hover:bg-[#303744] text-white text-xs font-medium tracking-[0.14em] uppercase transition-colors"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 divide-y divide-[#DED6CB] border-y border-[#DED6CB]">
            {cartLines.map(({ product, size, quantity }) => {
              const imgUrl = Array.isArray(product.image) ? product.image[0] : product.image;
              return (
                <div
                  key={`${product._id}-${size}`}
                  className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <Link
                      to={`/product/${product._id}`}
                      className="w-20 sm:w-24 aspect-[3/4] bg-[#F1EDE5] shrink-0 overflow-hidden"
                    >
                      <img
                        src={imgUrl || PRODUCT_IMAGE_FALLBACK}
                        alt={product.name}
                        onError={handleProductImageError}
                        className="w-full h-full object-cover object-top"
                      />
                    </Link>

                    <div className="min-w-0 space-y-1.5">
                      {product.category && (
                        <p className="text-[10px] uppercase tracking-[0.16em] text-[#5B6472]">
                          {product.category}
                        </p>
                      )}
                      <Link
                        to={`/product/${product._id}`}
                        className="block text-sm sm:text-base font-medium text-[#111827] hover:text-[#111827] truncate"
                      >
                        {product.name}
                      </Link>
                      <div className="flex items-center gap-3 text-xs text-[#5B6472]">
                        <span className="font-medium text-[#111827] tabular-nums">
                          {formatPrice(product.price)}
                        </span>
                        <span>·</span>
                        <span>Size {size}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5">
                    <div className="inline-flex items-center border border-[#DED6CB]">
                      <button
                        type="button"
                        onClick={() => updateQuantity(product._id, size, quantity - 1)}
                        aria-label={`Decrease quantity of ${product.name}`}
                        className="w-10 h-10 flex items-center justify-center text-sm text-[#111827] hover:bg-[#F1EDE5] cursor-pointer"
                      >
                        <ControlIcon name="minus" />
                      </button>
                      <span className="w-10 text-center text-xs font-medium tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(product._id, size, quantity + 1)}
                        aria-label={`Increase quantity of ${product.name}`}
                        className="w-10 h-10 flex items-center justify-center text-sm text-[#111827] hover:bg-[#F1EDE5] cursor-pointer"
                      >
                        <ControlIcon name="plus" />
                      </button>
                    </div>

                    <p className="text-sm font-medium text-[#111827] tabular-nums min-w-[68px] text-right hidden sm:block">
                      {formatPrice(Number(product.price || 0) * quantity)}
                    </p>

                    <button
                      type="button"
                      onClick={() => updateQuantity(product._id, size, 0)}
                      aria-label={`Remove ${product.name} size ${size}`}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center text-xs text-[#5B6472] hover:text-[#991B1B] cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-4 border border-[#DED6CB] bg-[#F1EDE5] p-6 sm:p-7 space-y-6 lg:sticky lg:top-24">
            <CartTotal />
            <button
              type="button"
              onClick={handleProceedToCheckout}
              className="w-full min-h-[48px] bg-[#111827] hover:bg-[#303744] text-white text-xs font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer"
            >
              Proceed to Checkout
            </button>
            <Link
              to="/collection"
              className="block text-center text-xs text-[#5B6472] hover:text-[#111827] underline underline-offset-4"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
