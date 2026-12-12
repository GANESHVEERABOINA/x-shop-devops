import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  backendUrl,
  canManageCatalog,
  formatCurrency,
  getSafeAdminErrorMessage,
  isAuthFailureResponse,
} from '../utils/config';
import {
  RANGE_OPTIONS,
  buildRevenueSeries,
  computeKpis,
  computePeriodDeltaPct,
  filterOrdersByRange,
  getPreviousPeriodOrders,
} from '../utils/metrics';

const getStorefrontHealthTarget = () => {
  if (import.meta.env.VITE_FRONTEND_URL) {
    return { url: import.meta.env.VITE_FRONTEND_URL, sameOrigin: false };
  }
  if (import.meta.env.DEV) {
    return { url: null, sameOrigin: false };
  }
  return { url: `${window.location.origin}/`, sameOrigin: true };
};

const StatusPill = ({ status }) => {
  const map = {
    connected: {
      label: 'Connected',
      cls: 'bg-emerald-50 text-[#15803D] border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    },
    offline: {
      label: 'Offline',
      cls: 'bg-red-50 text-[#B91C1C] border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800',
    },
    unverified: {
      label: 'Unable to verify',
      cls: 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border)]',
    },
    unconfigured: {
      label: 'Not configured',
      cls: 'bg-amber-50 text-[#B45309] border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    },
    checking: {
      label: 'Checking',
      cls: 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border)]',
    },
  };
  const cfg = map[status] || map.unverified;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[11px] font-medium ${cfg.cls}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
      {cfg.label}
    </span>
  );
};

