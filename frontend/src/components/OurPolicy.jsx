import { siteConfig } from '../config/siteConfig';

const OurPolicy = () => {
  const services = [
    {
      title: 'Standard Shipping',
      desc: `Flat ${siteConfig.currency}${siteConfig.standardDeliveryFee} delivery fee applied transparently across every order.`,
      icon: (
        <svg className="w-5 h-5 text-[#14243D]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
          <path strokeLinecap="square" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
        </svg>
      ),
    },
    {
      title: 'Order Tracking & Cancellation',
      desc: 'Follow fulfillment updates in your account and cancel active orders prior to delivery.',
      icon: (
        <svg className="w-5 h-5 text-[#14243D]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
          <path strokeLinecap="square" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      title: 'Payment Options',
      desc: 'Checkout with Cash on Delivery, Stripe card payments (Visa, Mastercard), or Razorpay.',
      icon: (
        <svg className="w-5 h-5 text-[#14243D]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
          <path strokeLinecap="square" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
        </svg>
      ),
    },
    {
      title: 'Client Assistance',
      desc: `Hyderabad support desk available ${siteConfig.contact.hours}.`,
      icon: (
        <svg className="w-5 h-5 text-[#14243D]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
          <path strokeLinecap="square" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
  ];

  return (
    <section
      aria-labelledby="services-heading"
      className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-14 sm:py-16 border-t border-[#E5E5E5]"
    >
      <div className="mb-8">
        <p className="text-[11px] font-medium tracking-[0.2em] text-[#666666] uppercase">
          Client Services
        </p>
        <h2 id="services-heading" className="font-serif text-3xl font-medium text-[#262626] mt-1">
          The X·SHOP Experience
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#E5E5E5] divide-y sm:divide-y-0 sm:divide-x divide-[#E5E5E5]">
        {services.map((item) => (
          <div key={item.title} className="p-6 sm:p-7 space-y-3 bg-white">
            <div className="w-10 h-10 bg-[#F5F5F3] flex items-center justify-center">
              {item.icon}
            </div>
            <h3 className="text-sm font-medium text-[#262626]">{item.title}</h3>
            <p className="text-xs text-[#666666] leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
};

export default OurPolicy;
