import { useModalFocus } from '../hooks/useModalFocus';
import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const OrderSuccessModal = ({ isOpen, onClose, orderId, demo = false }) => {
  const navigate = useNavigate();
  const trackBtnRef = useRef(null);

  const panelRef = useRef(null);
  useModalFocus(isOpen, panelRef, trackBtnRef, onClose);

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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111827]/35"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-success-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-white border border-[#DED6CB] p-7 sm:p-9 text-center space-y-6 shadow-lg"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close confirmation"
          className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#5B6472] hover:text-[#111827] cursor-pointer"
        >
          ✕
        </button>

        <div className="w-12 h-12 mx-auto bg-[#111827] text-white flex items-center justify-center">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="square" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#5B6472]">
            {demo ? "Simulation complete" : "Order confirmed"}
          </p>
          <h2 id="order-success-title" className="font-serif text-3xl font-medium text-[#111827]">
            {demo ? "Demo order created" : "Thank you for your order"}
          </h2>
          {orderId && (
            <p className="text-xs font-mono text-[#111827]">
              Reference: XS-{String(orderId).slice(-6).toUpperCase()}
            </p>
          )}
          <p className="text-xs text-[#5B6472] leading-relaxed max-w-xs mx-auto pt-1">
            {demo ? "No charge was made. This test order will not ship." : "Your order has been registered. You can check status updates in Order History."}
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          <button
            ref={trackBtnRef}
            type="button"
            onClick={handleTrackOrder}
            className="min-h-[46px] w-full bg-[#111827] hover:bg-[#303744] text-white text-xs font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer"
          >
            View Order Status
          </button>
          <button
            type="button"
            onClick={handleContinueShopping}
            className="min-h-[44px] w-full border border-[#DED6CB] hover:border-[#111827] text-[#111827] text-xs font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderSuccessModal;
