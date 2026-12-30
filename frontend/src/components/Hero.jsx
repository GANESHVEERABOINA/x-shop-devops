import { Link } from 'react-router-dom';

export default function Hero() {
  const base = import.meta.env.BASE_URL;
  return (
    <section className="campaign" aria-labelledby="campaign-title">
      <div className="campaign-inner max-w-store">
        <div className="campaign-copy">
          <span className="inline-flex max-w-full items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1E1B4B]/90 text-[#FDE68A] border border-[#F59E0B] text-[10px] sm:text-[11px] font-bold tracking-[0.16em] uppercase shadow-[0_0_16px_rgba(245,158,11,0.3)]">
            <svg
              className="w-4 h-4 text-[#FBBF24] shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path strokeLinecap="round" d="M12 2v4M12 18v4M2 12h4M18 12h4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M19.07 4.93l-2.83 2.83M7.76 16.24l-2.83 2.83" />
              <circle cx="12" cy="12" r="2.5" fill="currentColor" stroke="none" />
            </svg>
            <span>WELCOME 2027 — GRAND NEW YEAR GALA</span>
          </span>
          <p className="store-kicker">CELEBRATING 2027 — DEPLOYED LIVE VIA JENKINS &amp; ARGOCD</p>
          <h1
            id="campaign-title"
            className="bg-gradient-to-r from-[#FDE68A] via-[#FBBF24] to-[#F59E0B] bg-clip-text text-transparent"
          >
            Happy New<br />Year 2027.
          </h1>
          <p className="campaign-description">Midnight velvet tailoring, champagne gold celebration edits, and zero-downtime GitOps delivery.</p>
          <div className="campaign-links">
            <Link className="store-primary" to="/collection">Explore the collection</Link>
            <Link className="store-text-link" to="/collection?sort=newest">New arrivals</Link>
          </div>

        </div>
        <picture className="campaign-picture">
          <source media="(max-width: 700px)" srcSet={base + 'hero-campaign-mobile.webp'} />
          <img src={base + 'hero-campaign.webp'} alt="Two models wearing sand and charcoal tailoring against pale stone" loading="eager" decoding="async" width="1536" height="1024" />
        </picture>
      </div>
    </section>
  );
}
