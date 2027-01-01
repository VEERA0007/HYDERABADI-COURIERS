import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Download,
  Leaf,
  Monitor,
  Package,
  ScanBarcode,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { BrandMark } from '../components/BrandMark.jsx';
import { PWAInstallButton } from '../components/PWAWidgets.jsx';
import { HyderabadiFleetMap } from '../components/HyderabadiFleetMap.jsx';
import { DOWNLOADABLE_FLUTTER_APPS } from '../data/appExperience.js';
import { ZONES } from '../data/zones.js';
import {
  calculateFreightQuote,
  formatINR,
  HERO_HUB_URL,
  lookupZoneByPin,
} from '../utils/logistics.js';

const APP_CARDS = [
  {
    id: 'seller',
    title: 'Seller Dashboard',
    device: 'Web · Android · iPhone PWA',
    platformIcon: Smartphone,
    route: '/seller',
    icon: Package,
    iconSrc: '/icons/seller-icon.jpg',
    accentBg: 'bg-gradient-to-br from-orange-500 to-orange-600',
    description:
      'Volumetric & EV freight quotes, bulk CSV import, built-in Track & Map tab, 4×6 thermal labels, GST invoices, and COD ledger.',
    action: 'Launch Seller Dashboard',
    accessNote: 'Open to all sellers',
  },
  {
    id: 'hub',
    title: 'Hub Sort Scanner',
    device: 'Tablet · Camera · Handheld PWA',
    platformIcon: Smartphone,
    route: '/hub',
    icon: ScanBarcode,
    iconSrc: '/icons/hub-icon.jpg',
    accentBg: 'bg-gradient-to-br from-blue-600 to-indigo-700',
    description:
      'Night sort scan deck with camera barcode reader, bag weight checks, LIFO truck bays, built-in Track tab, and offline queue.',
    action: 'Open Hub Scanner',
    accessNote: 'Staff / Admin',
  },
  {
    id: 'rider',
    title: 'Rider Field App',
    device: 'Mobile-First PWA · Thumb Nav',
    platformIcon: Smartphone,
    route: '/rider',
    icon: Truck,
    iconSrc: '/icons/rider-icon.jpg',
    accentBg: 'bg-gradient-to-br from-emerald-600 to-teal-700',
    description:
      'One-tap Maps & WhatsApp OTP, doorstep photo POD, GPS check-in, UPI QR & cash limit bar, built-in Track tab, and wallet.',
    action: 'Open Rider App',
    accessNote: 'Staff / Admin',
  },
  {
    id: 'admin',
    title: 'Admin Control Tower',
    device: 'Desktop Web Application Only',
    platformIcon: Monitor,
    route: '/admin',
    icon: ShieldCheck,
    iconSrc: '/icons/admin-icon.jpg',
    accentBg: 'bg-gradient-to-br from-slate-800 to-slate-950',
    description:
      'Live Hyderabad Loop A/B fleet map, Track & Map tab, SLA & RTO alerts, bank UTR recon, > ₹5,000 COD approvals, and team roles.',
    action: 'Open Admin Web App',
    accessNote: 'Web Only · Admin',
  },
];

