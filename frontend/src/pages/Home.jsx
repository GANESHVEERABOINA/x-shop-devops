import Hero from '../components/Hero';
import CategoryShowcase from '../components/CategoryShowcase';
import LatestCollection from '../components/LatestCollection';
import EditorialCollections from '../components/EditorialCollections';
import BestSeller from '../components/BestSeller';
import OurPolicy from '../components/OurPolicy';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const Home = () => {
  useDocumentTitle('Contemporary Luxury Fashion');

  return (
    <div>
      <Hero />
      <CategoryShowcase />
      <LatestCollection />
      <EditorialCollections />
      <BestSeller />
      <OurPolicy />
    </div>
  );
};

export default Home;
