import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ShopContext } from './shopContext';
import {
  getFallbackBackendUrl,
  getInitialBackendUrl,
  isCustomerAuthFailure,
  isUnroutedApiResult,
  siteConfig,
} from '../config/siteConfig';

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

const withCartQuantity = (current, id, size, qty) => {
  const bag = { ...current };
  const sizes = { ...bag[id] };
  if (qty > 0) sizes[size] = qty;
  else delete sizes[size];
  if (Object.keys(sizes).length) bag[id] = sizes;
  else delete bag[id];
  return bag;
};

const ShopContextProvider = ({ children }) => {
  const currency = siteConfig.currency;
  const delivery_fee = siteConfig.standardDeliveryFee;

  const initialConfiguredUrl = getInitialBackendUrl();
  const [backendUrl, setBackendUrl] = useState(initialConfiguredUrl);
  const [backendReady, setBackendReady] = useState(() => Boolean(initialConfiguredUrl));
  const backendUrlRef = useRef(initialConfiguredUrl);
  const discoveryPromiseRef = useRef(null);

  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [cartItems, setCartItems] = useState({});
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [catalogStatus, setCatalogStatus] = useState('initial-loading');
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsRetrying, setProductsRetrying] = useState(false);
  const [productsError, setProductsError] = useState('');
  const [token, setTokenState] = useState(() => localStorage.getItem('token') || '');
  const tokenRef = useRef(token);
  const setToken = useCallback((next) => {
    tokenRef.current = next;
    setTokenState(next);
  }, []);
  const cartQueue = useRef(Promise.resolve());
  const guestCart = useRef({});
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

    const active = tokenRef.current;
    if (active) {
      try {
        await enqueueCartMutation(active, '/api/cart/add', { itemId, size }, (current) =>
          withCartQuantity(current, itemId, size, Math.min(99, (current[itemId]?.[size] || 0) + 1))
        );
        if (tokenRef.current !== active) return false;
      } catch (error) {
        toast.error(error?.response?.data?.message || 'Unable to add the item right now');
        return false;
      }
    } else {
      guestCart.current = withCartQuantity(guestCart.current, itemId, size,
        Math.min(99, (guestCart.current[itemId]?.[size] || 0) + 1));
      setCartItems(guestCart.current);
    }
    if (openDrawer) setIsBagOpen(true);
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

  const enqueueCartMutation = (active, endpoint, payload, applyLocal) => {
    const next = cartQueue.current.catch(() => {}).then(async () => {
      if (tokenRef.current !== active) throw new Error('Shopping session changed');
      const { data } = await axios.post(`${backendUrl}${endpoint}`, payload, {
        headers: { token: active }, timeout: CATALOG_TIMEOUT_MS,
      });
      if (!data?.success) throw new Error('Could not update bag');
      if (tokenRef.current === active) setCartItems(applyLocal);
    });
    cartQueue.current = next;
    return next;
  };

  const updateQuantity = async (itemId, size, quantity) => {
    const nextQty = Number(quantity);
    if (!Number.isInteger(nextQty) || nextQty < 0 || nextQty > 99) return;
    const applyLocal = (current) => withCartQuantity(current, itemId, size, nextQty);
    const active = tokenRef.current;
    if (!active) {
      guestCart.current = applyLocal(guestCart.current);
      setCartItems(guestCart.current);
      return;
    }
    try {
      await enqueueCartMutation(active, '/api/cart/update', { itemId, size, quantity: nextQty }, applyLocal);
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to update bag quantity right now');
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

  const resolveBackendUrl = useCallback(async () => {
    const active = backendUrlRef.current;
    if (backendReady) return active;
    if (discoveryPromiseRef.current) return discoveryPromiseRef.current;

    const task = (async () => {
      try {
        const res = await axios.get(`${active}/api/product/list`, {
          timeout: 4000,
          validateStatus: (s) => s < 600,
        });
        if (!isUnroutedApiResult(res, null)) {
          if (mountedRef.current) setBackendReady(true);
          return active;
        }
      } catch (err) {
        if (!isUnroutedApiResult(null, err)) {
          if (mountedRef.current) setBackendReady(true);
          return active;
        }
      }

      const fallback = getFallbackBackendUrl();
      if (fallback && fallback !== active) {
        try {
          const fallbackRes = await axios.get(`${fallback}/api/product/list`, {
            timeout: 4000,
            validateStatus: (s) => s < 600,
          });
          if (!isUnroutedApiResult(fallbackRes, null)) {
            backendUrlRef.current = fallback;
            if (mountedRef.current) {
              setBackendUrl(fallback);
              setBackendReady(true);
            }
            return fallback;
          }
        } catch {
          // Leave backendUrlRef at "" so retries can still re-probe fallback later
        }
      }
      if (mountedRef.current) setBackendReady(true);
      return backendUrlRef.current;
    })().finally(() => {
      discoveryPromiseRef.current = null;
    });

    discoveryPromiseRef.current = task;
    return task;
  }, [backendReady]);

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
        let activeBase = backendUrlRef.current;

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
            const response = await axios.get(`${activeBase}/api/product/list`, {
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
              setBackendReady(true);
              return true;
            }

            // If same-origin served Nginx HTML / non-API payload, auto-switch to backend :4000
            if (!getInitialBackendUrl() && activeBase === '' && isUnroutedApiResult(response, null)) {
              const fallback = getFallbackBackendUrl();
              if (fallback) {
                try {
                  const fallbackRes = await axios.get(`${fallback}/api/product/list`, {
                    timeout: CATALOG_TIMEOUT_MS,
                    signal: controller.signal,
                  });
                  if (!mountedRef.current || currentReqId !== requestIdRef.current) {
                    return false;
                  }
                  if (fallbackRes.data?.success && Array.isArray(fallbackRes.data.products)) {
                    backendUrlRef.current = fallback;
                    setBackendUrl(fallback);
                    setBackendReady(true);
                    const reversed = [...fallbackRes.data.products].reverse();
                    setProducts(reversed);
                    setProductsError('');
                    setCatalogStatus(reversed.length === 0 ? 'empty' : 'success');
                    return true;
                  }
                } catch (fallbackErr) {
                  if (fallbackErr?.name === 'CanceledError' || controller.signal.aborted) {
                    return false;
                  }
                  lastError = fallbackErr;
                  if (attempt < MAX_CATALOG_RETRIES && isTransientError(fallbackErr)) continue;
                  break;
                }
              }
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

            // Retry the direct backend on each transient failure while same-origin is unrouted.
            if (!getInitialBackendUrl() && activeBase === '' && isUnroutedApiResult(null, err)) {
              const fallback = getFallbackBackendUrl();
              if (fallback) {
                try {
                  const fallbackRes = await axios.get(`${fallback}/api/product/list`, {
                    timeout: CATALOG_TIMEOUT_MS,
                    signal: controller.signal,
                  });
                  if (!mountedRef.current || currentReqId !== requestIdRef.current) {
                    return false;
                  }
                  if (fallbackRes.data?.success && Array.isArray(fallbackRes.data.products)) {
                    backendUrlRef.current = fallback;
                    setBackendUrl(fallback);
                    setBackendReady(true);
                    const reversed = [...fallbackRes.data.products].reverse();
                    setProducts(reversed);
                    setProductsError('');
                    setCatalogStatus(reversed.length === 0 ? 'empty' : 'success');
                    return true;
                  }
                } catch (fallbackErr) {
                  if (fallbackErr?.name === 'CanceledError' || controller.signal.aborted) {
                    return false;
                  }
                }
              }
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

        setBackendReady(true);
        if (lastError) {
          console.error(
            '[X·SHOP] Catalog fetch failed:',
            lastError?.response?.status || lastError?.code || 'Invalid catalog response'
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
    []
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
    setCartItems({});
  }, [setToken]);

  const getUserCart = useCallback(
    (userToken) => {
      const next = cartQueue.current.catch(() => {}).then(async () => {
        if (tokenRef.current !== userToken) return;
        try {
          const headers = { token: userToken };
          const timeout = CATALOG_TIMEOUT_MS;
          const response = await axios.post(`${backendUrl}/api/cart/get`, {}, { headers, timeout });
          if (tokenRef.current !== userToken) return;
          if (isCustomerAuthFailure(response.data)) { handleSessionExpired(); return; }
          if (!response.data?.success || !response.data.cartData) return;

          let serverCart = response.data.cartData;
          const guestItems = guestCart.current;
          let guestMisses = 0;
          for (const [itemId, variants] of Object.entries(guestItems)) {
            for (const [size, quantity] of Object.entries(variants)) {
              if (tokenRef.current !== userToken) return;
              // Keep the higher quantity so a retry after a network failure does not add again.
              if (quantity <= (serverCart[itemId]?.[size] || 0)) continue;
              try {
                const { data } = await axios.post(`${backendUrl}/api/cart/update`, { itemId, size, quantity }, { headers, timeout });
                if (!data?.success) { guestMisses++; continue; }
                serverCart = withCartQuantity(serverCart, itemId, size, quantity);
              } catch { guestMisses++; }
            }
          }
          if (mountedRef.current && tokenRef.current === userToken) {
            guestCart.current = {};
            setCartItems(serverCart);
            if (guestMisses) toast.info('Some guest bag items could not be carried over. Check your bag.');
          }
        } catch (err) {
          if (tokenRef.current === userToken && isCustomerAuthFailure(err?.response?.data, err?.response?.status)) {
            handleSessionExpired();
          }
        }
      });
      cartQueue.current = next;
      return next;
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
        if (tokenRef.current !== userToken) return;
        if (isCustomerAuthFailure(response.data)) {
          handleSessionExpired();
          return;
        }
        if (mountedRef.current && response.data?.success && Array.isArray(response.data.wishlist)) {
          setWishlist(response.data.wishlist);
        }
      } catch (err) {
        if (tokenRef.current === userToken && isCustomerAuthFailure(err?.response?.data, err?.response?.status)) {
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
      if (tokenRef.current !== token) return;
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
      if (tokenRef.current !== token) return;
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
        if (tokenRef.current !== activeToken) return;
        if (isCustomerAuthFailure(response.data)) {
          handleSessionExpired();
          return;
        }
        if (mountedRef.current && response.data?.success) {
          setUserData(response.data.userData);
        }
      } catch (err) {
        if (tokenRef.current === activeToken && isCustomerAuthFailure(err?.response?.data, err?.response?.status)) {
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
      if (!backendReady) return;
      getUserCart(token);
      getUserWishlist(token);
      fetchUserProfile(token);
    } else {
      localStorage.removeItem('token');
      setUserData(null);
      setWishlist([]);
    }
  }, [token, backendReady, getUserCart, getUserWishlist, fetchUserProfile]);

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
    backendReady,
    resolveBackendUrl,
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
