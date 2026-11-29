import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ShopContext } from './shopContext';
import { isCustomerAuthFailure, siteConfig } from '../config/siteConfig';

const RECENTLY_VIEWED_KEY = 'xshop_recently_viewed';
const MAX_RECENTLY_VIEWED = 8;
const CATALOG_TIMEOUT_MS = 10000;
const MAX_CATALOG_RETRIES = 2;
const RETRY_DELAYS_MS = [600, 1400];
const FRIENDLY_CATALOG_ERROR =
  'Our latest pieces are temporarily unavailable. Please try again shortly.';

const sleepWithAbort = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });

const isTransientError = (err) => {
  if (!err) return false;
  if (err.code === 'ERR_CANCELED' || err.name === 'CanceledError' || err.name === 'AbortError') {
    return false;
  }
  const status = err.response?.status;
  if (!status) return true; // Network failure or timeout
  return status === 408 || status === 429 || status >= 500;
};

const ShopContextProvider = ({ children }) => {
  const currency = siteConfig.currency;
  const delivery_fee = siteConfig.standardDeliveryFee;

  // In production with Ingress/reverse-proxy, use relative path ("").
  // In local dev server (port 5173), fallback to http://localhost:4000.
  const backendUrl =
    import.meta.env.VITE_BACKEND_URL !== undefined
      ? import.meta.env.VITE_BACKEND_URL
      : window.location.hostname === 'localhost' && window.location.port === '5173'
      ? 'http://localhost:4000'
      : '';

  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [cartItems, setCartItems] = useState({});
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [catalogStatus, setCatalogStatus] = useState('initial-loading');
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsRetrying, setProductsRetrying] = useState(false);
  const [productsError, setProductsError] = useState('');
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [userData, setUserData] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [recentlyViewed, setRecentlyViewed] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const navigate = useNavigate();

  const mountedRef = useRef(true);
  const productsCountRef = useRef(0);
  const requestIdRef = useRef(0);
  const inFlightPromiseRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    productsCountRef.current = products.length;
  }, [products.length]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const formatPrice = useCallback(
    (amount) => `${currency}${Number(amount || 0).toLocaleString('en-IN')}`,
    [currency]
  );

  const openBag = useCallback(() => setIsBagOpen(true), []);
  const closeBag = useCallback(() => setIsBagOpen(false), []);

  const recordProductView = useCallback((productId) => {
    if (!productId) return;
    setRecentlyViewed((prev) => {
      const next = [productId, ...prev.filter((id) => id !== productId)].slice(
        0,
        MAX_RECENTLY_VIEWED
      );
      try {
        localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const addToCart = async (itemId, size, { openDrawer = true } = {}) => {
    if (!size) {
      toast.error('Please select a size');
      return false;
    }

    const productMeta = products.find((p) => p._id === itemId);
    if (productMeta?.soldOut) {
      toast.error('This item is currently sold out');
      return false;
    }

    const cartData = structuredClone(cartItems);
    if (cartData[itemId]) {
      cartData[itemId][size] = (cartData[itemId][size] || 0) + 1;
    } else {
      cartData[itemId] = { [size]: 1 };
    }
    setCartItems(cartData);
    if (openDrawer) {
      setIsBagOpen(true);
    }

    if (token) {
      try {
        await axios.post(
          `${backendUrl}/api/cart/add`,
          { itemId, size },
          { headers: { token }, timeout: CATALOG_TIMEOUT_MS }
        );
      } catch (err) {
        if (import.meta.env.DEV) {
          console.warn('[X·SHOP] Cart sync failed:', err?.response?.status || err?.message);
        }
        toast.error('Unable to sync bag item right now');
      }
    }
    return true;
  };

  const getCartCount = useCallback(() => {
    let totalCount = 0;
    for (const itemId of Object.keys(cartItems)) {
      const sizesMap = cartItems[itemId];
      if (!sizesMap || typeof sizesMap !== 'object') continue;
      for (const sizeKey of Object.keys(sizesMap)) {
        const qty = Number(sizesMap[sizeKey] || 0);
        if (qty > 0) totalCount += qty;
      }
    }
    return totalCount;
  }, [cartItems]);

  const updateQuantity = async (itemId, size, quantity) => {
    const cartData = structuredClone(cartItems);
    if (!cartData[itemId]) return;

    const nextQty = Math.max(0, Number(quantity || 0));
    if (nextQty === 0) {
      delete cartData[itemId][size];
      if (Object.keys(cartData[itemId]).length === 0) {
        delete cartData[itemId];
      }
    } else {
      cartData[itemId][size] = nextQty;
    }
    setCartItems(cartData);

    if (token) {
      try {
        await axios.post(
          `${backendUrl}/api/cart/update`,
          { itemId, size, quantity: nextQty },
          { headers: { token }, timeout: CATALOG_TIMEOUT_MS }
        );
      } catch (err) {
        if (import.meta.env.DEV) {
          console.warn('[X·SHOP] Cart update failed:', err?.response?.status || err?.message);
        }
        toast.error('Unable to update bag quantity right now');
      }
    }
  };

  const getCartAmount = useCallback(() => {
    let totalAmount = 0;
    for (const itemId of Object.keys(cartItems)) {
      const itemInfo = products.find((product) => product._id === itemId);
      if (!itemInfo) continue;
      const sizesMap = cartItems[itemId];
      if (!sizesMap || typeof sizesMap !== 'object') continue;
      for (const sizeKey of Object.keys(sizesMap)) {
        const qty = Number(sizesMap[sizeKey] || 0);
        if (qty > 0) {
          totalAmount += Number(itemInfo.price || 0) * qty;
        }
      }
    }
    return totalAmount;
  }, [cartItems, products]);

  const fetchCatalog = useCallback(
    async ({ manualRetry = false, force = false } = {}) => {
      if (inFlightPromiseRef.current && !force) {
        return inFlightPromiseRef.current;
      }

      if (force && abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;
      const currentReqId = ++requestIdRef.current;
      const hasExistingProducts = productsCountRef.current > 0;

      if (manualRetry) {
        setProductsRetrying(true);
        setCatalogStatus('retrying');
      } else if (hasExistingProducts) {
        setCatalogStatus('refreshing');
      } else {
        setProductsLoading(true);
        setCatalogStatus('initial-loading');
      }
      setProductsError('');

      const run = (async () => {
        let lastError = null;

        for (let attempt = 0; attempt <= MAX_CATALOG_RETRIES; attempt++) {
          if (!mountedRef.current || controller.signal.aborted || currentReqId !== requestIdRef.current) {
            return false;
          }

          if (attempt > 0) {
            try {
              await sleepWithAbort(
                RETRY_DELAYS_MS[attempt - 1] ?? 1500,
                controller.signal
              );
            } catch {
              return false;
            }
          }

          try {
            const response = await axios.get(`${backendUrl}/api/product/list`, {
              timeout: CATALOG_TIMEOUT_MS,
              signal: controller.signal,
            });

            if (!mountedRef.current || currentReqId !== requestIdRef.current) {
              return false;
            }

            if (response.data?.success && Array.isArray(response.data.products)) {
              const reversed = [...response.data.products].reverse();
              setProducts(reversed);
              setProductsError('');
              setCatalogStatus(reversed.length === 0 ? 'empty' : 'success');
              return true;
            }

            // Valid HTTP response with application-level failure
            lastError = Object.assign(new Error('Catalog payload unavailable'), {
              response: { status: response.status || 500 },
            });
            if (attempt < MAX_CATALOG_RETRIES && isTransientError(lastError)) {
              continue;
            }
            break;
          } catch (err) {
            if (
              err?.code === 'ERR_CANCELED' ||
              err?.name === 'CanceledError' ||
              err?.name === 'AbortError' ||
              controller.signal.aborted
            ) {
              return false;
            }
            lastError = err;
            if (attempt < MAX_CATALOG_RETRIES && isTransientError(err)) {
              if (import.meta.env.DEV) {
                console.warn(
                  `[X·SHOP] Catalog fetch retry ${attempt + 1}/${MAX_CATALOG_RETRIES}:`,
                  err?.response?.status || err?.code || err?.message
                );
              }
              continue;
            }
            break;
          }
        }

        if (!mountedRef.current || currentReqId !== requestIdRef.current) {
          return false;
        }

        if (import.meta.env.DEV && lastError) {
          console.error(
            '[X·SHOP] Catalog fetch failed:',
            lastError?.response?.status || lastError?.code || lastError?.message
          );
        }

        const nextStatus = lastError?.response?.status >= 500 ? 'server-error' : 'network-error';
        setCatalogStatus(hasExistingProducts ? 'success' : nextStatus);
        if (!hasExistingProducts) {
          setProductsError(FRIENDLY_CATALOG_ERROR);
        } else if (manualRetry) {
          toast.error(FRIENDLY_CATALOG_ERROR);
        }
        return false;
      })().finally(() => {
        if (inFlightPromiseRef.current === run) {
          inFlightPromiseRef.current = null;
        }
        if (mountedRef.current && currentReqId === requestIdRef.current) {
          setProductsLoading(false);
          setProductsRetrying(false);
        }
      });

      inFlightPromiseRef.current = run;
      return run;
    },
    [backendUrl]
  );

  const retryProducts = useCallback(
    () => fetchCatalog({ manualRetry: true, force: false }),
    [fetchCatalog]
  );

  const handleSessionExpired = useCallback(() => {
    if (!mountedRef.current) return;
    localStorage.removeItem('token');
    setToken('');
    setUserData(null);
    setWishlist([]);
  }, []);

  const getUserCart = useCallback(
    async (userToken) => {
      try {
        const response = await axios.post(
          `${backendUrl}/api/cart/get`,
          {},
          { headers: { token: userToken }, timeout: CATALOG_TIMEOUT_MS }
        );
        if (isCustomerAuthFailure(response.data)) {
          handleSessionExpired();
          return;
        }
        if (mountedRef.current && response.data?.success && response.data.cartData) {
          setCartItems(response.data.cartData);
        }
      } catch (err) {
        if (isCustomerAuthFailure(err?.response?.data, err?.response?.status)) {
          handleSessionExpired();
        }
      }
    },
    [backendUrl, handleSessionExpired]
  );

  const getUserWishlist = useCallback(
    async (userToken) => {
      try {
        const response = await axios.post(
          `${backendUrl}/api/user/wishlist/get`,
          {},
          { headers: { token: userToken }, timeout: CATALOG_TIMEOUT_MS }
        );
        if (isCustomerAuthFailure(response.data)) {
          handleSessionExpired();
          return;
        }
        if (mountedRef.current && response.data?.success && Array.isArray(response.data.wishlist)) {
          setWishlist(response.data.wishlist);
        }
      } catch (err) {
        if (isCustomerAuthFailure(err?.response?.data, err?.response?.status)) {
          handleSessionExpired();
        }
      }
    },
    [backendUrl, handleSessionExpired]
  );

  const toggleWishlist = async (itemId) => {
    if (!token) {
      toast.info('Please sign in to save items to your wishlist');
      navigate('/login');
      return;
    }
    try {
      const response = await axios.post(
        `${backendUrl}/api/user/wishlist/toggle`,
        { itemId },
        { headers: { token }, timeout: CATALOG_TIMEOUT_MS }
      );
      if (isCustomerAuthFailure(response.data)) {
        handleSessionExpired();
        toast.info('Your session ended. Please sign in again.');
        navigate('/login');
        return;
      }
      if (response.data?.success && Array.isArray(response.data.wishlist)) {
        setWishlist(response.data.wishlist);
        const added = response.data.wishlist.includes(itemId);
        toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist');
      } else {
        toast.error('Unable to update wishlist right now');
      }
    } catch (err) {
      if (isCustomerAuthFailure(err?.response?.data, err?.response?.status)) {
        handleSessionExpired();
        toast.info('Your session ended. Please sign in again.');
        navigate('/login');
        return;
      }
      if (import.meta.env.DEV) {
        console.warn('[X·SHOP] Wishlist toggle error:', err?.response?.status || err?.message);
      }
      toast.error('Unable to update wishlist right now');
    }
  };

  const fetchUserProfile = useCallback(
    async (userToken) => {
      const activeToken = userToken;
      if (!activeToken) {
        setUserData(null);
        return;
      }
      try {
        const response = await axios.get(`${backendUrl}/api/user/profile`, {
          headers: { token: activeToken },
          timeout: CATALOG_TIMEOUT_MS,
        });
        if (isCustomerAuthFailure(response.data)) {
          handleSessionExpired();
          return;
        }
        if (mountedRef.current && response.data?.success) {
          setUserData(response.data.userData);
        }
      } catch (err) {
        if (isCustomerAuthFailure(err?.response?.data, err?.response?.status)) {
          handleSessionExpired();
        }
      }
    },
    [backendUrl, handleSessionExpired]
  );

  useEffect(() => {
    fetchCatalog({ manualRetry: false, force: false });
  }, [fetchCatalog]);

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
      getUserCart(token);
      getUserWishlist(token);
      fetchUserProfile(token);
    } else {
      localStorage.removeItem('token');
      setUserData(null);
      setWishlist([]);
    }
  }, [token, getUserCart, getUserWishlist, fetchUserProfile]);

  const value = {
    products,
    catalogStatus,
    productsLoading,
    productsRetrying,
    productsError,
    retryProducts,
    currency,
    delivery_fee,
    formatPrice,
    search,
    setSearch,
    showSearch,
    setShowSearch,
    cartItems,
    addToCart,
    setCartItems,
    isBagOpen,
    setIsBagOpen,
    openBag,
    closeBag,
    getCartCount,
    updateQuantity,
    getCartAmount,
    navigate,
    backendUrl,
    setToken,
    token,
    userData,
    setUserData,
    fetchUserProfile,
    wishlist,
    toggleWishlist,
    recentlyViewed,
    recordProductView,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
};

export default ShopContextProvider;
