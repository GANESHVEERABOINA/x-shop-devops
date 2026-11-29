import { Link } from 'react-router-dom';
import { editorialAssets } from '../assets/assets';

const CategoryShowcase = () => {
  return (
    <section aria-labelledby="categories-heading" className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8 sm:mb-10">
        <div>
          <p className="text-[11px] font-medium tracking-[0.2em] text-[#666666] uppercase">
            Departments
          </p>
          <h2 id="categories-heading" className="font-serif text-3xl sm:text-4xl font-medium text-[#262626] mt-1">
            Shop by Category
          </h2>
        </div>
        <Link
          to="/collection"
          className="text-xs font-medium tracking-[0.14em] uppercase text-[#14243D] border-b border-[#14243D] pb-0.5 self-start sm:self-auto"
        >
          View All Catalog
        </Link>
      </div>

      {/* Asymmetric Editorial Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        {/* Primary Tall Feature: Women */}
        <Link
          to="/collection?category=Women"
          onClick={() => window.scrollTo(0, 0)}
          className="group lg:col-span-6 flex flex-col border border-[#E5E5E5] bg-white overflow-hidden"
        >
          <div className="aspect-[3/4] w-full overflow-hidden bg-[#F5F5F3]">
            <img
              src={editorialAssets.women}
              alt="Women ready-to-wear collection featuring tailored midnight navy outerwear"
              width="747"
              height="1000"
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-700"
            />
          </div>
          <div className="p-5 sm:p-6 bg-white border-t border-[#E5E5E5] flex items-center justify-between gap-4 mt-auto">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#666666]">Department</p>
              <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#262626] mt-0.5">
                Women
              </h3>
            </div>
            <span className="text-xs font-medium tracking-[0.14em] uppercase text-[#14243D] group-hover:translate-x-1 transition-transform">
              Explore →
            </span>
          </div>
        </Link>

        {/* Secondary Stacked / Paired Features: Men & Kids */}
        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-2 gap-5 lg:gap-6">
          <Link
            to="/collection?category=Men"
            onClick={() => window.scrollTo(0, 0)}
            className="group grid grid-cols-1 lg:grid-cols-12 lg:h-full border border-[#E5E5E5] bg-white overflow-hidden"
          >
            <div className="lg:col-span-6 aspect-[3/4] lg:aspect-auto lg:h-full bg-[#F5F5F3] overflow-hidden">
              <img
                src={editorialAssets.men}
                alt="Men tailoring and essentials in midnight navy and grey knitwear"
                width="747"
                height="1000"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-700"
              />
            </div>
            <div className="lg:col-span-6 p-5 sm:p-6 flex flex-col justify-between bg-white">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#666666]">Department</p>
                <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#262626] mt-1">
                  Men
                </h3>
                <p className="text-xs text-[#666666] mt-2 leading-relaxed">
                  Structured layers, everyday shirts, and tailored trousers.
                </p>
              </div>
              <span className="text-xs font-medium tracking-[0.14em] uppercase text-[#14243D] mt-4 inline-block group-hover:translate-x-1 transition-transform">
                Explore →
              </span>
            </div>
          </Link>

          <Link
            to="/collection?category=Kids"
            onClick={() => window.scrollTo(0, 0)}
            className="group grid grid-cols-1 lg:grid-cols-12 lg:h-full border border-[#E5E5E5] bg-white overflow-hidden"
          >
            <div className="lg:col-span-6 aspect-[3/4] lg:aspect-auto lg:h-full bg-[#F5F5F3] overflow-hidden">
              <img
                src={editorialAssets.kids}
                alt="Kids collection featuring knit cardigans and cotton shirts"
                width="747"
                height="1000"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-700"
              />
            </div>
            <div className="lg:col-span-6 p-5 sm:p-6 flex flex-col justify-between bg-white">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#666666]">Department</p>
                <h3 className="font-serif text-2xl sm:text-3xl font-medium text-[#262626] mt-1">
                  Kids
                </h3>
                <p className="text-xs text-[#666666] mt-2 leading-relaxed">
                  Soft pure-cotton tops, knitwear, and comfortable trousers.
                </p>
              </div>
              <span className="text-xs font-medium tracking-[0.14em] uppercase text-[#14243D] mt-4 inline-block group-hover:translate-x-1 transition-transform">
                Explore →
              </span>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
};

export default CategoryShowcase;
