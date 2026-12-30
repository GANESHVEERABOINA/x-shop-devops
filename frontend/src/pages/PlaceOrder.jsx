import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ShopContext } from '../context/shopContext';
import { toast } from 'react-toastify';
import axios from 'axios';
import OrderSuccessModal from '../components/OrderSuccessModal';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { getSafeClientMessage } from '../config/siteConfig';

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';
let razorpayLoadPromise = null;

const loadRazorpayScript = () => {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  if (razorpayLoadPromise) return razorpayLoadPromise;
  razorpayLoadPromise = new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  }).finally(() => {
    razorpayLoadPromise = null;
  });
  return razorpayLoadPromise;
};

const PlaceOrder = () => {
  const [method, setMethod] = useState('cod');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [confirmedDemo, setConfirmedDemo] = useState(false);
  const submitLock = useRef(false);
  const demoAttempt = useRef(null);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const {
    navigate,
    backendUrl,
    token,
    cartItems,
    setCartItems,
    getCartAmount,
    delivery_fee,
    products,
    formatPrice,
    userData,
    fetchUserProfile,
  } = useContext(ShopContext);

  useDocumentTitle('Checkout');

  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [confirmedOrderId, setConfirmedOrderId] = useState('');
  const [selectedAddrId, setSelectedAddrId] = useState(null);
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    street: '',
    city: '',
    state: '',
    zipcode: '',
    country: 'India',
    phone: '',
  });

  const isLoggedIn = Boolean(token || localStorage.getItem('token'));
  const savedAddresses = useMemo(() => userData?.addresses || [], [userData]);
  const hasSavedAddresses = savedAddresses.length > 0;

  useEffect(() => {
    if (!isLoggedIn) {
      toast.info('Please sign in to complete your order');
      navigate('/login', { state: { from: '/place-order' }, replace: true });
    }
  }, [isLoggedIn, navigate]);

  useEffect(() => {
    if (!userData) return;
    const parts = (userData.name || '').trim().split(/\s+/).filter(Boolean);
    const baseName = {
      email: userData.email || '',
      firstName: parts[0] || '',
      lastName: parts.slice(1).join(' ') || '',
    };

    if (savedAddresses.length > 0 && !useNewAddress) {
      const first = savedAddresses[0];
      setSelectedAddrId(first.id);
      setFormData((prev) => ({
        ...prev,
        email: first.email || baseName.email || prev.email || '',
        firstName: first.firstName || baseName.firstName || prev.firstName || '',
        lastName:
          first.lastName !== undefined ? first.lastName : baseName.lastName || prev.lastName || '',
        street: first.street || '',
        city: first.city || '',
        state: first.state || '',
        zipcode: first.zipcode || '',
        country: first.country || 'India',
        phone: first.phone || '',
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        ...baseName,
      }));
    }
  }, [userData, savedAddresses, useNewAddress]);

  useEffect(() => {
    if (!import.meta.env.DEV || !isLoggedIn) return;
    const controller = new AbortController();
    axios.get(`${backendUrl}/api/order/payment-options`, { signal: controller.signal, timeout: 5000 })
      .then(({ data }) => setDemoEnabled(data?.demoEnabled === true))
      .catch(() => { if (!controller.signal.aborted) setDemoEnabled(false); });
    return () => controller.abort();
  }, [backendUrl, isLoggedIn]);

  if (!isLoggedIn) return null;

  const subtotal = getCartAmount();
  const shipping = subtotal > 0 ? delivery_fee : 0;
  const effectiveDiscount = subtotal > 0 ? Math.min(subtotal, discountAmount) : 0;
  const totalAmount = Math.max(0, subtotal - effectiveDiscount) + shipping;

  const handleApplyCoupon = async () => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean) {
      toast.info('Enter a promo code first');
      return;
    }
    if (subtotal <= 0) {
      toast.error('Your bag is empty');
      return;
    }

    const activeToken = token || localStorage.getItem('token');
    setApplyingCoupon(true);
    try {
      const res = await axios.post(
        `${backendUrl}/api/coupon/validate`,
        {
          code: clean,
          subtotal,
        },
        {
          headers: { token: activeToken },
          timeout: 10000,
        }
      );
      if (res.data.success) {
        setAppliedCoupon(res.data.coupon);
        setDiscountAmount(res.data.discountAmount);
        setCouponInput(res.data.coupon.code);
        toast.success(res.data.message);
      } else {
        setAppliedCoupon(null);
        setDiscountAmount(0);
        toast.error(res.data.message);
      }
    } catch (error) {
      setAppliedCoupon(null);
      setDiscountAmount(0);
      toast.error(
        getSafeClientMessage(error, 'Unable to validate promo code right now. Please try again.')
      );
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponInput('');
  };

  const handleSelectAddress = (addr) => {
    setUseNewAddress(false);
    setSelectedAddrId(addr.id);
    setFormErrors({});
    const parts = (userData?.name || '').trim().split(/\s+/).filter(Boolean);
    setFormData((prev) => ({
      ...prev,
      firstName: addr.firstName || parts[0] || prev.firstName || '',
      lastName: addr.lastName !== undefined ? addr.lastName : parts.slice(1).join(' ') || '',
      email: addr.email || userData?.email || prev.email || '',
      street: addr.street || '',
      city: addr.city || '',
      state: addr.state || '',
      zipcode: addr.zipcode || '',
      country: addr.country || 'India',
      phone: addr.phone || '',
    }));
  };

  const onChangeHandler = (event) => {
    const { name, value } = event.target;
    setFormData((data) => ({ ...data, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateAddress = () => {
    const errors = {};
    if (!formData.firstName.trim()) errors.firstName = 'Name is required';
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Valid email is required';
    }
    if (!formData.street.trim()) errors.street = 'Street address is required';
    if (!formData.city.trim()) errors.city = 'City is required';
    if (!formData.state.trim()) errors.state = 'State is required';
    if (!String(formData.zipcode).trim()) errors.zipcode = 'Postal code is required';
    if (!formData.country.trim()) errors.country = 'Country is required';
    if (!String(formData.phone).trim() || String(formData.phone).trim().length < 8) {
      errors.phone = 'Valid phone number is required';
    }
    setFormErrors(errors);
    if (Object.keys(errors).length > 0 && hasSavedAddresses && !useNewAddress) {
      // Reveal fields automatically so the customer can see and fix any missing detail
      setUseNewAddress(true);
    }
    return Object.keys(errors).length === 0;
  };

  const initRazorpayPayment = async (order, activeToken) => {
    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      toast.error('Razorpay checkout script is unavailable');
      return;
    }
    const options = {
      key: import.meta.env.VITE_RAZORPAY_KEY_ID || '',
      amount: order.amount,
      currency: order.currency,
      name: 'X-SHOP',
      description: 'Order Payment',
      order_id: order.id,
      receipt: order.receipt,
      handler: async (response) => {
        try {
          const verifyRes = await axios.post(
            `${backendUrl}/api/order/verifyRazorpay`,
            response,
            { headers: { token: activeToken }, timeout: 15000 }
          );
          if (verifyRes.data.success) {
            setCartItems({});
            setConfirmedOrderId(order.receipt || '');
            setConfirmedDemo(false);
            setShowSuccessModal(true);
          } else {
            toast.error(verifyRes.data.message || 'Payment verification failed');
          }
        } catch (error) {
          toast.error(
            getSafeClientMessage(error, 'Unable to verify Razorpay payment right now')
          );
        }
      },
    };
    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  const onSubmitHandler = async (event) => {
    event.preventDefault();
    if (submitLock.current) return;

    const activeToken = token || localStorage.getItem('token');
    if (!activeToken) {
      toast.info('Please sign in to place your order');
      navigate('/login', { state: { from: '/place-order' } });
      return;
    }

    if (!validateAddress()) {
      toast.error('Please review the highlighted shipping fields');
      return;
    }

    try {
      const orderItems = [];
      for (const itemId of Object.keys(cartItems)) {
        const sizesMap = cartItems[itemId];
        if (!sizesMap || typeof sizesMap !== 'object') continue;
        for (const sizeKey of Object.keys(sizesMap)) {
          if (sizesMap[sizeKey] > 0) {
            const itemInfo = products.find((product) => product._id === itemId);
            if (itemInfo) {
              const cloned = structuredClone(itemInfo);
              cloned.size = sizeKey;
              cloned.quantity = sizesMap[sizeKey];
              orderItems.push(cloned);
            }
          }
        }
      }

      if (orderItems.length === 0) {
        toast.error('Your bag is empty. Add items before placing an order.');
        navigate('/collection');
        return;
      }

      submitLock.current = true;
      setIsSubmitting(true);

      const orderData = {
        address: formData,
        items: orderItems,
        amount: totalAmount,
        paymentMethod: method === 'stripe' ? 'Stripe' : method === 'razorpay' ? 'Razorpay' : 'COD',
        couponCode: appliedCoupon ? appliedCoupon.code : '',
        saveNewAddress: !hasSavedAddresses || useNewAddress,
      };

      if (method === 'demo') {
        if (!demoEnabled) return;
        const body = { address: formData, items: orderItems.map(({ _id, size, quantity }) => ({ _id, size, quantity })), couponCode: orderData.couponCode };
        const fingerprint = JSON.stringify(body);
        if (demoAttempt.current?.fingerprint !== fingerprint) {
          const key = [...crypto.getRandomValues(new Uint8Array(16))].map((part) => part.toString(16).padStart(2, '0')).join('');
          demoAttempt.current = { fingerprint, key };
        }
        const { data } = await axios.post(`${backendUrl}/api/order/demo`, body, {
          headers: { token: activeToken, 'Idempotency-Key': demoAttempt.current.key },
          timeout: 15000,
        });
        if (data?.success && data.demo) {
          demoAttempt.current = null;
          setCartItems({});
          setConfirmedOrderId(data.orderId || '');
          setConfirmedDemo(true);
          setShowSuccessModal(true);
        } else {
          toast.error(data?.message || 'Demo checkout could not be completed');
        }
      } else if (method === 'cod') {
        const response = await axios.post(`${backendUrl}/api/order/place`, orderData, {
          headers: { token: activeToken },
          timeout: 15000,
        });
        if (response.data.success) {
          setCartItems({});
          setAppliedCoupon(null);
          setDiscountAmount(0);
          setCouponInput('');
          setConfirmedOrderId(response.data.orderId || '');
          setConfirmedDemo(false);
          if (!hasSavedAddresses || useNewAddress) fetchUserProfile(activeToken);
          setShowSuccessModal(true);
        } else {
          toast.error(response.data.message);
        }
      } else if (method === 'stripe') {
        const responseStripe = await axios.post(`${backendUrl}/api/order/stripe`, orderData, {
          headers: { token: activeToken },
          timeout: 15000,
        });
        if (responseStripe.data.success && responseStripe.data.session_url) {
          window.location.replace(responseStripe.data.session_url);
        } else {
          toast.error(responseStripe.data.message || 'Stripe checkout unavailable');
        }
      } else if (method === 'razorpay') {
        const responseRazorpay = await axios.post(`${backendUrl}/api/order/razorpay`, orderData, {
          headers: { token: activeToken },
          timeout: 15000,
        });
        if (responseRazorpay.data.success && responseRazorpay.data.order) {
          await initRazorpayPayment(responseRazorpay.data.order, activeToken);
        } else {
          toast.error(responseRazorpay.data.message || 'Razorpay checkout unavailable');
        }
      }
    } catch (error) {
      toast.error(
        getSafeClientMessage(
          error,
          'Unable to place order right now. Please check your connection and try again.'
        )
      );
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  const autocomplete = { firstName: 'given-name', lastName: 'family-name', email: 'email', street: 'street-address', city: 'address-level2', state: 'address-level1', zipcode: 'postal-code', country: 'country-name', phone: 'tel' };
  const renderField = (name, label, type = 'text', placeholder = '', half = false) => (
    <div className={half ? '' : 'w-full'}>
      <label
        htmlFor={`checkout-${name}`}
        className="block text-[11px] font-medium uppercase tracking-[0.12em] text-[#FDE68A] mb-1.5"
      >
        {label}
      </label>
      <input
        id={`checkout-${name}`}
        name={name}
        type={type}
        autoComplete={autocomplete[name]}
        value={formData[name]}
        onChange={onChangeHandler}
        placeholder={placeholder}
        aria-invalid={Boolean(formErrors[name])}
        aria-describedby={formErrors[name] ? `err-${name}` : undefined}
        className={`w-full min-h-[44px] px-3.5 border bg-[#0F172A] text-sm text-[#F8FAFC] placeholder:text-[#CBD5E1] outline-none ${
          formErrors[name] ? 'border-[#FDA4AF]' : 'border-[#F59E0B]/35 focus:border-[#FBBF24]'
        }`}
      />
      {formErrors[name] && (
        <p id={`err-${name}`} className="text-[11px] text-[#FDA4AF] mt-1">
          {formErrors[name]}
        </p>
      )}
    </div>
  );

  return (
    <form
      onSubmit={onSubmitHandler}
      noValidate
      className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14"
    >
      <div className="border-b border-[#F59E0B]/35 pb-5 mb-8">
        <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#FBBF24]">
          Checkout
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#FDE68A] mt-1">
          Shipping & Payment
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Shipping Address */}
        <div className="lg:col-span-7 space-y-6">
          {hasSavedAddresses && (
            <div className="checkout-panel p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-serif text-2xl font-medium text-[#FDE68A]">
                  Saved Addresses
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    const next = !useNewAddress;
                    setUseNewAddress(next);
                    if (next) {
                      setSelectedAddrId(null);
                      setFormData((prev) => ({
                        ...prev,
                        street: '',
                        city: '',
                        state: '',
                        zipcode: '',
                        phone: '',
                      }));
                    } else if (savedAddresses[0]) {
                      handleSelectAddress(savedAddresses[0]);
                    }
                  }}
                  className="text-xs font-medium uppercase tracking-[0.12em] text-[#FBBF24] underline underline-offset-4 cursor-pointer py-1"
                >
                  {useNewAddress ? 'Use Saved Address' : 'Enter a different address'}
                </button>
              </div>

              {!useNewAddress && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {savedAddresses.map((addr, idx) => {
                    const isSelected = selectedAddrId === addr.id;
                    return (
                      <button
                        type="button"
                        key={addr.id || idx}
                        onClick={() => handleSelectAddress(addr)}
                        aria-pressed={isSelected}
                        className={`checkout-address p-4 border text-left transition-colors cursor-pointer space-y-1.5 ${
                          isSelected
                            ? 'border-[#F59E0B] bg-[#1E1B4B]'
                            : 'border-[#F59E0B]/30 bg-[#0F172A] hover:border-[#FBBF24]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FBBF24]">
                            {addr.type || 'Home'}
                          </span>
                          {isSelected && (
                            <span className="text-[10px] uppercase tracking-[0.12em] text-[#FDE68A] font-medium">
                              Selected
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-medium text-[#F8FAFC]">{addr.street}</p>
                        <p className="text-[11px] text-[#CBD5E1]">
                          {addr.city}, {addr.state} — {addr.zipcode}
                        </p>
                        <p className="text-[11px] text-[#CBD5E1]">{addr.phone}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {(!hasSavedAddresses || useNewAddress) && (
            <div className="checkout-panel p-4 sm:p-7 space-y-4">
              <h2 className="font-serif text-2xl font-medium text-[#FDE68A]">
                Delivery Details
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {renderField('firstName', 'First Name', 'text', 'Aarav', true)}
                {renderField('lastName', 'Last Name (Optional)', 'text', 'Mehta', true)}
              </div>

              {renderField('email', 'Email Address', 'email', 'name@example.com')}
              {renderField('street', 'Street Address', 'text', 'House no., building, street')}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {renderField('city', 'City', 'text', 'Hyderabad', true)}
                {renderField('state', 'State', 'text', 'Telangana', true)}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {renderField('zipcode', 'Postal Code', 'text', '500081', true)}
                {renderField('country', 'Country', 'text', 'India', true)}
              </div>

              {renderField('phone', 'Phone Number', 'tel', '+91 98765 43210')}
            </div>
          )}
        </div>

        {/* Right: Order Summary, Coupon & Payment */}
        <div className="lg:col-span-5 border border-[#F59E0B]/40 bg-[#111827] p-6 sm:p-7 space-y-6 lg:sticky lg:top-24">
          <h2 className="font-serif text-2xl font-medium text-[#FDE68A] border-b border-[#F59E0B]/30 pb-3">
            Order Summary
          </h2>

          {/* Promo Code */}
          <div className="space-y-2.5">
            <label
              htmlFor="checkout-coupon"
              className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FBBF24]"
            >
              Promo Code
            </label>

            {appliedCoupon ? (
              <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#0F172A] border border-[#F59E0B]">
                <div className="min-w-0">
                  <p className="font-mono text-xs font-semibold text-[#FDE68A]">
                    {appliedCoupon.code} · Applied
                  </p>
                  <p className="text-[11px] text-[#CBD5E1] truncate mt-0.5">
                    Saved {formatPrice(effectiveDiscount)} ({appliedCoupon.desc})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveCoupon}
                  className="text-xs text-[#FDA4AF] hover:underline cursor-pointer shrink-0"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  id="checkout-coupon"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyCoupon();
                    }
                  }}
                  placeholder="Enter code"
                  className="flex-1 min-w-0 min-h-[42px] px-3.5 border border-[#F59E0B]/35 bg-[#0F172A] text-xs font-mono uppercase text-[#F8FAFC] placeholder:text-[#CBD5E1] outline-none focus:border-[#FBBF24]"
                />
                <button
                  type="button"
                  disabled={applyingCoupon || !couponInput.trim()}
                  onClick={handleApplyCoupon}
                  className="min-h-[42px] px-5 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold uppercase tracking-[0.12em] disabled:opacity-50 cursor-pointer"
                >
                  {applyingCoupon ? 'Checking' : 'Apply'}
                </button>
              </div>
            )}
          </div>

          {/* Totals */}
          <div className="space-y-3 text-xs sm:text-sm border-y border-[#F59E0B]/30 py-4">
            <div className="flex justify-between text-[#CBD5E1]">
              <span>Subtotal</span>
              <span className="font-medium text-[#F8FAFC] tabular-nums">
                {formatPrice(subtotal)}
              </span>
            </div>
            {effectiveDiscount > 0 && (
              <div className="flex justify-between text-[#4ADE80]">
                <span>Discount ({appliedCoupon?.code})</span>
                <span className="font-medium tabular-nums">
                  −{formatPrice(effectiveDiscount)}
                </span>
              </div>
            )}
            <div className="flex justify-between text-[#CBD5E1]">
              <span>Standard Shipping</span>
              <span className="font-medium text-[#F8FAFC] tabular-nums">
                {formatPrice(shipping)}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#FDE68A] pt-2 border-t border-[#F59E0B]/30">
              <span>Total</span>
              <span className="tabular-nums">{formatPrice(totalAmount)}</span>
            </div>
          </div>

          {/* Payment Method */}
          <fieldset className="space-y-2.5">
            <legend className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FBBF24]">
              Payment Method
            </legend>
            <div className="grid grid-cols-1 gap-2.5 pt-1">
              {[
                { key: 'cod', label: 'Cash on Delivery (COD)' },
                { key: 'stripe', label: 'Stripe Card Checkout' },
                { key: 'razorpay', label: 'Razorpay Checkout' },
                ...(demoEnabled ? [{ key: 'demo', label: 'Demo payment (no charge)' }] : []),
              ].map((opt) => {
                const selected = method === opt.key;
                return (
                  <button
                    type="button"
                    key={opt.key}
                    disabled={isSubmitting}
                    onClick={() => setMethod(opt.key)}
                    aria-pressed={selected}
                    className={`min-h-[44px] px-4 border flex items-center gap-3 text-xs font-medium text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#F59E0B] bg-[#1E1B4B] text-[#FDE68A]'
                        : 'border-[#F59E0B]/30 bg-[#0F172A] text-[#F8FAFC] hover:border-[#FBBF24]'
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                        selected ? 'border-[#FBBF24]' : 'border-[#CBD5E1]'
                      }`}
                    >
                      {selected && <span className="w-2 h-2 rounded-full bg-[#FBBF24]" />}
                    </span>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {method === 'demo' && <p className="checkout-demo">This is a local test order. No money will be charged and nothing will be shipped.</p>}
          <button
            type="submit"
            disabled={isSubmitting || subtotal === 0 || (method === 'demo' && !demoEnabled)}
            className="w-full min-h-[48px] bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Processing Order…' : method === 'demo' ? 'Place demo order' : `Place Order · ${formatPrice(totalAmount)}`}
          </button>
        </div>
      </div>

      <OrderSuccessModal
        isOpen={showSuccessModal}
        orderId={confirmedOrderId}
        demo={confirmedDemo}
        onClose={() => setShowSuccessModal(false)}
      />
    </form>
  );
};

export default PlaceOrder;
