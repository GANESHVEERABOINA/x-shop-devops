import { editorialAssets } from '../assets/assets';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { siteConfig } from '../config/siteConfig';

const Contact = () => {
  useDocumentTitle('Contact Us');

  return (
    <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-16 space-y-12">
      <div className="border-b border-[#E5E5E5] pb-6 space-y-2">
        <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#666666]">
          Client Services
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#262626]">
          Contact {siteConfig.storeName}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5 bg-[#F5F5F3] overflow-hidden">
          <img
            src={editorialAssets.contact}
            alt="X·SHOP Client Assistance Team"
            width="387"
            height="516"
            className="w-full aspect-[3/4] object-cover object-top max-h-[500px]"
          />
        </div>

        <div className="lg:col-span-7 border border-[#E5E5E5] p-7 sm:p-10 space-y-8 bg-white">
          <div className="space-y-2">
            <p className="text-[11px] font-medium tracking-[0.18em] uppercase text-[#14243D]">
              Headquarters
            </p>
            <h2 className="font-serif text-3xl font-medium text-[#262626]">
              {siteConfig.storeName} Studio, Hyderabad
            </h2>
            <p className="text-sm text-[#666666]">
              {siteConfig.contact.address}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 border-y border-[#E5E5E5] py-6">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#666666]">Telephone</p>
              <a
                href={siteConfig.contact.phoneHref}
                className="text-sm font-medium text-[#262626] hover:text-[#14243D]"
              >
                {siteConfig.contact.phone}
              </a>
            </div>

            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#666666]">Email</p>
              <a
                href={`mailto:${siteConfig.contact.email}`}
                className="text-sm font-medium text-[#262626] hover:text-[#14243D]"
              >
                {siteConfig.contact.email}
              </a>
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#666666]">
              Support Hours
            </p>
            <p className="text-sm text-[#262626]">
              {siteConfig.contact.hours}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
