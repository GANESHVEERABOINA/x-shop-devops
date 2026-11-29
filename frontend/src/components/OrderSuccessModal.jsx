import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const OrderSuccessModal = ({ isOpen, onClose, orderId }) => {
  const navigate = useNavigate();
  const trackBtnRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    trackBtnRef.current?.focus();
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTrackOrder = () => {
    onClose?.();
    navigate('/orders');
    window.scrollTo(0, 0);
  };

  const handleContinueShopping = () => {
    onClose?.();
    navigate('/collection');
    window.scrollTo(0, 0);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14243D]/35"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-success-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-white border border-[#E5E5E5] p-7 sm:p-9 text-center space-y-6 shadow-lg"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close confirmation"
          className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#666666] hover:text-[#262626] cursor-pointer"
        >
          ✕
        </button>

        <div className="w-12 h-12 mx-auto bg-[#14243D] text-white flex items-center justify-center">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="square" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#666666]">
            Order Confirmed
          </p>
          <h2 id="order-success-title" className="font-serif text-3xl font-medium text-[#262626]">
            Thank You for Your Order
          </h2>
          {orderId && (
            <p className="text-xs font-mono text-[#14243D]">
              Reference: XS-{String(orderId).slice(-6).toUpperCase()}
            </p>
          )}
          <p className="text-xs text-[#666666] leading-relaxed max-w-xs mx-auto pt-1">
            Your order has been registered and is queued for fulfillment. You can monitor status updates in Order History.
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          <button
            ref={trackBtnRef}
            type="button"
            onClick={handleTrackOrder}
            className="min-h-[46px] w-full bg-[#14243D] hover:bg-[#0F1C30] text-white text-xs font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer"
          >
            View Order Status
          </button>
          <button
            type="button"
            onClick={handleContinueShopping}
            className="min-h-[44px] w-full border border-[#E5E5E5] hover:border-[#262626] text-[#262626] text-xs font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderSuccessModal;
