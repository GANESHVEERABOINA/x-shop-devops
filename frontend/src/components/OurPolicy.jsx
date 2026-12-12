import { siteConfig } from '../config/siteConfig';

const OurPolicy = () => {
  const services = [
    {
      title: 'Standard Shipping',
      desc: `Flat ${siteConfig.currency}${siteConfig.standardDeliveryFee} delivery fee applied transparently across every order.`,
    },
    {
      title: 'Order Tracking & Cancellation',
      desc: 'Follow fulfillment updates in your account and cancel active orders prior to delivery.',
    },
    {
      title: 'Payment Options',
      desc: 'Checkout with Cash on Delivery, Stripe card payments (Visa, Mastercard), or Razorpay.',
    },
    {
      title: 'Client Assistance',
      desc: `Hyderabad support desk available ${siteConfig.contact.hours}.`,
    },
  ];

  return (
    <section
      aria-labelledby="services-heading"
      className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16 border-t border-[#DED6CB]"
    >
      <div className="mb-8">
        <p className="text-[11px] font-medium tracking-[0.2em] text-[#5B6472] uppercase">
          Client Services
        </p>
        <h2 id="services-heading" className="font-serif text-3xl font-medium text-[#111827] mt-1">
          The X-SHOP Experience
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#DED6CB] divide-y sm:divide-y-0 sm:divide-x divide-[#DED6CB]">
        {services.map((item) => (
          <div key={item.title} className="p-6 sm:p-7 space-y-3 bg-white">
            <h3 className="text-sm font-medium text-[#111827]">{item.title}</h3>
            <p className="text-xs text-[#5B6472] leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default OurPolicy;
