import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { siteConfig } from '../config/siteConfig';

const POLICY_CONTENT = {
  shipping: {
    eyebrow: 'Client Services',
    title: 'Shipping & Order Cancellation',
    sections: [
      {
        heading: 'Standard Delivery Fee',
        body: `All orders placed through ${siteConfig.storeName} include a flat ${siteConfig.currency}${siteConfig.standardDeliveryFee} standard shipping charge displayed transparently in your shopping bag and checkout summary prior to order confirmation.`,
      },
      {
        heading: 'Order Tracking',
        body: 'Registered customers can inspect live fulfillment statuses (Order Placed, Packing, Shipped, Out for delivery, Delivered, or Cancelled) and full status timestamps from the Order History page.',
      },
      {
        heading: 'Pre-Delivery Cancellation',
        body: `Active orders may be cancelled directly from your Order History prior to delivery. Delivered orders cannot be cancelled online; contact ${siteConfig.contact.email} during support hours for assistance.`,
      },
    ],
  },
  privacy: {
    eyebrow: 'Legal Information',
    title: 'Privacy Policy',
    sections: [
      {
        heading: 'Account & Order Data',
        body: `${siteConfig.storeName} stores account registration details (name, email, hashed credentials), shopping bag items, saved shipping addresses, and order records strictly to fulfill purchases and display order history.`,
      },
      {
        heading: 'Payment Processing',
        body: `Online card and checkout payments are processed through Stripe or Razorpay integration flows. ${siteConfig.storeName} does not store raw payment card numbers in the storefront client or database.`,
      },
      {
        heading: 'Contact for Data Requests',
        body: `For inquiries regarding your stored account details or saved shipping addresses, contact ${siteConfig.contact.email} (${siteConfig.contact.hours}).`,
      },
    ],
  },
  terms: {
    eyebrow: 'Legal Information',
    title: 'Terms & Conditions',
    sections: [
      {
        heading: 'Catalog Availability & Pricing',
        body: 'All garment prices are listed in Indian Rupees (₹). Items marked as Sold Out cannot be added to the shopping bag or ordered until restocked.',
      },
      {
        heading: 'Promo Codes',
        body: 'Discount codes are validated against active promotional terms, minimum order thresholds, and usage limits at checkout.',
      },
      {
        heading: 'Order Acceptance',
        body: 'An order is confirmed upon completion of Cash on Delivery submission or successful payment verification for Stripe or Razorpay checkouts.',
      },
    ],
  },
};

const PolicyPage = ({ type = 'shipping' }) => {
  const data = POLICY_CONTENT[type] || POLICY_CONTENT.shipping;
  useDocumentTitle(data.title);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div className="border-b border-[#F59E0B]/35 pb-6 space-y-2">
        <p className="text-[11px] font-semibold tracking-[0.2em] uppercase text-[#FBBF24]">
          {data.eyebrow}
        </p>
        <h1 className="font-serif text-4xl font-medium text-[#FDE68A]">{data.title}</h1>
      </div>

      <div className="space-y-8">
        {data.sections.map((sec) => (
          <section key={sec.heading} className="space-y-2">
            <h2 className="font-serif text-2xl font-medium text-[#FDE68A]">{sec.heading}</h2>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>

      <div className="pt-6 border-t border-[#F59E0B]/35 flex flex-wrap gap-4">
        <Link
          to="/collection"
          className="inline-flex items-center justify-center min-h-[44px] px-6 bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase"
        >
          Browse Collection
        </Link>
        <Link
          to="/contact"
          className="inline-flex items-center justify-center min-h-[44px] px-6 border border-[#F59E0B]/45 hover:border-[#FBBF24] text-[#F8FAFC] text-xs font-medium tracking-[0.14em] uppercase"
        >
          Contact Support
        </Link>
      </div>
    </div>
  );
};

export default PolicyPage;
