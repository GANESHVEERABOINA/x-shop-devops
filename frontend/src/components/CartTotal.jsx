import { useContext } from 'react';
import { ShopContext } from '../context/shopContext';

const CartTotal = () => {
  const { delivery_fee, getCartAmount, formatPrice } = useContext(ShopContext);
  const subtotal = getCartAmount();
  const shipping = subtotal === 0 ? 0 : delivery_fee;
  const total = subtotal + shipping;

  return (
    <div className="w-full space-y-5">
      <h2 className="font-serif text-2xl font-medium text-[#FDE68A] border-b border-[#F59E0B]/35 pb-3">
        Order Summary
      </h2>

      <div className="space-y-3 text-xs sm:text-sm">
        <div className="flex items-center justify-between text-[#CBD5E1]">
          <span>Subtotal</span>
          <span className="text-[#F8FAFC] font-medium tabular-nums">
            {formatPrice(subtotal)}
          </span>
        </div>

        <div className="flex items-center justify-between text-[#CBD5E1]">
          <span>Standard Shipping</span>
          <span className="text-[#F8FAFC] font-medium tabular-nums">
            {formatPrice(shipping)}
          </span>
        </div>

        <div className="border-t border-[#F59E0B]/35 pt-3.5 flex items-center justify-between">
          <span className="text-sm font-semibold text-[#FDE68A] uppercase tracking-[0.08em]">
            Total
          </span>
          <span className="text-lg font-semibold text-[#FDE68A] tabular-nums">
            {formatPrice(total)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default CartTotal;
