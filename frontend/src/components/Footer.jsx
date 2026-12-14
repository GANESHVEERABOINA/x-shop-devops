import { Link } from 'react-router-dom';
import { siteConfig } from '../config/siteConfig';

const Footer = () => {
  const scrollTop = () => window.scrollTo(0, 0);

  return (
    <footer className="bg-[#F1EDE5] border-t border-[#DED6CB] text-[#111827] mt-16">
      <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-4">
            <Link
              to="/"
              onClick={scrollTop}
              className="inline-block font-serif text-2xl font-semibold tracking-[0.24em] text-[#111827] uppercase"
            >
              {siteConfig.storeName}
            </Link>
            <p className="text-xs text-[#5B6472] leading-relaxed max-w-sm">
              {siteConfig.tagline}
            </p>
          </div>

          {/* Shop Categories */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#111827]">
              Shop
            </h2>
            <ul className="space-y-2 text-xs text-[#5B6472]">
              <li>
                <Link to="/collection?sort=newest" onClick={scrollTop} className="hover:text-[#111827]">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link to="/collection?category=Women" onClick={scrollTop} className="hover:text-[#111827]">
                  Women
                </Link>
              </li>
              <li>
                <Link to="/collection?category=Men" onClick={scrollTop} className="hover:text-[#111827]">
                  Men
                </Link>
              </li>
              <li>
                <Link to="/collection?category=Kids" onClick={scrollTop} className="hover:text-[#111827]">
                  Kids
                </Link>
              </li>
              <li>
                <Link to="/collection" onClick={scrollTop} className="hover:text-[#111827]">
                  All Collections
                </Link>
              </li>
            </ul>
          </div>

          {/* Client Services */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#111827]">
              Client Services
            </h2>
            <ul className="space-y-2 text-xs text-[#5B6472]">
              <li>
                <Link to="/shipping" onClick={scrollTop} className="hover:text-[#111827]">
                  Shipping & Returns
                </Link>
              </li>
              <li>
                <Link to="/orders" onClick={scrollTop} className="hover:text-[#111827]">
                  Order History & Tracking
                </Link>
              </li>
              <li>
                <Link to="/profile" onClick={scrollTop} className="hover:text-[#111827]">
                  Account & Saved Addresses
                </Link>
              </li>
              <li>
                <Link to="/contact" onClick={scrollTop} className="hover:text-[#111827]">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Maison & Contact */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#111827]">
              Information & Atelier
            </h2>
            <ul className="space-y-2 text-xs text-[#5B6472]">
              <li>
                <Link to="/about" onClick={scrollTop} className="hover:text-[#111827]">
                  About X-SHOP
                </Link>
              </li>
              <li>{siteConfig.contact.phone}</li>
              <li>{siteConfig.contact.email}</li>
              <li>{siteConfig.contact.cityLine}</li>
              <li className="text-[11px]">{siteConfig.contact.hours}</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#DED6CB] flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-[11px] text-[#5B6472]">
          <p>© {new Date().getFullYear()} {siteConfig.storeName}. All rights reserved.</p>

          <div
            aria-label="Accepted payment methods"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="text-[10px] uppercase tracking-[0.14em] text-[#5B6472] mr-1">
              Payments
            </span>
            {siteConfig.supportedPaymentMethods.map((method) => (
              <span
                key={method.id}
                className="px-2.5 py-1 border border-[#DED6CB] bg-white text-[10px] font-medium tracking-[0.08em] uppercase text-[#111827]"
              >
                {method.label}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <Link to="/privacy" onClick={scrollTop} className="hover:text-[#111827]">
              Privacy Policy
            </Link>
            <Link to="/terms" onClick={scrollTop} className="hover:text-[#111827]">
              Terms & Conditions
            </Link>
            <Link to="/shipping" onClick={scrollTop} className="hover:text-[#111827]">
              Shipping & Returns
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
