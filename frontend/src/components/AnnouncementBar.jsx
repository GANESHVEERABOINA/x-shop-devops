const SparkleStar = () => (
  <svg
    className="w-3.5 h-3.5 text-[#FDE68A] shrink-0"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
  </svg>
);

const AnnouncementBar = () => {
  return (
    <aside
      aria-label="Store shipping and celebration notice"
      className="bg-gradient-to-r from-[#78350F] via-[#B45309] to-[#78350F] text-[#FEF3C7] border-b-2 border-[#FBBF24] font-bold text-[10px] sm:text-[11px] tracking-[0.12em] sm:tracking-[0.14em] uppercase py-2 px-3 sm:px-4 text-center"
    >
      <p className="max-w-store mx-auto flex items-center justify-center gap-2">
        <SparkleStar />
        <span>
          HAPPY NEW YEAR 2027 GALA SALE — FLAT 27% OFF SITEWIDE | USE CODE: NY2027 | DEPLOYED LIVE ON KUBERNETES
        </span>
        <SparkleStar />
      </p>
    </aside>
  );
};

export default AnnouncementBar;
