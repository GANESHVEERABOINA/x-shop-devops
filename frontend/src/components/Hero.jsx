import { Link } from 'react-router-dom';

export default function Hero() {
  const base = import.meta.env.BASE_URL;
  return (
    <section className="campaign" aria-labelledby="campaign-title">
      <div className="campaign-inner max-w-store">
        <div className="campaign-copy">
          <p className="store-kicker"><span aria-hidden="true" />The ready-to-wear edit</p>
          <h1 id="campaign-title">Dress with<br />intention.</h1>
          <p className="campaign-description">Easy layers. Clean tailoring. Pieces that make getting dressed feel less like work.</p>
          <div className="campaign-links">
            <Link className="store-primary" to="/collection">Explore the collection <span aria-hidden="true">↗</span></Link>
            <Link className="store-text-link" to="/collection?sort=newest">New arrivals</Link>
          </div>
          <p className="campaign-index" aria-hidden="true">01 / X·SHOP EDITORIAL</p>
        </div>
        <picture className="campaign-picture">
          <source media="(max-width: 700px)" srcSet={base + 'hero-campaign-mobile.webp'} />
          <img src={base + 'hero-campaign.webp'} alt="Two models wearing sand and charcoal tailoring against pale stone" loading="eager" decoding="async" width="1536" height="1024" />
        </picture>
      </div>
    </section>
  );
}
