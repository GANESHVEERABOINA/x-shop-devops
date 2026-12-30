import { Link } from 'react-router-dom';

export default function Hero() {
  const base = import.meta.env.BASE_URL;
  return (
    <section className="campaign" aria-labelledby="campaign-title">
      <div className="campaign-inner max-w-store">
        <div className="campaign-copy">
          <p className="store-kicker">SEASON 2026 CAPSULE — LIVE ON KUBERNETES</p>
          <h1 id="campaign-title">Modern Craft.<br />Built to Last.</h1>
          <p className="campaign-description">Architectural silhouettes, breathable organic cottons, and automated zero-downtime delivery.</p>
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
