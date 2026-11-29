import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  backendUrl,
  canManageCatalog,
  currency,
  formatCurrency,
  getSafeAdminErrorMessage,
} from '../utils/config';
import ConfirmDialog from '../components/ConfirmDialog';

const PRESET_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const CATEGORY_OPTIONS = ['All', 'Men', 'Women', 'Kids', 'Topwear', 'Bottomwear', 'Winterwear'];
const PAGE_SIZE = 16;

const List = ({
  token,
  adminProfile,
  products = [],
  dataLoading,
  productsError = false,
  onRefreshData,
}) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const allowCatalogEdit = canManageCatalog(adminProfile);

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'catalog');
  const [catFilter, setCatFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('table');
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);

  // Edit Modal
  const [editingItem, setEditingItem] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editSizes, setEditSizes] = useState([]);
  const [customSize, setCustomSize] = useState('');
  const [editSoldOut, setEditSoldOut] = useState(false);
  const [editBestseller, setEditBestseller] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const q = searchParams.get('q');
    const tab = searchParams.get('tab');
    if (q !== null) setSearchTerm(q);
    if (tab !== null) setActiveTab(tab);
  }, [searchParams]);

  const confirmRemoveProduct = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget._id;
    setDeleteTarget(null);
    try {
      const response = await axios.post(
        `${backendUrl}/api/product/remove`,
        { id },
        { headers: { token }, timeout: 10000 }
      );
      if (response.data.success) {
        toast.success('Product removed');
        onRefreshData?.();
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      toast.error(getSafeAdminErrorMessage(error, 'Unable to remove product right now.'));
    }
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setEditName(item.name || '');
    setEditPrice(String(item.price || ''));
    setEditSizes(Array.isArray(item.sizes) ? [...item.sizes] : []);
    setCustomSize('');
    setEditSoldOut(Boolean(item.soldOut));
    setEditBestseller(Boolean(item.bestseller));
  };

  const toggleSize = (sz) => {
    setEditSizes((prev) =>
      prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]
    );
  };

  const addCustomSize = () => {
    const cleaned = customSize.trim().toUpperCase();
    if (!cleaned) return;
    if (!editSizes.includes(cleaned)) setEditSizes((prev) => [...prev, cleaned]);
    setCustomSize('');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    setSaving(true);
    try {
      const response = await axios.post(
        `${backendUrl}/api/product/update`,
        {
          id: editingItem._id,
          name: editName,
          price: Number(editPrice),
          sizes: editSizes,
          soldOut: editSoldOut,
          bestseller: editBestseller,
        },
        { headers: { token }, timeout: 10000 }
      );
      if (response.data.success) {
        toast.success('Product updated');
        setEditingItem(null);
        onRefreshData?.();
      } else {
        toast.error('Unable to save product changes right now.');
      }
    } catch (error) {
      toast.error(getSafeAdminErrorMessage(error, 'Unable to save product changes right now.'));
    } finally {
      setSaving(false);
    }
  };

  const quickToggleSoldOut = async (item) => {
    try {
      const response = await axios.post(
        `${backendUrl}/api/product/update`,
        { id: item._id, soldOut: !item.soldOut },
        { headers: { token }, timeout: 10000 }
      );
      if (response.data.success) {
        toast.success(!item.soldOut ? 'Marked Sold Out' : 'Restocked (In Stock)');
        onRefreshData?.();
      } else {
        toast.error('Unable to update availability right now.');
      }
    } catch (error) {
      toast.error(getSafeAdminErrorMessage(error, 'Unable to update availability right now.'));
    }
  };

  const filteredList = useMemo(() => {
    let list = products.filter((item) => {
      if (activeTab === 'soldout' && !item.soldOut) return false;
      if (activeTab === 'bestsellers' && !item.bestseller) return false;
      if (catFilter !== 'All' && item.category !== catFilter && item.subCategory !== catFilter) {
        return false;
      }
      if (searchTerm.trim() && !(item.name || '').toLowerCase().includes(searchTerm.toLowerCase())) {
        return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (sortBy === 'name') {
      list = [...list].sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }
    return list;
  }, [products, activeTab, catFilter, searchTerm, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedList = filteredList.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const soldOutCount = products.filter((p) => Boolean(p.soldOut)).length;
  const bestsellerCount = products.filter((p) => Boolean(p.bestseller)).length;
  const allDisplayedSizes = Array.from(new Set([...PRESET_SIZES, ...editSizes]));

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">Products Catalog</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {products.length} total items · {soldOutCount} sold out
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/add')}
          className="min-h-[38px] px-4 admin-btn-primary text-xs font-medium cursor-pointer self-start sm:self-auto"
        >
          + Add Product
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-5 border-b border-[var(--border)] text-xs font-medium">
        {[
          { key: 'catalog', label: 'All Products', count: products.length },
          { key: 'soldout', label: 'Sold Out', count: soldOutCount },
          { key: 'bestsellers', label: 'Bestsellers', count: bestsellerCount },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActiveTab(tab.key);
              setPage(1);
            }}
            className={`pb-3 border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === tab.key
                ? 'border-[#14243D] text-[var(--text-primary)] font-semibold'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>{tab.label}</span>
            <span className="text-[11px] px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border)] tabular-nums">
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Filter & View Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-5">
          <label htmlFor="admin-products-search" className="sr-only">Search products</label>
          <input
            id="admin-products-search"
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Search products by name..."
            className="w-full min-h-[40px] px-3.5 admin-input text-xs"
          />
        </div>

        <div className="lg:col-span-3">
          <label htmlFor="admin-products-cat" className="sr-only">Filter by category</label>
          <select
            id="admin-products-cat"
            value={catFilter}
            onChange={(e) => {
              setCatFilter(e.target.value);
              setPage(1);
            }}
            className="w-full min-h-[40px] px-3 admin-input text-xs cursor-pointer"
          >
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories & Types' : cat}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label htmlFor="admin-products-sort" className="sr-only">Sort products</label>
          <select
            id="admin-products-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full min-h-[40px] px-3 admin-input text-xs cursor-pointer"
          >
            <option value="newest">Newest</option>
            <option value="price-asc">Price: Low–High</option>
            <option value="price-desc">Price: High–Low</option>
            <option value="name">Name A–Z</option>
          </select>
        </div>

        <div className="lg:col-span-2 flex justify-end gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`min-h-[40px] px-3 rounded-[6px] text-xs font-medium border cursor-pointer ${
              viewMode === 'table'
                ? 'bg-[#14243D] border-[#14243D] text-white'
                : 'admin-btn-secondary'
            }`}
          >
            Table
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`min-h-[40px] px-3 rounded-[6px] text-xs font-medium border cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-[#14243D] border-[#14243D] text-white'
                : 'admin-btn-secondary'
            }`}
          >
            Grid
          </button>
        </div>
      </div>

      {/* Product Listing */}
      {dataLoading ? (
        <div className="admin-card py-12 text-center text-xs text-[var(--text-secondary)]">
          Loading catalog...
        </div>
      ) : productsError ? (
        <div className="admin-card py-12 px-6 text-center space-y-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Unable to load products right now. Please try again.
          </p>
          <button
            type="button"
            onClick={() => onRefreshData?.()}
            className="px-4 py-2 admin-btn-secondary text-xs font-medium cursor-pointer"
          >
            Try Again
          </button>
        </div>
      ) : products.length === 0 ? (
        <div className="admin-card py-12 px-6 text-center space-y-3">
          <p className="text-sm font-medium text-[var(--text-primary)]">
            No products in your catalog yet
          </p>
          <p className="text-xs text-[var(--text-secondary)]">
            Add your first garment to make it available in the storefront.
          </p>
          {allowCatalogEdit && (
            <button
              type="button"
              onClick={() => navigate('/add')}
              className="px-4 py-2 admin-btn-primary text-xs font-medium cursor-pointer"
            >
              Add First Product
            </button>
          )}
        </div>
      ) : paginatedList.length === 0 ? (
        <div className="admin-card py-12 text-center text-xs text-[var(--text-secondary)]">
          No matching products found.
        </div>
      ) : viewMode === 'table' ? (
        <div className="admin-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--surface-subtle)] border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
                  <th className="py-3 px-4 font-semibold">Product</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Sizes</th>
                  <th className="py-3 px-4 font-semibold">Price</th>
                  <th className="py-3 px-4 font-semibold">Availability</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {paginatedList.map((item) => {
                  const imgUrl = Array.isArray(item.image) ? item.image[0] : item.image;
                  const isSoldOut = Boolean(item.soldOut);
                  return (
                    <tr key={item._id} className="hover:bg-[var(--surface-subtle)]">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          {imgUrl && (
                            <img
                              src={imgUrl}
                              alt=""
                              className="w-10 h-12 rounded object-cover border border-[var(--border)] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-[var(--text-primary)] truncate max-w-[240px]">
                              {item.name}
                            </p>
                            {item.bestseller && (
                              <span className="text-[10px] font-medium text-[var(--text-accent)]">
                                Bestseller
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[var(--text-secondary)] whitespace-nowrap">
                        {item.category} · {item.subCategory}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1 max-w-[160px]">
                          {(item.sizes || []).map((sz) => (
                            <span
                              key={sz}
                              className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border)] text-[10px]"
                            >
                              {sz}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                        {formatCurrency(item.price)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => quickToggleSoldOut(item)}
                          className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                            isSoldOut
                              ? 'bg-red-50 text-[#B91C1C] border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800'
                              : 'bg-emerald-50 text-[#15803D] border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                          }`}
                        >
                          {isSoldOut ? 'Sold Out' : 'In Stock'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="px-3 py-1.5 admin-btn-secondary text-[11px] font-medium cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="px-3 py-1.5 rounded-[6px] border border-[#B91C1C]/40 dark:border-[#F87171]/40 text-[var(--text-error)] hover:bg-[#B91C1C] hover:text-white text-[11px] font-medium cursor-pointer transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {paginatedList.map((item) => {
            const imgUrl = Array.isArray(item.image) ? item.image[0] : item.image;
            const isSoldOut = Boolean(item.soldOut);
            return (
              <div key={item._id} className="admin-card overflow-hidden flex flex-col justify-between">
                <div className="relative aspect-[3/4] bg-[var(--surface-subtle)]">
                  {imgUrl && (
                    <img
                      src={imgUrl}
                      alt={item.name}
                      className={`w-full h-full object-cover object-top ${isSoldOut ? 'opacity-60' : ''}`}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => quickToggleSoldOut(item)}
                    className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded border text-[10px] font-semibold cursor-pointer ${
                      isSoldOut
                        ? 'bg-red-50 text-[#B91C1C] border-red-200 dark:bg-red-950/90 dark:text-red-300 dark:border-red-800'
                        : 'bg-emerald-50 text-[#15803D] border-emerald-200 dark:bg-emerald-950/90 dark:text-emerald-300 dark:border-emerald-800'
                    }`}
                  >
                    {isSoldOut ? 'Sold Out' : 'In Stock'}
                  </button>
                </div>

                <div className="p-4 space-y-3">
                  <div>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {item.category} · {item.subCategory}
                    </p>
                    <h3 className="text-sm font-medium text-[var(--text-primary)] truncate mt-0.5">
                      {item.name}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
                    <span className="text-sm font-semibold tabular-nums">
                      {formatCurrency(item.price)}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="px-2.5 py-1 admin-btn-secondary text-[11px] font-medium cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        className="px-2.5 py-1 rounded-[6px] border border-[#B91C1C]/40 dark:border-[#F87171]/40 text-[var(--text-error)] text-[11px] font-medium cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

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

      {/* Edit Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setEditingItem(null)}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Edit product"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveEdit}
            className="admin-card p-6 max-w-lg w-full space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">Edit Product</h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                aria-label="Close modal"
                className="w-8 h-8 admin-btn-secondary flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label htmlFor="edit-prod-name" className="font-medium text-[var(--text-secondary)] block">
                  Product Name
                </label>
                <input
                  id="edit-prod-name"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-[40px] px-3 admin-input text-sm"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="edit-prod-price" className="font-medium text-[var(--text-secondary)] block">
                  Price ({currency})
                </label>
                <input
                  id="edit-prod-price"
                  type="number"
                  required
                  min={1}
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  className="w-full min-h-[40px] px-3 admin-input text-sm tabular-nums"
                />
              </div>

              <div className="space-y-2">
                <span className="font-medium text-[var(--text-secondary)] block">Sizes</span>
                <div className="flex flex-wrap gap-1.5">
                  {allDisplayedSizes.map((sz) => {
                    const selected = editSizes.includes(sz);
                    return (
                      <button
                        type="button"
                        key={sz}
                        onClick={() => toggleSize(sz)}
                        className={`min-w-[40px] h-9 px-2.5 rounded-[6px] border text-xs font-medium cursor-pointer ${
                          selected
                            ? 'bg-[#14243D] border-[#14243D] text-white'
                            : 'admin-btn-secondary'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customSize}
                    onChange={(e) => setCustomSize(e.target.value)}
                    placeholder="Add custom size..."
                    className="flex-1 min-h-[36px] px-3 admin-input text-xs"
                  />
                  <button
                    type="button"
                    onClick={addCustomSize}
                    className="px-3 admin-btn-secondary text-xs font-medium cursor-pointer"
                  >
                    + Add
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="p-3 rounded-[6px] border border-[var(--border)] flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editSoldOut}
                    onChange={(e) => setEditSoldOut(e.target.checked)}
                    className="w-4 h-4 accent-[#14243D]"
                  />
                  <span>Mark Sold Out</span>
                </label>
                <label className="p-3 rounded-[6px] border border-[var(--border)] flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editBestseller}
                    onChange={(e) => setEditBestseller(e.target.checked)}
                    className="w-4 h-4 accent-[#14243D]"
                  />
                  <span>Bestseller</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-[var(--border)]">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="min-h-[40px] px-4 admin-btn-secondary text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="min-h-[40px] px-5 admin-btn-primary text-xs font-medium cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Product?"
        message={`Remove "${deleteTarget?.name}" permanently from the store catalog?`}
        confirmLabel="Delete Product"
        destructive
        onConfirm={confirmRemoveProduct}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default List;
