import { useContext, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ShopContext } from '../context/shopContext';
import { editorialAssets } from '../assets/assets';

const EditorialCollections = () => {
  const { products } = useContext(ShopContext);

  const edits = useMemo(() => {
    const counts = { Topwear: 0, Bottomwear: 0, Winterwear: 0 };
    (products || []).forEach((p) => {
      if (counts[p.subCategory] !== undefined) counts[p.subCategory] += 1;
    });
    return [
      {
        title: 'Topwear Edit',
        subCategory: 'Topwear',
        desc: 'Fine cotton pullovers, crisp shirts, and breathable daily layers.',
        count: counts.Topwear,
      },
      {
        title: 'Bottomwear Edit',
        subCategory: 'Bottomwear',
        desc: 'Tapered tailored trousers and relaxed-fit silhouettes.',
        count: counts.Bottomwear,
      },
      {
        title: 'Winterwear Edit',
        subCategory: 'Winterwear',
        desc: 'Structured jackets and outerwear designed for transitional weather.',
        count: counts.Winterwear,
      },
    ];
  }, [products]);

  return (
    <section aria-labelledby="editorial-collections-heading" className="bg-[#0F172A] border-t border-[#F59E0B]/30">
      <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 overflow-hidden bg-[#111827] border border-[#F59E0B]/40">
          <img
            src={editorialAssets.atelier}
            alt="Two models in linen layers walking beneath sandstone arches"
            width="1152"
            height="768"
            loading="lazy"
            decoding="async"
            className="w-full aspect-[4/3] object-cover"
          />
        </div>

        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#FBBF24] uppercase">
              Curated Wardrobe
            </p>
            <h2
              id="editorial-collections-heading"
              className="font-serif text-3xl sm:text-4xl font-medium text-[#FDE68A]"
            >
              Editorial Collections
            </h2>
            <p className="text-sm text-[#CBD5E1] leading-relaxed max-w-lg">
              Explore garments organized by silhouette and purpose—built to pair cleanly
              across seasons.
            </p>
          </div>

          <div className="divide-y divide-[#F59E0B]/25 border-y border-[#F59E0B]/25">
            {edits.map((edit) => (
              <Link
                key={edit.subCategory}
                to={`/collection?subCategory=${encodeURIComponent(edit.subCategory)}`}
                onClick={() => window.scrollTo(0, 0)}
                className="group py-4 flex items-center justify-between gap-4 hover:pl-1.5 transition-all"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <h3 className="font-serif text-xl font-medium text-[#FDE68A] group-hover:text-[#FBBF24]">
                      {edit.title}
                    </h3>
                    {edit.count > 0 && (
                      <span className="text-[11px] text-[#CBD5E1] tabular-nums">
                        ({edit.count})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#CBD5E1]">{edit.desc}</p>
                </div>
                <span className="text-xs font-semibold tracking-[0.14em] uppercase text-[#FBBF24] shrink-0">
                  View
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default EditorialCollections;
