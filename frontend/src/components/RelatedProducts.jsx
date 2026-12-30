import { useContext, useMemo } from 'react';
import { ShopContext } from '../context/shopContext';
import ProductItem from './ProductItem';

const RelatedProducts = ({ category, subCategory, currentProductId }) => {
  const { products } = useContext(ShopContext);

  const related = useMemo(() => {
    if (!products?.length) return [];
    let filtered = products.filter((item) => item._id !== currentProductId);
    if (category) {
      const sameCategory = filtered.filter((item) => item.category === category);
      if (sameCategory.length > 0) filtered = sameCategory;
    }
    if (subCategory) {
      const sameSub = filtered.filter((item) => item.subCategory === subCategory);
      if (sameSub.length > 0) filtered = sameSub;
    }
    return filtered.slice(0, 4);
  }, [products, category, subCategory, currentProductId]);

  if (related.length === 0) return null;

  return (
    <section
      aria-labelledby="related-heading"
      className="mt-16 pt-12 border-t border-[#F59E0B]/30 space-y-8"
    >
      <div>
        <p className="text-[11px] font-semibold tracking-[0.2em] text-[#FBBF24] uppercase">
          Complementary Pieces
        </p>
        <h2 id="related-heading" className="font-serif text-3xl font-medium text-[#FDE68A] mt-1">
          You May Also Like
        </h2>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-6">
        {related.map((item) => (
          <ProductItem
            key={item._id}
            id={item._id}
            name={item.name}
            price={item.price}
            image={item.image}
            category={item.category}
            soldOut={item.soldOut}
          />
        ))}
      </div>
    </section>
  );
};

export default RelatedProducts;
