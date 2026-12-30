import ControlIcon from './ControlIcon';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import { editorialAssets } from '../assets/assets';

const GARLAND_BULBS = Array.from(
  { length: 18 },
  (_, idx) => ['#FBBF24', '#F43F5E', '#38BDF8'][idx % 3]
);

const MEGA_MENUS = {
  Women: {
    image: editorialAssets.women,
    eyebrow: 'Womenswear',
    headline: 'Tailored Outerwear & Ready-to-Wear',
    links: [
      { label: 'All Women', to: '/collection?category=Women' },
      { label: 'Topwear', to: '/collection?category=Women&subCategory=Topwear' },
      { label: 'Bottomwear', to: '/collection?category=Women&subCategory=Bottomwear' },
      { label: 'Winterwear', to: '/collection?category=Women&subCategory=Winterwear' },
    ],
  },
  Men: {
    image: editorialAssets.men,
    eyebrow: 'Menswear',
    headline: 'Structured Wool & Everyday Essentials',
    links: [
      { label: 'All Men', to: '/collection?category=Men' },
      { label: 'Topwear', to: '/collection?category=Men&subCategory=Topwear' },
      { label: 'Bottomwear', to: '/collection?category=Men&subCategory=Bottomwear' },
      { label: 'Winterwear', to: '/collection?category=Men&subCategory=Winterwear' },
    ],
  },
  Kids: {
    image: editorialAssets.kids,
    eyebrow: 'Childrenswear',
    headline: 'Refined Knitwear & Cotton Staples',
    links: [
      { label: 'All Kids', to: '/collection?category=Kids' },
      { label: 'Topwear', to: '/collection?category=Kids&subCategory=Topwear' },
      { label: 'Bottomwear', to: '/collection?category=Kids&subCategory=Bottomwear' },
      { label: 'Winterwear', to: '/collection?category=Kids&subCategory=Winterwear' },
    ],
  },
  Collections: {
    image: editorialAssets.atelier,
    eyebrow: 'Curated Edits',
    headline: 'Browse by Garment Category',
    links: [
      { label: 'All Collections', to: '/collection' },
      { label: 'Topwear Edit', to: '/collection?subCategory=Topwear' },
      { label: 'Bottomwear Edit', to: '/collection?subCategory=Bottomwear' },
      { label: 'Winterwear Edit', to: '/collection?subCategory=Winterwear' },
    ],
  },
};

