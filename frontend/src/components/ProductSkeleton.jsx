const ProductSkeleton = ({ className = '' }) => {
  return (
    <div className={`flex flex-col w-full min-w-0 select-none ${className}`} aria-hidden="true">
      <div className="w-full aspect-[3/4] luxury-skeleton" />
      <div className="pt-3 space-y-1.5">
        <div className="h-2.5 w-14 luxury-skeleton" />
        <div className="h-3.5 w-4/5 luxury-skeleton" />
        <div className="h-3.5 w-1/3 luxury-skeleton" />
      </div>
    </div>
  );
};

export default ProductSkeleton;
