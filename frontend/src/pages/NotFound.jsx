import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const NotFound = () => {
  useDocumentTitle('Page Not Found');

  return (
    <div className="max-w-store mx-auto px-4 sm:px-6 lg:px-10 py-24 text-center space-y-6">
      <p className="text-[11px] font-semibold tracking-[0.22em] uppercase text-[#FBBF24]">
        Error 404
      </p>
      <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#FDE68A]">
        Page Not Found
      </h1>
      <p className="text-sm text-[#CBD5E1] max-w-md mx-auto leading-relaxed">
        The requested page could not be found. Return to the storefront or browse our current collections.
      </p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <Link
          to="/"
          className="min-h-[44px] px-7 inline-flex items-center justify-center bg-[#F59E0B] hover:bg-[#D97706] text-[#090D16] text-xs font-bold tracking-[0.14em] uppercase"
        >
          Return Home
        </Link>
        <Link
          to="/collection"
          className="min-h-[44px] px-7 inline-flex items-center justify-center border border-[#F59E0B]/45 hover:border-[#FBBF24] text-[#F8FAFC] text-xs font-medium tracking-[0.14em] uppercase"
        >
          View Collections
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
