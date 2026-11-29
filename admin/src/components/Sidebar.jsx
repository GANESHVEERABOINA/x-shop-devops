import { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

const NAV_GROUPS = [
  {
    heading: 'Operations',
    items: [
      {
        to: '/',
        end: true,
        label: 'Dashboard',
        icon: (
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
          </svg>
        ),
      },
      {
        to: '/orders',
        label: 'Orders',
        badgeKey: 'orders',
        icon: (
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
          </svg>
        ),
      },
      {
        to: '/list',
        label: 'Products',
        badgeKey: 'products',
        icon: (
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
        ),
      },
    ],
  },
  {
    heading: 'Insights & Finance',
    items: [
      {
        to: '/analytics',
        label: 'Analytics',
        icon: (
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        ),
      },
      {
        to: '/finances',
        label: 'Finances',
        icon: (
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
          </svg>
        ),
      },
      {
        to: '/discounts',
        label: 'Discounts',
        icon: (
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
        ),
      },
    ],
  },
  {
    heading: 'Administration',
    items: [
      {
        to: '/team',
        label: 'Team & Roles',
        icon: (
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        ),
      },
    ],
  },
];

const Sidebar = ({
  setToken,
  adminProfile,
  navCounts = { orders: 0, products: 0 },
  darkMode,
  setDarkMode,
  collapsed,
  setCollapsed,
  mobileOpen,
  onCloseMobile,
}) => {
  const navigate = useNavigate();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onCloseMobile?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const renderSidebarBody = (isMobile = false) => {
    const compact = !isMobile && collapsed;
    return (
      <div
        className={`h-full bg-[var(--surface)] border-r border-[var(--border)] flex flex-col justify-between transition-[width] duration-200 ${
          compact ? 'w-[72px]' : 'w-[244px]'
        }`}
      >
        <div>
          {/* Brand Row */}
          <div className="h-16 px-4 border-b border-[var(--border)] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                navigate('/');
                onCloseMobile?.();
              }}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
            >
              <div className="w-8 h-8 rounded-[6px] bg-[#14243D] text-white flex items-center justify-center font-semibold text-sm shrink-0">
                X
              </div>
              {!compact && (
                <div className="min-w-0">
                  <p className="text-sm font-semibold tracking-tight text-[var(--text-primary)] truncate">
                    X·SHOP
                  </p>
                  <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--text-secondary)]">
                    Admin Console
                  </p>
                </div>
              )}
            </button>

            {isMobile ? (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                ✕
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCollapsed((c) => !c)}
                aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
                title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
                className="hidden lg:flex w-7 h-7 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d={compact ? 'M13 5l7 7-7 7M5 5l7 7-7 7' : 'M11 19l-7-7 7-7m8 14l-7-7 7-7'} />
                </svg>
              </button>
            )}
          </div>

          {/* Nav Groups */}
          <nav aria-label="Admin sidebar" className="p-3 space-y-5 overflow-y-auto">
            {NAV_GROUPS.map((group) => (
              <div key={group.heading} className="space-y-1">
                {!compact && (
                  <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                    {group.heading}
                  </p>
                )}

                {group.items.map((item) => {
                  const badge = item.badgeKey ? navCounts[item.badgeKey] : null;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={onCloseMobile}
                      title={compact ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center ${
                          compact ? 'justify-center px-2' : 'justify-between px-2.5'
                        } min-h-[40px] rounded-[6px] text-[13px] font-medium ${
                          isActive
                            ? 'bg-[#14243D] text-white'
                            : 'text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={
                                isActive ? 'text-white' : 'text-[var(--text-secondary)]'
                              }
                            >
                              {item.icon}
                            </span>
                            {!compact && <span className="truncate">{item.label}</span>}
                          </div>
                          {!compact && typeof badge === 'number' && badge > 0 && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold tabular-nums ${
                                isActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border border-[var(--border)]'
                              }`}
                            >
                              {badge}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Footer Controls */}
        <div className="p-3 border-t border-[var(--border)] space-y-2.5">
          <button
            type="button"
            onClick={() => setDarkMode((prev) => !prev)}
            role="switch"
            aria-checked={darkMode}
            aria-label="Dark Mode"
            title={darkMode ? 'Disable dark mode' : 'Enable dark mode'}
            className={`w-full min-h-[38px] px-2.5 rounded-[6px] flex items-center ${
              compact ? 'justify-center' : 'justify-between'
            } text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer`}
          >
            <span className="flex items-center gap-2">
              {darkMode ? (
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
              ) : (
                <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
              )}
              {!compact && <span>Dark Mode</span>}
            </span>
            {!compact && (
              <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded border border-[var(--border)] tabular-nums">
                {darkMode ? 'ON' : 'OFF'}
              </span>
            )}
          </button>

          {!compact ? (
            <div className="p-2.5 rounded-[6px] bg-[var(--surface-subtle)] border border-[var(--border)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  navigate('/team');
                  onCloseMobile?.();
                }}
                className="min-w-0 text-left cursor-pointer"
              >
                <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                  {adminProfile?.name || 'Admin'}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] truncate">
                  {adminProfile?.role || 'Administrator'}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setToken('')}
                title="Sign out"
                aria-label="Sign out"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:text-[var(--text-error)] hover:bg-[var(--surface)] cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setToken('')}
              title="Sign out"
              aria-label="Sign out"
              className="w-full min-h-[38px] flex items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:text-[var(--text-error)] hover:bg-[var(--surface-subtle)] cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <aside className="hidden lg:block sticky top-0 h-screen shrink-0">
        {renderSidebarBody(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/40"
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            className="relative z-10 h-full"
          >
            {renderSidebarBody(true)}
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
