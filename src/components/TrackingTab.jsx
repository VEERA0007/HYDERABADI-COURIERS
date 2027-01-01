import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Leaf,
  MapPin,
  MessageCircle,
  Search,
  Truck,
} from 'lucide-react';
import { ZONES } from '../data/zones.js';
import {
  buildWhatsAppLink,
  calculateCarbonSavingsKg,
  estimateDeliverySlot,
  formatINR,
  lookupZoneByPin,
  PARCEL_STATUS_LABELS,
} from '../utils/logistics.js';
import { ShipmentTimeline } from './ShipmentTimeline.jsx';
import { HyderabadiFleetMap } from './HyderabadiFleetMap.jsx';

export function TrackingTab({
  parcels = [],
  defaultPin = '500034',
  initialQuery = '',
  showMap = true,
}) {
  const [query, setQuery] = useState(initialQuery);
  const [submitted, setSubmitted] = useState(initialQuery.trim().toUpperCase());
  const [copied, setCopied] = useState(false);

  const pinZone = useMemo(() => lookupZoneByPin(submitted), [submitted]);
  const matchedParcel = useMemo(() => {
    if (!submitted || pinZone) return null;
    return parcels.find((p) => p.trackingCode?.toUpperCase() === submitted) || null;
  }, [parcels, submitted, pinZone]);

  const sampleAwb = parcels[0]?.trackingCode || '';
  const quickPins = useMemo(() => {
    const base = [defaultPin, '500034', '500039', '500049', '500074'].filter(Boolean);
    return [...new Set(base)].slice(0, 4);
  }, [defaultPin]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(query.trim().toUpperCase());
  };

  const handleCopyShare = () => {
    const url = `${window.location.origin}/track/${encodeURIComponent(submitted)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-5 no-print">
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <h2 className="text-lg font-bold tracking-tight text-slate-900">
          Track Shipment or Check PIN
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
          Search any AWB code in this workspace or enter a 6-digit Hyderabad PIN for corridor ETA and Loop A/B routing.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={sampleAwb ? `Enter AWB (e.g. ${sampleAwb}) or 6-digit PIN` : 'Enter AWB or 6-digit PIN'}
              className="glass-input w-full h-11 pl-10 pr-4 rounded-xl text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="specular-btn h-11 px-6 rounded-xl text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Track
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {sampleAwb && (
            <>
              <span>Sample AWB:</span>
              <button
                type="button"
                onClick={() => {
                  setQuery(sampleAwb);
                  setSubmitted(sampleAwb.toUpperCase());
                }}
                className="font-mono font-semibold text-orange-600 hover:underline cursor-pointer"
              >
                {sampleAwb}
              </button>
              <span className="text-slate-300">·</span>
            </>
          )}
          <span>Quick PINs:</span>
          {quickPins.map((pin) => (
            <button
              key={pin}
              type="button"
              onClick={() => {
                setQuery(pin);
                setSubmitted(pin);
              }}
              className="font-mono text-slate-700 hover:text-orange-600 underline decoration-slate-300 underline-offset-2 cursor-pointer"
            >
              {pin}
            </button>
          ))}
        </div>
      </div>

      {submitted && pinZone && (
        <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
              <MapPin className="w-4 h-4" />
              Serviceable PIN · {submitted}
            </div>
            <h3 className="text-xl font-bold text-slate-900 mt-1">
              {pinZone.id} · {pinZone.name}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 tabular-nums">
              Loop {pinZone.loop} · Store drop {pinZone.arrivalTime} · Collect {pinZone.collectTime}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="text-xs text-slate-500">Estimated delivery</div>
            <div className="text-sm font-semibold text-slate-900 mt-0.5">
              {estimateDeliverySlot(pinZone, 'NEXT_DAY')}
            </div>
            <div className="mt-2 flex items-center sm:justify-end gap-1.5 text-xs font-medium text-emerald-700 tabular-nums">
              <Leaf className="w-3.5 h-3.5" />
              ~{calculateCarbonSavingsKg(1, true)} kg CO₂ saved via EV
            </div>
          </div>
        </div>
      )}

      {submitted && !pinZone && matchedParcel && (
        <div className="glass-card rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs font-mono text-slate-500">
                AWB {matchedParcel.trackingCode} · Loop {matchedParcel.loop} · {matchedParcel.deliveryZone}
              </div>
              <h3 className="text-xl font-bold text-slate-900 mt-1">
                {PARCEL_STATUS_LABELS[matchedParcel.status] || matchedParcel.status}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                {matchedParcel.recipientName} · {matchedParcel.deliveryPin} ·{' '}
                {matchedParcel.paymentMode === 'COD'
                  ? `COD ${formatINR(matchedParcel.codAmount)}`
                  : 'Prepaid'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShare}
                className="h-9 px-3 rounded-lg glass-input text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Share'}
              </button>
              <a
                href={buildWhatsAppLink(
                  matchedParcel.recipientPhone,
                  `Update for parcel ${matchedParcel.trackingCode}: Status is ${PARCEL_STATUS_LABELS[matchedParcel.status] || matchedParcel.status}.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp
              </a>
            </div>
          </div>

          <ShipmentTimeline status={matchedParcel.status} />
        </div>
      )}

      {submitted && !pinZone && !matchedParcel && (
        <div className="glass-card rounded-2xl p-5 flex items-start gap-3">
          <Truck className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-slate-900">No shipment matched “{submitted}”</div>
            <p className="text-xs text-slate-600 mt-1">
              Check the AWB number or enter any 6-digit Hyderabad PIN code to verify corridor ETA.
            </p>
          </div>
        </div>
      )}

      {showMap && (
        <div className="space-y-4">
          <HyderabadiFleetMap parcels={parcels} compact />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {ZONES.map((z) => (
              <div key={z.id} className="glass-card rounded-2xl p-3.5 space-y-1">
                <div className="flex items-center justify-between">
                  <span
                    className="text-[10px] font-mono font-bold text-white px-2 py-0.5 rounded-md"
                    style={{ backgroundColor: z.color }}
                  >
                    {z.id}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">Loop {z.loop}</span>
                </div>
                <div className="text-xs sm:text-sm font-bold text-slate-900 pt-0.5 truncate">{z.shortName}</div>
                <div className="text-[10px] text-slate-500 tabular-nums">
                  {z.arrivalTime} · {z.collectTime}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
