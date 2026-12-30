import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import { PRODUCT_IMAGE_FALLBACK, handleProductImageError } from '../assets/assets';

const ProductItem = ({ id, image, name, price, category, soldOut, headingAs = 'h3' }) => {
  const { products, formatPrice, wishlist, toggleWishlist } = useContext(ShopContext);
  const Heading = headingAs;

  const images = Array.isArray(image) ? image.filter(Boolean) : [image].filter(Boolean);
  const primaryImg = images[0] || PRODUCT_IMAGE_FALLBACK;
  const secondaryImg = images.length > 1 ? images[1] : null;

  const productMeta = products.find((p) => p._id === id);
  const isSoldOut = Boolean(soldOut ?? productMeta?.soldOut);
  const itemCategory = category || productMeta?.category;
  const isWishlisted = wishlist.includes(id);

  return (
    <article className="group relative flex flex-col w-full min-w-0">
      <div className="relative w-full aspect-[3/4] bg-[#111827] border border-[#F59E0B]/30 overflow-hidden">
        <Link
          to={`/product/${id}`}
          onClick={() => window.scrollTo(0, 0)}
          className="block w-full h-full"
        >
          <img
            src={primaryImg}
            alt={name}
            loading="lazy"
            decoding="async"
            onError={handleProductImageError}
            className={`w-full h-full object-cover object-top transition-opacity duration-500 ${
              secondaryImg ? 'group-hover:opacity-0' : 'group-hover:scale-[1.03] transition-transform duration-700'
            } ${isSoldOut ? 'opacity-65 grayscale-[30%]' : ''}`}
          />
          {secondaryImg && (
            <img
              src={secondaryImg}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
              className={`absolute inset-0 w-full h-full object-cover object-top opacity-0 group-hover:opacity-100 transition-opacity duration-500 ${
                isSoldOut ? 'grayscale-[30%]' : ''
              }`}
            />
          )}
        </Link>

        {isSoldOut && (
          <span className="pointer-events-none absolute top-3 left-3 bg-[#090D16]/90 border border-[#F59E0B]/50 px-2.5 py-1 text-[10px] font-medium tracking-[0.14em] uppercase text-[#FDE68A]">
            Sold Out
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(id);
          }}
          aria-label={isWishlisted ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
          aria-pressed={isWishlisted}
          className="absolute top-1.5 right-1.5 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer transition-opacity sm:opacity-85 sm:group-hover:opacity-100"
        >
          <span className="w-8 h-8 flex items-center justify-center bg-[#090D16]/85 border border-[#F59E0B]/50 hover:border-[#FBBF24] transition-colors">
            <svg
              className={`w-4 h-4 transition-colors ${
                isWishlisted ? 'text-[#FBBF24] fill-[#FBBF24]' : 'text-[#F8FAFC] fill-none'
              }`}
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <path
                strokeLinecap="square"
                strokeLinejoin="miter"
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </svg>
          </span>
        </button>
      </div>

      <Link
        to={`/product/${id}`}
        onClick={() => window.scrollTo(0, 0)}
        className="pt-3 space-y-1 block"
      >
        {itemCategory && (
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#FBBF24]">
            {itemCategory}
          </p>
        )}
        <Heading className="text-[13px] sm:text-sm font-normal text-[#F8FAFC] truncate group-hover:text-[#FDE68A] transition-colors">
          {name}
        </Heading>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] sm:text-sm font-medium text-[#FDE68A] tabular-nums">
            {formatPrice(price)}
          </p>
          {isSoldOut && (
            <span className="text-[11px] text-[#CBD5E1]">Unavailable</span>
          )}
        </div>
      </Link>
    </article>
  );
};

export default ProductItem;
