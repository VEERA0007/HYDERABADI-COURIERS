import { Package } from 'lucide-react';
import { LOGO_URL } from '../utils/logistics.js';

export function BrandMark({ size = 34, dark = false, showWordmark = true, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <span
        className="relative overflow-hidden rounded-lg bg-white border border-slate-200/80 flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <img
          src={LOGO_URL}
          alt="Hyderabadi Couriers logo"
          referrerPolicy="no-referrer"
          className="w-full h-full object-contain p-0.5"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
            const fb = e.currentTarget.nextElementSibling;
            if (fb) fb.style.display = 'flex';
          }}
        />
        <span
          className="hidden absolute inset-0 items-center justify-center bg-[#EA580C] text-white"
          aria-hidden="true"
        >
          <Package className="w-4 h-4" />
        </span>
      </span>
      {showWordmark && (
        <span
          className={`text-[17px] font-bold tracking-tight ${dark ? 'text-white' : 'text-[#0B1220]'}`}
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Hyderabadi <span className="text-[#EA580C]">Couriers</span>
        </span>
      )}
    </span>
  );
}
