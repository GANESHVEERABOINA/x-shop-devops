import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { realOrders } from './utils/operations.mjs';
import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import AdminHeader from './components/AdminHeader';
import Login from './components/Login';
import Dashboard from './pages/Dashboard';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { currency, ensureBackendUrl, getBackendUrl, isAuthFailureResponse } from './utils/config';

const Orders = lazy(() => import('./pages/Orders'));
const List = lazy(() => import('./pages/List'));
const Add = lazy(() => import('./pages/Add'));
const Analytics = lazy(() => import('./pages/Analytics'));
const Finances = lazy(() => import('./pages/Finances'));
const Discounts = lazy(() => import('./pages/Discounts'));
const Team = lazy(() => import('./pages/Team'));

const ROUTE_TITLES = {
  '/': 'Operations Overview',
  '/orders': 'Orders Management',
  '/list': 'Products Catalog',
  '/add': 'Add Product',
  '/analytics': 'Analytics & Reports',
  '/finances': 'Finances & Expenses',
  '/discounts': 'Discounts & Promo Codes',
  '/team': 'Team & Roles',
};

const playOrderTingSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046.5, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.25, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.85);
    setTimeout(() => ctx.close().catch(() => {}), 1000);
  } catch {
    // Ignore autoplay restrictions
  }
};

