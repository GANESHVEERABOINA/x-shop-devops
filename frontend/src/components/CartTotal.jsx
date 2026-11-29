import { useContext } from 'react';
import { ShopContext } from '../context/shopContext';

const CartTotal = () => {
  const { delivery_fee, getCartAmount, formatPrice } = useContext(ShopContext);
  const subtotal = getCartAmount();
  const shipping = subtotal === 0 ? 0 : delivery_fee;
  const total = subtotal + shipping;

  return (
    <div className="w-full space-y-5">
      <h2 className="font-serif text-2xl font-medium text-[#262626] border-b border-[#E5E5E5] pb-3">
        Order Summary
      </h2>

      <div className="space-y-3 text-xs sm:text-sm">
        <div className="flex items-center justify-between text-[#666666]">
          <span>Subtotal</span>
          <span className="text-[#262626] font-medium tabular-nums">
            {formatPrice(subtotal)}
          </span>
        </div>

        <div className="flex items-center justify-between text-[#666666]">
          <span>Standard Shipping</span>
          <span className="text-[#262626] font-medium tabular-nums">
            {formatPrice(shipping)}
          </span>
        </div>

        <div className="border-t border-[#E5E5E5] pt-3.5 flex items-center justify-between">
          <span className="text-sm font-semibold text-[#262626] uppercase tracking-[0.08em]">
            Total
          </span>
          <span className="text-lg font-semibold text-[#14243D] tabular-nums">
            {formatPrice(total)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default CartTotal;
