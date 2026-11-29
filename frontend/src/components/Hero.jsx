import { Link } from 'react-router-dom';

const Hero = () => {
  const baseUrl = import.meta.env.BASE_URL || '/';

  return (
    <section className="w-full bg-[#F5F5F3] border-b border-[#E5E5E5]">
      <div className="relative max-w-store mx-auto grid grid-cols-1 lg:grid-cols-12 lg:min-h-[calc(80svh-104px)] lg:max-h-[760px]">
        {/* Editorial Copy Column */}
        <div className="lg:col-span-5 flex flex-col justify-center px-5 sm:px-8 lg:pl-12 lg:pr-6 py-7 sm:py-12 lg:py-16 order-2 lg:order-1 bg-white lg:bg-[#F5F5F3]">
          <div className="max-w-md space-y-4 sm:space-y-5">
            <p className="text-[11px] font-medium tracking-[0.22em] text-[#14243D] uppercase">
              Season 2026 · Ready-to-Wear
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl lg:text-[54px] font-medium tracking-tight text-[#262626] leading-[1.06]">
              Architectural Essentials
            </h1>
            <p className="text-sm text-[#666666] leading-relaxed">
              Restrained silhouettes tailored for daily wear — pairing midnight navy outerwear
              with clean proportions in cotton, knit, and structured layers.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 sm:pt-2">
              <Link
                to="/collection"
                className="min-h-[44px] px-7 inline-flex items-center justify-center bg-[#14243D] hover:bg-[#0F1C30] text-white text-xs font-medium tracking-[0.16em] uppercase transition-colors"
              >
                Explore Collection
              </Link>
              <Link
                to="/collection?sort=newest"
                className="min-h-[44px] px-4 inline-flex items-center justify-center text-xs font-medium tracking-[0.14em] uppercase text-[#262626] border-b border-[#262626] hover:text-[#14243D] hover:border-[#14243D] transition-colors"
              >
                New Arrivals
              </Link>
            </div>
          </div>
        </div>

        {/* Full-Bleed Architectural Studio Photography */}
        <div className="lg:col-span-7 relative h-[38svh] min-h-[240px] max-h-[360px] sm:h-[44svh] sm:max-h-[420px] lg:h-auto lg:max-h-none overflow-hidden bg-[#DDDCD7] order-1 lg:order-2">
          <picture>
            <source
              media="(max-width: 767px)"
              srcSet={`${baseUrl}hero-campaign-mobile.webp`}
              width="770"
              height="768"
            />
            <img
              src={`${baseUrl}hero-campaign.webp`}
              alt="X·SHOP Season 2026 campaign featuring tailored midnight navy outerwear and stone trousers"
              width="1376"
              height="768"
              fetchPriority="high"
              decoding="sync"
              className="w-full h-full object-cover object-center lg:object-right"
            />
          </picture>
        </div>
      </div>
    </section>
  );
};

export default Hero;
