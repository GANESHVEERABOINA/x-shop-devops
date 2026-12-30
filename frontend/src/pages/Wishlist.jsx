import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import ProductItem from '../components/ProductItem';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const Wishlist = () => {
  const { products, wishlist, token } = useContext(ShopContext);
  useDocumentTitle('Wishlist');

  const wishlistedProducts = (products || []).filter((item) => wishlist.includes(item._id));

  return (
    <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-[#F59E0B]/35 pb-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#FBBF24]">
            Saved Pieces
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#FDE68A] mt-1">
            Wishlist
          </h1>
        </div>
        <p className="text-xs text-[#CBD5E1] tabular-nums">
          {wishlistedProducts.length} saved
        </p>
      </div>

      {!token ? (
        <div className="border border-[#F59E0B]/35 bg-[#111827] py-16 px-6 text-center space-y-4 max-w-2xl mx-auto">
          <h2 className="font-serif text-2xl font-medium text-[#FDE68A]">
            Sign in to view your wishlist
          </h2>
          <p className="text-xs text-[#CBD5E1]">
            Save pieces across your browsing session by signing in to your X-SHOP account.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center justify-center min-h-[44px] px-7 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase"
          >
            Sign In
          </Link>
        </div>
      ) : wishlistedProducts.length === 0 ? (
        <div className="border border-[#F59E0B]/35 bg-[#111827] py-20 px-6 text-center space-y-5 max-w-2xl mx-auto">
          <div className="space-y-2">
            <h2 className="font-serif text-2xl font-medium text-[#FDE68A]">
              Your wishlist is empty
            </h2>
            <p className="text-xs text-[#CBD5E1]">
              Select the heart icon on any garment to save it here for later.
            </p>
          </div>
          <Link
            to="/collection"
            onClick={() => window.scrollTo(0, 0)}
            className="inline-flex items-center justify-center min-h-[46px] px-7 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase transition-colors"
          >
            Browse Collections
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-10">
          {wishlistedProducts.map((item) => (
            <ProductItem
              key={item._id}
              id={item._id}
              image={item.image}
              name={item.name}
              price={item.price}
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

export default Wishlist;
