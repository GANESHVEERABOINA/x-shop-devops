import { useContext, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import ProductItem from './ProductItem';
import ProductSkeleton from './ProductSkeleton';

const BestSeller = () => {
  const { products, productsLoading, productsError } = useContext(ShopContext);

  const bestSellers = useMemo(
    () => (products || []).filter((item) => Boolean(item.bestseller)).slice(0, 8),
    [products]
  );

  if (!productsLoading && (productsError || bestSellers.length === 0)) return null;

  return (
    <section
      aria-labelledby="bestsellers-heading"
      className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16 border-t border-[#F59E0B]/30"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8 sm:mb-10">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] text-[#FBBF24] uppercase">
            Most Requested
          </p>
          <h2 id="bestsellers-heading" className="font-serif text-3xl sm:text-4xl font-medium text-[#FDE68A] mt-1">
            Signature Bestsellers
          </h2>
        </div>
        {!productsLoading && bestSellers.length > 0 && (
          <Link
            to="/collection"
            onClick={() => window.scrollTo(0, 0)}
            className="text-xs font-medium tracking-[0.14em] uppercase text-[#FBBF24] border-b border-[#FBBF24] hover:text-[#FDE68A] pb-0.5 self-start sm:self-auto"
          >
            Shop Bestsellers
          </Link>
        )}
      </div>

      {productsLoading ? (
        <div
          role="status"
          aria-busy="true"
          aria-label="Loading bestsellers"
          className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10"
        >
          <span className="sr-only">Loading bestsellers...</span>
          {Array.from({ length: 4 }).map((_, idx) => (
            <ProductSkeleton key={idx} className={idx >= 2 ? 'hidden md:flex' : ''} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
          {bestSellers.map((item) => (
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

export default BestSeller;
