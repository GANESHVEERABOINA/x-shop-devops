import { useContext, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import ProductItem from '../components/ProductItem';
import ProductSkeleton from '../components/ProductSkeleton';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const Search = () => {
  const { products, productsLoading, productsRetrying, productsError, retryProducts, search, setSearch } =
    useContext(ShopContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || search || '');

  useDocumentTitle(query ? `Search: ${query}` : 'Search');

  useEffect(() => {
    const paramQ = searchParams.get('q');
    if (paramQ !== null) {
      setQuery(paramQ);
      setSearch(paramQ);
    }
  }, [searchParams, setSearch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    setSearch(trimmed);
    setSearchParams(trimmed ? { q: trimmed } : {}, { replace: true });
  };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products || [];
    return (products || []).filter(
      (item) =>
        item.name?.toLowerCase().includes(q) ||
        item.category?.toLowerCase().includes(q) ||
        item.subCategory?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q)
    );
  }, [products, query]);

  return (
    <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="max-w-2xl space-y-4">
        <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#666666]">
          Catalog Search
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#262626]">
          Search X·SHOP
        </h1>

        <form onSubmit={handleSubmit} className="flex items-center gap-3 pt-2">
          <label htmlFor="search-page-input" className="sr-only">
            Search products
          </label>
          <input
            id="search-page-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by garment name, category, or type..."
            className="flex-1 min-h-[46px] px-4 border border-[#E5E5E5] focus:border-[#14243D] outline-none text-sm text-[#262626]"
          />
          <button
            type="submit"
            className="min-h-[46px] px-6 bg-[#14243D] hover:bg-[#0F1C30] text-white text-xs font-medium tracking-[0.14em] uppercase cursor-pointer"
          >
            Search
          </button>
        </form>

        {!productsLoading && (
          <p className="text-xs text-[#666666] tabular-nums">
            {results.length} item{results.length === 1 ? '' : 's'}
            {query.trim() ? ` matching "${query.trim()}"` : ' in catalog'}
          </p>
        )}
      </div>

      {productsLoading ? (
        <div
          role="status"
          aria-busy="true"
          aria-label="Searching catalog"
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6"
        >
          <span className="sr-only">Searching catalog...</span>
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductSkeleton key={i} className={i >= 4 ? 'hidden md:flex' : ''} />
          ))}
        </div>
      ) : productsError ? (
        <div className="border border-[#E5E5E5] bg-[#F5F5F3] py-16 px-6 text-center space-y-4">
          <p className="font-serif text-2xl text-[#262626]">Catalog temporarily unavailable</p>
          <p className="text-xs text-[#666666]">{productsError}</p>
          <button
            type="button"
            onClick={retryProducts}
            disabled={productsRetrying}
            className="min-h-[44px] px-6 bg-[#14243D] text-white text-xs font-medium tracking-[0.14em] uppercase cursor-pointer disabled:opacity-50"
          >
            {productsRetrying ? 'Trying Again...' : 'Try Again'}
          </button>
        </div>
      ) : results.length === 0 ? (
        <div className="border border-[#E5E5E5] bg-[#F5F5F3] py-16 px-6 text-center space-y-4">
          <p className="font-serif text-2xl text-[#262626]">No results found</p>
          <p className="text-xs text-[#666666]">
            Try searching for Women, Men, Kids, Topwear, Bottomwear, or Winterwear.
          </p>
          <Link
            to="/collection"
            className="inline-flex items-center justify-center min-h-[44px] px-6 bg-[#14243D] text-white text-xs font-medium tracking-[0.14em] uppercase"
          >
            Browse All Collections
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
          {results.map((item) => (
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
      )}
    </div>
  );
};

export default Search;
