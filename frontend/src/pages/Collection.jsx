import ControlIcon from '../components/ControlIcon';
import { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import ProductItem from '../components/ProductItem';
import ProductSkeleton from '../components/ProductSkeleton';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const CATEGORIES = ['Women', 'Men', 'Kids'];
const SUB_CATEGORIES = ['Topwear', 'Bottomwear', 'Winterwear'];
const PAGE_SIZE = 16;

const Collection = () => {
  const {
    products,
    productsLoading,
    productsRetrying,
    productsError,
    retryProducts,
    search,
    formatPrice,
  } = useContext(ShopContext);
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCats = useMemo(() => {
    const c = searchParams.get('category');
    return c ? c.split(',').filter(Boolean) : [];
  }, [searchParams]);

  const initialSubs = useMemo(() => {
    const s = searchParams.get('subCategory');
    return s ? s.split(',').filter(Boolean) : [];
  }, [searchParams]);

  const [selectedCategories, setSelectedCategories] = useState(initialCats);
  const [selectedSubCategories, setSelectedSubCategories] = useState(initialSubs);
  const [sortType, setSortType] = useState(searchParams.get('sort') || 'relevant');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [localQuery, setLocalQuery] = useState(searchParams.get('q') || search || '');
  const [page, setPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    setSelectedCategories(initialCats);
    setSelectedSubCategories(initialSubs);
    setSortType(searchParams.get('sort') || 'relevant');
    if (searchParams.get('q') !== null) {
      setLocalQuery(searchParams.get('q') || '');
    }
    setPage(1);
  }, [initialCats, initialSubs, searchParams]);

  const pageHeading = useMemo(() => {
    if (selectedCategories.length === 1 && selectedSubCategories.length === 1) {
      return `${selectedCategories[0]} ${selectedSubCategories[0]}`;
    }
    if (selectedCategories.length === 1) return `${selectedCategories[0]} Collection`;
    if (selectedSubCategories.length === 1) return `${selectedSubCategories[0]} Edit`;
    if (sortType === 'newest') return 'New Arrivals';
    return 'All Collections';
  }, [selectedCategories, selectedSubCategories, sortType]);

  useDocumentTitle(pageHeading);

  const catalogBounds = useMemo(() => {
    if (!products?.length) return { min: 0, max: 0 };
    const prices = products.map((p) => Number(p.price || 0)).filter((n) => n > 0);
    return {
      min: prices.length ? Math.min(...prices) : 0,
      max: prices.length ? Math.max(...prices) : 0,
    };
  }, [products]);

  const syncParams = (cats, subs, sortVal, qVal) => {
    const next = new URLSearchParams();
    if (cats.length > 0) next.set('category', cats.join(','));
    if (subs.length > 0) next.set('subCategory', subs.join(','));
    if (sortVal && sortVal !== 'relevant') next.set('sort', sortVal);
    if (qVal?.trim()) next.set('q', qVal.trim());
    setSearchParams(next, { replace: true });
  };

  const toggleCategory = (cat) => {
    const next = selectedCategories.includes(cat)
      ? selectedCategories.filter((c) => c !== cat)
      : [...selectedCategories, cat];
    setSelectedCategories(next);
    setPage(1);
    syncParams(next, selectedSubCategories, sortType, localQuery);
  };

  const toggleSubCategory = (sub) => {
    const next = selectedSubCategories.includes(sub)
      ? selectedSubCategories.filter((s) => s !== sub)
      : [...selectedSubCategories, sub];
    setSelectedSubCategories(next);
    setPage(1);
    syncParams(selectedCategories, next, sortType, localQuery);
  };

  const clearAllFilters = () => {
    setSelectedCategories([]);
    setSelectedSubCategories([]);
    setSortType('relevant');
    setInStockOnly(false);
    setMinPrice('');
    setMaxPrice('');
    setLocalQuery('');
    setPage(1);
    setSearchParams({}, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    const minVal = minPrice !== '' ? Number(minPrice) : null;
    const maxVal = maxPrice !== '' ? Number(maxPrice) : null;

    let list = (products || []).filter((item) => {
      if (selectedCategories.length > 0 && !selectedCategories.includes(item.category)) {
        return false;
      }
      if (selectedSubCategories.length > 0 && !selectedSubCategories.includes(item.subCategory)) {
        return false;
      }
      if (inStockOnly && item.soldOut) {
        return false;
      }
      const priceNum = Number(item.price || 0);
      if (minVal !== null && !Number.isNaN(minVal) && priceNum < minVal) {
        return false;
      }
      if (maxVal !== null && !Number.isNaN(maxVal) && priceNum > maxVal) {
        return false;
      }
      if (q) {
        const matches =
          item.name?.toLowerCase().includes(q) ||
          item.category?.toLowerCase().includes(q) ||
          item.subCategory?.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });

    if (sortType === 'low-high') {
      list = [...list].sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortType === 'high-low') {
      list = [...list].sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (sortType === 'newest') {
      list = [...list].sort((a, b) => Number(b.date || 0) - Number(a.date || 0));
    }
    return list;
  }, [
    products,
    selectedCategories,
    selectedSubCategories,
    inStockOnly,
    minPrice,
    maxPrice,
    localQuery,
    sortType,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const hasActiveFilters =
    selectedCategories.length > 0 ||
    selectedSubCategories.length > 0 ||
    inStockOnly ||
    minPrice !== '' ||
    maxPrice !== '' ||
    localQuery.trim() !== '';

  const filterPanelContent = (
    <div className="space-y-7">
      {/* Search inside collection */}
      <div className="space-y-2.5">
        <label
          htmlFor="collection-filter-search"
          className="block text-[11px] font-semibold tracking-[0.16em] uppercase text-[#FBBF24]"
        >
          Search
        </label>
        <input
          id="collection-filter-search"
          type="text"
          value={localQuery}
          onChange={(e) => {
            setLocalQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Keyword or silhouette..."
          className="w-full min-h-[42px] px-3 border border-[#F59E0B]/40 bg-[#111827] text-xs text-[#F8FAFC] placeholder:text-[#CBD5E1] focus:border-[#FBBF24] outline-none"
        />
      </div>

      {/* Category */}
      <fieldset className="space-y-3 border-t border-[#F59E0B]/30 pt-5">
        <legend className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#FBBF24]">
          Category
        </legend>
        <div className="space-y-1.5 pt-1">
          {CATEGORIES.map((cat) => {
            const checked = selectedCategories.includes(cat);
            return (
              <label
                key={cat}
                className="flex items-center gap-3 min-h-[36px] text-xs text-[#CBD5E1] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleCategory(cat)}
                  className="w-4 h-4 accent-[#F59E0B] cursor-pointer"
                />
                <span className={checked ? 'font-medium text-[#FDE68A]' : ''}>{cat}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Subcategory */}
      <fieldset className="space-y-3 border-t border-[#F59E0B]/30 pt-5">
        <legend className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#FBBF24]">
          Garment Type
        </legend>
        <div className="space-y-1.5 pt-1">
          {SUB_CATEGORIES.map((sub) => {
            const checked = selectedSubCategories.includes(sub);
            return (
              <label
                key={sub}
                className="flex items-center gap-3 min-h-[36px] text-xs text-[#CBD5E1] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleSubCategory(sub)}
                  className="w-4 h-4 accent-[#F59E0B] cursor-pointer"
                />
                <span className={checked ? 'font-medium text-[#FDE68A]' : ''}>{sub}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Price Filter */}
      <fieldset className="space-y-3 border-t border-[#F59E0B]/30 pt-5">
        <legend className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#FBBF24]">
          Price Range (₹)
        </legend>
        {catalogBounds.max > 0 && (
          <p className="text-[11px] text-[#CBD5E1] tabular-nums">
            Catalog range: {formatPrice(catalogBounds.min)} – {formatPrice(catalogBounds.max)}
          </p>
        )}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div>
            <label htmlFor="price-min" className="sr-only">
              Minimum price
            </label>
            <input
              id="price-min"
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Min ₹"
              className="w-full min-h-[40px] px-2.5 border border-[#F59E0B]/40 bg-[#111827] text-xs text-[#F8FAFC] placeholder:text-[#CBD5E1] tabular-nums outline-none focus:border-[#FBBF24]"
            />
          </div>
          <div>
            <label htmlFor="price-max" className="sr-only">
              Maximum price
            </label>
            <input
              id="price-max"
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="Max ₹"
              className="w-full min-h-[40px] px-2.5 border border-[#F59E0B]/40 bg-[#111827] text-xs text-[#F8FAFC] placeholder:text-[#CBD5E1] tabular-nums outline-none focus:border-[#FBBF24]"
            />
          </div>
        </div>
      </fieldset>

      {/* Availability */}
      <div className="border-t border-[#F59E0B]/30 pt-5">
        <label className="flex items-center gap-3 min-h-[36px] text-xs text-[#CBD5E1] cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              setPage(1);
            }}
            className="w-4 h-4 accent-[#F59E0B] cursor-pointer"
          />
          <span>Available in stock only</span>
        </label>
      </div>

      {hasActiveFilters && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full min-h-[42px] border border-[#F59E0B] text-xs font-semibold tracking-[0.12em] uppercase text-[#FDE68A] hover:bg-[#F59E0B] hover:text-[#090D16] transition-colors cursor-pointer"
        >
          Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-[11px] uppercase tracking-[0.14em] text-[#CBD5E1] mb-6 flex items-center gap-2">
        <Link to="/" className="hover:text-[#FBBF24]">Home</Link>
        <span aria-hidden="true">/</span>
        <span className="text-[#FDE68A]">{pageHeading}</span>
      </nav>

      {/* Header & Sort Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#F59E0B]/35">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#FDE68A]">
            {pageHeading}
          </h1>
          {!productsLoading && (
            <p className="text-xs text-[#CBD5E1] mt-1.5 tabular-nums">
              {filteredProducts.length} product{filteredProducts.length === 1 ? '' : 's'}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden min-h-[44px] px-4 border border-[#F59E0B]/40 text-xs font-medium tracking-[0.12em] uppercase text-[#F8FAFC] hover:border-[#FBBF24] flex items-center gap-2 cursor-pointer"
          >
            <span>Filters</span>
            {hasActiveFilters && (
              <span className="w-2 h-2 bg-[#FBBF24] inline-block" aria-hidden="true" />
            )}
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-[11px] uppercase tracking-[0.12em] text-[#CBD5E1] hidden sm:inline">
              Sort
            </label>
            <select
              id="sort-select"
              value={sortType}
              onChange={(e) => {
                const nextSort = e.target.value;
                setSortType(nextSort);
                setPage(1);
                syncParams(selectedCategories, selectedSubCategories, nextSort, localQuery);
              }}
              className="min-h-[44px] px-3.5 border border-[#F59E0B]/40 bg-[#111827] text-xs text-[#F8FAFC] outline-none focus:border-[#FBBF24] cursor-pointer"
            >
              <option value="relevant">Featured</option>
              <option value="newest">Newest First</option>
              <option value="low-high">Price: Low to High</option>
              <option value="high-low">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Active filter summary tags */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 py-4 border-b border-[#F59E0B]/30">
          {selectedCategories.map((c) => (
            <button
              key={`cat-${c}`}
              type="button"
              onClick={() => toggleCategory(c)}
              aria-label={`Remove category filter: ${c}`}
              className="px-3 py-1.5 border border-[#F59E0B]/40 bg-[#111827] text-[11px] text-[#FDE68A] hover:border-[#FBBF24] cursor-pointer"
            >
              {c} <ControlIcon className="ml-1 inline-block h-3 w-3" />
            </button>
          ))}
          {selectedSubCategories.map((s) => (
            <button
              key={`sub-${s}`}
              type="button"
              onClick={() => toggleSubCategory(s)}
              aria-label={`Remove garment filter: ${s}`}
              className="px-3 py-1.5 border border-[#F59E0B]/40 bg-[#111827] text-[11px] text-[#FDE68A] hover:border-[#FBBF24] cursor-pointer"
            >
              {s} <ControlIcon className="ml-1 inline-block h-3 w-3" />
            </button>
          ))}
          {inStockOnly && (
            <button
              type="button"
              onClick={() => setInStockOnly(false)}
              aria-label="Remove in-stock filter"
              className="px-3 py-1.5 border border-[#F59E0B]/40 bg-[#111827] text-[11px] text-[#FDE68A] cursor-pointer"
            >
              In Stock Only <ControlIcon className="ml-1 inline-block h-3 w-3" />
            </button>
          )}
          {(minPrice !== '' || maxPrice !== '') && (
            <button
              type="button"
              onClick={() => {
                setMinPrice('');
                setMaxPrice('');
              }}
              aria-label="Remove price filter"
              className="px-3 py-1.5 border border-[#F59E0B]/40 bg-[#111827] text-[11px] text-[#FDE68A] cursor-pointer tabular-nums"
            >
              {maxPrice === '' ? `Price from ${formatPrice(minPrice)}` : `Price: ${formatPrice(minPrice)} to ${formatPrice(maxPrice)}`} <ControlIcon className="ml-1 inline-block h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#FBBF24] underline underline-offset-4 ml-2 cursor-pointer"
          >
            Reset All
          </button>
        </div>
      )}

      {/* Main Layout: Desktop Filter Rail + Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pt-8">
        <aside aria-label="Catalog filters" className="hidden lg:block lg:col-span-3">
          {filterPanelContent}
        </aside>

        <div className="lg:col-span-9">
          {productsLoading ? (
            <div
              role="status"
              aria-busy="true"
              aria-label="Loading catalog collection"
              className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6"
            >
              <span className="sr-only">Loading collection products...</span>
              {Array.from({ length: 8 }).map((_, idx) => (
                <ProductSkeleton key={idx} className={idx >= 4 ? 'hidden md:flex' : ''} />
              ))}
            </div>
          ) : productsError ? (
            <div className="border border-[#F59E0B]/35 bg-[#111827] py-16 px-6 text-center space-y-4">
              <p className="font-serif text-2xl text-[#FDE68A]">Catalog temporarily unavailable</p>
              <p className="text-xs text-[#CBD5E1]">{productsError}</p>
              <button
                type="button"
                onClick={retryProducts}
                disabled={productsRetrying}
                className="min-h-[44px] px-6 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {productsRetrying ? 'Trying Again...' : 'Try Again'}
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="border border-[#F59E0B]/35 bg-[#111827] py-16 px-6 text-center space-y-4">
              <p className="font-serif text-2xl text-[#FDE68A]">No matching garments found</p>
              <p className="text-xs text-[#CBD5E1]">
                Adjust your filters or search criteria to view available pieces.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="min-h-[44px] px-6 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
                {paginatedProducts.map((item) => (
                  <ProductItem
                    key={item._id}
                    id={item._id}
                    name={item.name}
                    price={item.price}
                    image={item.image}
                    category={item.category}
                    soldOut={item.soldOut}
                    headingAs="h2"
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Pagination"
                  className="mt-12 pt-8 border-t border-[#F59E0B]/35 flex items-center justify-between gap-4"
                >
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo(0, 0);
                    }}
                    className="min-h-[44px] px-5 border border-[#F59E0B]/40 text-xs font-medium uppercase tracking-[0.12em] text-[#F8FAFC] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:border-[#FBBF24]"
                  >
                    Previous
                  </button>
                  <span className="text-xs text-[#CBD5E1] tabular-nums">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo(0, 0);
                    }}
                    className="min-h-[44px] px-5 border border-[#F59E0B]/40 text-xs font-medium uppercase tracking-[0.12em] text-[#F8FAFC] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed hover:border-[#FBBF24]"
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            onClick={() => setMobileFilterOpen(false)}
            className="fixed inset-0 bg-black/65"
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter collection"
            className="relative z-10 w-[85%] max-w-sm bg-[#090D16] text-[#F8FAFC] h-full border-l border-[#F59E0B]/40 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between px-5 h-16 border-b border-[#F59E0B]/35">
              <span className="font-serif text-xl font-medium text-[#FDE68A]">Filters</span>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#F8FAFC] hover:text-[#FBBF24] cursor-pointer"
              >
                <ControlIcon />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filterPanelContent}</div>
            <div className="p-5 border-t border-[#F59E0B]/35 bg-[#111827]">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="min-h-[46px] w-full bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase cursor-pointer"
              >
                Show {filteredProducts.length} Result{filteredProducts.length === 1 ? '' : 's'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Collection;