const Dashboard = ({
  token,
  adminProfile,
  orders = [],
  products = [],
  dataLoading,
  productsError = false,
  ordersError = false,
  dateRange,
  setDateRange,
  onRefreshData,
  onSessionExpired,
}) => {
  const navigate = useNavigate();
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const allowAddProduct = canManageCatalog(adminProfile);

  const [monthlyTarget, setMonthlyTarget] = useState(() => {
    const saved = Number(localStorage.getItem('xshop_monthly_goal'));
    return saved > 0 ? saved : 25000;
  });
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetDraft, setTargetDraft] = useState(String(monthlyTarget));

  const [checkingHealth, setCheckingHealth] = useState(false);
  const healthAbortRef = useRef(null);
  const [health, setHealth] = useState({
    storefront: { status: 'checking', latency: null, note: 'Verification in progress' },
    admin: { status: 'checking', latency: null, note: 'Verification in progress' },
    backend: { status: 'checking', latency: null, note: 'Verification in progress' },
    database: { status: 'checking', latency: null, note: 'Verification in progress' },
    cloudinary: { status: 'unverified', note: 'Automatic monitoring unavailable here' },
    payments: { status: 'unverified', note: 'Automatic monitoring unavailable here' },
    lastChecked: null,
  });

  const runHealthChecks = useCallback(async () => {
    if (!token) return;
    healthAbortRef.current?.abort();
    const controller = new AbortController();
    healthAbortRef.current = controller;
    setCheckingHealth(true);

    const feTarget = getStorefrontHealthTarget();

    // A gateway or the admin SPA can return 200 for the wrong application. Verify the entry page identity.
    const probeSameOrigin = async (url, label, expectedAdmin) => {
      const t0 = performance.now();
      try {
        const res = await fetch(url, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });
        const latency = Math.max(1, Math.round(performance.now() - t0));
        if (!res.ok) return { status: 'offline', latency, note: `${label} returned an error status` };
        const markup = res.headers.get('content-type')?.includes('text/html') ? await res.text() : '';
        const title = markup.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || '';
        const isAdmin = /<meta\s+name="xshop-app"\s+content="admin"\s*\/?\s*>/i.test(markup) || /\badmin\b/i.test(title);
        const isXshop = /\bx[.·\s-]?shop\b/i.test(title);
        return isXshop && isAdmin === expectedAdmin
          ? { status: 'connected', latency, note: `Entry page verified (${latency} ms)` }
          : { status: 'unverified', latency, note: `${label} entry page could not be verified` };
      } catch (err) {
        if (err?.name === 'AbortError') return null;
        return { status: 'offline', latency: null, note: `${label} could not be reached` };
      }
    };

    const probeStorefront = async () => {
      if (!feTarget.sameOrigin) {
        return {
          status: 'unverified',
          latency: null,
          note: feTarget.url ? 'Separate site domain cannot be checked directly from this page' : 'Not available from the local admin development server',
        };
      }
      return probeSameOrigin(feTarget.url, 'Storefront', false);
    };

    const probeAdmin = async () => {
      const adminPath = `${window.location.origin}${import.meta.env.BASE_URL}`;
      return probeSameOrigin(adminPath, 'Admin Console', true);
    };

    const probeBackendAndDb = async () => {
      const t0 = performance.now();
      try {
        const res = await axios.get(`${backendUrl}/api/admin/health`, {
          headers: { token },
          timeout: 5000,
          signal: controller.signal,
        });
        const latency = Math.max(1, Math.round(performance.now() - t0));

        if (isAuthFailureResponse(res.data)) {
          onSessionExpired?.();
          return null;
        }

        if (res.data?.success) {
          const dbOnline = Boolean(res.data.database?.online);
          const dbPing = res.data.database?.pingMs ?? null;
          return {
            backend: {
              status: 'connected',
              latency,
              note: `Response verified (${latency} ms)`,
            },
            database: {
              status: dbOnline ? 'connected' : 'offline',
              latency: dbPing,
              note: dbOnline
                ? dbPing != null
                  ? `Database connected (${dbPing} ms)`
                  : 'Database connected'
                : 'Database connection is currently unavailable',
            },
          };
        }
        return {
          backend: { status: 'offline', latency, note: 'Health check returned an unavailable status' },
          database: { status: 'unverified', latency: null, note: 'Unable to verify database status' },
        };
      } catch (err) {
        if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return null;
        if (err?.response?.status === 401 || err?.response?.status === 403) {
          onSessionExpired?.();
          return null;
        }
        if (import.meta.env.DEV) {
          console.warn('[X·SHOP Health] Check error:', err?.response?.status || err?.message);
        }
        return {
          backend: { status: 'offline', latency: null, note: 'Store operations service is unreachable' },
          database: { status: 'unverified', latency: null, note: 'Unable to verify while store service is offline' },
        };
      }
    };

    try {
      const [feRes, adRes, beRes] = await Promise.all([
        probeStorefront(),
        probeAdmin(),
        probeBackendAndDb(),
      ]);

      if (controller.signal.aborted || !feRes || !adRes || !beRes) return;

      setHealth({
        storefront: feRes,
        admin: adRes,
        backend: beRes.backend,
        database: beRes.database,
        cloudinary: { status: 'unverified', note: 'Automatic monitoring unavailable here' },
        payments: { status: 'unverified', note: 'Automatic monitoring unavailable here' },
        lastChecked: new Date(),
      });
    } finally {
      if (!controller.signal.aborted) {
        setCheckingHealth(false);
      }
    }
  }, [token, onSessionExpired]);

  useEffect(() => {
    runHealthChecks();
    return () => {
      healthAbortRef.current?.abort();
    };
  }, [runHealthChecks]);

  const rangedOrders = useMemo(
    () => filterOrdersByRange(orders, dateRange),
    [orders, dateRange]
  );
  const previousOrders = useMemo(
    () => getPreviousPeriodOrders(orders, dateRange),
    [orders, dateRange]
  );

  const currentKpis = useMemo(
    () => computeKpis(rangedOrders, products),
    [rangedOrders, products]
  );
  const previousKpis = useMemo(
    () => computeKpis(previousOrders, products),
    [previousOrders, products]
  );

  const salesDeltaPct =
    dateRange === 'ALL'
      ? null
      : computePeriodDeltaPct(currentKpis.grossSales, previousKpis.grossSales);
  const ordersDeltaPct =
    dateRange === 'ALL'
      ? null
      : computePeriodDeltaPct(currentKpis.totalOrders, previousKpis.totalOrders);

  // Current calendar month booked revenue (strictly scoped to current month)
  const now = new Date();
  const currentMonthName = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const currentMonthSales = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'Cancelled' && Number(o.date) >= currentMonthStart)
        .reduce((sum, o) => sum + Number(o.amount || 0), 0),
    [orders, currentMonthStart]
  );
  const targetPct =
    monthlyTarget > 0 ? Math.min(100, Math.round((currentMonthSales / monthlyTarget) * 100)) : 0;

  const chartData = useMemo(() => {
    const nonCancelled = rangedOrders.filter((o) => o.status !== 'Cancelled');
    return buildRevenueSeries(nonCancelled, dateRange);
  }, [rangedOrders, dateRange]);

  const chartW = 640;
  const chartH = 190;
  const usableH = chartH - 32;
  const stepX = chartW / Math.max(1, chartData.values.length - 1);
  const pts = chartData.values.map((v, i) => ({
    x: i * stepX,
    y: 16 + usableH - (v / chartData.maxVal) * usableH,
  }));
  let linePath = pts.length ? `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}` : '';
  for (let i = 0; i < pts.length - 1; i++) {
    const cx = (pts[i].x + pts[i + 1].x) / 2;
    linePath += ` C ${cx.toFixed(1)} ${pts[i].y.toFixed(1)}, ${cx.toFixed(1)} ${pts[i + 1].y.toFixed(1)}, ${pts[i + 1].x.toFixed(1)} ${pts[i + 1].y.toFixed(1)}`;
  }
  const areaPath = linePath ? `${linePath} L ${chartW} ${chartH} L 0 ${chartH} Z` : '';

  const categoryMix = useMemo(() => {
    const map = {};
    rangedOrders
      .filter((o) => o.status !== 'Cancelled')
      .forEach((o) => {
        (o.items || []).forEach((it) => {
          const cat = it.category || 'Other';
          map[cat] = (map[cat] || 0) + Number(it.price || 0) * Number(it.quantity || 1);
        });
      });
    const total = Object.values(map).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([name, amount]) => ({ name, amount, pct: Math.round((amount / total) * 100) }));
  }, [rangedOrders]);

  const topProducts = useMemo(() => {
    const map = {};
    rangedOrders
      .filter((o) => o.status !== 'Cancelled')
      .forEach((o) => {
        (o.items || []).forEach((it) => {
          const key = it._id || it.name;
          if (!map[key]) {
            map[key] = { id: key, name: it.name, units: 0, revenue: 0 };
          }
          const qty = Number(it.quantity || 1);
          map[key].units += qty;
          map[key].revenue += Number(it.price || 0) * qty;
        });
      });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  }, [rangedOrders]);

  const recentOrders = useMemo(() => orders.slice(0, 6), [orders]);
  const soldOutAlerts = useMemo(
    () => products.filter((p) => Boolean(p.soldOut)).slice(0, 5),
    [products]
  );

  // All-time operational backlog alerts
  const allTimeKpis = useMemo(() => computeKpis(orders, products), [orders, products]);

  const quickRestock = async (productId) => {
    if (!allowAddProduct) return;
    try {
      const res = await axios.post(
        `${backendUrl}/api/product/update`,
        { id: productId, soldOut: false },
        { headers: { token }, timeout: 10000 }
      );
      if (res.data.success) {
        toast.success('Product availability updated');
        onRefreshData?.();
      } else {
        toast.error('Unable to update product availability right now.');
      }
    } catch (error) {
      toast.error(
        getSafeAdminErrorMessage(error, 'Unable to update product availability right now.')
      );
    }
  };

  const saveTarget = (e) => {
    e.preventDefault();
    const parsed = Number(targetDraft);
    if (parsed > 0) {
      setMonthlyTarget(parsed);
      localStorage.setItem('xshop_monthly_goal', String(parsed));
      toast.success('Local monthly target updated');
    }
    setEditingTarget(false);
  };

  const activeRangeLabel = RANGE_OPTIONS.find((r) => r.key === dateRange)?.label || 'All time';

  return (
    <div className="space-y-6">
      {/* Page Header & Range Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="admin-page-title">
            Store Performance
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Store records for <span className="font-medium">{activeRangeLabel}</span>
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 admin-card self-start sm:self-auto">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setDateRange(opt.key)}
              className={`px-3 py-1.5 rounded-[6px] text-xs font-medium cursor-pointer transition-colors ${
                dateRange === opt.key
                  ? 'bg-[var(--navy)] text-white'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {opt.key}
            </button>
          ))}
        </div>
      </div>

      {ordersError && <div role="alert" className="admin-card p-4 flex flex-wrap items-center gap-3">
        <p className="text-sm">Order data could not be refreshed. Any figures below may be incomplete or stale.</p>
        <button type="button" onClick={onRefreshData} className="admin-btn-secondary min-h-9 px-3 text-xs">Retry data</button>
      </div>}
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="admin-card p-5 space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Gross Active Sales
          </p>
          <p className="text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
            {dataLoading ? '—' : formatCurrency(currentKpis.grossSales)}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
            {salesDeltaPct !== null ? (
              <span className={salesDeltaPct >= 0 ? 'text-[var(--text-success)] font-medium' : 'text-[var(--text-error)] font-medium'}>
                {salesDeltaPct >= 0 ? `+${salesDeltaPct}%` : `${salesDeltaPct}%`} vs prior period
              </span>
            ) : currentKpis.nonCancelledCount === 0 ? (
              'Excludes cancelled · ₹0 shipping'
            ) : (
              `Excludes cancelled · incl. ${formatCurrency(currentKpis.shippingRevenue)} shipping`
            )}
          </p>
        </div>

        <div className="admin-card p-5 space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Confirmed Paid Sales
          </p>
          <p className="text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
            {dataLoading ? '—' : formatCurrency(currentKpis.confirmedPaidSales)}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
            Pending COD collection: {formatCurrency(currentKpis.pendingCodSales)}
          </p>
        </div>

        <div className="admin-card p-5 space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">
            Orders & Average Order Value
          </p>
          <div className="flex items-baseline gap-2.5">
            <p className="text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
              {dataLoading ? '—' : currentKpis.totalOrders}
            </p>
            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              AOV {formatCurrency(currentKpis.aov)}
            </span>
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            {ordersDeltaPct !== null ? (
              <span className={ordersDeltaPct >= 0 ? 'text-[var(--text-success)] font-medium' : 'text-[var(--text-error)] font-medium'}>
                {ordersDeltaPct >= 0 ? `+${ordersDeltaPct}%` : `${ordersDeltaPct}%`} vs prior period
              </span>
            ) : (
              `${currentKpis.deliveredCount} delivered · ${currentKpis.cancelledCount} cancelled`
            )}
          </p>
        </div>

        <div className="admin-card p-5 space-y-2">
          <p className="text-xs font-medium text-[var(--text-secondary)]">Catalog Status</p>
          <p className="text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
            {dataLoading ? '—' : currentKpis.totalProducts}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
            {currentKpis.totalProducts - currentKpis.soldOutCount} available ·{' '}
            <span className={currentKpis.soldOutCount > 0 ? 'text-[var(--text-warning)] font-medium' : ''}>
              {currentKpis.soldOutCount} sold out
            </span>
          </p>
        </div>
      </div>

      {/* Action Required + Quick Actions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 admin-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Action Required</h3>
            <span className="text-[11px] text-[var(--text-secondary)]">Live operational queue</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => navigate('/orders?status=Order%20Placed')}
              className="p-3.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--accent)] dark:hover:border-[var(--text-accent)] text-left space-y-1 cursor-pointer transition-colors"
            >
              <p className="text-[11px] text-[var(--text-secondary)]">Pending Confirmation</p>
              <p className="text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                {allTimeKpis.pendingConfirmationCount}
              </p>
              <p className="text-[11px] text-[var(--text-accent)] font-medium">Review orders →</p>
            </button>

            <button
              type="button"
              onClick={() => navigate('/orders?tab=active')}
              className="p-3.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--accent)] dark:hover:border-[var(--text-accent)] text-left space-y-1 cursor-pointer transition-colors"
            >
              <p className="text-[11px] text-[var(--text-secondary)]">Unfulfilled Orders</p>
              <p className="text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                {allTimeKpis.unfulfilledCount}
              </p>
              <p className="text-[11px] text-[var(--text-accent)] font-medium">Manage fulfillment →</p>
            </button>

            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="p-3.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--accent)] dark:hover:border-[var(--text-accent)] text-left space-y-1 cursor-pointer transition-colors"
            >
              <p className="text-[11px] text-[var(--text-secondary)]">Unpaid Online Orders</p>
              <p className="text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                {allTimeKpis.unpaidOnlineOrders.length}
              </p>
              <p className="text-[11px] text-[var(--text-accent)] font-medium">Inspect status →</p>
            </button>

            <button
              type="button"
              onClick={() => navigate('/list?tab=soldout')}
              className="p-3.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--accent)] dark:hover:border-[var(--text-accent)] text-left space-y-1 cursor-pointer transition-colors"
            >
              <p className="text-[11px] text-[var(--text-secondary)]">Sold-Out Items</p>
              <p className="text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                {allTimeKpis.soldOutCount}
              </p>
              <p className="text-[11px] text-[var(--text-accent)] font-medium">Manage catalog →</p>
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="xl:col-span-4 admin-card p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="min-h-[40px] px-3 admin-btn-primary font-medium cursor-pointer"
            >
              Manage Orders
            </button>
            <button
              type="button"
              onClick={() => navigate('/list')}
              className="min-h-[40px] px-3 admin-btn-secondary font-medium cursor-pointer"
            >
              Product Catalog
            </button>
            <button
              type="button"
              onClick={() => navigate('/discounts')}
              className="min-h-[40px] px-3 admin-btn-secondary font-medium cursor-pointer"
            >
              Discount Codes
            </button>
            <button
              type="button"
              onClick={() => navigate('/analytics')}
              className="min-h-[40px] px-3 admin-btn-secondary font-medium cursor-pointer"
            >
              Sales Reports
            </button>
          </div>
        </div>
      </div>

      {/* Main Chart + System Health & Local Target */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Revenue Trend */}
        <div className="xl:col-span-8 admin-card p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Gross Sales Trend
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Non-cancelled orders · {dateRange === 'ALL' ? 'last six months' : activeRangeLabel.toLowerCase()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/analytics')}
              className="text-xs font-medium text-[var(--text-accent)] hover:underline cursor-pointer"
            >
              Full Analytics →
            </button>
          </div>

          <div className="relative pt-3">
            {hoveredIdx !== null && pts[hoveredIdx] && (
              <div
                style={{ left: `${Math.min(84, Math.max(12, (hoveredIdx / Math.max(1, pts.length - 1)) * 100))}%` }}
                className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 admin-card px-3 py-1.5 text-xs shadow-md"
              >
                <p className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatCurrency(chartData.values[hoveredIdx])}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {chartData.labels[hoveredIdx]} · {chartData.counts[hoveredIdx]} order
                  {chartData.counts[hoveredIdx] === 1 ? '' : 's'}
                </p>
              </div>
            )}

            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-[190px] overflow-visible"
              preserveAspectRatio="none"
              onMouseLeave={() => setHoveredIdx(null)}
              role="img"
              aria-label="Gross sales trend chart"
            >
              <defs>
                <linearGradient id="adminSalesFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--navy)" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="var(--navy)" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {[0.25, 0.5, 0.75].map((ratio, idx) => (
                <line
                  key={idx}
                  x1="0"
                  y1={chartH * ratio}
                  x2={chartW}
                  y2={chartH * ratio}
                  stroke="var(--border)"
                  strokeDasharray="4 4"
                />
              ))}

              {areaPath && <path d={areaPath} fill="url(#adminSalesFill)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="var(--navy)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              )}

              {pts.map((pt, idx) => (
                <g key={idx}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredIdx === idx ? '5' : '3.5'}
                    fill="#FFFFFF"
                    stroke="var(--accent)"
                    strokeWidth="2"
                  />
                  <rect
                    x={pt.x - 36}
                    y="0"
                    width="72"
                    height={chartH}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                  />
                </g>
              ))}
            </svg>

            <div className="flex items-center justify-between gap-2 pt-2 text-[11px] text-[var(--text-secondary)]">
              {chartData.labels.map((lbl, idx) => (
                <span key={idx} className="truncate text-center flex-1">
                  {lbl}
                </span>
              ))}
            </div>
          </div>

          {/* Category Mix + Top Performers summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-[var(--border)]">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[var(--text-primary)]">Sales by Category</p>
              {categoryMix.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">No active sales in range.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {categoryMix.map((c) => (
                    <div key={c.name} className="flex items-center justify-between">
                      <span className="text-[var(--text-secondary)]">{c.name}</span>
                      <span className="font-medium text-[var(--text-primary)] tabular-nums">
                        {formatCurrency(c.amount)} ({c.pct}%)
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[var(--text-primary)]">Top Products</p>
              {topProducts.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">No item sales in range.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {topProducts.slice(0, 3).map((p) => (
                    <div key={p.id} className="flex items-center justify-between gap-3">
                      <span className="truncate text-[var(--text-secondary)]">{p.name}</span>
                      <span className="font-medium text-[var(--text-primary)] tabular-nums shrink-0">
                        {p.units} sold · {formatCurrency(p.revenue)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Verified System Health & Local Monthly Target */}
        <div className="xl:col-span-4 space-y-5 flex flex-col">
          {/* Verified System Health */}
          <div className="admin-card p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">System Health</h3>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {health.lastChecked
                    ? `Last checked ${health.lastChecked.toLocaleTimeString('en-IN')}`
                    : 'Running live verification'}
                </p>
              </div>
              <button
                type="button"
                onClick={runHealthChecks}
                disabled={checkingHealth}
                className="px-3 py-1.5 admin-btn-secondary text-[11px] font-medium cursor-pointer disabled:opacity-50"
              >
                {checkingHealth ? 'Checking...' : 'Re-check'}
              </button>
            </div>

            <div className="divide-y divide-[var(--border)] text-xs">
              <div className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-[var(--text-primary)]">Store Operations</p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {health.backend.note}
                  </p>
                </div>
                <StatusPill status={health.backend.status} />
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-[var(--text-primary)]">Store Database</p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {health.database.note}
                  </p>
                </div>
                <StatusPill status={health.database.status} />
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-[var(--text-primary)]">Customer Storefront</p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {health.storefront.note}
                  </p>
                </div>
                <StatusPill status={health.storefront.status} />
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-[var(--text-primary)]">Admin Console</p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {health.admin.note}
                  </p>
                </div>
                <StatusPill status={health.admin.status} />
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-[var(--text-primary)]">Media Storage</p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {health.cloudinary.note}
                  </p>
                </div>
                <StatusPill status={health.cloudinary.status} />
              </div>

              <div className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-[var(--text-primary)]">Payment Gateways</p>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    {health.payments.note}
                  </p>
                </div>
                <StatusPill status={health.payments.status} />
              </div>
            </div>
          </div>

          {/* Local Configurable Target */}
          <div className="admin-card p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {currentMonthName} Target
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Configurable local target (browser-stored)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTargetDraft(String(monthlyTarget));
                  setEditingTarget((v) => !v);
                }}
                className="px-2.5 py-1 admin-btn-secondary text-[11px] font-medium cursor-pointer"
              >
                {editingTarget ? 'Cancel' : 'Edit'}
              </button>
            </div>

            {editingTarget && (
              <form onSubmit={saveTarget} className="flex gap-2">
                <input
                  type="number"
                  min={100}
                  value={targetDraft}
                  onChange={(e) => setTargetDraft(e.target.value)}
                  aria-label="Monthly sales target"
                  className="flex-1 min-h-[36px] px-2.5 admin-input text-xs tabular-nums"
                />
                <button type="submit" className="px-3 admin-btn-primary text-xs font-medium cursor-pointer">
                  Save
                </button>
              </form>
            )}

            <div className="space-y-2 text-xs">
              <div className="flex justify-between tabular-nums">
                <span className="text-[var(--text-secondary)]">Current Month Sales</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {formatCurrency(currentMonthSales)} / {formatCurrency(monthlyTarget)}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden">
                <div
                  style={{ width: `${targetPct}%` }}
                  className="h-full bg-[var(--navy)] transition-all"
                />
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                {targetPct}% of local target achieved this month
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Orders Table & Catalog Availability Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 admin-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Recent Orders</h3>
              <p className="text-xs text-[var(--text-secondary)]">Latest customer transactions</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="text-xs font-medium text-[var(--text-accent)] hover:underline cursor-pointer"
            >
              View all →
            </button>
          </div>

          {recentOrders.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--text-secondary)]">
              No orders recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--surface-subtle)] border-b border-[var(--border)] text-[11px] text-[var(--text-secondary)] uppercase tracking-wider">
                    <th className="py-3 px-4 font-semibold">Order</th>
                    <th className="py-3 px-4 font-semibold">Customer</th>
                    <th className="py-3 px-4 font-semibold">Items</th>
                    <th className="py-3 px-4 font-semibold">Payment</th>
                    <th className="py-3 px-4 font-semibold">Amount</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {recentOrders.map((order) => (
                    <tr
                      key={order._id}
                      onClick={() => navigate(`/orders?q=${encodeURIComponent(order._id.slice(-6))}`)}
                      className="hover:bg-[var(--surface-subtle)] cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-[var(--text-primary)] whitespace-nowrap">
                        XS-{order._id.slice(-6).toUpperCase()}
                      </td>
                      <td className="py-3 px-4 text-[var(--text-primary)] whitespace-nowrap">
                        {order.address?.firstName} {order.address?.lastName}
                      </td>
                      <td className="py-3 px-4 text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                        {order.items.length} item{order.items.length === 1 ? '' : 's'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={order.payment ? 'text-[var(--text-success)] font-medium' : 'text-[var(--text-warning)] font-medium'}>
                          {order.paymentMethod} · {order.payment ? 'Paid' : 'Pending'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                        {formatCurrency(order.amount)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[var(--text-primary)]">
                        {order.status}
                      </td>
                      <td className="py-3 px-4 text-right text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                        {new Date(order.date).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Catalog Availability Alerts */}
        <div className="xl:col-span-4 admin-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Availability Alerts
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Sold-out items requiring restock
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/list')}
              className="text-xs font-medium text-[var(--text-accent)] hover:underline cursor-pointer"
            >
              Catalog →
            </button>
          </div>

          {dataLoading ? (
            <p className="py-8 text-center text-xs text-[var(--text-secondary)]">
              Checking catalog availability...
            </p>
          ) : productsError ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-xs text-[var(--text-secondary)]">
                Unable to verify catalog availability right now.
              </p>
              <button
                type="button"
                onClick={() => onRefreshData?.()}
                className="px-3.5 py-1.5 admin-btn-secondary text-[11px] font-medium cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : products.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-xs text-[var(--text-secondary)]">
                No products in your catalog yet.
              </p>
              {allowAddProduct && (
                <button
                  type="button"
                  onClick={() => navigate('/add')}
                  className="px-4 py-1.5 admin-btn-primary text-[11px] font-medium cursor-pointer"
                >
                  Add First Product
                </button>
              )}
            </div>
          ) : soldOutAlerts.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--text-secondary)] leading-relaxed">
              None of your {products.length} catalog products are marked sold out (per-unit inventory quantities are not tracked).
            </p>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {soldOutAlerts.map((item) => {
                const img = Array.isArray(item.image) ? item.image[0] : item.image;
                return (
                  <div key={item._id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {img && (
                        <img
                          src={img}
                          alt=""
                          className="w-9 h-11 rounded object-cover border border-[var(--border)] shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-[var(--text-error)]">
                          Sold Out · {formatCurrency(item.price)}
                        </p>
                      </div>
                    </div>
                    {allowAddProduct && (
                      <button
                        type="button"
                        onClick={() => quickRestock(item._id)}
                        className="px-3 py-1.5 admin-btn-primary text-[11px] font-medium shrink-0 cursor-pointer"
                      >
                        Restock
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
