import ControlIcon from './ControlIcon';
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-success-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-[#111827] border border-[#F59E0B]/50 p-7 sm:p-9 text-center space-y-6 shadow-xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close confirmation"
          className="absolute top-3 right-3 min-w-[44px] min-h-[44px] flex items-center justify-center text-[#CBD5E1] hover:text-[#FBBF24] cursor-pointer"
        >
          <ControlIcon />
        </button>


        <div className="space-y-2">
          <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#FBBF24]">
            {demo ? "Simulation complete" : "Order confirmed"}
          </p>
          <h2 id="order-success-title" className="font-serif text-3xl font-medium text-[#FDE68A]">
            {demo ? "Demo order created" : "Thank you for your order"}
          </h2>
          {orderId && (
            <p className="text-xs font-mono text-[#F8FAFC]">
              Reference: XS-{String(orderId).slice(-6).toUpperCase()}
            </p>
          )}
          <p className="text-xs text-[#CBD5E1] leading-relaxed max-w-xs mx-auto pt-1">
            {demo ? "No charge was made. This test order will not ship." : "Your order has been registered. You can check status updates in Order History."}
          </p>
        </div>

        <div className="space-y-2.5 pt-2">
          <button
            ref={trackBtnRef}
            type="button"
            onClick={handleTrackOrder}
            className="min-h-[46px] w-full bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase transition-colors cursor-pointer"
          >
            View Order Status
          </button>
          <button
            type="button"
            onClick={handleContinueShopping}
            className="min-h-[44px] w-full border border-[#F59E0B]/40 hover:border-[#FBBF24] text-[#F8FAFC] text-xs font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
};

export default OrderSuccessModal;
