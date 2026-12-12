import ControlIcon from '../components/ControlIcon';
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { backendUrl, formatCurrency, getSafeAdminErrorMessage } from '../utils/config';
import { assets } from '../assets/assets';
import { canPerform, encodeCsv, isDemoOrder, paymentStatus } from '../utils/operations.mjs';
import Modal from '../components/Modal';
import ConfirmDialog from '../components/ConfirmDialog';

const STATUS_OPTIONS = [
  'Order Placed',
  'Packing',
  'Shipped',
  'Out for delivery',
  'Delivered',
  'Cancelled',
];

const PAGE_SIZE = 15;

const Orders = ({ token, adminProfile, orders = [], dataLoading, ordersError = false, onRefreshData }) => {
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'all');
  const [filterStatus, setFilterStatus] = useState(searchParams.get('status') || 'All');
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [dateWindow, setDateWindow] = useState('all');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState('latest');
  const [updatingOrder, setUpdatingOrder] = useState(null);
  const canFulfill = canPerform(adminProfile, 'fulfillment');

  const [detailOrder, setDetailOrder] = useState(null);
  const [cancelConfirm, setCancelConfirm] = useState(null);

  useEffect(() => {
    const q = searchParams.get('q');
    const st = searchParams.get('status');
    const tab = searchParams.get('tab');
    if (q !== null) setSearchTerm(q);
    if (st !== null) setFilterStatus(st);
    if (tab !== null) setActiveTab(tab);
  }, [searchParams]);

  const applyStatusUpdate = async (orderId, nextStatus) => {
    if (!canFulfill || updatingOrder) return;
    setUpdatingOrder(orderId);
    try {
      const response = await axios.post(
        `${backendUrl}/api/order/status`,
        { orderId, status: nextStatus },
        { headers: { token }, timeout: 10000 }
      );
      if (response.data.success) {
        toast.success(`Order updated to ${nextStatus}`);
        await onRefreshData?.();
      } else {
        toast.error(response.data.message || 'Unable to update order status');
      }
    } catch (error) {
      if (import.meta.env.DEV) {
        console.warn('[X-SHOP Orders] Status update error:', error?.response?.status || error?.message);
      }
      toast.error(getSafeAdminErrorMessage(error, 'Unable to update order status right now.'));
    } finally {
      setUpdatingOrder(null);
    }
  };

  const handleStatusChange = (order, nextStatus) => {
    if (!canFulfill || isDemoOrder(order) || updatingOrder || nextStatus === order.status) return;
    if (nextStatus === 'Cancelled' && order.status !== 'Cancelled') {
      setCancelConfirm({ orderId: order._id, nextStatus });
      return;
    }
    applyStatusUpdate(order._id, nextStatus);
  };

  const filteredOrders = useMemo(() => {
    const now = Date.now();
    return orders.filter((o) => {
      if (activeTab === 'active' && ['Delivered', 'Cancelled'].includes(o.status)) return false;
      if (activeTab === 'cancelled' && o.status !== 'Cancelled') return false;
      if (filterStatus !== 'All' && o.status !== filterStatus) return false;

      if (paymentFilter !== 'All') {
        const method = (o.paymentMethod || '').toLowerCase();
        if (method !== paymentFilter.toLowerCase()) return false;
      }

      if (dateWindow === '7d' && now - Number(o.date) > 7 * 86400000) return false;
      if (dateWindow === '30d' && now - Number(o.date) > 30 * 86400000) return false;
      if (dateWindow === '90d' && now - Number(o.date) > 90 * 86400000) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const fullName = `${o.address?.firstName || ''} ${o.address?.lastName || ''}`.toLowerCase();
        const itemNames = (o.items || []).map((i) => i.name || '').join(' ').toLowerCase();
        const idStr = `xs-${(o._id || '').slice(-6)} ${(o._id || '')}`.toLowerCase();
        if (!fullName.includes(q) && !itemNames.includes(q) && !idStr.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sort === 'highest') return Number(b.amount) - Number(a.amount);
      if (sort === 'lowest') return Number(a.amount) - Number(b.amount);
      return sort === 'oldest' ? Number(a.date) - Number(b.date) : Number(b.date) - Number(a.date);
    });
  }, [orders, activeTab, filterStatus, paymentFilter, dateWindow, searchTerm, sort]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedOrders = filteredOrders.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const exportCsv = () => {
    const header = ['Order ID', 'Customer', 'Phone', 'City', 'Items', 'Payment Method', 'Payment Status', 'Amount', 'Status', 'Date'];
    const rows = filteredOrders.map((o) => [
      `XS-${o._id.slice(-6).toUpperCase()}`,
      `${o.address?.firstName || ''} ${o.address?.lastName || ''}`.trim(),
      o.address?.phone || '',
      o.address?.city || '',
      o.items.map((i) => `${i.name} x${i.quantity} (${i.size})`).join(' | '),
      o.paymentMethod || 'COD',
      paymentStatus(o),
      o.amount || 0,
      o.status || '',
      new Date(o.date).toLocaleDateString('en-IN'),
    ]);
    const csv = encodeCsv([header, ...rows]);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xshop-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Orders CSV exported');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="admin-page-title">Orders</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {filteredOrders.length} matching order{filteredOrders.length === 1 ? '' : 's'}
          </p>
        </div>

        <button
          type="button"
          onClick={exportCsv}
          disabled={dataLoading || ordersError || filteredOrders.length === 0}
          className="min-h-[38px] px-4 admin-btn-secondary text-xs font-medium cursor-pointer self-start sm:self-auto"
        >
          Export CSV
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-5 border-b border-[var(--border)] text-xs font-medium">
        {[
          { key: 'all', label: 'All Orders', count: orders.length },
          {
            key: 'active',
            label: 'Unfulfilled',
            count: orders.filter((o) => !['Delivered', 'Cancelled'].includes(o.status)).length,
          },
          {
            key: 'cancelled',
            label: 'Cancelled',
            count: orders.filter((o) => o.status === 'Cancelled').length,
          },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setActiveTab(t.key);
              setFilterStatus('All');
              setPage(1);
            }}
            className={`pb-3 border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === t.key
                ? 'border-[var(--navy)] text-[var(--text-primary)] font-semibold'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>{t.label}</span>
            <span className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border)] tabular-nums">
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-4">
          <label htmlFor="admin-orders-search" className="sr-only">Search orders</label>
          <input
            id="admin-orders-search"
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Search order ID, customer name, or product..."
            className="w-full min-h-[40px] px-3.5 admin-input text-xs"
          />
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="admin-orders-status" className="sr-only">Filter by fulfillment status</label>
          <select
            id="admin-orders-status"
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setPage(1);
            }}
            className="w-full min-h-[40px] px-3 admin-input text-xs cursor-pointer"
          >
            <option value="All">All Statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="admin-orders-payment" className="sr-only">Filter by payment method</label>
          <select
            id="admin-orders-payment"
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setPage(1);
            }}
            className="w-full min-h-[40px] px-3 admin-input text-xs cursor-pointer"
          >
            <option value="All">All Methods</option>
            <option value="COD">COD</option>
            <option value="Stripe">Stripe</option>
            <option value="Razorpay">Razorpay</option>
            <option value="UPI">UPI</option>
            <option value="Demo">Demo</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="admin-orders-date" className="sr-only">Filter by date window</label>
          <select
            id="admin-orders-date"
            value={dateWindow}
            onChange={(e) => {
              setDateWindow(e.target.value);
              setPage(1);
            }}
            className="w-full min-h-[40px] px-3 admin-input text-xs cursor-pointer"
          >
            <option value="all">All Dates</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-2">
        <label htmlFor="admin-orders-sort" className="text-xs font-medium text-[var(--text-secondary)]">Sort orders</label>
        <select id="admin-orders-sort" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }} className="admin-input min-h-9 px-3 text-xs">
          <option value="latest">Newest first</option><option value="oldest">Oldest first</option>
          <option value="highest">Highest amount</option><option value="lowest">Lowest amount</option>
        </select>
      </div>

      {/* Orders Table & Mobile Cards */}
      <div className="admin-card overflow-hidden">
        {dataLoading ? (
          <p className="py-12 text-center text-xs text-[var(--text-secondary)]">Loading orders...</p>
        ) : ordersError ? (
          <div className="py-12 px-6 text-center space-y-3">
            <p className="text-xs text-[var(--text-secondary)]">
              Unable to load orders right now. Please try again.
            </p>
            <button
              type="button"
              onClick={() => onRefreshData?.()}
              className="px-4 py-2 admin-btn-secondary text-xs font-medium cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : paginatedOrders.length === 0 ? (
          <p className="py-12 text-center text-xs text-[var(--text-secondary)]">
            No matching orders found.
          </p>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--surface-subtle)] border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                    <th className="py-3 px-4 font-semibold">Order</th>
                    <th className="py-3 px-4 font-semibold">Customer</th>
                    <th className="py-3 px-4 font-semibold">Items</th>
                    <th className="py-3 px-4 font-semibold">Payment</th>
                    <th className="py-3 px-4 font-semibold">Amount</th>
                    <th className="py-3 px-4 font-semibold">Fulfillment Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {paginatedOrders.map((order) => (
                    <tr key={order._id} className="hover:bg-[var(--surface-subtle)]">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-mono font-semibold text-[var(--text-primary)]">
                          XS-{order._id.slice(-6).toUpperCase()}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {new Date(order.date).toLocaleDateString('en-IN')}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-[var(--text-primary)]">
                          {order.address?.firstName} {order.address?.lastName}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {order.address?.city} · {order.address?.phone}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5 max-w-[240px]">
                          <img
                            src={order.items[0]?.image?.[0] || assets.parcel_icon}
                            alt=""
                            className="w-8 h-10 rounded object-cover border border-[var(--border)] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[var(--text-primary)]">
                              {order.items[0]?.name}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                              {order.items.length} line{order.items.length > 1 ? 's' : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-medium text-[var(--text-primary)]">{order.paymentMethod}</p>
                        <p className={order.payment ? 'text-[11px] text-[var(--text-success)]' : 'text-[11px] text-[var(--text-warning)]'}>
                          {paymentStatus(order)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                        {formatCurrency(order.amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Status for order XS-${order._id.slice(-6).toUpperCase()}`}
                          value={order.status}
                          disabled={!canFulfill || isDemoOrder(order) || Boolean(updatingOrder) || ['Delivered', 'Cancelled'].includes(order.status)}
                          onChange={(e) => handleStatusChange(order, e.target.value)}
                          className="min-h-[34px] px-2.5 admin-input text-xs cursor-pointer"
                        >
                          {STATUS_OPTIONS.map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setDetailOrder(order)}
                          className="px-3 py-1.5 admin-btn-secondary text-[11px] font-medium cursor-pointer"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-[var(--border)]">
              {paginatedOrders.map((order) => (
                <div key={order._id} className="p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      XS-{order._id.slice(-6).toUpperCase()}
                    </span>
                    <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                      {formatCurrency(order.amount)}
                    </span>
                  </div>
                  <p className="text-[var(--text-primary)] font-medium">
                    {order.address?.firstName} {order.address?.lastName} · {order.address?.city}
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    {order.items.length} item{order.items.length > 1 ? 's' : ''} · {order.paymentMethod} (
                    {paymentStatus(order)})
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <select
                      aria-label={`Status for order XS-${order._id.slice(-6).toUpperCase()}`}
                      value={order.status}
                          disabled={!canFulfill || isDemoOrder(order) || Boolean(updatingOrder) || ['Delivered', 'Cancelled'].includes(order.status)}
                      onChange={(e) => handleStatusChange(order, e.target.value)}
                      className="flex-1 min-h-[40px] px-3 admin-input text-xs cursor-pointer"
                    >
                      {STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setDetailOrder(order)}
                      className="min-h-[40px] px-3.5 admin-btn-secondary text-xs font-medium cursor-pointer"
                    >
                      Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="min-h-[38px] px-4 admin-btn-secondary disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="text-[var(--text-secondary)] tabular-nums">
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="min-h-[38px] px-4 admin-btn-secondary disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}

      {/* Order Detail Modal */}
      {detailOrder && (
        <Modal label="Order details" onClose={() => setDetailOrder(null)} className="max-w-2xl">
          <div
            className="w-full p-4 sm:p-6 space-y-5"
          >
            <div className="flex items-start justify-between border-b border-[var(--border)] pb-4">
              <div>
                <p className="font-mono text-sm font-semibold text-[var(--text-primary)]">
                  Order XS-{detailOrder._id.slice(-6).toUpperCase()}
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Placed {new Date(detailOrder.date).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                aria-label="Close order details"
                className="min-w-[38px] min-h-[38px] admin-btn-secondary flex items-center justify-center cursor-pointer"
              >
                <ControlIcon />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] space-y-1">
                <p className="font-semibold text-[var(--text-primary)]">Shipping Address</p>
                <p>
                  {detailOrder.address?.firstName} {detailOrder.address?.lastName}
                </p>
                <p className="text-[var(--text-secondary)]">{detailOrder.address?.street}</p>
                <p className="text-[var(--text-secondary)]">
                  {detailOrder.address?.city}, {detailOrder.address?.state} —{' '}
                  {detailOrder.address?.zipcode}
                </p>
                <p className="text-[var(--text-secondary)]">{detailOrder.address?.phone}</p>
              </div>

              <div className="p-3.5 rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] space-y-1">
                <p className="font-semibold text-[var(--text-primary)]">Payment & Total</p>
                <p>Method: {detailOrder.paymentMethod}</p>
                <p>Status: {paymentStatus(detailOrder)}</p>
                {isDemoOrder(detailOrder) && <p className="text-[var(--text-accent)]">Test checkout; no money collected and no fulfillment required.</p>}
                <p className="font-semibold text-sm pt-1 tabular-nums">
                  Total: {formatCurrency(detailOrder.amount)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--text-primary)]">Items</p>
              <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[6px]">
                {detailOrder.items.map((it, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={Array.isArray(it.image) ? it.image[0] : it.image || assets.parcel_icon}
                        alt=""
                        className="w-10 h-12 rounded object-cover border border-[var(--border)] shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--text-primary)] truncate">{it.name}</p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          Size {it.size} · Qty {it.quantity}
                        </p>
                      </div>
                    </div>
                    <span className="font-medium tabular-nums shrink-0">
                      {formatCurrency(Number(it.price || 0) * Number(it.quantity || 1))}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {Array.isArray(detailOrder.statusHistory) && detailOrder.statusHistory.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[var(--text-primary)]">Status History</p>
                <ul className="space-y-2 text-xs border-l-2 border-[var(--border)] pl-3">
                  {detailOrder.statusHistory.map((h, i) => (
                    <li key={i}>
                      <p className="font-medium text-[var(--text-primary)]">{h.status}</p>
                      {h.note && <p className="text-[var(--text-secondary)]">{h.note}</p>}
                      {h.date && (
                        <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                          {new Date(h.date).toLocaleString('en-IN')}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Modal>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelConfirm)}
        title="Mark Order as Cancelled?"
        message="Cancel this order and remove it from active sales totals. This does not automatically issue a refund."
        confirmLabel="Mark Cancelled"
        destructive
        onConfirm={() => {
          applyStatusUpdate(cancelConfirm.orderId, cancelConfirm.nextStatus);
          setCancelConfirm(null);
        }}
        onCancel={() => setCancelConfirm(null)}
      />
    </div>
  );
};

export default Orders;