const Navbar = () => {
  const {
    products,
    search,
    setSearch,
    getCartCount,
    openBag,
    navigate,
    token,
    setToken,
    setCartItems,
    userData,
    wishlist,
    formatPrice,
  } = useContext(ShopContext);

  const [activeMega, setActiveMega] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(null);

  const headerRef = useRef(null);
  const profileRef = useRef(null);
  const searchInputRef = useRef(null);
  const closeTimerRef = useRef(null);

  const cartCount = getCartCount();
  const wishCount = wishlist ? wishlist.length : 0;

  useEffect(() => {
    const onOutsideClick = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setActiveMega(null);
        setSearchOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveMega(null);
        setProfileOpen(false);
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      window.removeEventListener('keydown', onKeyDown);
      clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  const suggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q || !products?.length) return [];
    return products
      .filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.category?.toLowerCase().includes(q) ||
          p.subCategory?.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [products, search]);

  const openMegaMenu = (key) => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    setActiveMega(key);
    setSearchOpen(false);
    setProfileOpen(false);
  };

  const scheduleCloseMega = () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => setActiveMega(null), 140);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = search.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const handleLogout = () => {
    setProfileOpen(false);
    setMobileOpen(false);
    localStorage.removeItem('token');
    setToken('');
    setCartItems({});
    navigate('/login');
  };

  const topNavItems = [
    { label: 'New Arrivals', to: '/collection?sort=newest', megaKey: null },
    { label: 'Women', to: '/collection?category=Women', megaKey: 'Women' },
    { label: 'Men', to: '/collection?category=Men', megaKey: 'Men' },
    { label: 'Kids', to: '/collection?category=Kids', megaKey: 'Kids' },
    { label: 'Collections', to: '/collection', megaKey: 'Collections' },
  ];

  return (
    <header
      ref={headerRef}
      onMouseLeave={scheduleCloseMega}
      className="sticky top-0 z-40 w-full bg-[#090D16]/95 backdrop-blur border-b-2 border-[#F59E0B] text-[#F8FAFC]"
    >
      <div className="max-w-store mx-auto px-2.5 min-[375px]:px-4 sm:px-6 lg:px-10 h-16 lg:h-[72px] flex items-center justify-between gap-1 min-[375px]:gap-2 sm:gap-4">
        {/* Left: Mobile Menu Button + Desktop Navigation */}
        <div className="flex items-center gap-1 sm:gap-2 lg:flex-1">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className="lg:hidden min-w-[44px] min-h-[44px] -ml-1.5 min-[375px]:-ml-2 flex items-center justify-center text-[#F8FAFC] hover:text-[#FBBF24] cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="square" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-3 xl:gap-6">
            {topNavItems.map((item) => {
              const isMegaOpen = item.megaKey && activeMega === item.megaKey;
              return (
                <div
                  key={item.label}
                  onMouseEnter={() => (item.megaKey ? openMegaMenu(item.megaKey) : setActiveMega(null))}
                  className="relative py-2"
                >
                  <NavLink
                    to={item.to}
                    onClick={() => setActiveMega(null)}
                    aria-expanded={item.megaKey ? Boolean(isMegaOpen) : undefined}
                    className={`text-[11px] xl:text-xs font-semibold tracking-[0.08em] uppercase whitespace-nowrap transition-colors pb-1 border-b ${
                      isMegaOpen
                        ? 'text-[#FBBF24] border-[#FBBF24]'
                        : 'text-[#F8FAFC] border-transparent hover:text-[#FBBF24] hover:border-[#FBBF24]/60'
                    }`}
                  >
                    {item.label}
                  </NavLink>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Center: Architectural Wordmark + 2027 Edition Badge */}
        <div className="shrink-0">
          <Link
            to="/"
            onClick={() => {
              setActiveMega(null);
              window.scrollTo(0, 0);
            }}
            aria-label="X-SHOP Home"
            className="inline-flex flex-col sm:flex-row items-center gap-0.5 sm:gap-2 group py-1"
          >
            <span className="store-brand text-[21px] sm:text-[28px] leading-none text-[#F8FAFC] group-hover:text-[#FDE68A] transition-colors">
              X-SHOP
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#1E1B4B] text-[#FDE68A] border border-[#F59E0B] text-[9px] sm:text-[10px] font-bold tracking-[0.14em] uppercase shadow-[0_0_10px_rgba(251,191,36,0.35)] whitespace-nowrap">
              2027 EDITION
            </span>
          </Link>
        </div>

        {/* Right: Search, Account, Wishlist, Shopping Bag */}
        <div className="flex items-center justify-end gap-0 min-[375px]:gap-1 sm:gap-2 lg:flex-1">
          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => !prev);
              setActiveMega(null);
              setProfileOpen(false);
            }}
            aria-label="Toggle product search"
            aria-expanded={searchOpen}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#F8FAFC] hover:text-[#FBBF24] transition-colors cursor-pointer"
          >
            <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="square" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
            </svg>
          </button>

          {token ? (
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setSearchOpen(false);
                  setActiveMega(null);
                }}
                aria-label={userData?.name ? `${userData.name.split(' ')[0]} — Account menu` : 'Account menu'}
                aria-expanded={profileOpen}
                className="min-w-[44px] min-h-[44px] px-1 min-[375px]:px-1.5 flex items-center justify-center gap-1.5 text-[#F8FAFC] hover:text-[#FBBF24] transition-colors cursor-pointer"
              >
                <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="square" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                </svg>
                <span className="hidden xl:inline text-[11px] font-medium tracking-[0.1em] uppercase max-w-[84px] truncate">
                  {userData?.name ? userData.name.split(' ')[0] : 'Account'}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-1 w-56 bg-[#111827] border border-[#F59E0B]/40 shadow-lg p-2 z-50">
                  <div className="px-3 py-2.5 border-b border-[#F59E0B]/30 mb-1">
                    <p className="text-xs font-semibold text-[#FDE68A] truncate">
                      {userData?.name || 'Member Account'}
                    </p>
                    {userData?.email && (
                      <p className="text-[11px] text-[#CBD5E1] truncate mt-0.5">{userData.email}</p>
                    )}
                  </div>
                  <div className="flex flex-col text-xs">
                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="px-3 py-2.5 text-[#F8FAFC] hover:bg-[#1E293B] hover:text-[#FBBF24] transition-colors"
                    >
                      My Profile & Addresses
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setProfileOpen(false)}
                      className="px-3 py-2.5 text-[#F8FAFC] hover:bg-[#1E293B] hover:text-[#FBBF24] transition-colors"
                    >
                      Order History
                    </Link>
                    <Link
                      to="/wishlist"
                      onClick={() => setProfileOpen(false)}
                      className="px-3 py-2.5 text-[#F8FAFC] hover:bg-[#1E293B] hover:text-[#FBBF24] transition-colors"
                    >
                      Wishlist ({wishCount})
                    </Link>
                    <div className="my-1 border-t border-[#F59E0B]/30" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="text-left px-3 py-2.5 text-[#FDA4AF] hover:bg-[#1E293B] font-medium transition-colors cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              aria-label="Sign in"
              className="min-w-[44px] min-h-[44px] px-1 min-[375px]:px-1.5 flex items-center justify-center gap-1.5 text-[#F8FAFC] hover:text-[#FBBF24] transition-colors"
            >
              <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="square" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
              <span className="hidden xl:inline text-[11px] font-medium tracking-[0.1em] uppercase">
                Sign In
              </span>
            </Link>
          )}

          <Link
            to="/wishlist"
            aria-label={`Wishlist (${wishCount} items)`}
            className="relative hidden sm:flex min-w-[44px] min-h-[44px] items-center justify-center text-[#F8FAFC] hover:text-[#FBBF24] transition-colors"
          >
            <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="square" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
            {wishCount > 0 && (
              <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 bg-[#F59E0B] text-[#090D16] text-[9px] font-bold flex items-center justify-center tabular-nums">
                {wishCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={openBag}
            aria-label={`Open shopping bag (${cartCount} items)`}
            className="relative min-w-[44px] min-h-[44px] px-1 min-[375px]:px-1.5 flex items-center justify-center gap-1 min-[375px]:gap-1.5 text-[#F8FAFC] hover:text-[#FBBF24] transition-colors cursor-pointer"
          >
            <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="square" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
            </svg>
            <span className="text-[11px] font-medium tracking-[0.06em] tabular-nums">
              ({cartCount})
            </span>
          </button>
        </div>
      </div>

      {/* Desktop Mega Menu Panel */}
      {activeMega && MEGA_MENUS[activeMega] && (
        <div
          onMouseEnter={() => {
            if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
          }}
          className="hidden lg:block absolute inset-x-0 top-full bg-[#0F172A] border-b-2 border-[#F59E0B] shadow-xl z-30"
        >
          <div className="max-w-store mx-auto px-10 py-8 grid grid-cols-12 gap-8 items-center">
            <div className="col-span-4 space-y-4">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#FBBF24]">
                {MEGA_MENUS[activeMega].eyebrow}
              </p>
              <h2 className="font-serif text-2xl font-medium text-[#FDE68A]">
                {MEGA_MENUS[activeMega].headline}
              </h2>
              <ul className="space-y-2 pt-1">
                {MEGA_MENUS[activeMega].links.map((lnk) => (
                  <li key={lnk.to}>
                    <Link
                      to={lnk.to}
                      onClick={() => setActiveMega(null)}
                      className="inline-block text-sm text-[#F8FAFC] hover:text-[#FBBF24] hover:underline underline-offset-4 py-1"
                    >
                      {lnk.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-5 space-y-2.5">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#FBBF24]">
                Discover
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <Link
                  to="/collection?sort=newest"
                  onClick={() => setActiveMega(null)}
                  className="p-4 bg-[#111827] border border-[#F59E0B]/30 hover:border-[#FBBF24] transition-colors"
                >
                  <p className="font-medium text-[#FDE68A]">New Arrivals</p>
                  <p className="text-[#CBD5E1] mt-1">Latest additions to the catalog</p>
                </Link>
                <Link
                  to="/collection"
                  onClick={() => setActiveMega(null)}
                  className="p-4 bg-[#111827] border border-[#F59E0B]/30 hover:border-[#FBBF24] transition-colors"
                >
                  <p className="font-medium text-[#FDE68A]">Full Catalog</p>
                  <p className="text-[#CBD5E1] mt-1">Filter by category, size, and price</p>
                </Link>
              </div>
            </div>

            <div className="col-span-3 flex justify-end">
              <Link
                to={MEGA_MENUS[activeMega].links[0].to}
                onClick={() => setActiveMega(null)}
                className="block w-44 aspect-[3/4] bg-[#111827] border border-[#F59E0B]/40 overflow-hidden"
              >
                <img
                  src={MEGA_MENUS[activeMega].image}
                  alt={MEGA_MENUS[activeMega].eyebrow}
                  width={activeMega === 'Collections' ? 1120 : 747}
                  height={activeMega === 'Collections' ? 836 : 1000}
                  decoding="async"
                  className="w-full h-full object-cover object-top"
                />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Expandable Search Bar with Live Catalog Suggestions */}
      {searchOpen && (
        <div className="border-t border-[#F59E0B]/35 bg-[#0F172A]">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 space-y-3">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-3">
              <label htmlFor="store-global-search" className="sr-only">
                Search catalog
              </label>
              <div className="flex-1 flex items-center gap-3 border-b border-[#F59E0B]/60 pb-2">
                <svg className="w-4 h-4 text-[#FBBF24] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="square" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
                </svg>
                <input
                  id="store-global-search"
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search garments, categories, or silhouettes..."
                  className="w-full bg-transparent outline-none text-sm text-[#F8FAFC] placeholder:text-[#CBD5E1]"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="text-xs text-[#CBD5E1] hover:text-[#FBBF24] cursor-pointer px-1"
                  >
                    Clear
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="min-h-[40px] px-5 bg-[#F59E0B] text-[#090D16] text-xs font-bold tracking-[0.12em] uppercase hover:bg-[#D97706] transition-colors cursor-pointer"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#CBD5E1] hover:text-[#FBBF24] cursor-pointer"
              >
                <ControlIcon />
              </button>
            </form>

            {suggestions.length > 0 && (
              <div className="divide-y divide-[#F59E0B]/20 border border-[#F59E0B]/35 bg-[#111827]">
                {suggestions.map((item) => {
                  const thumb = Array.isArray(item.image) ? item.image[0] : item.image;
                  return (
                    <Link
                      key={item._id}
                      to={`/product/${item._id}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-[#1E293B] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {thumb && (
                          <img
                            src={thumb}
                            alt=""
                            className="w-10 h-12 object-cover object-top bg-[#1E293B] shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#F8FAFC] truncate">{item.name}</p>
                          <p className="text-[11px] text-[#CBD5E1]">
                            {item.category} · {item.subCategory}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-medium text-[#FDE68A] tabular-nums shrink-0">
                        {formatPrice(item.price)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer (< lg) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/65"
            aria-hidden="true"
          />
          <nav
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="relative z-10 w-[85%] max-w-sm bg-[#090D16] h-full border-r border-[#F59E0B]/40 flex flex-col justify-between overflow-y-auto text-[#F8FAFC]"
          >
            <div>
              <div className="flex items-center justify-between px-5 h-16 border-b border-[#F59E0B]/35">
                <span className="font-serif text-xl font-semibold tracking-[0.22em] text-[#FDE68A]">
                  X-SHOP
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#F8FAFC] hover:text-[#FBBF24] cursor-pointer"
                >
                  <ControlIcon />
                </button>
              </div>

              <div className="p-5 border-b border-[#F59E0B]/30">
                <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 border border-[#F59E0B]/40 bg-[#111827] px-3 py-2">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search catalog..."
                    className="w-full bg-transparent outline-none text-sm text-[#F8FAFC] placeholder:text-[#CBD5E1]"
                  />
                  <button
                    type="submit"
                    className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#FBBF24] cursor-pointer"
                  >
                    Go
                  </button>
                </form>
              </div>

              <div className="divide-y divide-[#F59E0B]/20 px-5">
                {topNavItems.map((item) => {
                  const hasSub = Boolean(item.megaKey && MEGA_MENUS[item.megaKey]);
                  const expanded = mobileExpanded === item.label;
                  return (
                    <div key={item.label} className="py-2">
                      <div className="flex items-center justify-between">
                        <Link
                          to={item.to}
                          onClick={() => setMobileOpen(false)}
                          className="min-h-[44px] flex items-center text-xs font-medium tracking-[0.14em] uppercase text-[#F8FAFC] hover:text-[#FBBF24] flex-1"
                        >
                          {item.label}
                        </Link>
                        {hasSub && (
                          <button
                            type="button"
                            onClick={() => setMobileExpanded(expanded ? null : item.label)}
                            aria-expanded={expanded}
                            aria-label={`Toggle ${item.label} submenu`}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#FBBF24] cursor-pointer"
                          >
                            <ControlIcon name={expanded ? "minus" : "plus"} />
                          </button>
                        )}
                      </div>

                      {hasSub && expanded && (
                        <ul className="pl-3 pb-2 space-y-1">
                          {MEGA_MENUS[item.megaKey].links.map((lnk) => (
                            <li key={lnk.to}>
                              <Link
                                to={lnk.to}
                                onClick={() => setMobileOpen(false)}
                                className="block py-2 text-xs text-[#CBD5E1] hover:text-[#FBBF24]"
                              >
                                {lnk.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-5 border-t border-[#F59E0B]/35 bg-[#111827] space-y-2.5 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/wishlist"
                  onClick={() => setMobileOpen(false)}
                  className="min-h-[44px] flex items-center justify-center border border-[#F59E0B]/40 bg-[#1E293B] text-[#F8FAFC] font-medium"
                >
                  Wishlist ({wishCount})
                </Link>
                <Link
                  to={token ? '/orders' : '/login'}
                  onClick={() => setMobileOpen(false)}
                  className="min-h-[44px] flex items-center justify-center border border-[#F59E0B]/40 bg-[#1E293B] text-[#F8FAFC] font-medium"
                >
                  {token ? 'Orders' : 'Sign In'}
                </Link>
              </div>
              {token ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="min-h-[44px] flex items-center justify-center bg-[#F59E0B] text-[#090D16] font-bold"
                  >
                    Account
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="min-h-[44px] border border-[#F59E0B]/40 bg-[#1E293B] text-[#FDA4AF] font-medium cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <Link
                  to="/collection"
                  onClick={() => setMobileOpen(false)}
                  className="min-h-[44px] flex items-center justify-center bg-[#F59E0B] text-[#090D16] font-bold uppercase tracking-[0.12em]"
                >
                  Shop Collection
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}

      {/* New Year String-Light Garland */}
      <div
        aria-hidden="true"
        className="w-full flex justify-around items-center py-1 bg-[#0F172A] border-t border-[#F59E0B]/30 overflow-hidden"
      >
        {GARLAND_BULBS.map((color, idx) => (
          <span
            key={idx}
            className={`festive-bulb w-2 h-2 ${idx % 2 === 0 ? 'rounded-full' : 'rotate-45 rounded-[1px]'}`}
            style={{
              backgroundColor: color,
              boxShadow: `0 0 8px ${color}`,
              animationDelay: `${(idx % 6) * 0.28}s`,
            }}
          />
        ))}
      </div>
    </header>
  );
};

export default Navbar;
