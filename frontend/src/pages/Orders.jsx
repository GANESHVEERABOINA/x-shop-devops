import { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import axios from 'axios';
import { toast } from 'react-toastify';
import ConfirmDialog from '../components/ConfirmDialog';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { PRODUCT_IMAGE_FALLBACK, handleProductImageError } from '../assets/assets';
import { getSafeClientMessage } from '../config/siteConfig';

const Orders = () => {
  const { backendUrl, backendReady, token, formatPrice, navigate } = useContext(ShopContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('all');
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [cancelTargetId, setCancelTargetId] = useState(null);

  useDocumentTitle('Order History');

  const loadOrders = useCallback(async () => {
    if (!backendReady) return;
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const response = await axios.post(
        `${backendUrl}/api/order/userorders`,
        {},
        { headers: { token }, timeout: 10000 }
      );
      if (response.data.success) {
        const valid = (response.data.orders || []).filter(
          (o) => Array.isArray(o.items) && o.items.length > 0
        );
        setOrders(valid);
      } else {
        toast.error('Unable to load orders right now.');
      }
    } catch {
      toast.error('Unable to load orders right now.');
    } finally {
      setLoading(false);
    }
  }, [backendReady, backendUrl, token]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const confirmCancelOrder = async () => {
    if (!cancelTargetId) return;
    const idToCancel = cancelTargetId;
    setCancelTargetId(null);
    try {
      const res = await axios.post(
        `${backendUrl}/api/order/cancel`,
        { orderId: idToCancel },
        { headers: { token }, timeout: 10000 }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        loadOrders();
      } else {
        toast.error(res.data.message || 'Unable to cancel this order right now.');
      }
    } catch (error) {
      toast.error(getSafeClientMessage(error, 'Unable to cancel order right now.'));
    }
  };

  const filteredOrders = useMemo(() => {
    const now = Date.now();
    return orders.filter((order) => {
      if (statusFilter === 'active' && ['Delivered', 'Cancelled'].includes(order.status)) {
        return false;
      }
      if (statusFilter === 'delivered' && order.status !== 'Delivered') return false;
      if (statusFilter === 'cancelled' && order.status !== 'Cancelled') return false;

      if (timeFilter === '30d' && now - Number(order.date) > 30 * 86400000) return false;
      if (timeFilter === '90d' && now - Number(order.date) > 90 * 86400000) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const idMatch = (order._id || '').toLowerCase().includes(q);
        const itemMatch = (order.items || []).some((it) =>
          (it.name || '').toLowerCase().includes(q)
        );
        if (!idMatch && !itemMatch) return false;
      }
      return true;
    });
  }, [orders, statusFilter, timeFilter, searchQuery]);

  if (!token) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="border border-[#F59E0B]/40 bg-[#111827] p-8 sm:p-10 space-y-4">
          <h1 className="font-serif text-3xl font-medium text-[#FDE68A]">Sign In Required</h1>
          <p className="text-xs text-[#CBD5E1]">
            Sign in to view your order history and track active dispatches.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login', { state: { from: '/orders' } })}
            className="min-h-[44px] px-7 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#F59E0B]/35 pb-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#FBBF24]">
            Account
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#FDE68A] mt-1">
            Order History
          </h1>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          className="min-h-[42px] px-5 border border-[#F59E0B]/45 hover:border-[#FBBF24] text-xs font-medium uppercase tracking-[0.12em] text-[#FDE68A] cursor-pointer self-start sm:self-auto"
        >
          Refresh Status
        </button>
      </div>

      {/* Filters Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
        <div className="md:col-span-6">
          <label htmlFor="order-search" className="sr-only">
            Search orders
          </label>
          <input
            id="order-search"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order ID or garment name..."
            className="w-full min-h-[44px] px-4 border border-[#F59E0B]/40 bg-[#111827] focus:border-[#FBBF24] outline-none text-xs text-[#F8FAFC] placeholder:text-[#CBD5E1]"
          />
        </div>

        <div className="md:col-span-3">
          <label htmlFor="order-status-filter" className="sr-only">
            Filter by status
          </label>
          <select
            id="order-status-filter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full min-h-[44px] px-3.5 border border-[#F59E0B]/40 bg-[#111827] text-xs text-[#F8FAFC] outline-none focus:border-[#FBBF24] cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="active">In Progress</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <label htmlFor="order-time-filter" className="sr-only">
            Filter by date
          </label>
          <select
            id="order-time-filter"
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="w-full min-h-[44px] px-3.5 border border-[#F59E0B]/40 bg-[#111827] text-xs text-[#F8FAFC] outline-none focus:border-[#FBBF24] cursor-pointer"
          >
            <option value="all">All Time</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="border border-[#F59E0B]/35 bg-[#111827] py-16 text-center text-xs text-[#CBD5E1]">
          Loading your orders...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="border border-[#F59E0B]/35 bg-[#111827] py-16 px-6 text-center space-y-4">
          <h2 className="font-serif text-2xl font-medium text-[#FDE68A]">
            No matching orders found
          </h2>
          <p className="text-xs text-[#CBD5E1]">
            Orders placed from your account will appear here.
          </p>
          <Link
            to="/collection"
            className="inline-flex items-center justify-center min-h-[44px] px-6 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredOrders.map((order) => {
            const canCancel = order.status !== 'Delivered' && order.status !== 'Cancelled';
            const isExpanded = expandedOrderId === order._id;
            const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];

            return (
              <div key={order._id} className="border border-[#F59E0B]/35 bg-[#111827]">
                {/* Order Summary Row */}
                <div className="px-5 py-4 bg-[#0F172A] border-b border-[#F59E0B]/30 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="font-mono font-medium text-[#FDE68A]">
                      XS-{order._id.slice(-6).toUpperCase()}
                    </span>
                    <span className="text-[#CBD5E1] tabular-nums">
                      {new Date(order.date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <span className="text-[#CBD5E1]">
                      {order.paymentMethod === 'Demo' ? 'Demo · No charge' : `${order.paymentMethod} · ${order.payment ? 'Paid' : 'Pending payment'}`}
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <span
                      className={`px-2.5 py-1 border text-[11px] font-medium uppercase tracking-[0.08em] ${
                        order.status === 'Delivered'
                          ? 'border-emerald-500/40 text-emerald-300 bg-emerald-950/50'
                          : order.status === 'Cancelled'
                          ? 'border-rose-500/40 text-rose-300 bg-rose-950/50'
                          : 'border-[#F59E0B]/50 text-[#FDE68A] bg-[#1E1B4B]'
                      }`}
                    >
                      {order.status}
                    </span>
                    <span className="text-sm font-semibold text-[#FDE68A] tabular-nums">
                      {formatPrice(order.amount)}
                    </span>
                  </div>
                </div>

                {/* Items */}
                <div className="p-5 divide-y divide-[#F59E0B]/20">
                  {order.items.map((item, idx) => {
                    const imgSrc = Array.isArray(item.image) ? item.image[0] : item.image;
                    return (
                      <div key={idx} className="py-3 first:pt-0 last:pb-0 flex items-center gap-4">
                        <div className="w-14 aspect-[3/4] bg-[#0F172A] border border-[#F59E0B]/25 shrink-0 overflow-hidden">
                          <img
                            src={imgSrc || PRODUCT_IMAGE_FALLBACK}
                            alt={item.name}
                            onError={handleProductImageError}
                            className="w-full h-full object-cover object-top"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="text-xs sm:text-sm font-medium text-[#F8FAFC] truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-[#CBD5E1] tabular-nums">
                            {formatPrice(item.price)} · Qty {item.quantity} · Size {item.size}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Timeline Toggle + Cancel */}
                <div className="px-5 py-3.5 border-t border-[#F59E0B]/30 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedOrderId(isExpanded ? null : order._id)}
                    aria-expanded={isExpanded}
                    className="min-h-[40px] text-xs font-medium uppercase tracking-[0.12em] text-[#FBBF24] underline underline-offset-4 cursor-pointer"
                  >
                    {isExpanded ? 'Hide Tracking Details' : 'View Tracking & Shipping'}
                  </button>

                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => setCancelTargetId(order._id)}
                      className="min-h-[40px] px-4 border border-rose-500/50 text-xs font-medium uppercase tracking-[0.12em] text-rose-300 hover:bg-rose-700 hover:text-white transition-colors cursor-pointer"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>

                {/* Expanded Tracking History & Address */}
                {isExpanded && (
                  <div className="px-5 py-5 border-t border-[#F59E0B]/30 bg-[#0F172A] grid grid-cols-1 md:grid-cols-12 gap-6 text-xs">
                    <div className="md:col-span-7 space-y-3">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FBBF24]">
                        Status History
                      </p>
                      {history.length === 0 ? (
                        <p className="text-[#CBD5E1]">Current status: {order.status}</p>
                      ) : (
                        <ol className="space-y-3 border-l border-[#F59E0B]/35 pl-4">
                          {history.map((step, i) => (
                            <li key={i} className="space-y-0.5">
                              <p className="font-medium text-[#F8FAFC]">{step.status}</p>
                              {step.note && <p className="text-[#CBD5E1]">{step.note}</p>}
                              {step.date && (
                                <p className="text-[11px] text-[#CBD5E1] tabular-nums">
                                  {new Date(step.date).toLocaleString('en-IN')}
                                </p>
                              )}
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>

                    {order.address && (
                      <div className="md:col-span-5 space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FBBF24]">
                          Delivery Destination
                        </p>
                        <p className="font-medium text-[#F8FAFC]">
                          {order.address.firstName} {order.address.lastName}
                        </p>
                        <p className="text-[#CBD5E1]">{order.address.street}</p>
                        <p className="text-[#CBD5E1]">
                          {order.address.city}, {order.address.state} — {order.address.zipcode}
                        </p>
                        <p className="text-[#CBD5E1]">{order.address.phone}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTargetId)}
        title="Cancel Order?"
        message="Are you sure you want to cancel this order? This action updates the order status immediately and cannot be undone."
        confirmLabel="Cancel Order"
        cancelLabel="Keep Order"
        destructive
        onConfirm={confirmCancelOrder}
        onCancel={() => setCancelTargetId(null)}
      />
    </div>
  );
};

export default Orders;
