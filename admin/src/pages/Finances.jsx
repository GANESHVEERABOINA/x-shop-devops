import ControlIcon from '../components/ControlIcon';
import Modal from '../components/Modal';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { backendUrl, currency, formatCurrency, getSafeAdminErrorMessage } from '../utils/config';
import { computeOrderShipping } from '../utils/metrics';
import { canPerform } from '../utils/operations.mjs';
import ConfirmDialog from '../components/ConfirmDialog';

const EXPENSE_CATEGORIES = [
  'Inventory & Stock',
  'Shipping & Packaging',
  'Marketing',
  'Hosting',
  'Other',
];

const Finances = ({ token, orders = [], adminProfile, dataLoading, ordersError }) => {
  const canEdit = canPerform(adminProfile, 'finance');
  const [loadFailed, setLoadFailed] = useState(false);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('summary');

  const [showModal, setShowModal] = useState(false);
  const [expCategory, setExpCategory] = useState('Inventory & Stock');
  const [expAmount, setExpAmount] = useState('');
  const [expNote, setExpNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const abortRef = useRef(null);

  const fetchExpenses = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setLoadFailed(false);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const expRes = await axios.get(`${backendUrl}/api/admin/expenses/list`, {
        headers: { token },
        timeout: 10000,
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      if (expRes.data.success) {
        setExpenses(expRes.data.expenses || []);
      } else {
        setLoadFailed(true);
      }
    } catch (err) {
      if (err?.code === 'ERR_CANCELED' || err?.name === 'CanceledError') return;
      if (import.meta.env.DEV) {
        console.warn('[X-SHOP Finances] Load failed:', err?.response?.status || err?.message);
      }
      setLoadFailed(true);
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [token]);

  useEffect(() => {
    fetchExpenses();
    return () => abortRef.current?.abort();
  }, [fetchExpenses]);

  const activeOrders = useMemo(() => orders.filter((o) => o.status !== 'Cancelled'), [orders]);
  const cancelledOrders = useMemo(() => orders.filter((o) => o.status === 'Cancelled'), [orders]);

  const grossActiveSales = useMemo(
    () => activeOrders.reduce((s, o) => s + (Number(o.amount) || 0), 0),
    [activeOrders]
  );

  const shippingCollected = useMemo(
    () => activeOrders.reduce((s, o) => s + computeOrderShipping(o), 0),
    [activeOrders]
  );

  const merchandiseSalesExclShipping = Math.max(0, grossActiveSales - shippingCollected);

  const confirmedPaidTotal = useMemo(
    () =>
      activeOrders
        .filter((o) => Boolean(o.payment))
        .reduce((s, o) => s + (Number(o.amount) || 0), 0),
    [activeOrders]
  );

  const pendingCollectionTotal = Math.max(0, grossActiveSales - confirmedPaidTotal);

  const cancelledTotal = useMemo(
    () => cancelledOrders.reduce((s, o) => s + (Number(o.amount) || 0), 0),
    [cancelledOrders]
  );

  const totalExpenses = useMemo(
    () => expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0),
    [expenses]
  );

  // Undelivered COD and other pending payments do not increase cash collected.
  const netCashBalance = confirmedPaidTotal - totalExpenses;

  const groupedExpenses = useMemo(() => {
    const map = {};
    expenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + Number(e.amount || 0);
    });
    const total = Object.values(map).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([name, amount]) => ({
        name,
        amount,
        pct: Math.round((amount / total) * 100),
      }));
  }, [expenses]);

  const addExpense = async (e) => {
    e.preventDefault();
    if (!canEdit || saving) return;
    const amt = Number(expAmount);
    if (!amt || amt <= 0) return;
    setSaving(true);
    try {
      const res = await axios.post(
        `${backendUrl}/api/admin/expenses/add`,
        { category: expCategory, amount: amt, note: expNote },
        { headers: { token }, timeout: 10000 }
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setExpAmount('');
        setExpNote('');
        setShowModal(false);
        fetchExpenses();
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error(getSafeAdminErrorMessage(error, 'Unable to save expense entry right now.'));
    } finally {
      setSaving(false);
    }
  };

  const confirmDeleteExpense = async () => {
    if (!canEdit || !deleteTarget) return;
    const id = deleteTarget._id;
    setDeleteTarget(null);
    try {
      const res = await axios.post(
        `${backendUrl}/api/admin/expenses/delete`,
        { id },
        { headers: { token }, timeout: 10000 }
      );
      if (res.data.success) {
        toast.info('Expense removed');
        fetchExpenses();
      } else {
        toast.error(res.data.message);
      }
    } catch (error) {
      toast.error(getSafeAdminErrorMessage(error, 'Unable to remove expense entry right now.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="admin-page-title">Finances & Expenses</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Order payment collections and recorded business expense ledger
          </p>
        </div>

        <button
          type="button"
          disabled={!canEdit}
          onClick={() => setShowModal(true)}
          className="min-h-[38px] px-4 admin-btn-primary text-xs font-medium cursor-pointer self-start sm:self-auto"
        >
          + Log Expense
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-5 border-b border-[var(--border)] text-xs font-medium">
        {[
          { key: 'summary', label: 'Financial Summary' },
          { key: 'expenses', label: 'Expense Ledger', count: expenses.length },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`pb-3 border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              tab === t.key
                ? 'border-[var(--navy)] text-[var(--text-primary)] font-semibold'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>{t.label}</span>
            {t.count !== undefined && (
              <span className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border)] tabular-nums">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {ordersError || loadFailed ? (
        <div role="alert" className="admin-card p-5 space-y-2">
          <p>Financial totals are unavailable until orders and expenses can be loaded.</p>
          {loadFailed && <button type="button" onClick={fetchExpenses} className="admin-btn-secondary min-h-10 px-3 text-sm">Retry expenses</button>}
        </div>
      ) : dataLoading || loading ? (
        <p role="status" className="admin-card p-5">Loading financial data…</p>
      ) : <>
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="admin-card p-5 space-y-1.5">
          <p className="text-xs text-[var(--text-secondary)]">Gross Active Sales</p>
          <p className="text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
            {formatCurrency(grossActiveSales)}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
            {activeOrders.length} active ·{' '}
            {activeOrders.length === 0
              ? '₹0 shipping'
              : `incl. ${formatCurrency(shippingCollected)} shipping`}
          </p>
        </div>

        <div className="admin-card p-5 space-y-1.5">
          <p className="text-xs text-[var(--text-secondary)]">Verified Paid Orders</p>
          <p className="text-2xl font-semibold text-[var(--text-success)] tabular-nums">
            {formatCurrency(confirmedPaidTotal)}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
            Pending payment: {formatCurrency(pendingCollectionTotal)}
          </p>
        </div>

        <div className="admin-card p-5 space-y-1.5">
          <p className="text-xs text-[var(--text-secondary)]">Recorded Expenses</p>
          <p className="text-2xl font-semibold text-[var(--text-primary)] tabular-nums">
            {formatCurrency(totalExpenses)}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">{expenses.length} ledger entries</p>
        </div>

        <div className="admin-card p-5 space-y-1.5">
          <p className="text-xs text-[var(--text-secondary)]">Cash Collected Less Expenses</p>
          <p
            className={`text-2xl font-semibold tabular-nums ${
              netCashBalance >= 0 ? 'text-[var(--text-primary)]' : 'text-[var(--text-error)]'
            }`}
          >
            {netCashBalance < 0 ? '−' : ''}
            {formatCurrency(Math.abs(netCashBalance))}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Confirmed payments only; not a profit calculation
          </p>
        </div>
      </div>

      {tab === 'summary' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="admin-card p-5 sm:p-6 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Sales & Expense Statement
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Note: Product unit cost (COGS) and payment processor fees are not tracked in your store ledger.
              </p>
            </div>

            <div className="divide-y divide-[var(--border)] text-xs sm:text-sm">
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[var(--text-secondary)]">Merchandise Sales (Excl. Shipping)</span>
                <span className="font-medium text-[var(--text-primary)] tabular-nums">
                  {formatCurrency(merchandiseSalesExclShipping)}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[var(--text-secondary)]">Shipping Included in Active Orders</span>
                <span className="font-medium text-[var(--text-primary)] tabular-nums">
                  {formatCurrency(shippingCollected)}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[var(--text-secondary)]">Gross Active Sales</span>
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatCurrency(grossActiveSales)}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-[var(--text-secondary)]">Cancelled Orders (Excluded)</span>
                <span className="text-[var(--text-secondary)] tabular-nums">
                  {formatCurrency(cancelledTotal)}
                </span>
              </div>
              {groupedExpenses.map((g) => (
                <div key={g.name} className="py-3 flex justify-between gap-4">
                  <span className="text-[var(--text-secondary)]">{g.name}</span>
                  <span className="font-medium text-[var(--text-error)] tabular-nums">
                    −{formatCurrency(g.amount)}
                  </span>
                </div>
              ))}
              <div className="pt-4 flex justify-between gap-4 font-semibold">
                <span>Cash Collected Less Recorded Expenses</span>
                <span className={`tabular-nums ${netCashBalance < 0 ? 'text-[var(--text-error)]' : 'text-[var(--text-success)]'}`}>
                  {netCashBalance < 0 ? '−' : ''}
                  {formatCurrency(Math.abs(netCashBalance))}
                </span>
              </div>
            </div>
          </div>

          <div className="admin-card p-5 sm:p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Expense Allocation
            </h3>
            {groupedExpenses.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-xs text-[var(--text-secondary)]">
                  No expenses logged yet.
                </p>
                <button
                  type="button"
                  onClick={() => setShowModal(true)}
                  className="px-4 py-2 admin-btn-secondary text-xs font-medium cursor-pointer"
                >
                  Log First Expense
                </button>
              </div>
            ) : (
              <div className="space-y-3.5 text-xs">
                {groupedExpenses.map((g) => (
                  <div key={g.name} className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="font-medium text-[var(--text-primary)]">{g.name}</span>
                      <span className="tabular-nums text-[var(--text-secondary)]">
                        {formatCurrency(g.amount)} ({g.pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden">
                      <div
                        style={{ width: `${Math.max(4, g.pct)}%` }}
                        className="h-full bg-[var(--navy)]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="admin-card overflow-hidden">
          {loading ? (
            <p className="py-10 text-center text-xs text-[var(--text-secondary)]">
              Loading expenses...
            </p>
          ) : expenses.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--text-secondary)]">
              No expenses recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[var(--surface-subtle)] border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                    <th className="py-3 px-4 font-semibold">Note</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold">Recorded By</th>
                    <th className="py-3 px-4 font-semibold">Date</th>
                    <th className="py-3 px-4 font-semibold text-right">Amount</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {expenses.map((exp) => (
                    <tr key={exp._id}>
                      <td className="py-3 px-4 font-medium text-[var(--text-primary)]">
                        {exp.note}
                      </td>
                      <td className="py-3 px-4 text-[var(--text-secondary)]">{exp.category}</td>
                      <td className="py-3 px-4 text-[var(--text-secondary)]">
                        {exp.addedBy || 'Admin'}
                      </td>
                      <td className="py-3 px-4 text-[var(--text-secondary)] tabular-nums">
                        {new Date(exp.date).toLocaleDateString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[var(--text-error)] tabular-nums">
                        −{formatCurrency(exp.amount)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          disabled={!canEdit}
                          onClick={() => setDeleteTarget(exp)}
                          className="px-2.5 py-1 rounded-[6px] border border-[#B91C1C]/40 dark:border-[#F87171]/40 text-[var(--text-error)] text-[11px] font-medium cursor-pointer"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      </>}

      {showModal && (
        <Modal label="Log business expense" onClose={() => !saving && setShowModal(false)} className="max-w-md">
          <form
            onSubmit={addExpense}
            className="p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">Log Expense</h3>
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
                <label htmlFor="exp-cat" className="font-medium text-[var(--text-secondary)] block">
                  Category
                </label>
                <select
                  id="exp-cat"
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="w-full min-h-[40px] px-3 admin-input text-sm cursor-pointer"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="exp-amt" className="font-medium text-[var(--text-secondary)] block">
                  Amount ({currency})
                </label>
                <input
                  id="exp-amt"
                  type="number"
                  required
                  min={1}
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="500"
                  className="w-full min-h-[40px] px-3 admin-input text-sm tabular-nums"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="exp-note" className="font-medium text-[var(--text-secondary)] block">
                  Note
                </label>
                <input
                  id="exp-note"
                  type="text"
                  value={expNote}
                  onChange={(e) => setExpNote(e.target.value)}
                  placeholder="e.g. Packaging cartons"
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
                {saving ? 'Saving...' : 'Save Expense'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Remove Expense Entry?"
        message={`Delete "${deleteTarget?.note}" (${formatCurrency(deleteTarget?.amount)}) from the expense ledger?`}
        confirmLabel="Remove"
        destructive
        onConfirm={confirmDeleteExpense}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default Finances;
