import { encodeCsv } from '../utils/operations.mjs';
import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { formatCurrency } from '../utils/config';
import {
  RANGE_OPTIONS,
  buildRevenueSeries,
  computeKpis,
  computePeriodDeltaPct,
  filterOrdersByRange,
  getPreviousPeriodOrders,
} from '../utils/metrics';

const Analytics = ({ orders = [], products = [], dateRange, setDateRange, dataLoading, ordersError }) => {
  const [metric, setMetric] = useState('revenue');
  const [hoveredIdx, setHoveredIdx] = useState(null);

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

  const activeNonCancelled = useMemo(
    () => rangedOrders.filter((o) => o.status !== 'Cancelled'),
    [rangedOrders]
  );

  const totalUnits = useMemo(
    () =>
      activeNonCancelled.reduce(
        (sum, o) => sum + (o.items || []).reduce((q, it) => q + Number(it.quantity || 1), 0),
        0
      ),
    [activeNonCancelled]
  );

  const chartSeries = useMemo(() => {
    const base = buildRevenueSeries(activeNonCancelled, dateRange);
    if (metric === 'orders') {
      return { ...base, vals: base.counts, max: Math.max(...base.counts, 4) };
    }
    if (metric === 'aov') {
      const aovs = base.values.map((v, i) => (base.counts[i] ? Math.round(v / base.counts[i]) : 0));
      return { ...base, vals: aovs, max: Math.max(...aovs, 100) };
    }
    return { ...base, vals: base.values, max: base.maxVal };
  }, [activeNonCancelled, dateRange, metric]);

  const w = 680;
  const h = 200;
  const stepX = w / Math.max(1, chartSeries.vals.length - 1);
  const pts = chartSeries.vals.map((v, i) => ({
    x: i * stepX,
    y: 18 + (h - 36) - (v / chartSeries.max) * (h - 36),
  }));
  let linePath = pts.length ? `M ${pts[0].x} ${pts[0].y}` : '';
  for (let i = 0; i < pts.length - 1; i++) {
    const cx = (pts[i].x + pts[i + 1].x) / 2;
    linePath += ` C ${cx} ${pts[i].y}, ${cx} ${pts[i + 1].y}, ${pts[i + 1].x} ${pts[i + 1].y}`;
  }
  const areaPath = linePath ? `${linePath} L ${w} ${h} L 0 ${h} Z` : '';

  const categoryPerformance = useMemo(() => {
    const map = {};
    activeNonCancelled.forEach((o) => {
      (o.items || []).forEach((it) => {
        const cat = it.category || 'Uncategorized';
        if (!map[cat]) map[cat] = { category: cat, units: 0, revenue: 0 };
        const qty = Number(it.quantity || 1);
        map[cat].units += qty;
        map[cat].revenue += Number(it.price || 0) * qty;
      });
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [activeNonCancelled]);

  const productPerformance = useMemo(() => {
    const map = {};
    activeNonCancelled.forEach((o) => {
      (o.items || []).forEach((it) => {
        const key = it._id || it.name;
        if (!map[key]) {
          map[key] = {
            name: it.name,
            category: it.category || '—',
            units: 0,
            revenue: 0,
          };
        }
        const qty = Number(it.quantity || 1);
        map[key].units += qty;
        map[key].revenue += Number(it.price || 0) * qty;
      });
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue).slice(0, 10);
  }, [activeNonCancelled]);

  const statusBreakdown = useMemo(() => {
    const map = {};
    rangedOrders.forEach((o) => {
      const st = o.status || 'Unknown';
      map[st] = (map[st] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [rangedOrders]);

  const exportSalesReport = () => {
    const header = [
      'Period',
      'Orders',
      'Non-Cancelled Orders',
      'Units Sold',
      'Merchandise Sales Excl. Shipping (INR)',
      'Shipping Collected (INR)',
      'Gross Active Sales (INR)',
      'AOV (INR)',
    ];
    const row = [
      RANGE_OPTIONS.find((r) => r.key === dateRange)?.label || dateRange,
      currentKpis.totalOrders,
      currentKpis.nonCancelledCount,
      totalUnits,
      currentKpis.netMerchandiseSales,
      currentKpis.shippingRevenue,
      currentKpis.grossSales,
      currentKpis.aov,
    ];
    const prodHeader = ['', '', '', '', '', '', '', ''];
    const prodTitle = ['Product', 'Category', 'Units Sold', 'Item Revenue (INR)', '', '', '', ''];
    const prodRows = productPerformance.map((p) => [p.name, p.category, p.units, p.revenue, '', '', '', '']);

    const csv = encodeCsv([header, row, prodHeader, prodTitle, ...prodRows]);

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xshop-sales-report-${dateRange.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Sales report exported');
  };

  const salesDelta =
    dateRange === 'ALL'
      ? null
      : computePeriodDeltaPct(currentKpis.grossSales, previousKpis.grossSales);
  const ordersDelta =
    dateRange === 'ALL'
      ? null
      : computePeriodDeltaPct(currentKpis.totalOrders, previousKpis.totalOrders);

  if (dataLoading || ordersError) {
    return <div role={ordersError ? 'alert' : 'status'} className="admin-card p-5">
      {ordersError ? 'Analytics are unavailable because orders could not be loaded.' : 'Loading analytics…'}
    </div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="admin-page-title">Analytics & Reports</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Verified sales, category performance, and order trends
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 admin-card">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setDateRange(opt.key)}
                className={`px-3 py-1.5 rounded-[6px] text-xs font-medium cursor-pointer ${
                  dateRange === opt.key
                    ? 'bg-[var(--navy)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.key}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={exportSalesReport}
            className="min-h-[38px] px-4 admin-btn-secondary text-xs font-medium cursor-pointer"
          >
            Export Report CSV
          </button>
        </div>
      </div>

      {/* KPI Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            key: 'revenue',
            label: 'Gross Active Sales',
            value: formatCurrency(currentKpis.grossSales),
            sub:
              salesDelta !== null
                ? `${salesDelta >= 0 ? '+' : ''}${salesDelta}% vs prior period`
                : currentKpis.nonCancelledCount === 0
                ? 'Excludes cancelled · ₹0 shipping'
                : `Excludes cancelled · incl. ${formatCurrency(currentKpis.shippingRevenue)} shipping`,
          },
          {
            key: 'orders',
            label: 'Total Orders',
            value: currentKpis.totalOrders,
            sub: ordersDelta !== null ? `${ordersDelta >= 0 ? '+' : ''}${ordersDelta}% vs prior period` : `${currentKpis.nonCancelledCount} active`,
          },
          {
            key: 'aov',
            label: 'Average Order Value',
            value: formatCurrency(currentKpis.aov),
            sub: 'Gross sales / active orders',
          },
          {
            key: 'revenue',
            label: 'Units Sold',
            value: totalUnits,
            sub: 'Across non-cancelled orders',
            static: true,
          },
        ].map((card, i) => {
          const isSelected = !card.static && metric === card.key;
          return (
            <button
              key={i}
              type="button"
              onClick={() => !card.static && setMetric(card.key)}
              className={`admin-card p-5 text-left space-y-1.5 ${
                card.static ? 'cursor-default' : 'cursor-pointer'
              } ${isSelected ? 'ring-2 ring-[var(--accent)]' : ''}`}
            >
              <p className="text-xs font-medium text-[var(--text-secondary)]">{card.label}</p>
              <p className="text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
                {card.value}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">{card.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Trend Chart */}
      <div className="admin-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {metric === 'revenue'
                ? 'Gross Sales Trend'
                : metric === 'orders'
                ? 'Order Volume Trend'
                : 'Average Order Value Trend'}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {dateRange === 'ALL' && 'Chart shows the last six months. '}Select a KPI to switch the chart metric.
            </p>
          </div>
        </div>

        <div className="relative pt-3">
          {hoveredIdx !== null && pts[hoveredIdx] && (
            <div
              style={{ left: `${Math.min(84, Math.max(12, (hoveredIdx / Math.max(1, pts.length - 1)) * 100))}%` }}
              className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 admin-card px-3 py-1.5 text-xs shadow-md"
            >
              <p className="font-semibold text-[var(--text-primary)] tabular-nums">
                {metric === 'orders'
                  ? `${chartSeries.vals[hoveredIdx]} orders`
                  : formatCurrency(chartSeries.vals[hoveredIdx])}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                {chartSeries.labels[hoveredIdx]}
              </p>
            </div>
          )}

          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="w-full h-[200px] overflow-visible"
            preserveAspectRatio="none"
            onMouseLeave={() => setHoveredIdx(null)}
            role="img"
            aria-label={`Order trend by ${metric}`}
          >
            <defs>
              <linearGradient id="analyticsNavyFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--navy)" stopOpacity="0.16" />
                <stop offset="100%" stopColor="var(--navy)" stopOpacity="0.01" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75].map((r, idx) => (
              <line
                key={idx}
                x1="0"
                y1={h * r}
                x2={w}
                y2={h * r}
                stroke="var(--border)"
                strokeDasharray="4 4"
              />
            ))}
            {areaPath && <path d={areaPath} fill="url(#analyticsNavyFill)" />}
            {linePath && <path d={linePath} fill="none" stroke="var(--navy)" strokeWidth="2.5" />}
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
                  height={h}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                />
              </g>
            ))}
          </svg>

          <div className="flex items-center justify-between gap-2 pt-2 text-[11px] text-[var(--text-secondary)]">
            {chartSeries.labels.map((lbl, idx) => (
              <span key={idx} className="truncate text-center flex-1">
                {lbl}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Category Performance + Orders by Status + Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 admin-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border)]">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Sales by Category
            </h3>
          </div>
          {categoryPerformance.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--text-secondary)]">
              No category sales in selected range.
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--border)] text-[11px] text-[var(--text-secondary)] uppercase">
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold text-right">Units</th>
                  <th className="py-3 px-4 font-semibold text-right">Item Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] tabular-nums">
                {categoryPerformance.map((c) => (
                  <tr key={c.category}>
                    <td className="py-3 px-4 font-medium text-[var(--text-primary)]">
                      {c.category}
                    </td>
                    <td className="py-3 px-4 text-right text-[var(--text-secondary)]">{c.units}</td>
                    <td className="py-3 px-4 text-right font-semibold text-[var(--text-primary)]">
                      {formatCurrency(c.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="lg:col-span-6 admin-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--border)]">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Orders by Status</h3>
          </div>
          {statusBreakdown.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--text-secondary)]">
              No orders in selected range.
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--border)] text-[11px] text-[var(--text-secondary)] uppercase">
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Orders</th>
                  <th className="py-3 px-4 font-semibold text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] tabular-nums">
                {statusBreakdown.map(([st, count]) => (
                  <tr key={st}>
                    <td className="py-3 px-4 font-medium text-[var(--text-primary)]">{st}</td>
                    <td className="py-3 px-4 text-right text-[var(--text-primary)]">{count}</td>
                    <td className="py-3 px-4 text-right text-[var(--text-secondary)]">
                      {rangedOrders.length ? Math.round((count / rangedOrders.length) * 100) : 0}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Top Performing Products */}
      <div className="admin-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)]">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Top Performing Products (by Item Revenue)
          </h3>
        </div>
        {productPerformance.length === 0 ? (
          <p className="py-10 text-center text-xs text-[var(--text-secondary)]">
            No product sales recorded in selected range.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--border)] text-[11px] text-[var(--text-secondary)] uppercase">
                  <th className="py-3 px-4 font-semibold">Product</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold text-right">Units Sold</th>
                  <th className="py-3 px-4 font-semibold text-right">Item Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] tabular-nums">
                {productPerformance.map((p) => (
                  <tr key={p.name}>
                    <td className="py-3 px-4 font-medium text-[var(--text-primary)]">{p.name}</td>
                    <td className="py-3 px-4 text-[var(--text-secondary)]">{p.category}</td>
                    <td className="py-3 px-4 text-right">{p.units}</td>
                    <td className="py-3 px-4 text-right font-semibold text-[var(--text-primary)]">
                      {formatCurrency(p.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Analytics;
