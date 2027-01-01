import { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  LocateFixed,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  QrCode,
  Settings,
  ShieldAlert,
  Truck,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import {
  completeParcelDelivery,
  createPaymentRecord,
  failParcelDelivery,
  startParcelDelivery,
  subscribeRiderParcels,
} from '../services/firestoreService.js';
import {
  buildWhatsAppLink,
  calculateRiderEarnings,
  formatINR,
  generateUtrRef,
  loadOfflineQueue,
  MAX_DELIVERY_ATTEMPTS,
  PARCEL_STATUS_LABELS,
  RIDER_CASH_LIMIT_INR,
  RIDER_PAY_PER_PARCEL,
  saveOfflineQueue,
} from '../utils/logistics.js';
import { ZONES } from '../data/zones.js';
import { createDemoParcels } from '../data/demoExamples.js';
import { MobileTabBar } from '../components/MobileTabBar.jsx';
import { AppSettingsPanel } from '../components/AppSettingsPanel.jsx';
import { TrackingTab } from '../components/TrackingTab.jsx';

const RIDER_QUEUE_KEY = 'hc_rider_offline_v1';
const FAIL_REASONS = [
  'Customer unavailable',
  'Phone unreachable',
  'Address incomplete',
  'Asked for next-day delivery',
  'Refused delivery',
];

export function RiderApp({
  settings = { theme: 'light', defaultCodMode: 'UPI', autoRainBonus: false, whatsappAutoOtp: true },
  onUpdateSettings,
  onOpenPermissions,
  onReplayWelcome,
}) {
  const { user, isStaff, staffZone, isDemo } = useAuth();
  const [zoneFilter, setZoneFilter] = useState(
    !isDemo && staffZone && staffZone !== 'HUB' ? staffZone : 'ALL'
  );
  const [tab, setTab] = useState('stops');
  const [parcels, setParcels] = useState([]);
  const [activeParcel, setActiveParcel] = useState(null);
  const [otpInput, setOtpInput] = useState('');
  const [codMode, setCodMode] = useState(settings.defaultCodMode || 'UPI');
  const [failReason, setFailReason] = useState(FAIL_REASONS[0]);
  const [photoPreview, setPhotoPreview] = useState('');
  const [geoTag, setGeoTag] = useState('');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  // Shift & incentive state
  const [checkedIn, setCheckedIn] = useState(false);
  const [rainIncentive, setRainIncentive] = useState(Boolean(settings.autoRainBonus));
  const [offlineQueue, setOfflineQueue] = useState(() => loadOfflineQueue(RIDER_QUEUE_KEY));

  useEffect(() => {
    if (!user) return undefined;
    if (isDemo) {
      setParcels(createDemoParcels());
      return undefined;
    }
    return subscribeRiderParcels({
      uid: user.uid,
      isStaff,
      onData: setParcels,
    });
  }, [user, isStaff, isDemo]);

  const activeStops = useMemo(
    () =>
      parcels.filter(
        (p) =>
          ['AT_STORE', 'OUT_FOR_DELIVERY', 'FAILED_ATTEMPT'].includes(p.status) &&
          (zoneFilter === 'ALL' || p.deliveryZone === zoneFilter)
      ),
    [parcels, zoneFilter]
  );

  const delivered = useMemo(() => parcels.filter((p) => p.status === 'DELIVERED'), [parcels]);
  const cashCollected = useMemo(
    () =>
      delivered
        .filter((p) => p.paymentMode === 'COD' && p.codCollectedMode === 'CASH')
        .reduce((s, p) => s + (Number(p.codAmount) || 0), 0),
    [delivered]
  );
  const cashLimitPct = Math.min(100, Math.round((cashCollected / RIDER_CASH_LIMIT_INR) * 100));
  const basePay = calculateRiderEarnings(delivered.length);
  const bonusPay = rainIncentive ? delivered.length * 10 : 0;

  const captureGeo = () => {
    if (!navigator.geolocation) {
      setGeoTag('GPS unavailable');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoTag(`${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
      },
      () => setGeoTag('GPS permission denied')
    );
  };

  const handlePhotoPick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhotoPreview(url);
  };

  const handleStart = async (p) => {
    try {
      if (isDemo) {
        setParcels((prev) =>
          prev.map((item) =>
            item.id === p.id ? { ...item, status: 'OUT_FOR_DELIVERY' } : item
          )
        );
      } else {
        await startParcelDelivery({
          parcelId: p.id,
          riderId: user.uid,
          riderName: user.displayName || 'Rider',
        });
      }
      setNotice({ type: 'ok', text: `${p.trackingCode} marked out for delivery.` });
    } catch (e) {
      setNotice({ type: 'error', text: e?.message || 'Could not start delivery.' });
    }
  };

  const handleCompleteDelivery = async () => {
    if (!activeParcel) return;
    if (otpInput.trim() !== String(activeParcel.otp)) {
      setNotice({ type: 'error', text: `Invalid OTP. Check the 4-digit code with ${activeParcel.recipientName}.` });
      return;
    }
    setBusy(true);
    const proof = [
      'OTP verified',
      photoPreview ? 'Photo POD captured' : null,
      geoTag ? `GPS ${geoTag}` : null,
    ]
      .filter(Boolean)
      .join(' · ');

    if (!navigator.onLine) {
      const next = [{ id: activeParcel.id, code: activeParcel.trackingCode, type: 'DELIVER', proof }, ...offlineQueue];
      setOfflineQueue(next);
      saveOfflineQueue(RIDER_QUEUE_KEY, next);
      setActiveParcel(null);
      setBusy(false);
      setNotice({ type: 'ok', text: `Offline: queued delivery for ${activeParcel.trackingCode}.` });
      return;
    }

    try {
      if (isDemo) {
        setParcels((prev) =>
          prev.map((item) =>
            item.id === activeParcel.id
              ? {
                  ...item,
                  status: 'DELIVERED',
                  attempts: (item.attempts || 0) + 1,
                  codCollectedMode: activeParcel.paymentMode === 'COD' ? codMode : 'NONE',
                  proofNote: proof,
                }
              : item
          )
        );
      } else {
        await completeParcelDelivery({
          parcel: activeParcel,
          enteredOtp: otpInput,
          codCollectedMode: activeParcel.paymentMode === 'COD' ? codMode : 'NONE',
          proofNote: proof,
        });
        if (activeParcel.paymentMode === 'COD') {
          await createPaymentRecord({
            parcelId: activeParcel.id,
            trackingCode: activeParcel.trackingCode,
            payerUid: user.uid,
            payerName: activeParcel.recipientName,
            type: 'COD_COLLECTION',
            method: codMode,
            amount: activeParcel.codAmount,
            status: 'PAID',
            utrRef: generateUtrRef(codMode === 'UPI' ? 'UPI' : 'CSH'),
            notes: `COD collected by ${user.displayName || 'Rider'}${geoTag ? ` @ ${geoTag}` : ''}`,
          });
        }
      }
      setNotice({ type: 'ok', text: `Delivered ${activeParcel.trackingCode}. +₹${RIDER_PAY_PER_PARCEL} added.` });
      setActiveParcel(null);
      setOtpInput('');
      setPhotoPreview('');
      setGeoTag('');
    } catch (e) {
      setNotice({ type: 'error', text: e?.message || 'Completion failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleRecordFailure = async () => {
    if (!activeParcel) return;
    setBusy(true);
    try {
      const reason = geoTag ? `${failReason} (GPS ${geoTag})` : failReason;
      if (isDemo) {
        setParcels((prev) =>
          prev.map((item) => {
            if (item.id !== activeParcel.id) return item;
            const nextAttempts = (item.attempts || 0) + 1;
            return {
              ...item,
              attempts: nextAttempts,
              status: nextAttempts >= MAX_DELIVERY_ATTEMPTS ? 'RETURNED' : 'FAILED_ATTEMPT',
              failReason: reason,
            };
          })
        );
      } else {
        await failParcelDelivery({
          parcel: activeParcel,
          reason,
        });
      }
      setNotice({ type: 'ok', text: `Logged failed attempt for ${activeParcel.trackingCode}.` });
      setActiveParcel(null);
      setGeoTag('');
    } catch (e) {
      setNotice({ type: 'error', text: e?.message || 'Could not log failure.' });
    } finally {
      setBusy(false);
    }
  };

  const riderTabs = [
    { id: 'stops', label: `Active Stops (${activeStops.length})`, shortLabel: 'Stops', badge: activeStops.length, icon: Truck },
    { id: 'delivered', label: `Delivered (${delivered.length})`, shortLabel: 'Done', badge: delivered.length, icon: CheckCircle2 },
    { id: 'wallet', label: 'Wallet & Cash', shortLabel: 'Wallet', icon: Wallet },
    { id: 'track', label: 'Track & Map', shortLabel: 'Track', icon: MapPin },
    { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 py-5 pb-24 md:pb-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Rider Field App</h1>
          <p className="text-xs text-slate-600 tabular-nums">
            {activeStops.length} pending drops · {delivered.length} delivered · {formatINR(basePay + bonusPay)} wallet
          </p>
        </div>
        <select
          value={zoneFilter}
          onChange={(e) => setZoneFilter(e.target.value)}
          className="glass-input h-10 px-3 rounded-xl text-xs font-medium"
        >
          <option value="ALL">All Zones</option>
          {ZONES.map((z) => (
            <option key={z.id} value={z.id}>{z.id} · {z.shortName}</option>
          ))}
        </select>
      </div>

      {/* Segmented tabs (desktop) */}
      <div className="hidden md:flex items-center gap-1 p-1 rounded-2xl glass-panel w-fit">
        {riderTabs.map((t) => {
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

      {notice && (
        <div
          className={`rounded-2xl px-4 py-3 text-xs font-medium flex items-center justify-between gap-2 ${
            notice.type === 'error' ? 'bg-red-50 border border-red-200 text-red-800' : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
      )}

      {offlineQueue.length > 0 && (
        <div className="glass-card rounded-2xl px-4 py-3 flex items-center justify-between gap-2 text-xs text-amber-800">
          <span className="flex items-center gap-2"><WifiOff className="w-4 h-4" />{offlineQueue.length} offline updates waiting</span>
          <button
            type="button"
            onClick={() => {
              setOfflineQueue([]);
              saveOfflineQueue(RIDER_QUEUE_KEY, []);
              setNotice({ type: 'ok', text: 'Offline queue cleared.' });
            }}
            className="font-semibold underline cursor-pointer"
          >
            Mark synced
          </button>
        </div>
      )}

      {tab === 'stops' && (
        <div className="space-y-4">
          {activeStops.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center text-sm text-slate-500">
              No active stops in this zone. Ready for next loop drop.
            </div>
          ) : (
            activeStops.map((p) => (
              <div key={p.id} className="glass-card rounded-3xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-slate-500 tabular-nums">
                      {p.trackingCode} · {p.deliveryZone} · Attempt {p.attempts}/{MAX_DELIVERY_ATTEMPTS}
                    </div>
                    <h2 className="text-base font-bold text-slate-900 mt-0.5">{p.recipientName}</h2>
                    <p className="text-xs text-slate-600 mt-0.5">{p.deliveryAddress} · {p.deliveryPin}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs text-slate-500">{PARCEL_STATUS_LABELS[p.status]}</div>
                    <div className="text-sm font-bold text-slate-900 tabular-nums mt-0.5">
                      {p.paymentMode === 'COD' ? `COD ${formatINR(p.codAmount)}` : 'Prepaid'}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <a
                    href={`tel:${p.recipientPhone}`}
                    className="h-11 rounded-xl glass-input text-xs font-medium text-slate-700 flex items-center justify-center gap-1.5"
                  >
                    <Phone className="w-4 h-4" />
                    Call
                  </a>
                  <a
                    href={buildWhatsAppLink(
                      p.recipientPhone,
                      `Hi ${p.recipientName}, I'm arriving with your Hyderabadi Couriers parcel ${p.trackingCode}. Please keep OTP ${p.otp} ready.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-11 rounded-xl glass-input text-xs font-medium text-emerald-700 flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" />
                    OTP WA
                  </a>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.deliveryAddress} ${p.deliveryPin} Hyderabad`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-11 rounded-xl glass-input text-xs font-medium text-blue-700 flex items-center justify-center gap-1.5"
                  >
                    <Navigation className="w-4 h-4" />
                    Maps
                  </a>
                </div>

                {p.status !== 'OUT_FOR_DELIVERY' ? (
                  <button
                    type="button"
                    onClick={() => handleStart(p)}
                    className="specular-dark-btn w-full h-11 rounded-xl text-xs font-semibold text-white cursor-pointer"
                  >
                    Start delivery run
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveParcel(p);
                      setOtpInput('');
                      setPhotoPreview('');
                      setGeoTag('');
                    }}
                    className="specular-btn w-full h-11 rounded-xl text-xs font-semibold text-white cursor-pointer"
                  >
                    Complete / Retry drop
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'wallet' && (
        <div className="space-y-4">
          <div className="glass-dark rounded-3xl p-6 text-white space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-300">Today's rider earnings</div>
                <div className="text-3xl font-bold tabular-nums mt-1">{formatINR(basePay + bonusPay)}</div>
                <div className="text-xs text-slate-400 mt-1 tabular-nums">
                  {delivered.length} × ₹{RIDER_PAY_PER_PARCEL}{rainIncentive ? ` + ₹${bonusPay} rain bonus` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckedIn((v) => !v)}
                className={`h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer ${
                  checkedIn ? 'bg-emerald-600 text-white' : 'bg-white text-slate-900'
                }`}
              >
                {checkedIn ? 'On shift' : 'Check in'}
              </button>
            </div>
            <label className="flex items-center justify-between text-xs text-slate-300 pt-3 border-t border-white/10 cursor-pointer">
              <span>Enable rain / peak surge (+₹10 per drop)</span>
              <input
                type="checkbox"
                checked={rainIncentive}
                onChange={(e) => setRainIncentive(e.target.checked)}
                className="w-4 h-4 accent-orange-500"
              />
            </label>
          </div>

          <div className="glass-card rounded-3xl p-5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900">Cash-in-hand limit</span>
              <span className="font-mono tabular-nums text-slate-600">
                {formatINR(cashCollected)} / {formatINR(RIDER_CASH_LIMIT_INR)}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${cashLimitPct >= 80 ? 'bg-red-600' : 'bg-emerald-600'}`}
                style={{ width: `${cashLimitPct}%` }}
              />
            </div>
            {cashLimitPct >= 80 && (
              <div className="text-[11px] text-red-700 flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                Approaching cash cap. Deposit at Bowenpally hub or switch customers to UPI QR.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delivery completion / photo POD / GPS sheet */}
      {activeParcel && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white/95 backdrop-blur-xl rounded-t-3xl sm:rounded-3xl max-w-md w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{activeParcel.trackingCode}</h3>
                <p className="text-xs text-slate-500">{activeParcel.recipientName} · Demo OTP: <span className="font-mono">{activeParcel.otp}</span></p>
              </div>
              <button type="button" onClick={() => setActiveParcel(null)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            {activeParcel.paymentMode === 'COD' && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-700">
                  Collect COD {formatINR(activeParcel.codAmount)}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ['UPI', 'UPI QR (Preferred)', QrCode],
                    ['CASH', 'Cash', Wallet],
                  ].map(([m, lbl, Icon]) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCodMode(m)}
                      className={`h-11 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                        codMode === m ? 'bg-emerald-50 border-emerald-600 text-emerald-900' : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <label className="h-11 rounded-xl glass-input text-xs font-medium text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer">
                <Camera className="w-4 h-4" />
                {photoPreview ? 'Photo ready' : 'Doorstep photo'}
                <input type="file" accept="image/*" capture="environment" onChange={handlePhotoPick} className="sr-only" />
              </label>
              <button
                type="button"
                onClick={captureGeo}
                className="h-11 rounded-xl glass-input text-xs font-medium text-blue-700 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LocateFixed className="w-4 h-4" />
                {geoTag ? 'GPS pinned' : 'Pin GPS'}
              </button>
            </div>
            {photoPreview && (
              <img src={photoPreview} alt="Doorstep delivery proof" className="w-full h-32 object-cover rounded-xl border border-slate-200" />
            )}
            {geoTag && <div className="text-[11px] font-mono text-slate-500">Geo-tag: {geoTag}</div>}

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">4-digit customer OTP</label>
              <input
                type="text"
                maxLength={4}
                inputMode="numeric"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                placeholder="0000"
                className="glass-input w-full h-12 rounded-xl text-center text-2xl font-mono tracking-[0.4em]"
              />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={handleCompleteDelivery}
              className="w-full h-12 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Saving…' : 'Confirm delivery'}
            </button>

            <div className="pt-3 border-t border-slate-200 space-y-2">
              <select
                value={failReason}
                onChange={(e) => setFailReason(e.target.value)}
                className="glass-input w-full h-10 px-3 rounded-xl text-xs"
              >
                {FAIL_REASONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy}
                onClick={handleRecordFailure}
                className="w-full h-10 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold cursor-pointer"
              >
                Record failed attempt ({activeParcel.attempts + 1}/{MAX_DELIVERY_ATTEMPTS})
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'delivered' && (
        <div className="space-y-3">
          {delivered.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center text-sm text-slate-500">
              No completed deliveries recorded yet today.
            </div>
          ) : (
            delivered.map((p) => (
              <div key={p.id} className="glass-card rounded-2xl p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-mono text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-semibold text-slate-900">{p.trackingCode}</span>
                    <span className="text-slate-400">·</span>
                    <span>{p.deliveryZone}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-1">{p.recipientName}</div>
                  <div className="text-xs text-slate-500 mt-0.5 truncate">
                    {p.proofNote || 'OTP verified'} · {p.paymentMode === 'COD' ? `COD ${formatINR(p.codAmount)} (${p.codCollectedMode || 'COD'})` : 'Prepaid'}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono font-bold text-emerald-700 tabular-nums">
                    +{formatINR(RIDER_PAY_PER_PARCEL + (rainIncentive ? 10 : 0))}
                  </div>
                  <div className="text-[10px] text-slate-400">Earned</div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'track' && (
        <TrackingTab parcels={parcels} />
      )}

      {tab === 'settings' && (
        <AppSettingsPanel
          appId="rider"
          settings={settings}
          onUpdateSettings={(next) => {
            onUpdateSettings?.(next);
            if (next.defaultCodMode) setCodMode(next.defaultCodMode);
            if (typeof next.autoRainBonus === 'boolean') setRainIncentive(next.autoRainBonus);
          }}
          onOpenPermissions={onOpenPermissions}
          onReplayWelcome={onReplayWelcome}
        />
      )}

      {/* Auto-hide glossy mobile tab bar */}
      <MobileTabBar tabs={riderTabs} activeTab={tab} onChange={setTab} />
    </div>
  );
}