const App = () => {
  const [token, setToken] = useState(() => localStorage.getItem('adminToken') || '');
  const [backendReady, setBackendReady] = useState(() => Boolean(getBackendUrl()));
  const [adminProfile, setAdminProfile] = useState(null);
  const [orders, setOrders] = useState([]);
  const businessOrders = useMemo(() => realOrders(orders), [orders]);
  const [products, setProducts] = useState([]);
  const [ordersError, setOrdersError] = useState(false);
  const [productsError, setProductsError] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [dateRange, setDateRange] = useState('ALL');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [soundEnabled, setSoundEnabled] = useState(
    () => localStorage.getItem('xshop_sound') === 'on'
  );
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const knownOrderIdsRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);

  // Light mode by default; preserve neutral charcoal dark mode toggle
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('xshop_admin_theme') === 'dark'
  );

  const location = useLocation();

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    localStorage.setItem('xshop_sound', soundEnabled ? 'on' : 'off');
  }, [soundEnabled]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('xshop_admin_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('xshop_admin_theme', 'light');
    }
  }, [darkMode]);

  const pageTitle = ROUTE_TITLES[location.pathname] || 'X·SHOP Admin';
  useEffect(() => {
    document.title = `${pageTitle} — X·SHOP Admin`;
  }, [pageTitle]);

  const fetchAbortRef = useRef(null);

  const handleSessionExpired = useCallback(() => {
    localStorage.removeItem('adminToken');
    setToken('');
    toast.error('Your administrator session has ended. Please sign in again.');
  }, []);

  const refreshStoreData = useCallback(
    async (detectNewOrders = false) => {
      if (!token) return;
      fetchAbortRef.current?.abort();
      const controller = new AbortController();
      fetchAbortRef.current = controller;

      try {
        const activeBase = await ensureBackendUrl();
        if (controller.signal.aborted) return;

        const [profileRes, orderRes, prodRes] = await Promise.allSettled([
          axios.get(`${activeBase}/api/admin/me`, {
            headers: { token },
            timeout: 8000,
            signal: controller.signal,
          }),
          axios.post(
            `${activeBase}/api/order/list`,
            {},
            { headers: { token }, timeout: 10000, signal: controller.signal }
          ),
          axios.get(`${activeBase}/api/product/list`, {
            timeout: 10000,
            signal: controller.signal,
          }),
        ]);

        if (controller.signal.aborted) return;

        // Check for revoked/expired administrator session
        const rejectedAuth = [profileRes, orderRes].some(
          (r) =>
            (r.status === 'fulfilled' && isAuthFailureResponse(r.value.data)) ||
            (r.status === 'rejected' &&
              (r.reason?.response?.status === 401 || r.reason?.response?.status === 403))
        );
        if (rejectedAuth) {
          handleSessionExpired();
          return;
        }

        if (profileRes.status === 'fulfilled' && profileRes.value.data?.success) {
          setAdminProfile(profileRes.value.data.admin);
        }

        const validOrders =
          orderRes.status === 'fulfilled' && orderRes.value.data?.success
            ? (orderRes.value.data.orders || []).filter(
                (o) => Array.isArray(o.items) && o.items.length > 0
              )
            : null;

        if (validOrders !== null) {
          setOrdersError(false);
          const sortedOrders = [...validOrders].sort((a, b) => Number(b.date) - Number(a.date));
          setOrders(sortedOrders);

          const notificationOrders = realOrders(sortedOrders);
          const latestIds = new Set(notificationOrders.map((o) => o._id));
          if (knownOrderIdsRef.current === null) {
            knownOrderIdsRef.current = latestIds;
            setNotifications(
              notificationOrders.slice(0, 6).map((o) => ({
                id: o._id,
                customer: `${o.address?.firstName || 'Customer'} ${o.address?.lastName || ''}`.trim(),
                amount: o.amount,
                itemsCount: o.items.length,
                status: o.status,
                date: o.date,
              }))
            );
          } else if (detectNewOrders) {
            const brandNew = notificationOrders.filter((o) => !knownOrderIdsRef.current.has(o._id));
            if (brandNew.length > 0) {
              knownOrderIdsRef.current = latestIds;
              if (soundEnabledRef.current) playOrderTingSound();
              setUnreadCount((prev) => prev + brandNew.length);
              const freshItems = brandNew.map((o) => ({
                id: o._id,
                customer: `${o.address?.firstName || 'Customer'} ${o.address?.lastName || ''}`.trim(),
                amount: o.amount,
                itemsCount: o.items.length,
                status: o.status,
                date: o.date,
              }));
              setNotifications((prev) => [...freshItems, ...prev].slice(0, 8));
              const top = brandNew[0];
              toast.info(
                `New order from ${top.address?.firstName || 'Customer'} (${currency}${top.amount})`
              );
            }
          }
        } else {
          setOrdersError(true);
        }

        if (
          prodRes.status === 'fulfilled' &&
          prodRes.value.data?.success &&
          Array.isArray(prodRes.value.data.products)
        ) {
          setProductsError(false);
          setProducts([...prodRes.value.data.products].reverse());
        } else {
          setProductsError(true);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setOrdersError(true);
          setProductsError(true);
        }
        if (err?.code !== 'ERR_CANCELED' && err?.name !== 'CanceledError' && import.meta.env.DEV) {
          console.warn('[X·SHOP Admin] Data refresh error:', err?.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setDataLoading(false);
        }
      }
    },
    [token, handleSessionExpired]
  );

  useEffect(() => {
    let active = true;
    ensureBackendUrl().finally(() => {
      if (active) setBackendReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (token) {
      localStorage.setItem('adminToken', token);
      if (!backendReady) return undefined;
      setDataLoading(true);
      refreshStoreData(false);

      const poll = setInterval(() => {
        if (document.visibilityState === 'visible') {
          refreshStoreData(true);
        }
      }, 15000);
      return () => {
        clearInterval(poll);
        fetchAbortRef.current?.abort();
      };
    } else {
      fetchAbortRef.current?.abort();
      localStorage.removeItem('adminToken');
      setAdminProfile(null);
      setOrders([]);
      setProducts([]);
      setOrdersError(false);
      setProductsError(false);
      setNotifications([]);
      setUnreadCount(0);
      setMobileMenuOpen(false);
      knownOrderIdsRef.current = null;
      setDataLoading(false);
    }
  }, [token, backendReady, refreshStoreData]);

  const activePendingOrders = businessOrders.filter(
    (o) => o.status !== 'Delivered' && o.status !== 'Cancelled'
  ).length;

  return (
    <div className="min-h-screen w-full bg-[var(--app-bg)] text-[var(--text-primary)]">
      <a href="#admin-main-content" className="skip-link">
        Skip to content
      </a>

      <div role="region" aria-label="Notifications">
        <ToastContainer
          theme={darkMode ? 'dark' : 'light'}
          position="top-right"
          autoClose={3000}
        />
      </div>

      {!backendReady ? (
        <main id="admin-main-content" className="min-h-screen flex items-center justify-center p-6">
          <div className="admin-card p-8 text-xs text-[var(--text-secondary)]">
            Connecting to operations API...
          </div>
        </main>
      ) : token === '' ? (
        <main id="admin-main-content">
          <Login setToken={setToken} />
        </main>
      ) : (
        <div className="flex min-h-screen w-full">
          <Sidebar
            setToken={setToken}
            adminProfile={adminProfile}
            navCounts={{ orders: activePendingOrders, products: products.length }}
            darkMode={darkMode}
            setDarkMode={setDarkMode}
            collapsed={sidebarCollapsed}
            setCollapsed={setSidebarCollapsed}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
          />

          <div className="flex-1 min-w-0 flex flex-col">
            <AdminHeader
              pageTitle={pageTitle}
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
              orders={orders}
              products={products}
              notifications={notifications}
              unreadCount={unreadCount}
              onClearUnread={() => setUnreadCount(0)}
              soundEnabled={soundEnabled}
              setSoundEnabled={setSoundEnabled}
              adminProfile={adminProfile}
              onTestSound={() => {
                playOrderTingSound();
                toast.info('Notification chime tested');
              }}
              setToken={setToken}
            />

            <main
              id="admin-main-content"
              tabIndex={-1}
              className="admin-workspace flex-1 w-full max-w-[1600px] mx-auto p-4 sm:p-6 space-y-6"
            >
              <Suspense
                fallback={
                  <div className="admin-card p-8 text-center text-xs text-[var(--text-secondary)]">
                    Loading workspace...
                  </div>
                }
              >
                <Routes>
                  <Route
                    path="/"
                    element={
                      <Dashboard
                        token={token}
                        adminProfile={adminProfile}
                        orders={businessOrders}
                        ordersError={ordersError}
                        products={products}
                        dataLoading={dataLoading}
                        productsError={productsError}
                        dateRange={dateRange}
                        setDateRange={setDateRange}
                        onRefreshData={() => refreshStoreData(false)}
                        onSessionExpired={handleSessionExpired}
                      />
                    }
                  />
                  <Route
                    path="/orders"
                    element={
                      <Orders
                        token={token}
                        adminProfile={adminProfile}
                        orders={orders}
                        dataLoading={dataLoading}
                        ordersError={ordersError}
                        onRefreshData={() => refreshStoreData(false)}
                      />
                    }
                  />
                  <Route
                    path="/list"
                    element={
                      <List
                        token={token}
                        adminProfile={adminProfile}
                        products={products}
                        dataLoading={dataLoading}
                        productsError={productsError}
                        onRefreshData={() => refreshStoreData(false)}
                      />
                    }
                  />
                  <Route
                    path="/add"
                    element={
                      <Add
                        token={token}
                        adminProfile={adminProfile}
                        onProductAdded={() => refreshStoreData(false)}
                      />
                    }
                  />
                  <Route
                    path="/analytics"
                    element={<Analytics orders={businessOrders} products={products} dateRange={dateRange} setDateRange={setDateRange} dataLoading={dataLoading} ordersError={ordersError} />}
                  />
                  <Route
                    path="/finances"
                    element={<Finances token={token} orders={businessOrders} adminProfile={adminProfile} dataLoading={dataLoading} ordersError={ordersError} />}
                  />
                  <Route path="/discounts" element={<Discounts token={token} adminProfile={adminProfile} />} />
                  <Route
                    path="/team"
                    element={<Team token={token} adminProfile={adminProfile} />}
                  />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </main>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
