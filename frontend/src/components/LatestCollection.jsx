import { useContext, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import ProductItem from './ProductItem';
import ProductSkeleton from './ProductSkeleton';

const LatestCollection = () => {
  const { products, productsLoading, productsRetrying, productsError, retryProducts } =
    useContext(ShopContext);

  const latestProducts = useMemo(() => (products || []).slice(0, 8), [products]);
  const showViewAll = !productsLoading && !productsError && products.length > 0;

  return (
    <section
      aria-labelledby="new-arrivals-heading"
      className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16 border-t border-[#F59E0B]/30"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8 sm:mb-10">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#FBBF24] uppercase">
            Latest Arrivals
          </p>
          <h2 id="new-arrivals-heading" className="font-serif text-3xl sm:text-4xl font-medium text-[#FDE68A] mt-1">
            New Collection
          </h2>
        </div>
        {showViewAll && (
          <Link
            to="/collection"
            onClick={() => window.scrollTo(0, 0)}
            className="text-xs font-medium tracking-[0.14em] uppercase text-[#FBBF24] border-b border-[#FBBF24] hover:text-[#FDE68A] pb-0.5 self-start sm:self-auto"
          >
            View All ({products.length})
          </Link>
        )}
      </div>

      {productsLoading ? (
        <div
          role="status"
          aria-busy="true"
          aria-label="Loading new collection"
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10"
        >
          <span className="sr-only">Loading new collection...</span>
          {Array.from({ length: 8 }).map((_, idx) => (
            <ProductSkeleton key={idx} className={idx >= 4 ? 'hidden md:flex' : ''} />
          ))}
        </div>
      ) : productsError ? (
        <div className="border border-[#F59E0B]/35 bg-[#111827] py-12 px-6 text-center space-y-4">
          <p className="text-sm font-medium text-[#F8FAFC]">
            {productsError}
          </p>
          <button
            type="button"
            onClick={retryProducts}
            disabled={productsRetrying}
            className="min-h-[44px] px-6 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {productsRetrying ? 'Trying Again...' : 'Try Again'}
          </button>
        </div>
      ) : latestProducts.length === 0 ? (
        <div className="border border-[#F59E0B]/35 bg-[#111827] py-14 px-6 text-center space-y-2">
          <p className="font-serif text-2xl text-[#FDE68A]">Catalog is currently empty</p>
          <p className="text-xs text-[#CBD5E1]">
            New seasonal garments will appear here as soon as they are published.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
          {latestProducts.map((item) => (
            <ProductItem
              key={item._id}
              id={item._id}
              image={item.image}
              name={item.name}
              price={item.price}
              category={item.category}
              soldOut={item.soldOut}
            />
          ))}
        </div>
      )}
    </section>
  );
};

export default LatestCollection;
