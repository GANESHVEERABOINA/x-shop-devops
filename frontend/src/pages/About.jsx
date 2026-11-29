import { Link } from 'react-router-dom';
import { editorialAssets } from '../assets/assets';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { siteConfig } from '../config/siteConfig';

const About = () => {
  useDocumentTitle(`About ${siteConfig.storeName}`);

  const pillars = [
    {
      title: 'Considered Silhouettes',
      desc: 'Ready-to-wear staples across Women, Men, and Kids focused on clean lines and wearable proportions.',
    },
    {
      title: 'Transparent Checkout',
      desc: `Flat ${siteConfig.currency}${siteConfig.standardDeliveryFee} standard delivery with Cash on Delivery, Stripe Card, and Razorpay checkout support.`,
    },
    {
      title: 'Reliable Fulfillment',
      desc: 'Track order progression directly in your account with straightforward pre-delivery cancellation.',
    },
  ];

  return (
    <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-16 space-y-14">
      <div className="border-b border-[#E5E5E5] pb-6 space-y-2">
        <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#666666]">
          Maison
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#262626]">
          About X·SHOP
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 bg-[#F5F5F3] overflow-hidden">
          <img
            src={editorialAssets.atelier}
            alt="X·SHOP studio workspace featuring tailored outerwear and folded knitwear"
            width="1120"
            height="836"
            className="w-full aspect-[4/3] object-cover"
          />
        </div>

        <div className="lg:col-span-6 space-y-5 lg:pl-4">
          <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-[#14243D]">
            Design Philosophy
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#262626] leading-tight">
            Understated wardrobe essentials built around clarity.
          </h2>
          <p className="text-sm text-[#666666] leading-relaxed">
            X·SHOP brings together clean contemporary apparel and an unhurried digital shopping
            experience—removing noise so every garment, silhouette, and fit detail stands clearly on its own.
          </p>
          <p className="text-sm text-[#666666] leading-relaxed">
            Operated from Hyderabad, India, the platform supports curated collections across Topwear,
            Bottomwear, and Winterwear with clear pricing and transparent order tracking.
          </p>
          <div className="pt-2">
            <Link
              to="/collection"
              className="inline-flex items-center justify-center min-h-[44px] px-7 bg-[#14243D] hover:bg-[#0F1C30] text-white text-xs font-medium tracking-[0.14em] uppercase transition-colors"
            >
              Explore Collections
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 border border-[#E5E5E5] divide-y md:divide-y-0 md:divide-x divide-[#E5E5E5]">
        {pillars.map((item) => (
          <div key={item.title} className="p-7 space-y-2.5 bg-white">
            <h3 className="font-serif text-2xl font-medium text-[#262626]">{item.title}</h3>
            <p className="text-xs text-[#666666] leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default About;
