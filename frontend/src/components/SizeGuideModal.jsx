import { useEffect, useRef } from 'react';

const SIZE_ROWS = [
  { size: 'XS', chest: '34–36 in / 86–91 cm', waist: '27–29 in / 69–74 cm', hip: '35–37 in / 89–94 cm' },
  { size: 'S', chest: '36–38 in / 91–97 cm', waist: '29–31 in / 74–79 cm', hip: '37–39 in / 94–99 cm' },
  { size: 'M', chest: '38–40 in / 97–102 cm', waist: '31–33 in / 79–84 cm', hip: '39–41 in / 99–104 cm' },
  { size: 'L', chest: '40–42 in / 102–107 cm', waist: '33–35 in / 84–89 cm', hip: '41–43 in / 104–109 cm' },
  { size: 'XL', chest: '42–44 in / 107–112 cm', waist: '35–37 in / 89–94 cm', hip: '43–45 in / 109–114 cm' },
  { size: 'XXL', chest: '44–46 in / 112–117 cm', waist: '37–39 in / 94–99 cm', hip: '45–47 in / 114–119 cm' },
];

const SizeGuideModal = ({ isOpen, onClose }) => {
  const closeRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    closeRef.current?.focus();
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14243D]/35"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="size-guide-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white border border-[#E5E5E5] p-6 sm:p-8 shadow-lg space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E5] pb-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#666666]">
              Fit Reference
            </p>
            <h2
              id="size-guide-title"
              className="font-serif text-2xl sm:text-3xl font-medium text-[#262626] mt-1"
            >
              General Garment Size Guide
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-[#E5E5E5] text-[#262626] hover:border-[#262626] transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        <p className="text-xs text-[#666666] leading-relaxed">
          Measurements below represent standard ready-to-wear body proportions for reference.
          Individual garment drape may vary by silhouette and fabric weight.
        </p>

        <div className="overflow-x-auto border border-[#E5E5E5]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F5F5F3] border-b border-[#E5E5E5] text-[11px] uppercase tracking-[0.1em] text-[#262626]">
                <th className="py-3 px-4 font-semibold">Size</th>
                <th className="py-3 px-4 font-semibold">Chest</th>
                <th className="py-3 px-4 font-semibold">Waist</th>
                <th className="py-3 px-4 font-semibold">Hip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5] tabular-nums">
              {SIZE_ROWS.map((row) => (
                <tr key={row.size} className="hover:bg-[#F5F5F3]/60">
                  <td className="py-3 px-4 font-semibold text-[#14243D]">{row.size}</td>
                  <td className="py-3 px-4 text-[#262626]">{row.chest}</td>
                  <td className="py-3 px-4 text-[#262626]">{row.waist}</td>
                  <td className="py-3 px-4 text-[#262626]">{row.hip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SizeGuideModal;
