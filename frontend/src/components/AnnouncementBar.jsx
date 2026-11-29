import { siteConfig } from '../config/siteConfig';

const AnnouncementBar = () => {
  return (
    <aside
      aria-label="Store shipping and client care notice"
      className="bg-[#14243D] text-white text-[10px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.14em] uppercase py-2 px-3 sm:px-4 text-center"
    >
      <p className="max-w-store mx-auto truncate">
        Standard shipping {siteConfig.currency}
        {siteConfig.standardDeliveryFee} across India &nbsp;·&nbsp; Client Care{' '}
        {siteConfig.contact.shortHours}
      </p>
    </aside>
  );
};

export default AnnouncementBar;
