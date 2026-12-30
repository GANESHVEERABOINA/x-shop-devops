import { Link } from 'react-router-dom';
import { siteConfig } from '../config/siteConfig';

const Footer = () => {
  const scrollTop = () => window.scrollTo(0, 0);

  return (
    <footer className="bg-[#060911] border-t-2 border-[#F59E0B] text-[#E2E8F0] mt-16">
      <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-4">
            <Link
              to="/"
              onClick={scrollTop}
              className="inline-block font-serif text-2xl font-semibold tracking-[0.24em] text-[#FDE68A] uppercase"
            >
              {siteConfig.storeName}
            </Link>
            <p className="text-xs text-[#CBD5E1] leading-relaxed max-w-sm">
              {siteConfig.tagline}
            </p>
          </div>

          {/* Shop Categories */}
          <div className="lg:col-span-2 space-y-3">
            <h2 className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#FBBF24]">
              Shop
            </h2>
            <ul className="space-y-2 text-xs text-[#CBD5E1]">
              <li>
                <Link to="/collection?sort=newest" onClick={scrollTop} className="hover:text-[#FBBF24]">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link to="/collection?category=Women" onClick={scrollTop} className="hover:text-[#FBBF24]">
                  Women
                </Link>
              </li>
              <li>
                <Link to="/collection?category=Men" onClick={scrollTop} className="hover:text-[#FBBF24]">
                  Men
                </Link>
              </li>
              <li>
                <Link to="/collection?category=Kids" onClick={scrollTop} className="hover:text-[#FBBF24]">
                  Kids
                </Link>
              </li>
              <li>
                <Link to="/collection" onClick={scrollTop} className="hover:text-[#FBBF24]">
                  All Collections
                </Link>
              </li>
            </ul>
          </div>

          {/* Client Services */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#FBBF24]">
              Client Services
            </h2>
            <ul className="space-y-2 text-xs text-[#CBD5E1]">
              <li>
                <Link to="/shipping" onClick={scrollTop} className="hover:text-[#FBBF24]">
                  Shipping & Returns
                </Link>
              </li>
              <li>
                <Link to="/orders" onClick={scrollTop} className="hover:text-[#FBBF24]">
                  Order History & Tracking
                </Link>
              </li>
              <li>
                <Link to="/profile" onClick={scrollTop} className="hover:text-[#FBBF24]">
                  Account & Saved Addresses
                </Link>
              </li>
              <li>
                <Link to="/contact" onClick={scrollTop} className="hover:text-[#FBBF24]">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Maison & Contact */}
          <div className="lg:col-span-3 space-y-3">
            <h2 className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#FBBF24]">
              Information & Atelier
            </h2>
            <ul className="space-y-2 text-xs text-[#CBD5E1]">
              <li>
                <Link to="/about" onClick={scrollTop} className="hover:text-[#FBBF24]">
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

        <div className="mt-12 pt-6 border-t border-[#F59E0B]/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-[11px] text-[#CBD5E1]">
          <p>© {new Date().getFullYear()} {siteConfig.storeName} — HAPPY NEW YEAR 2027. All rights reserved.</p>

          <div
            aria-label="Accepted payment methods"
            className="flex flex-wrap items-center gap-2"
          >
            <span className="text-[10px] uppercase tracking-[0.14em] text-[#FBBF24] mr-1">
              Payments
            </span>
            {siteConfig.supportedPaymentMethods.map((method) => (
              <span
                key={method.id}
                className="px-2.5 py-1 border border-[#F59E0B]/40 bg-[#111827] text-[10px] font-medium tracking-[0.08em] uppercase text-[#FDE68A]"
              >
                {method.label}
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <Link to="/privacy" onClick={scrollTop} className="hover:text-[#FBBF24]">
              Privacy Policy
            </Link>
            <Link to="/terms" onClick={scrollTop} className="hover:text-[#FBBF24]">
              Terms & Conditions
            </Link>
            <Link to="/shipping" onClick={scrollTop} className="hover:text-[#FBBF24]">
              Shipping & Returns
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
