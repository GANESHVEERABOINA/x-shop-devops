import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { canManageCatalog, formatCurrency } from '../utils/config';

const QUICK_ROUTES = [
  { label: 'Dashboard Overview', to: '/' },
  { label: 'Orders Management', to: '/orders' },
  { label: 'Product Catalog', to: '/list' },
  { label: 'Add Product', to: '/add', requiresCatalog: true },
  { label: 'Analytics & Reports', to: '/analytics' },
  { label: 'Finances & Expenses', to: '/finances' },
  { label: 'Discount Codes', to: '/discounts' },
  { label: 'Team & Roles', to: '/team' },
];

const AdminHeader = ({
  pageTitle,
  onOpenMobileMenu,
  orders = [],
  products = [],
  notifications = [],
  unreadCount = 0,
  onClearUnread,
  soundEnabled,
  setSoundEnabled,
  adminProfile,
  onTestSound,
  setToken,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const allowAddProduct = canManageCatalog(adminProfile);
  const showHeaderAddBtn = allowAddProduct && location.pathname !== '/add';
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchInputRef = useRef(null);
  const searchBoxRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    const onOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onOutside);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { routes: [], orders: [], products: [] };
    return {
      routes: QUICK_ROUTES.filter(
        (r) => (!r.requiresCatalog || allowAddProduct) && r.label.toLowerCase().includes(q)
      ).slice(0, 3),
      orders: orders
        .filter((o) => {
          const idStr = `XS-${(o._id || '').slice(-6)}`.toLowerCase();
          const name = `${o.address?.firstName || ''} ${o.address?.lastName || ''}`.toLowerCase();
          return idStr.includes(q) || name.includes(q) || (o._id || '').toLowerCase().includes(q);
        })
        .slice(0, 4),
      products: products
        .filter(
          (p) =>
            (p.name || '').toLowerCase().includes(q) ||
            (p.category || '').toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [searchQuery, orders, products, allowAddProduct]);

  const hasResults =
    searchResults.routes.length > 0 ||
    searchResults.orders.length > 0 ||
    searchResults.products.length > 0;

  return (
    <header className="admin-header sticky top-0 z-30 h-16 bg-[var(--surface)] border-b border-[var(--border)] px-4 sm:px-6 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-[6px] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <h1 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] truncate">
          {pageTitle}
        </h1>
        <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 shrink-0 whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" aria-hidden="true" />
          GitOps Live v2.0
        </span>
      </div>

      {/* Global Search */}
      <div ref={searchBoxRef} className="relative hidden md:block flex-1 max-w-md">
        <div className="flex items-center gap-2 px-3 min-h-[38px] admin-input">
          <svg className="w-4 h-4 text-[var(--text-secondary)] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
          </svg>
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder="Search orders, products, pages..."
            aria-label="Global admin search"
            aria-keyshortcuts="Control+K Meta+K"
            className="w-full bg-transparent outline-none text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
          />
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--text-secondary)]">
            Ctrl or Cmd + K
          </kbd>
        </div>

        {searchOpen && searchQuery.trim() && (
          <div className="absolute left-0 right-0 mt-1.5 admin-card p-2 z-50 shadow-lg max-h-80 overflow-y-auto space-y-2 text-xs">
            {!hasResults ? (
              <p className="py-4 text-center text-[var(--text-secondary)]">No matching records</p>
            ) : (
              <>
                {searchResults.routes.length > 0 && (
                  <div>
                    <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Pages
                    </p>
                    {searchResults.routes.map((r) => (
                      <button
                        key={r.to}
                        type="button"
                        onClick={() => {
                          navigate(r.to);
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full text-left px-2.5 py-2 rounded hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] cursor-pointer"
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                )}
                {searchResults.orders.length > 0 && (
                  <div>
                    <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Orders
                    </p>
                    {searchResults.orders.map((o) => (
                      <button
                        key={o._id}
                        type="button"
                        onClick={() => {
                          navigate(`/orders?q=${encodeURIComponent(o._id.slice(-6))}`);
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded hover:bg-[var(--surface-subtle)] cursor-pointer"
                      >
                        <span className="font-mono text-[var(--text-primary)]">
                          XS-{o._id.slice(-6).toUpperCase()} · {o.address?.firstName || 'Customer'}
                        </span>
                        <span className="tabular-nums text-[var(--text-secondary)]">
                          {formatCurrency(o.amount)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {searchResults.products.length > 0 && (
                  <div>
                    <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                      Products
                    </p>
                    {searchResults.products.map((p) => (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => {
                          navigate(`/list?q=${encodeURIComponent(p.name)}`);
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 rounded hover:bg-[var(--surface-subtle)] cursor-pointer"
                      >
                        <span className="truncate text-[var(--text-primary)]">{p.name}</span>
                        <span className="tabular-nums text-[var(--text-secondary)] shrink-0 ml-2">
                          {formatCurrency(p.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Right Action Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((p) => !p);
              onClearUnread?.();
            }}
            aria-label="Order notifications"
            aria-expanded={notifOpen}
            className="relative min-w-[40px] min-h-[40px] admin-btn-secondary flex items-center justify-center cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--navy)] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="admin-notification-panel absolute right-0 mt-1.5 w-80 admin-card p-3.5 space-y-3 z-50 shadow-lg">
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">Recent Orders</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">Live store updates</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onTestSound}
                    className="px-2 py-1 admin-btn-secondary text-[10px] font-medium cursor-pointer"
                  >
                    Chime
                  </button>
                  <button
                    type="button"
                    onClick={() => setSoundEnabled((s) => !s)}
                    className="px-2 py-1 admin-btn-secondary text-[10px] font-medium cursor-pointer"
                  >
                    {soundEnabled ? 'Mute' : 'Unmute'}
                  </button>
                </div>
              </div>

              {notifications.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)] py-6 text-center">
                  No recent orders recorded.
                </p>
              ) : (
                <div className="max-h-60 overflow-y-auto divide-y divide-[var(--border)]">
                  {notifications.map((n) => (
                    <button
                      type="button"
                      key={n.id}
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/orders');
                      }}
                      className="w-full py-2.5 px-1.5 flex items-center justify-between gap-2 text-left hover:bg-[var(--surface-subtle)] rounded cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {n.customer}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {n.itemsCount} item{n.itemsCount > 1 ? 's' : ''} · {n.status}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[var(--text-primary)] tabular-nums shrink-0">
                        {formatCurrency(n.amount)}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  navigate('/orders');
                }}
                className="w-full min-h-[36px] admin-btn-secondary text-xs font-medium cursor-pointer"
              >
                View All Orders
              </button>
            </div>
          )}
        </div>

        {/* Account Menu */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((p) => !p)}
            aria-expanded={profileOpen}
            className="min-h-[40px] px-2.5 admin-btn-secondary flex items-center gap-2 text-xs font-medium cursor-pointer"
          >
            <span
              aria-hidden="true"
              className="w-6 h-6 rounded bg-[#14243D] text-white text-[11px] font-semibold flex items-center justify-center uppercase"
            >
              {adminProfile?.name ? adminProfile.name[0] : 'A'}
            </span>
            <span className="sr-only lg:not-sr-only lg:inline max-w-[110px] truncate text-[var(--text-primary)]">
              {adminProfile?.role || 'Admin'}
            </span>
            <span className="sr-only"> account menu</span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-1.5 w-56 admin-card p-2 z-50 shadow-lg text-xs">
              <div className="px-2.5 py-2 border-b border-[var(--border)] mb-1">
                <p className="font-semibold text-[var(--text-primary)] truncate">
                  {adminProfile?.name || 'Administrator'}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] truncate">
                  {adminProfile?.email || adminProfile?.role}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  navigate('/team');
                }}
                className="w-full text-left px-2.5 py-2 rounded hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] cursor-pointer"
              >
                Team & Permissions
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  setToken('');
                }}
                className="w-full text-left px-2.5 py-2 rounded hover:bg-[var(--surface-subtle)] text-[var(--text-error)] font-medium cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>

        {showHeaderAddBtn && (
          <button
            type="button"
            onClick={() => navigate('/add')}
            className="min-h-[40px] px-2.5 sm:px-3.5 admin-btn-primary text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            Add <span className="sr-only sm:not-sr-only">Product</span>
          </button>
        )}
      </div>
    </header>
  );
};

export default AdminHeader;
