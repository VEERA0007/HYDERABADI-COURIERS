import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  Leaf,
  MapPin,
  MessageCircle,
  Package,
  Printer,
  Search,
  Settings,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import {
  createParcelBooking,
  createPaymentRecord,
  subscribeParcels,
  subscribePayments,
} from '../services/firestoreService.js';
import {
  buildParcelCsv,
  buildWhatsAppLink,
  calculateFreightQuote,
  formatINR,
  generateOtp,
  generateTrackingCode,
  generateUtrRef,
  lookupZoneByPin,
  PARCEL_STATUS_LABELS,
  parseBulkOrderCsv,
  validateParcelBooking,
} from '../utils/logistics.js';
import { createDemoParcels, createDemoPayments } from '../data/demoExamples.js';
import { BarcodeSvg } from '../components/BarcodeSvg.jsx';
import { BrandMark } from '../components/BrandMark.jsx';
import { ShipmentTimeline } from '../components/ShipmentTimeline.jsx';
import { MobileTabBar } from '../components/MobileTabBar.jsx';
import { AppSettingsPanel } from '../components/AppSettingsPanel.jsx';
import { TrackingTab } from '../components/TrackingTab.jsx';

const SAMPLE_CSV = [
  'Recipient,Phone,Address,PIN,Weight,Mode,COD',
  'Priya Nair,9848011223,Flat 302 Road 12 Banjara Hills,500034,1.2,COD,1250',
  'Rohan Reddy,9848099887,Plot 14 Street 5 Uppal,500039,0.8,PREPAID,0',
  'Meera Devi,9848055443,Near Miyapur Metro Pillar 612,500049,2.1,COD,640',
].join('\n');

const PAYMENT_METHODS = [
  { id: 'UPI', label: 'UPI (GPay / PhonePe)', note: 'Instant UTR confirmation' },
  { id: 'CARD', label: 'Card (Debit / Credit)', note: 'Visa, Mastercard, RuPay' },
  { id: 'NETBANKING', label: 'NetBanking', note: 'HDFC, ICICI, SBI, Axis' },
  { id: 'WALLET', label: 'Seller Freight Wallet', note: 'Zero-fee prepaid balance' },
];

