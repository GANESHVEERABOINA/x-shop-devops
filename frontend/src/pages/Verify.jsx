import { useCallback, useContext, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const Verify = () => {
  const { navigate, token, setCartItems, backendUrl, backendReady } = useContext(ShopContext);
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('verifying');

  useDocumentTitle('Payment Verification');

  const success = searchParams.get('success');
  const orderId = searchParams.get('orderId');
  const sessionId = searchParams.get('session_id');

  const verifyPayment = useCallback(async () => {
    if (!backendReady) return;
    const activeToken = token || localStorage.getItem('token');
    if (!activeToken || !orderId) {
      setStatus('error');
      return;
    }

    try {
      const response = await axios.post(
        `${backendUrl}/api/order/verifyStripe`,
        { success, orderId, sessionId },
        { headers: { token: activeToken }, timeout: 12000 }
      );

      if (response.data.success) {
        setCartItems({});
        setStatus('verified');
        toast.success('Payment verified successfully');
        setTimeout(() => navigate('/orders', { replace: true }), 1200);
      } else {
        setStatus('failed');
        toast.error('Payment was not completed');
      }
    } catch {
      setStatus('error');
      toast.error('Unable to verify payment right now.');
    }
  }, [backendReady, backendUrl, navigate, orderId, sessionId, setCartItems, success, token]);

  useEffect(() => {
    verifyPayment();
  }, [verifyPayment]);

  return (
    <div className="max-w-lg mx-auto px-4 py-20 text-center">
      <div className="border border-[#F59E0B]/40 bg-[#111827] p-8 sm:p-10 space-y-5">
        {status === 'verifying' && (
          <>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#FBBF24]">Processing</p>
            <h1 className="font-serif text-3xl font-medium text-[#FDE68A]">
              Verifying Your Payment
            </h1>
            <p className="text-xs text-[#CBD5E1]">
              Please wait while we confirm your transaction status.
            </p>
          </>
        )}

        {status === 'verified' && (
          <>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#4ADE80]">Confirmed</p>
            <h1 className="font-serif text-3xl font-medium text-[#FDE68A]">
              Payment Successful
            </h1>
            <p className="text-xs text-[#CBD5E1]">Redirecting you to your order history...</p>
            <Link
              to="/orders"
              className="inline-flex items-center justify-center min-h-[44px] px-6 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase"
            >
              View Orders
            </Link>
          </>
        )}

        {(status === 'failed' || status === 'error') && (
          <>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#FDA4AF]">
              Payment Incomplete
            </p>
            <h1 className="font-serif text-3xl font-medium text-[#FDE68A]">
              Verification Unsuccessful
            </h1>
            <p className="text-xs text-[#CBD5E1]">
              No completed payment was detected for this order reference. You may review your shopping bag and try again.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Link
                to="/cart"
                className="inline-flex items-center justify-center min-h-[44px] px-6 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase"
              >
                Return to Bag
              </Link>
              <Link
                to="/orders"
                className="inline-flex items-center justify-center min-h-[44px] px-6 border border-[#F59E0B]/45 hover:border-[#FBBF24] text-[#F8FAFC] text-xs font-medium tracking-[0.14em] uppercase"
              >
                My Orders
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Verify;
