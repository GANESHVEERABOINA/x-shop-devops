import ControlIcon from '../components/ControlIcon';
import Modal from '../components/Modal';
import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { backendUrl, currency, formatCurrency, getSafeAdminErrorMessage } from '../utils/config';
import { canPerform } from '../utils/operations.mjs';
import ConfirmDialog from '../components/ConfirmDialog';

const Discounts = ({ token, adminProfile }) => {
  const canEdit = canPerform(adminProfile, 'discounts');
  const [loadFailed, setLoadFailed] = useState(false);
  const [updatingCoupon, setUpdatingCoupon] = useState(false);
  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [newCode, setNewCode] = useState('');
  const [discountType, setDiscountType] = useState('percent');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('0');
  const [newDesc, setNewDesc] = useState('');
  const [newLimit, setNewLimit] = useState('100');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const abortRef = useRef(null);

  const fetchCoupons = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setLoadFailed(false);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await axios.get(`${backendUrl}/api/coupon/list`, {
        headers: { token },
        timeout: 10000,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (res.data.success) {
        setCodes(res.data.coupons || []);
      } else {
        setLoadFailed(true);
      }
    } catch (err) {
      if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return;
      if (import.meta.env.DEV) {
        console.warn('[X-SHOP Discounts] Fetch failed:', err?.response?.status || err?.message);
      }
      setLoadFailed(true);
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [token]);

  useEffect(() => {
    fetchCoupons();
    return () => abortRef.current?.abort();
  }, [fetchCoupons]);

  const toggleActive = async (id) => {
    if (!canEdit || updatingCoupon) return;
    setUpdatingCoupon(true);
    try {
      const res = await axios.post(
        `${backendUrl}/api/coupon/toggle`,
        { id },
        { headers: { token }, timeout: 10000 }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        await fetchCoupons();
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error(getSafeAdminErrorMessage(error, 'Unable to update discount code status right now.'));
    } finally {
      setUpdatingCoupon(false);
    }
  };

  const copyCode = async (code) => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard is unavailable');
      await navigator.clipboard.writeText(code);
      toast.success(`Copied ${code}`);
    } catch {
      toast.error('Clipboard unavailable. Copy the displayed code manually.');
    }
  };

  const handleAddCode = async (e) => {
    e.preventDefault();
    if (!canEdit || saving) return;
    setSaving(true);
    try {
      const res = await axios.post(
        `${backendUrl}/api/coupon/create`,
        {
          code: newCode,
          discountType,
          discountValue: Number(discountValue),
          minOrderAmount: Number(minOrderAmount) || 0,
          desc: newDesc,
          limit: Number(newLimit) || 100,
        },
        { headers: { token }, timeout: 10000 }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setNewCode('');
        setDiscountValue('10');
        setMinOrderAmount('0');
        setNewDesc('');
        setNewLimit('100');
        setShowModal(false);
        fetchCoupons();
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error(getSafeAdminErrorMessage(error, 'Unable to create discount code right now.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!canEdit || !deleteTarget) return;
    const id = deleteTarget._id;
    setDeleteTarget(null);
    try {
      const res = await axios.post(
        `${backendUrl}/api/coupon/delete`,
        { id },
        { headers: { token }, timeout: 10000 }
      );
      if (res.data.success) {
        toast.info('Coupon deleted');
        fetchCoupons();
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error(getSafeAdminErrorMessage(error, 'Unable to remove discount code right now.'));
    }
  };

  const activeCount = codes.filter((c) => c.active).length;
  const totalUses = codes.reduce((s, c) => s + Number(c.used || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="admin-page-title">Discounts & Promo Codes</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Manage promotional codes validated at storefront checkout
          </p>
        </div>

        <button
          type="button"
          disabled={!canEdit}
          onClick={() => setShowModal(true)}
          className="min-h-[38px] px-4 admin-btn-primary text-xs font-medium cursor-pointer self-start sm:self-auto"
        >
          + Create Coupon
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="admin-card p-5 space-y-1">
          <p className="text-xs text-[var(--text-secondary)]">Total Codes</p>
          <p className="text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
            {loading || loadFailed ? '—' : codes.length}
          </p>
        </div>
        <div className="admin-card p-5 space-y-1">
          <p className="text-xs text-[var(--text-secondary)]">Active Codes</p>
          <p className="text-2xl font-semibold text-[var(--text-success)] tabular-nums">{loading || loadFailed ? '—' : activeCount}</p>
        </div>
        <div className="admin-card p-5 space-y-1">
          <p className="text-xs text-[var(--text-secondary)]">Total Redemptions</p>
          <p className="text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
            {totalUses}
          </p>
        </div>
      </div>

      <div className="admin-card overflow-hidden">
        {loading ? (
          <p className="py-12 text-center text-xs text-[var(--text-secondary)]">
            Loading coupons...
          </p>
        ) : loadFailed ? (
          <div role="alert" className="p-6 space-y-2">
            <p>Discount codes could not be loaded.</p>
            <button type="button" onClick={fetchCoupons} className="admin-btn-secondary min-h-10 px-3 text-sm">Try again</button>
          </div>
        ) : codes.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-3">
            <p className="text-sm font-medium text-[var(--text-primary)]">No discount codes yet</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Create a percentage or flat-amount code for customers to apply during checkout.
            </p>
            <button
              type="button"
              disabled={!canEdit}
          onClick={() => setShowModal(true)}
              className="px-4 py-2 admin-btn-primary text-xs font-medium cursor-pointer"
            >
              Create First Coupon
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                  <th className="py-3 px-4 font-semibold">Code</th>
                  <th className="py-3 px-4 font-semibold">Offer</th>
                  <th className="py-3 px-4 font-semibold">Conditions</th>
                  <th className="py-3 px-4 font-semibold">Usage</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {codes.map((item) => {
                  const offerLabel =
                    item.discountType === 'flat'
                      ? `${formatCurrency(item.discountValue)} off`
                      : `${item.discountValue}% off`;
                  return (
                    <tr key={item._id}>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => copyCode(item.code)}
                          className="font-mono font-semibold text-[var(--navy)] dark:text-[#60A5FA] hover:underline cursor-pointer"
                          title="Copy code"
                        >
                          {item.code}
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[var(--text-primary)]">{offerLabel}</p>
                        {item.desc && (
                          <p className="text-[11px] text-[var(--text-secondary)]">{item.desc}</p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[var(--text-secondary)] tabular-nums">
                        {item.minOrderAmount > 0
                          ? `Min. order ${formatCurrency(item.minOrderAmount)}`
                          : 'No minimum'}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums">
                        {item.used} / {item.limit}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={item.active}
                          disabled={!canEdit || updatingCoupon}
                          aria-label={`Activate ${item.code}`}
                          onClick={() => toggleActive(item._id)}
                          className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                            item.active
                              ? 'bg-emerald-50 text-[#15803D] border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border)]'
                          }`}
                        >
                          {item.active ? 'Active' : 'Paused'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={!canEdit}
                          onClick={() => setDeleteTarget(item)}
                          className="px-2.5 py-1 rounded-[6px] border border-[#B91C1C]/40 dark:border-[#F87171]/40 text-[var(--text-error)] text-[11px] font-medium cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <Modal label="Create coupon code" onClose={() => !saving && setShowModal(false)} className="max-w-md">
          <form
            onSubmit={handleAddCode}
            className="p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Create Coupon Code
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Close modal"
                className="w-8 h-8 admin-btn-secondary flex items-center justify-center cursor-pointer"
              >
                <ControlIcon />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label htmlFor="coupon-code" className="font-medium text-[var(--text-secondary)] block">
                  Coupon Code
                </label>
                <input
                  id="coupon-code"
                  type="text"
                  required
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  placeholder="SEASON15"
                  className="w-full min-h-[40px] px-3 admin-input text-sm font-mono uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="coupon-type" className="font-medium text-[var(--text-secondary)] block">
                    Type
                  </label>
                  <select
                    id="coupon-type"
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value)}
                    className="w-full min-h-[40px] px-3 admin-input text-sm cursor-pointer"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="flat">Flat ({currency})</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="coupon-val" className="font-medium text-[var(--text-secondary)] block">
                    Value
                  </label>
                  <input
                    id="coupon-val"
                    type="number"
                    required
                    min={1}
                    max={discountType === 'percent' ? 90 : 50000}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full min-h-[40px] px-3 admin-input text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="coupon-min" className="font-medium text-[var(--text-secondary)] block">
                    Min. Order ({currency})
                  </label>
                  <input
                    id="coupon-min"
                    type="number"
                    min={0}
                    value={minOrderAmount}
                    onChange={(e) => setMinOrderAmount(e.target.value)}
                    className="w-full min-h-[40px] px-3 admin-input text-sm tabular-nums"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="coupon-limit" className="font-medium text-[var(--text-secondary)] block">
                    Usage Limit
                  </label>
                  <input
                    id="coupon-limit"
                    type="number"
                    min={1}
                    value={newLimit}
                    onChange={(e) => setNewLimit(e.target.value)}
                    className="w-full min-h-[40px] px-3 admin-input text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="coupon-desc" className="font-medium text-[var(--text-secondary)] block">
                  Description
                </label>
                <input
                  id="coupon-desc"
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Optional description"
                  className="w-full min-h-[40px] px-3 admin-input text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="min-h-[38px] px-4 admin-btn-secondary text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[38px] px-5 admin-btn-primary text-xs font-medium cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Creating...' : 'Create Code'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Coupon Code?"
        message={`Delete promo code "${deleteTarget?.code}" permanently? Customers will no longer be able to apply it at checkout.`}
        confirmLabel="Delete Code"
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default Discounts;