export function LauncherView({ onOpenApp }) {
  const { user, signIn, authLoading } = useAuth();
  const [pickupPin, setPickupPin] = useState('500003');
  const [deliveryPin, setDeliveryPin] = useState('500034');
  const [weightKg, setWeightKg] = useState(1);
  const [lengthCm, setLengthCm] = useState(0);
  const [widthCm, setWidthCm] = useState(0);
  const [heightCm, setHeightCm] = useState(0);
  const [showDims, setShowDims] = useState(false);
  const [serviceTier, setServiceTier] = useState('NEXT_DAY');
  const [paymentMode, setPaymentMode] = useState('PREPAID');
  const [evGreen, setEvGreen] = useState(true);

  const pickupZone = useMemo(() => lookupZoneByPin(pickupPin), [pickupPin]);
  const deliveryZone = useMemo(() => lookupZoneByPin(deliveryPin), [deliveryPin]);
  const quote = useMemo(
    () =>
      calculateFreightQuote({
        weightKg,
        lengthCm: showDims ? lengthCm : 0,
        widthCm: showDims ? widthCm : 0,
        heightCm: showDims ? heightCm : 0,
        serviceTier,
        paymentMode,
        pickupZone,
        deliveryZone,
        evGreen,
      }),
    [weightKg, showDims, lengthCm, widthCm, heightCm, serviceTier, paymentMode, pickupZone, deliveryZone, evGreen]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <header className="glass-nav sticky top-0 z-30 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <BrandMark size={34} dark />
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300" aria-label="Applications">
            <button type="button" onClick={() => onOpenApp('seller')} className="hover:text-white transition-colors whitespace-nowrap cursor-pointer">
              Seller
            </button>
            <button type="button" onClick={() => onOpenApp('hub')} className="hover:text-white transition-colors whitespace-nowrap cursor-pointer">
              Hub
            </button>
            <button type="button" onClick={() => onOpenApp('rider')} className="hover:text-white transition-colors whitespace-nowrap cursor-pointer">
              Rider
            </button>
            <button type="button" onClick={() => onOpenApp('admin')} className="hover:text-white transition-colors whitespace-nowrap cursor-pointer">
              Admin
            </button>
          </nav>
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => onOpenApp('seller')}
                className="specular-btn h-9 px-4 rounded-lg text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
              >
                Open Portal
              </button>
            ) : (
              <button
                type="button"
                onClick={signIn}
                disabled={authLoading}
                className="specular-btn h-9 px-4 rounded-lg text-xs font-semibold text-white whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                {authLoading ? 'Checking…' : 'Sign in'}
              </button>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#0B1220] text-white">
        <img
          src={HERO_HUB_URL}
          alt="Hyderabadi Couriers dispatch hub at dawn"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B1220] via-[#0B1220]/86 to-[#0B1220]/55" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="text-xs font-medium text-orange-300 tracking-wide">
              Bowenpally Central Hub · 8 Zone Stores · 126 PIN Codes · EV-Ready Dispatch
            </div>
            <h1 className="text-4xl sm:text-5xl font-bold leading-[1.08] tracking-tight max-w-xl">
              Hyderabad intra-city courier network, built for speed
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              Next-generation multi-platform logistics suite combining glossy glass workspaces, volumetric & green carbon pricing, camera scanning, doorstep photo POD, and real-time fleet control.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenApp('seller')}
                className="specular-btn h-11 px-6 rounded-xl text-sm font-semibold text-white flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Package className="w-4 h-4" />
                Ship a parcel now
              </button>
              <button
                type="button"
                onClick={() => onOpenApp('track')}
                className="h-11 px-5 rounded-xl bg-white/10 hover:bg-white/18 backdrop-blur-md border border-white/20 text-sm font-medium text-white flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
              >
                Track AWB / PIN
              </button>
              <PWAInstallButton />
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="glass-panel rounded-3xl p-5 sm:p-6 text-slate-900 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-orange-600" />
                  Instant rate & PIN check
                </h2>
                <button
                  type="button"
                  onClick={() => setShowDims((v) => !v)}
                  className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                >
                  {showDims ? 'Hide box size' : '+ Box dimensions'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Pickup PIN</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={pickupPin}
                    onChange={(e) => setPickupPin(e.target.value.replace(/\D/g, ''))}
                    className="glass-input w-full h-10 px-3 rounded-xl text-sm font-mono tabular-nums focus:outline-none"
                  />
                  <div className={`text-[11px] mt-1 ${pickupZone ? 'text-emerald-700 font-medium' : 'text-red-600'}`}>
                    {pickupZone ? `${pickupZone.id} · ${pickupZone.shortName}` : 'Enter 6-digit PIN'}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Delivery PIN</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={deliveryPin}
                    onChange={(e) => setDeliveryPin(e.target.value.replace(/\D/g, ''))}
                    className="glass-input w-full h-10 px-3 rounded-xl text-sm font-mono tabular-nums focus:outline-none"
                  />
                  <div className={`text-[11px] mt-1 ${deliveryZone ? 'text-emerald-700 font-medium' : 'text-red-600'}`}>
                    {deliveryZone ? `${deliveryZone.id} · ${deliveryZone.shortName}` : 'Enter 6-digit PIN'}
                  </div>
                </div>
              </div>

              {showDims && (
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ['L (cm)', lengthCm, setLengthCm],
                    ['W (cm)', widthCm, setWidthCm],
                    ['H (cm)', heightCm, setHeightCm],
                  ].map(([lbl, val, setter]) => (
                    <div key={lbl}>
                      <label className="block text-[10px] font-medium text-slate-500 mb-0.5">{lbl}</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={val || ''}
                        placeholder="0"
                        onChange={(e) => setter(Number(e.target.value) || 0)}
                        className="glass-input w-full h-8 px-2 rounded-lg text-xs font-mono tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <div className="text-[11px] font-medium text-slate-600 mb-1.5 tabular-nums">
                    Weight: <span className="font-semibold text-slate-900">{weightKg} kg</span>
                    {quote.volumetricWeight > 0 && (
                      <span className="text-slate-500"> · Vol {quote.volumetricWeight}</span>
                    )}
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={5}
                    step={0.5}
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value))}
                    className="w-full accent-orange-600 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-600 mb-1">Payment</div>
                  <div className="grid grid-cols-2 p-0.5 rounded-xl bg-slate-200/70">
                    {['PREPAID', 'COD'].map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => setPaymentMode(mode)}
                        className={`py-1.5 text-xs font-medium rounded-lg transition-all cursor-pointer ${
                          paymentMode === mode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                        }`}
                      >
                        {mode === 'PREPAID' ? 'Prepaid' : 'COD'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  ['NEXT_DAY', 'Next-Day', 'Standard'],
                  ['EXPRESS', 'Same-Day', '+₹40 express'],
                ].map(([tier, title, sub]) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setServiceTier(tier)}
                    className={`rounded-xl px-3 py-2 text-left transition-all cursor-pointer border ${
                      serviceTier === tier
                        ? 'bg-orange-50/90 border-orange-500 text-orange-950 shadow-sm'
                        : 'bg-white/60 border-slate-200/80 text-slate-700 hover:bg-white'
                    }`}
                  >
                    <div className="text-xs font-semibold">{title}</div>
                    <div className="text-[11px] text-slate-500">{sub}</div>
                  </button>
                ))}
              </div>

              <label className="flex items-center justify-between gap-2 text-xs text-slate-700 cursor-pointer select-none">
                <span className="flex items-center gap-1.5">
                  <Leaf className="w-3.5 h-3.5 text-emerald-600" />
                  EV green dispatch (−₹5 · {quote.carbonSavedKg} kg CO₂ saved)
                </span>
                <input
                  type="checkbox"
                  checked={evGreen}
                  onChange={(e) => setEvGreen(e.target.checked)}
                  className="accent-emerald-600 w-4 h-4 rounded"
                />
              </label>

              <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] text-slate-500">{quote.etaLabel}</div>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums">
                    {formatINR(quote.total)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenApp('seller')}
                  className="specular-dark-btn h-11 px-4 rounded-xl text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  Book shipment
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-10">
        <div>
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Operational applications
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Three installable multi-platform field apps and one desktop web control tower.
              </p>
            </div>
            <div className="text-xs font-mono text-slate-500 tabular-nums">
              {ZONES.length} Zones · 2 Truck Loops · 103 km
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {APP_CARDS.map((card) => {
              const Icon = card.icon;
              const PlatformIcon = card.platformIcon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onOpenApp(card.id)}
                  className="glass-card glass-card-interactive rounded-2xl p-6 text-left flex flex-col justify-between gap-6 cursor-pointer group"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-13 h-13 rounded-2xl overflow-hidden shadow-lg shadow-slate-900/15 bg-slate-900 shrink-0">
                        <img
                          src={card.iconSrc}
                          alt={`${card.title} icon`}
                          className="w-full h-full object-cover scale-[1.22]"
                        />
                      </div>
                      <span className="text-xs font-mono text-slate-500">{card.route}</span>
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{card.title}</h3>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                        <PlatformIcon className="w-3.5 h-3.5" />
                        <span>{card.device}</span>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed mt-2.5">
                        {card.description}
                      </p>
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-200/70 flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-orange-600 flex items-center gap-1.5 group-hover:translate-x-0.5 transition-transform">
                      {card.action}
                      <ArrowRight className="w-4 h-4" />
                    </span>
                    <span className="text-xs text-slate-500">{card.accessNote}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <HyderabadiFleetMap compact />

        <section className="glass-panel rounded-3xl p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                All 4 Apps in One Single Code File
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
                Seller, Hub, Rider, and Admin—each with Tracking as a built-in tab, welcome screens, permission popups, Day/Night modes, and Settings—combined inside one flat Dart/Flutter file with zero subfolders.
              </p>
            </div>
            <a
              href="/downloads/hyderabadi_couriers_all_in_one.dart"
              download="hyderabadi_couriers_all_in_one.dart"
              className="specular-btn h-10 px-4 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Download Single .dart File
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {APP_CARDS.map((card) => (
              <div
                key={card.id}
                className="flex items-center gap-2 pr-3 pl-1.5 py-1.5 rounded-xl bg-white/70 border border-slate-200/80"
              >
                <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0 bg-slate-900">
                  <img
                    src={card.iconSrc}
                    alt={`${card.title} icon`}
                    className="w-full h-full object-cover scale-[1.22]"
                  />
                </div>
                <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">
                  {card.title.split(' ')[0]}
                </span>
              </div>
            ))}
            <span className="text-xs text-slate-500">All 4 apps · 8 zones · 126 PINs · 1 file</span>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {DOWNLOADABLE_FLUTTER_APPS.map((item) => (
              <a
                key={item.id}
                href={item.file}
                download={item.filename}
                className="glass-card glass-card-interactive rounded-2xl p-5 flex items-center justify-between gap-4 group"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-bold text-slate-900">{item.name}</div>
                  <div className="text-xs text-slate-600">{item.platform}</div>
                  <div className="text-[11px] font-mono text-slate-500 break-all">
                    {item.filename}
                  </div>
                  <div className="text-[11px] text-slate-400">{item.meta}</div>
                </div>
                <span className={`h-9 px-3.5 rounded-xl bg-gradient-to-br ${item.accent} text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 shadow-sm group-hover:scale-[1.03] transition-transform whitespace-nowrap`}>
                  <Download className="w-3.5 h-3.5" />
                  {item.buttonLabel}
                </span>
              </a>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-white/50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Hyderabadi Couriers · Bowenpally Hub, Hyderabad</span>
          <span>Seller, Hub & Rider install as PWAs · Admin is desktop web</span>
        </div>
      </footer>
    </div>
  );
}
