import { Check } from 'lucide-react';

const STEPS = [
  { key: 'BOOKED', label: 'Booked' },
  { key: 'COLLECTED', label: 'Picked up' },
  { key: 'SORTED', label: 'Night sort' },
  { key: 'IN_TRANSIT', label: 'In transit' },
  { key: 'AT_STORE', label: 'Zone store' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for drop' },
  { key: 'DELIVERED', label: 'Delivered' },
];

const ORDER = {
  BOOKED: 0,
  COLLECTED: 1,
  SORTED: 2,
  IN_TRANSIT: 3,
  AT_STORE: 4,
  OUT_FOR_DELIVERY: 5,
  FAILED_ATTEMPT: 5,
  DELIVERED: 6,
  RETURNED: 6,
};

export function ShipmentTimeline({ status, compact = false }) {
  const activeIdx = ORDER[status] ?? 0;
  const isReturned = status === 'RETURNED';
  const isFailed = status === 'FAILED_ATTEMPT';

  return (
    <div className="w-full overflow-x-auto">
      <div className={`flex items-start justify-between ${compact ? 'min-w-[420px] gap-1' : 'min-w-[520px] gap-2'}`}>
        {STEPS.map((step, idx) => {
          const isDone = idx < activeIdx || (idx === 6 && status === 'DELIVERED');
          const isCurrent = idx === activeIdx && status !== 'DELIVERED';
          const isErr = isCurrent && (isFailed || isReturned) || (idx === 6 && isReturned);

          const circleClass = isErr
            ? 'bg-red-600 text-white border-red-600'
            : isDone
            ? 'bg-[#047857] text-white border-[#047857]'
            : isCurrent
            ? 'bg-[#EA580C] text-white border-[#EA580C]'
            : 'bg-white text-slate-400 border-slate-300';

          const lineClass = idx < activeIdx ? (isReturned ? 'bg-red-400' : 'bg-[#047857]') : 'bg-slate-200';

          return (
            <div key={step.key} className="flex-1 flex flex-col items-center relative">
              {idx < STEPS.length - 1 && (
                <div
                  className={`absolute top-3 left-1/2 w-full h-0.5 ${lineClass}`}
                  aria-hidden="true"
                />
              )}
              <div
                className={`relative z-10 w-6 h-6 rounded-full border-2 flex items-center justify-center text-[10px] font-bold transition-colors ${circleClass}`}
              >
                {isDone ? <Check className="w-3.5 h-3.5" /> : idx + 1}
              </div>
              <span
                className={`mt-1.5 text-[11px] font-medium text-center leading-tight whitespace-nowrap ${
                  isErr ? 'text-red-700' : isCurrent ? 'text-[#EA580C]' : isDone ? 'text-slate-900' : 'text-slate-400'
                }`}
              >
                {idx === 6 && isReturned ? 'Returned' : idx === 5 && isFailed ? 'Retry pending' : step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
