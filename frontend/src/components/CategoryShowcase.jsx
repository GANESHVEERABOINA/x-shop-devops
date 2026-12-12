import { Link } from 'react-router-dom';
import { editorialAssets } from '../assets/assets';

const departments = [
  { name: 'Women', asset: 'women', alt: 'Woman in a tailored olive outfit', detail: 'Layers, tailoring and everyday staples' },
  { name: 'Men', asset: 'men', alt: 'Man wearing a cream shirt and dark tailoring', detail: 'Shirting, separates and structured layers' },
  { name: 'Kids', asset: 'kids', alt: 'Child in navy and camel outerwear', detail: 'Comfortable essentials for busy days' },
];

export default function CategoryShowcase() {
  return (
    <section aria-labelledby="categories-heading" className="store-departments max-w-store mx-auto px-4 sm:px-6 lg:px-10">
      <div className="store-section-head">
        <div>
          <p className="store-kicker"><span aria-hidden="true" />The departments</p>
          <h2 id="categories-heading">Find your fit.</h2>
        </div>
        <Link to="/collection" className="store-text-link">View all clothing</Link>
      </div>
      <div className="department-grid">
        {departments.map(({ name, asset, alt, detail }, index) => (
          <Link to={`/collection?category=${name}`} key={name} className="department-card group">
            <div className="department-image"><img src={editorialAssets[asset]} alt={alt} width="654" height="598" loading="lazy" decoding="async" /></div>
            <div className="department-copy">
              <div>
                <p className="department-number" aria-hidden="true">0{index + 1}</p>
                <h3>{name}</h3>
                <p>{detail}</p>
              </div>
              <span className="department-arrow" aria-hidden="true">↗</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
