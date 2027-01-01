import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Leaf,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  Search,
  Settings,
  Truck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { subscribeParcels } from '../services/firestoreService.js';
import { ZONES } from '../data/zones.js';
import {
  buildWhatsAppLink,
  calculateCarbonSavingsKg,
  estimateDeliverySlot,
  formatINR,
  lookupZoneByPin,
  PARCEL_STATUS_LABELS,
} from '../utils/logistics.js';
import { ShipmentTimeline } from '../components/ShipmentTimeline.jsx';
import { HyderabadiFleetMap } from '../components/HyderabadiFleetMap.jsx';
import { MobileTabBar } from '../components/MobileTabBar.jsx';
import { AppSettingsPanel } from '../components/AppSettingsPanel.jsx';
import { createDemoParcels } from '../data/demoExamples.js';

export function PublicTrackView({
  initialCode = '',
  settings = { theme: 'light', defaultPin: '500034', showCarbonOffset: true, compactTimeline: false },
  onUpdateSettings,
  onOpenPermissions,
  onReplayWelcome,
}) {
  const { user, isStaff, isDemo } = useAuth();
  const [tab, setTab] = useState('track');
  const [query, setQuery] = useState(initialCode);
  const [submitted, setSubmitted] = useState(initialCode.trim().toUpperCase());
  const [parcels, setParcels] = useState([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) {
      setParcels([]);
      return undefined;
    }
    if (isDemo) {
      setParcels(createDemoParcels());
      return undefined;
    }
    return subscribeParcels({
      uid: user.uid,
      isStaff,
      onData: setParcels,
      onError: () => setParcels([]),
    });
  }, [user, isStaff, isDemo]);

  const pinZone = useMemo(() => lookupZoneByPin(submitted), [submitted]);
  const matchedParcel = useMemo(() => {
    if (!submitted || pinZone) return null;
    return parcels.find((p) => p.trackingCode.toUpperCase() === submitted) || null;
  }, [parcels, submitted, pinZone]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(query.trim().toUpperCase());
  };

  const handleCopyShare = () => {
    const shareUrl = `${window.location.origin}/track/${encodeURIComponent(submitted)}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const trackTabs = [
    { id: 'track', label: 'Track AWB & PIN', shortLabel: 'Track', icon: Search },
    { id: 'map', label: 'Loop Network Map', shortLabel: 'Map', badge: ZONES.length, icon: MapIcon },
    { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 pb-24 md:pb-10 space-y-6">
      {/* Desktop segmented tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Track & Network
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Check Hyderabad 126-PIN ETAs, EV carbon savings, and live AWB milestones.
          </p>
        </div>
        <div className="hidden md:flex items-center gap-1 p-1 rounded-2xl glass-panel">
          {trackTabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-all ${
                  tab === t.id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'track' && (
        <div className="space-y-6">
          <div className="glass-panel rounded-3xl p-5 sm:p-8">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Track a shipment or check a PIN
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-xl">
              Enter a 6-digit Hyderabad PIN code for instant corridor ETA, or search an authorized AWB code.
            </p>

            <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter AWB (e.g. HYD-DM1X10) or 6-digit PIN (e.g. 500034)"
                  className="glass-input w-full h-12 pl-10 pr-4 rounded-xl text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="specular-btn h-12 px-6 rounded-xl text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                Track now
              </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              {isDemo && (
                <>
                  <span>Sample AWB:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('HYD-DM1X10');
                      setSubmitted('HYD-DM1X10');
                    }}
                    className="font-mono font-semibold text-orange-600 hover:text-orange-700 underline decoration-orange-300 underline-offset-2 cursor-pointer"
                  >
                    HYD-DM1X10
                  </button>
                  <span className="text-slate-300">·</span>
                </>
              )}
              <span>Quick PINs:</span>
              {['500034', '500039', '500049', '500074'].map((pin) => (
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
            <div className="glass-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
                    <MapPin className="w-4 h-4" />
                    Serviceable Hyderabad PIN · {submitted}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mt-1">
                    {pinZone.id} · {pinZone.name}
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 tabular-nums">
                    Assigned to Loop {pinZone.loop} · Morning store drop {pinZone.arrivalTime} · Reverse pickup {pinZone.collectTime}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Estimated next-day delivery</div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">
                    {estimateDeliverySlot(pinZone, 'NEXT_DAY')}
                  </div>
                  <div className="mt-2 flex items-center justify-end gap-1.5 text-xs font-medium text-emerald-700 tabular-nums">
                    <Leaf className="w-3.5 h-3.5" />
                    ~{calculateCarbonSavingsKg(1, true)} kg CO₂ saved via EV route
                  </div>
                </div>
              </div>
            </div>
          )}

          {submitted && !pinZone && matchedParcel && (
            <div className="glass-card rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-mono text-slate-500">
                    AWB {matchedParcel.trackingCode} · Loop {matchedParcel.loop} · {matchedParcel.deliveryZone}
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mt-1">
                    {PARCEL_STATUS_LABELS[matchedParcel.status] || matchedParcel.status}
                  </h2>
                  <p className="text-sm text-slate-600 mt-0.5">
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
                    {copied ? 'Link copied' : 'Share link'}
                  </button>
                  <a
                    href={buildWhatsAppLink(
                      matchedParcel.recipientPhone,
                      `Hyderabadi Couriers update for ${matchedParcel.trackingCode}: Status is ${PARCEL_STATUS_LABELS[matchedParcel.status] || matchedParcel.status}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WhatsApp update
                  </a>
                </div>
              </div>

              <ShipmentTimeline status={matchedParcel.status} />

              <div className="pt-3 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                <span>Weight: {matchedParcel.weightKg} kg · Attempts: {matchedParcel.attempts}/3</span>
                <span className="flex items-center gap-1 text-emerald-700 font-medium">
                  <Leaf className="w-3.5 h-3.5" />
                  {calculateCarbonSavingsKg(matchedParcel.weightKg, true)} kg CO₂ offset on EV loop
                </span>
              </div>
            </div>
          )}

          {submitted && !pinZone && !matchedParcel && (
            <div className="glass-card rounded-2xl p-6 flex items-start gap-3">
              <Truck className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-slate-900">No shipment matched “{submitted}”</div>
                <p className="text-xs text-slate-600 mt-1">
                  {user
                    ? 'Verify the AWB tracking code belongs to your account, or search a 6-digit Hyderabad PIN code.'
                    : 'Sign in as the seller or authorized staff to view live AWB milestones, or check any 6-digit Hyderabad PIN.'}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'map' && (
        <div className="space-y-5">
          <HyderabadiFleetMap parcels={parcels} />
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ZONES.map((z) => (
              <div key={z.id} className="glass-card rounded-2xl p-4 space-y-1">
                <div className="flex items-center justify-between">
                  <span
                    className="text-[11px] font-mono font-bold text-white px-2 py-0.5 rounded-md"
                    style={{ backgroundColor: z.color }}
                  >
                    {z.id}
                  </span>
                  <span className="text-[11px] font-mono text-slate-500">Loop {z.loop}</span>
                </div>
                <div className="text-sm font-bold text-slate-900 pt-1">{z.shortName}</div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  Drop {z.arrivalTime} · Collect {z.collectTime}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'settings' && (
        <AppSettingsPanel
          appId="track"
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onOpenPermissions={onOpenPermissions}
          onReplayWelcome={onReplayWelcome}
        />
      )}

      <MobileTabBar tabs={trackTabs} activeTab={tab} onChange={setTab} />
    </div>
  );
}