export function SellerApp({
  settings = { theme: 'light', defaultPickupPin: '500003', defaultServiceTier: 'NEXT_DAY', autoEvGreen: true },
  onUpdateSettings,
  onOpenPermissions,
  onReplayWelcome,
}) {
  const { user, isStaff, isDemo } = useAuth();
  const [tab, setTab] = useState('book');
  const [parcels, setParcels] = useState([]);
  const [payments, setPayments] = useState([]);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [labelParcel, setLabelParcel] = useState(null);
  const [invoiceParcel, setInvoiceParcel] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');

  // Booking form state
  const [sellerName, setSellerName] = useState(user?.displayName || 'Hyderabad Store');
  const [pickupPin, setPickupPin] = useState(settings.defaultPickupPin || '500003');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryPin, setDeliveryPin] = useState('500034');
  const [weightKg, setWeightKg] = useState(1);
  const [lengthCm, setLengthCm] = useState(0);
  const [widthCm, setWidthCm] = useState(0);
  const [heightCm, setHeightCm] = useState(0);
  const [serviceTier, setServiceTier] = useState(settings.defaultServiceTier || 'NEXT_DAY');
  const [paymentMode, setPaymentMode] = useState('PREPAID');
  const [codAmount, setCodAmount] = useState(0);
  const [evGreen, setEvGreen] = useState(settings.autoEvGreen !== false);
  const [bannedConfirmed, setBannedConfirmed] = useState(false);

  // Checkout modal state
  const [checkoutDraft, setCheckoutDraft] = useState(null);
  const [checkoutMethod, setCheckoutMethod] = useState('UPI');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);

  // Bulk CSV state
  const [csvText, setCsvText] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  useEffect(() => {
    if (!user) return undefined;
    if (isDemo) {
      const sample = createDemoParcels().filter((p) =>
        ['HYD-DM1X10', 'HYD-DM2X11', 'HYD-DM5X14'].includes(p.trackingCode)
      );
      setParcels(sample);
      setPayments(createDemoPayments().slice(0, 2));
      return undefined;
    }
    const u1 = subscribeParcels({
      uid: user.uid,
      isStaff,
      onData: setParcels,
      onError: (e) => setNotice({ type: 'error', text: e?.message || 'Unable to load shipments.' }),
    });
    const u2 = subscribePayments({
      uid: user.uid,
      isStaff,
      onData: setPayments,
      onError: () => {},
    });
    return () => {
      u1?.();
      u2?.();
    };
  }, [user, isStaff, isDemo]);

  const pickupZone = useMemo(() => lookupZoneByPin(pickupPin), [pickupPin]);
  const deliveryZone = useMemo(() => lookupZoneByPin(deliveryPin), [deliveryPin]);
  const quote = useMemo(
    () =>
      calculateFreightQuote({
        weightKg,
        lengthCm,
        widthCm,
        heightCm,
        serviceTier,
        paymentMode,
        pickupZone,
        deliveryZone,
        evGreen,
      }),
    [weightKg, lengthCm, widthCm, heightCm, serviceTier, paymentMode, pickupZone, deliveryZone, evGreen]
  );

  const bulkRows = useMemo(() => parseBulkOrderCsv(csvText), [csvText]);
  const validBulkRows = bulkRows.filter((r) => r.valid);

  const filteredParcels = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return parcels;
    return parcels.filter(
      (p) =>
        p.trackingCode.toLowerCase().includes(q) ||
        p.recipientName.toLowerCase().includes(q) ||
        p.deliveryPin.includes(q)
    );
  }, [parcels, search]);

  const codPending = useMemo(
    () =>
      parcels
        .filter((p) => p.paymentMode === 'COD' && p.status !== 'RETURNED')
        .reduce((s, p) => s + (Number(p.codAmount) || 0), 0),
    [parcels]
  );
  const codDelivered = useMemo(
    () =>
      parcels
        .filter((p) => p.paymentMode === 'COD' && p.status === 'DELIVERED')
        .reduce((s, p) => s + (Number(p.codAmount) || 0), 0),
    [parcels]
  );

  const handleOpenCheckout = (e) => {
    e.preventDefault();
    const draft = {
      sellerName,
      pickupPin,
      recipientName,
      recipientPhone,
      deliveryAddress,
      deliveryPin,
      weightKg: quote.chargeableWeight,
      feeRupees: quote.total,
      paymentMode,
      codAmount: Number(codAmount) || 0,
      bannedItemsConfirmed: bannedConfirmed,
    };
    const check = validateParcelBooking(draft);
    if (!check.valid) {
      setNotice({ type: 'error', text: check.error });
      return;
    }
    setNotice(null);
    setCheckoutDraft({ draft, quote });
  };

  const handleConfirmPaymentAndBook = async () => {
    if (!checkoutDraft || !user) return;
    setSubmitting(true);
    try {
      const utrRef = generateUtrRef('HC');
      let created;
      if (isDemo) {
        const pZone = lookupZoneByPin(checkoutDraft.draft.pickupPin);
        const dZone = lookupZoneByPin(checkoutDraft.draft.deliveryPin);
        created = {
          id: `demo-pcl-${Date.now()}`,
          trackingCode: generateTrackingCode(),
          sellerId: user.uid,
          ...checkoutDraft.draft,
          pickupZone: pZone?.id || 'Z5',
          deliveryZone: dZone?.id || 'Z4',
          loop: dZone?.loop || 'A',
          otp: generateOtp(),
          status: 'BOOKED',
          attempts: 0,
          codCollectedMode: 'NONE',
        };
        const demoPayment = {
          id: `demo-pay-${Date.now()}`,
          parcelId: created.id,
          trackingCode: created.trackingCode,
          payerUid: user.uid,
          payerName: created.sellerName,
          type: 'FREIGHT_PREPAID',
          method: checkoutMethod,
          amount: checkoutDraft.quote.total,
          status: 'PAID',
          utrRef,
          notes: `Sandbox ${checkoutMethod} checkout · ${checkoutDraft.quote.serviceTier}${evGreen ? ' · EV Green' : ''}`,
        };
        setParcels((prev) => [created, ...prev]);
        setPayments((prev) => [demoPayment, ...prev]);
      } else {
        created = await createParcelBooking(user.uid, checkoutDraft.draft);
        await createPaymentRecord({
          parcelId: created.id,
          trackingCode: created.trackingCode,
          payerUid: user.uid,
          payerName: created.sellerName,
          type: 'FREIGHT_PREPAID',
          method: checkoutMethod,
          amount: checkoutDraft.quote.total,
          status: 'PAID',
          utrRef,
          notes: `Test-mode ${checkoutMethod} checkout · ${checkoutDraft.quote.serviceTier}${evGreen ? ' · EV Green' : ''}`,
        });
      }
      setCheckoutDraft(null);
      setLabelParcel(created);
      setRecipientName('');
      setRecipientPhone('');
      setDeliveryAddress('');
      setCodAmount(0);
      setBannedConfirmed(false);
      setNotice({
        type: 'ok',
        text: `Booked ${created.trackingCode} · Receipt ${utrRef} saved ${isDemo ? 'locally' : ''} (${formatINR(checkoutDraft.quote.total)}).`,
      });
      setTab('shipments');
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Booking failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkUpload = async () => {
    if (!user || validBulkRows.length === 0) return;
    if (!pickupZone) {
      setNotice({ type: 'error', text: 'Set a valid 6-digit Hyderabad Pickup PIN in Book Parcel first.' });
      return;
    }
    setBulkBusy(true);
    let createdCount = 0;
    try {
      const demoCreated = [];
      for (const row of validBulkRows.slice(0, 20)) {
        const q = calculateFreightQuote({
          weightKg: row.weightKg,
          serviceTier: 'NEXT_DAY',
          paymentMode: row.paymentMode,
          pickupZone,
          deliveryZone: row.deliveryZone,
          evGreen: true,
        });
        const draft = {
          sellerName: sellerName || user.displayName || 'Bulk Seller',
          pickupPin,
          recipientName: row.recipientName,
          recipientPhone: row.recipientPhone,
          deliveryAddress: row.deliveryAddress,
          deliveryPin: row.deliveryPin,
          weightKg: row.weightKg,
          feeRupees: q.total,
          paymentMode: row.paymentMode,
          codAmount: row.codAmount,
          bannedItemsConfirmed: true,
        };
        if (isDemo) {
          demoCreated.push({
            id: `demo-bulk-${Date.now()}-${createdCount}`,
            trackingCode: generateTrackingCode(),
            sellerId: user.uid,
            ...draft,
            pickupZone: pickupZone.id,
            deliveryZone: row.deliveryZone?.id || 'Z4',
            loop: row.deliveryZone?.loop || 'A',
            otp: generateOtp(),
            status: 'BOOKED',
            attempts: 0,
            codCollectedMode: 'NONE',
          });
        } else {
          await createParcelBooking(user.uid, draft);
        }
        createdCount += 1;
      }
      if (isDemo && demoCreated.length > 0) {
        setParcels((prev) => [...demoCreated, ...prev]);
      }
      setCsvText('');
      setNotice({ type: 'ok', text: `Booked ${createdCount} parcels from bulk CSV${isDemo ? ' (sandbox mode)' : ''}.` });
      setTab('shipments');
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || `Booked ${createdCount} before an error.` });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleFilePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result ?? ''));
    reader.readAsText(file);
  };

  const handleExportCsv = () => {
    const blob = new Blob([buildParcelCsv(parcels)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hyderabadi-couriers-shipments.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyTrack = (code) => {
    const url = `${window.location.origin}/track/${encodeURIComponent(code)}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 1800);
  };

  const tabs = [
    { id: 'book', label: 'Book Parcel', shortLabel: 'Book', icon: Package },
    { id: 'bulk', label: 'Bulk CSV', shortLabel: 'Bulk', icon: FileSpreadsheet },
    { id: 'shipments', label: `Shipments (${parcels.length})`, shortLabel: 'Orders', badge: parcels.length, icon: Search },
    { id: 'track', label: 'Track & Map', shortLabel: 'Track', icon: MapPin },
    { id: 'payments', label: 'Payments & GST', shortLabel: 'Pay', icon: CreditCard },
    { id: 'cod', label: 'COD Ledger', shortLabel: 'COD', icon: Wallet },
    { id: 'settings', label: 'Settings', shortLabel: 'Set', icon: Settings },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 md:pb-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Seller Shipping Portal</h1>
          <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
            {parcels.length} shipments · {formatINR(codPending)} active COD · EV-ready routes
          </p>
        </div>
        <div className="hidden md:flex items-center gap-1 p-1 rounded-2xl glass-panel overflow-x-auto max-w-full">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-all ${
                  tab === t.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div
          className={`no-print rounded-2xl px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            notice.type === 'error'
              ? 'bg-red-50/90 border border-red-200 text-red-800'
              : 'bg-emerald-50/90 border border-emerald-200 text-emerald-800'
          }`}
        >
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {tab === 'book' && (
        <form onSubmit={handleOpenCheckout} className="grid lg:grid-cols-12 gap-6 no-print">
          <div className="lg:col-span-8 glass-panel rounded-3xl p-6 space-y-5">
            <h2 className="text-base font-bold text-slate-900">Pickup & recipient details</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Seller / Shop Name</label>
                <input
                  type="text"
                  required
                  value={sellerName}
                  onChange={(e) => setSellerName(e.target.value)}
                  className="glass-input w-full h-10 px-3 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Pickup PIN</label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={pickupPin}
                  onChange={(e) => setPickupPin(e.target.value.replace(/\D/g, ''))}
                  className="glass-input w-full h-10 px-3 rounded-xl text-sm font-mono tabular-nums"
                />
                <div className={`text-[11px] mt-1 ${pickupZone ? 'text-emerald-700' : 'text-red-600'}`}>
                  {pickupZone ? `${pickupZone.id} · ${pickupZone.name} (Loop ${pickupZone.loop})` : 'Enter serviceable Hyderabad PIN'}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Recipient Name</label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="glass-input w-full h-10 px-3 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Recipient Mobile</label>
                <input
                  type="tel"
                  required
                  placeholder="9848012345"
                  value={recipientPhone}
                  onChange={(e) => setRecipientPhone(e.target.value)}
                  className="glass-input w-full h-10 px-3 rounded-xl text-sm font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Complete Delivery Address</label>
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="House/Flat, Road No, Landmark"
                  className="glass-input w-full h-10 px-3 rounded-xl text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Delivery PIN</label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={deliveryPin}
                  onChange={(e) => setDeliveryPin(e.target.value.replace(/\D/g, ''))}
                  className="glass-input w-full h-10 px-3 rounded-xl text-sm font-mono tabular-nums"
                />
                <div className={`text-[11px] mt-1 ${deliveryZone ? 'text-emerald-700' : 'text-red-600'}`}>
                  {deliveryZone ? `${deliveryZone.id} · ${deliveryZone.shortName} (Loop ${deliveryZone.loop})` : 'Unserviceable PIN'}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-200/70 space-y-4">
              <div className="text-xs font-semibold text-slate-700">Package weight & volumetric dimensions</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Dead wt (kg)</label>
                  <input
                    type="number"
                    min={0.1}
                    max={5}
                    step={0.1}
                    value={weightKg}
                    onChange={(e) => setWeightKg(Number(e.target.value) || 0.1)}
                    className="glass-input w-full h-10 px-3 rounded-xl text-sm font-mono tabular-nums"
                  />
                </div>
                {[
                  ['Length (cm)', lengthCm, setLengthCm],
                  ['Width (cm)', widthCm, setWidthCm],
                  ['Height (cm)', heightCm, setHeightCm],
                ].map(([lbl, val, setter]) => (
                  <div key={lbl}>
                    <label className="block text-[11px] text-slate-500 mb-1">{lbl}</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={val || ''}
                      placeholder="0"
                      onChange={(e) => setter(Number(e.target.value) || 0)}
                      className="glass-input w-full h-10 px-3 rounded-xl text-sm font-mono tabular-nums"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-medium text-slate-600 mb-1.5">Service tier</div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ['NEXT_DAY', 'Next-Day'],
                    ['EXPRESS', 'Same-Day (+₹40)'],
                  ].map(([tier, lbl]) => (
                    <button
                      key={tier}
                      type="button"
                      onClick={() => setServiceTier(tier)}
                      className={`h-10 rounded-xl text-xs font-medium border cursor-pointer transition-all ${
                        serviceTier === tier
                          ? 'bg-orange-50 border-orange-500 text-orange-950'
                          : 'bg-white/60 border-slate-200 text-slate-600'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-slate-600 mb-1.5">Payment collection</div>
                <div className="grid grid-cols-2 gap-2">
                  {['PREPAID', 'COD'].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMode(m)}
                      className={`h-10 rounded-xl text-xs font-medium border cursor-pointer transition-all ${
                        paymentMode === m
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white/60 border-slate-200 text-slate-600'
                      }`}
                    >
                      {m === 'PREPAID' ? 'Prepaid' : 'COD (+₹20)'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {paymentMode === 'COD' && (
              <div className="max-w-xs">
                <label className="block text-xs font-medium text-slate-600 mb-1">COD Amount to Collect (₹)</label>
                <input
                  type="number"
                  min={1}
                  max={50000}
                  required
                  value={codAmount || ''}
                  onChange={(e) => setCodAmount(Number(e.target.value) || 0)}
                  className="glass-input w-full h-10 px-3 rounded-xl text-sm font-mono tabular-nums"
                />
              </div>
            )}

            <div className="space-y-2.5 pt-2">
              <label className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={evGreen}
                  onChange={(e) => setEvGreen(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <Leaf className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Prioritize EV Green Dispatch (−₹5 freight discount · saves ~{quote.carbonSavedKg} kg CO₂)</span>
              </label>
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bannedConfirmed}
                  onChange={(e) => setBannedConfirmed(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-orange-600 rounded"
                />
                <span>I confirm this parcel contains no cash, liquids, lithium batteries, or cold-storage medicines.</span>
              </label>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="glass-dark rounded-3xl p-6 text-white space-y-4 sticky top-20">
              <div>
                <h3 className="text-base font-bold">Rate summary</h3>
                <p className="text-xs text-slate-300 mt-0.5">{quote.etaLabel}</p>
              </div>
              <div className="space-y-2 text-xs tabular-nums border-y border-white/10 py-4">
                <div className="flex justify-between">
                  <span className="text-slate-300">Chargeable wt ({quote.volumetricWeight > quote.weightKg ? 'volumetric' : 'actual'})</span>
                  <span>{quote.chargeableWeight} kg</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-300">Base freight</span>
                  <span>{formatINR(quote.baseFreight)}</span>
                </div>
                {quote.crossLoopFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-300">Cross-loop transfer</span>
                    <span>+{formatINR(quote.crossLoopFee)}</span>
                  </div>
                )}
                {quote.expressFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-300">Same-day express</span>
                    <span>+{formatINR(quote.expressFee)}</span>
                  </div>
                )}
                {quote.codFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-300">COD handling</span>
                    <span>+{formatINR(quote.codFee)}</span>
                  </div>
                )}
                {quote.greenDiscount > 0 && (
                  <div className="flex justify-between text-emerald-300">
                    <span>EV green discount</span>
                    <span>−{formatINR(quote.greenDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-400 pt-1">
                  <span>Incl. GST (CGST 9% + SGST 9%)</span>
                  <span>{formatINR(quote.cgst + quote.sgst)}</span>
                </div>
              </div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="text-[11px] text-slate-400">Total payable</div>
                  <div className="text-3xl font-bold tabular-nums">{formatINR(quote.total)}</div>
                </div>
                <span className="text-[11px] text-emerald-300 flex items-center gap-1 tabular-nums">
                  <Leaf className="w-3.5 h-3.5" />
                  {quote.carbonSavedKg} kg CO₂
                </span>
              </div>
              <button
                type="submit"
                className="specular-btn w-full h-11 rounded-xl text-sm font-semibold text-white cursor-pointer"
              >
                Proceed to test checkout
              </button>
              <p className="text-[11px] text-slate-400 text-center">
                {isDemo
                  ? 'Sandbox mode saves your receipt locally without touching Firestore.'
                  : 'Test-mode checkout saves a real UTR receipt to Firestore.'}
              </p>
            </div>
          </div>
        </form>
      )}

      {tab === 'bulk' && (
        <div className="glass-panel rounded-3xl p-6 space-y-5 no-print">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Bulk CSV order upload</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Format: <span className="font-mono">Recipient,Phone,Address,PIN,Weight,Mode,COD</span> (up to 20 orders per batch).
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCsvText(SAMPLE_CSV)}
                className="h-9 px-3 rounded-xl glass-input text-xs font-medium text-slate-700 cursor-pointer"
              >
                Load sample CSV
              </button>
              <label className="h-9 px-3 rounded-xl bg-slate-900 text-white text-xs font-medium flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Choose file
                <input type="file" accept=".csv,text/csv" onChange={handleFilePick} className="sr-only" />
              </label>
            </div>
          </div>

          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={SAMPLE_CSV}
            className="glass-input w-full rounded-2xl p-4 text-xs font-mono text-slate-800"
          />

          {bulkRows.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-slate-200/80 bg-white/70">
              <table className="w-full text-xs">
                <thead className="bg-slate-50/90 text-slate-500 text-left">
                  <tr>
                    <th className="py-2.5 px-3">Row</th>
                    <th className="py-2.5 px-3">Recipient</th>
                    <th className="py-2.5 px-3">PIN / Zone</th>
                    <th className="py-2.5 px-3">Wt</th>
                    <th className="py-2.5 px-3">Mode</th>
                    <th className="py-2.5 px-3">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bulkRows.map((r) => (
                    <tr key={r.rowNum}>
                      <td className="py-2 px-3 font-mono tabular-nums">{r.rowNum}</td>
                      <td className="py-2 px-3 font-medium text-slate-900">{r.recipientName}</td>
                      <td className="py-2 px-3 font-mono tabular-nums">
                        {r.deliveryPin} {r.deliveryZone ? `(${r.deliveryZone.id})` : ''}
                      </td>
                      <td className="py-2 px-3 tabular-nums">{r.weightKg} kg</td>
                      <td className="py-2 px-3">{r.paymentMode}{r.codAmount > 0 ? ` ${formatINR(r.codAmount)}` : ''}</td>
                      <td className={`py-2 px-3 font-medium ${r.valid ? 'text-emerald-700' : 'text-red-600'}`}>
                        {r.valid ? 'Ready' : r.error}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-600 tabular-nums">
              {validBulkRows.length} of {bulkRows.length} rows valid · Pickup PIN {pickupPin}
            </span>
            <button
              type="button"
              disabled={validBulkRows.length === 0 || bulkBusy}
              onClick={handleBulkUpload}
              className="specular-btn h-10 px-5 rounded-xl text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              {bulkBusy ? 'Booking batch…' : `Book ${validBulkRows.length} valid orders`}
            </button>
          </div>
        </div>
      )}

      {tab === 'shipments' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 no-print">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search AWB, recipient, or PIN…"
                className="glass-input w-full h-10 pl-9 pr-3 rounded-xl text-xs"
              />
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-9 px-3.5 rounded-xl glass-input text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          {filteredParcels.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No shipments yet. Book a parcel or import a bulk CSV to get started.
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70">
              {filteredParcels.map((p) => {
                const isOpen = expandedId === p.id;
                return (
                  <div key={p.id} className="py-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : p.id)}
                        className="text-left min-w-0 cursor-pointer"
                      >
                        <div className="flex items-center gap-2 text-xs font-mono text-slate-500 tabular-nums">
                          <span className="font-semibold text-slate-900">{p.trackingCode}</span>
                          <span>·</span>
                          <span>{PARCEL_STATUS_LABELS[p.status] || p.status}</span>
                          <span>·</span>
                          <span>{p.deliveryZone} (Loop {p.loop})</span>
                        </div>
                        <div className="text-sm font-medium text-slate-800 mt-0.5 truncate">
                          {p.recipientName} · {p.deliveryPin} · {p.weightKg} kg ·{' '}
                          {p.paymentMode === 'COD' ? `COD ${formatINR(p.codAmount)}` : 'Prepaid'}
                        </div>
                      </button>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setLabelParcel(p)}
                          className="h-8 px-2.5 rounded-lg glass-input text-xs text-slate-700 flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          4×6 Label
                        </button>
                        <button
                          type="button"
                          onClick={() => setInvoiceParcel(p)}
                          className="h-8 px-2.5 rounded-lg glass-input text-xs text-slate-700 flex items-center gap-1 cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          GST
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyTrack(p.trackingCode)}
                          className="h-8 px-2.5 rounded-lg glass-input text-xs text-slate-700 flex items-center gap-1 cursor-pointer"
                        >
                          {copiedCode === p.trackingCode ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          Track
                        </button>
                        <a
                          href={buildWhatsAppLink(
                            p.recipientPhone,
                            `Hi ${p.recipientName}, your Hyderabadi Couriers parcel ${p.trackingCode} is ${PARCEL_STATUS_LABELS[p.status] || p.status}. Share OTP ${p.otp} at delivery.`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-8 px-2.5 rounded-lg bg-emerald-700 text-white text-xs flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          WA
                        </a>
                      </div>
                    </div>
                    {isOpen && <ShipmentTimeline status={p.status} compact />}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <div className="glass-panel rounded-3xl p-6 space-y-4 no-print">
          <h2 className="text-lg font-bold text-slate-900">Payments & UTR receipts</h2>
          {payments.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No payment receipts recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="text-left text-slate-500 border-b border-slate-200/80">
                  <tr>
                    <th className="py-2.5 pr-3">UTR Ref</th>
                    <th className="py-2.5 pr-3">AWB</th>
                    <th className="py-2.5 pr-3">Method</th>
                    <th className="py-2.5 pr-3">Type</th>
                    <th className="py-2.5 text-right">Amount</th>
                    <th className="py-2.5 pl-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((pay) => (
                    <tr key={pay.id}>
                      <td className="py-2.5 pr-3 font-mono font-medium text-slate-900">{pay.utrRef}</td>
                      <td className="py-2.5 pr-3 font-mono text-slate-600">{pay.trackingCode}</td>
                      <td className="py-2.5 pr-3">{pay.method}</td>
                      <td className="py-2.5 pr-3 text-slate-600">{pay.type}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-semibold">{formatINR(pay.amount)}</td>
                      <td className="py-2.5 pl-3 font-medium text-emerald-700">{pay.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'cod' && (
        <div className="grid sm:grid-cols-2 gap-5 no-print">
          <div className="glass-card rounded-2xl p-6">
            <div className="text-xs text-slate-500">COD expected (active + delivered)</div>
            <div className="text-3xl font-bold text-slate-900 tabular-nums mt-1">{formatINR(codPending)}</div>
            <p className="text-xs text-slate-500 mt-2">Twice-weekly bank settlement directly into seller account.</p>
          </div>
          <div className="glass-card rounded-2xl p-6">
            <div className="text-xs text-slate-500">COD collected on delivered parcels</div>
            <div className="text-3xl font-bold text-emerald-700 tabular-nums mt-1">{formatINR(codDelivered)}</div>
            <p className="text-xs text-slate-500 mt-2">Reconciled daily against rider UPI QR & cash deposits.</p>
          </div>
        </div>
      )}

      {/* Test-mode payment checkout modal */}
      {checkoutDraft && (
        <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm flex items-center justify-center p-4 no-print">
          <div className="glass-panel bg-white/95 rounded-3xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Complete freight checkout</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isDemo
                    ? 'Sandbox mode · records receipt locally'
                    : 'Test mode · records real UTR receipt in Firestore'}
                </p>
              </div>
              <button type="button" onClick={() => setCheckoutDraft(null)} className="cursor-pointer">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <div className="space-y-2">
              {PAYMENT_METHODS.map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setCheckoutMethod(pm.id)}
                  className={`w-full rounded-xl p-3 text-left border flex items-center justify-between cursor-pointer ${
                    checkoutMethod === pm.id
                      ? 'bg-orange-50 border-orange-500 text-orange-950'
                      : 'bg-white/70 border-slate-200 text-slate-700'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold">{pm.label}</div>
                    <div className="text-[11px] text-slate-500">{pm.note}</div>
                  </div>
                  {checkoutMethod === pm.id && <CheckCircle2 className="w-4 h-4 text-orange-600" />}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmPaymentAndBook}
              className="specular-btn w-full h-11 rounded-xl text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Processing…' : `Pay ${formatINR(checkoutDraft.quote.total)} & generate AWB`}
            </button>
          </div>
        </div>
      )}

      {/* Printable 4x6 Thermal Label Modal */}
      {labelParcel && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 print-label">
            <div className="flex items-center justify-between no-print">
              <span className="text-xs font-semibold text-slate-500">4×6 Thermal AWB Label</span>
              <button type="button" onClick={() => setLabelParcel(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="border-2 border-slate-900 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-300 pb-2">
                <BrandMark size={26} />
                <span className="font-mono font-bold text-lg">{labelParcel.deliveryZone}</span>
              </div>
              <div className="text-center">
                <BarcodeSvg value={labelParcel.trackingCode} height={48} />
                <div className="font-mono text-sm font-bold mt-1">{labelParcel.trackingCode}</div>
              </div>
              <div className="text-xs space-y-1 border-t border-slate-300 pt-2">
                <div className="font-bold">TO: {labelParcel.recipientName}</div>
                <div>{labelParcel.deliveryAddress}</div>
                <div className="font-mono font-semibold">PIN: {labelParcel.deliveryPin} · Loop {labelParcel.loop}</div>
                <div className="pt-1 flex justify-between font-mono tabular-nums">
                  <span>{labelParcel.weightKg} kg</span>
                  <span>{labelParcel.paymentMode === 'COD' ? `COD ${formatINR(labelParcel.codAmount)}` : 'PREPAID'}</span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print specular-dark-btn w-full h-10 rounded-xl text-xs font-semibold text-white cursor-pointer"
            >
              Print 4×6 label
            </button>
          </div>
        </div>
      )}

      {/* Printable GST Tax Invoice Modal */}
      {invoiceParcel && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 print-label">
            <div className="flex items-center justify-between no-print">
              <span className="text-xs font-semibold text-slate-500">GST Tax Invoice (SAC 996812)</span>
              <button type="button" onClick={() => setInvoiceParcel(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="border border-slate-300 rounded-xl p-4 space-y-3 text-xs">
              <div className="flex justify-between items-start border-b border-slate-200 pb-3">
                <div>
                  <div className="font-bold text-sm text-slate-900">Hyderabadi Couriers Pvt. Ltd.</div>
                  <div className="text-slate-500">Bowenpally Hub, Hyderabad 500011</div>
                </div>
                <div className="text-right font-mono">
                  <div className="font-semibold">{invoiceParcel.trackingCode}</div>
                  <div className="text-slate-500">Invoice</div>
                </div>
              </div>
              <div className="space-y-1">
                <div><span className="text-slate-500">Billed to:</span> {invoiceParcel.sellerName}</div>
                <div><span className="text-slate-500">Route:</span> {invoiceParcel.pickupZone} → {invoiceParcel.deliveryZone} ({invoiceParcel.weightKg} kg)</div>
              </div>
              <div className="border-t border-slate-200 pt-2 space-y-1 tabular-nums">
                {(() => {
                  const total = Number(invoiceParcel.feeRupees) || 70;
                  const cgst = Math.round((total * 9) / 118);
                  const sgst = cgst;
                  const base = total - cgst - sgst;
                  return (
                    <>
                      <div className="flex justify-between"><span>Taxable freight value</span><span>{formatINR(base)}</span></div>
                      <div className="flex justify-between text-slate-600"><span>CGST (9%)</span><span>{formatINR(cgst)}</span></div>
                      <div className="flex justify-between text-slate-600"><span>SGST (9%)</span><span>{formatINR(sgst)}</span></div>
                      <div className="flex justify-between font-bold text-sm border-t border-slate-200 pt-1.5"><span>Total Invoice Value</span><span>{formatINR(total)}</span></div>
                    </>
                  );
                })()}
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print specular-dark-btn w-full h-10 rounded-xl text-xs font-semibold text-white cursor-pointer"
            >
              Print GST invoice
            </button>
          </div>
        </div>
      )}

      {tab === 'track' && (
        <TrackingTab parcels={parcels} defaultPin={pickupPin} />
      )}

      {tab === 'settings' && (
        <AppSettingsPanel
          appId="seller"
          settings={settings}
          onUpdateSettings={(next) => {
            onUpdateSettings?.(next);
            if (next.defaultPickupPin) setPickupPin(next.defaultPickupPin);
            if (next.defaultServiceTier) setServiceTier(next.defaultServiceTier);
            if (typeof next.autoEvGreen === 'boolean') setEvGreen(next.autoEvGreen);
          }}
          onOpenPermissions={onOpenPermissions}
          onReplayWelcome={onReplayWelcome}
        />
      )}

      <MobileTabBar tabs={tabs} activeTab={tab} onChange={setTab} />
    </div>
  );
}
