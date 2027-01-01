import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Database,
  Download,
  FileCheck2,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  MapPin,
  MessageCircle,
  Moon,
  Package,
  Search,
  Settings,
  Sun,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import {
  addStaffMember,
  createSettlementBatch,
  removeStaffMember,
  seedSampleCourierData,
  subscribeParcels,
  subscribePayments,
  subscribeSettlements,
  subscribeStaff,
  updateSettlementStatus,
} from '../services/firestoreService.js';
import { ZONES } from '../data/zones.js';
import {
  createDemoParcels,
  createDemoPayments,
  createDemoSettlements,
  createDemoStaff,
} from '../data/demoExamples.js';
import {
  buildParcelCsv,
  buildWhatsAppLink,
  calculateCarbonSavingsKg,
  calculateCodSummary,
  formatINR,
  FOUNDER_APPROVAL_THRESHOLD,
  PARCEL_STATUS_LABELS,
  reconcileBankUtrs,
  requiresFounderApproval,
} from '../utils/logistics.js';
import { BrandMark } from '../components/BrandMark.jsx';
import { ShipmentTimeline } from '../components/ShipmentTimeline.jsx';
import { HyderabadiFleetMap } from '../components/HyderabadiFleetMap.jsx';
import { AppSettingsPanel } from '../components/AppSettingsPanel.jsx';
import { TrackingTab } from '../components/TrackingTab.jsx';

const NAV = [
  { id: 'overview', label: 'Control Tower', icon: LayoutDashboard },
  { id: 'shipments', label: 'Shipments', icon: Package },
  { id: 'track', label: 'Track & Map', icon: MapPin },
  { id: 'alerts', label: 'SLA & RTO', icon: AlertTriangle },
  { id: 'payments', label: 'Payments & Recon', icon: CreditCard },
  { id: 'payouts', label: 'COD Payouts', icon: Wallet },
  { id: 'team', label: 'Team Access', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AdminApp({
  onBackHome,
  settings = { theme: 'dark', autoHighlightRto: true, showMakerCheckerNote: true, defaultLandingSection: 'overview' },
  onUpdateSettings,
  onOpenPermissions,
  onReplayWelcome,
  onToggleTheme,
}) {
  const { user, isAdmin, isDemo, exitDemoMode } = useAuth();
  const [section, setSection] = useState(settings.defaultLandingSection || 'overview');
  const [parcels, setParcels] = useState([]);
  const [payments, setPayments] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [staff, setStaff] = useState([]);
  const [zoneFilter, setZoneFilter] = useState(null);
  const [search, setSearch] = useState('');
  const [drawerParcel, setDrawerParcel] = useState(null);
  const [notice, setNotice] = useState(null);
  const [seeding, setSeeding] = useState(false);

  // Bank reconciliation state
  const [bankText, setBankText] = useState('');

  // Settlement batch form
  const [partyName, setPartyName] = useState('');
  const [batchAmount, setBatchAmount] = useState('');
  const [batchCount, setBatchCount] = useState('1');
  const [batchType, setBatchType] = useState('SELLER_COD');

  // Team access form
  const [newUid, setNewUid] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('ops');
  const [newZone, setNewZone] = useState('HUB');

  useEffect(() => {
    if (isDemo) {
      setParcels(createDemoParcels());
      setPayments(createDemoPayments());
      setSettlements(createDemoSettlements());
      setStaff(createDemoStaff());
      return undefined;
    }
    const u1 = subscribeParcels({ uid: user?.uid, isStaff: true, onData: setParcels });
    const u2 = subscribePayments({ uid: user?.uid, isStaff: true, onData: setPayments });
    const u3 = subscribeSettlements({ uid: user?.uid, isStaff: true, onData: setSettlements });
    const u4 = isAdmin ? subscribeStaff({ onData: setStaff }) : undefined;
    return () => {
      u1?.();
      u2?.();
      u3?.();
      u4?.();
    };
  }, [user, isAdmin, isDemo]);

  const codSummary = useMemo(() => calculateCodSummary(parcels), [parcels]);
  const totalCo2Saved = useMemo(
    () => parcels.reduce((s, p) => s + calculateCarbonSavingsKg(p.weightKg, true), 0),
    [parcels]
  );

  const alertParcels = useMemo(
    () =>
      parcels.filter(
        (p) => p.status === 'FAILED_ATTEMPT' || p.status === 'RETURNED' || p.attempts >= 2
      ),
    [parcels]
  );

  const filteredParcels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return parcels.filter((p) => {
      if (zoneFilter && p.deliveryZone !== zoneFilter) return false;
      if (!q) return true;
      return (
        p.trackingCode.toLowerCase().includes(q) ||
        p.recipientName.toLowerCase().includes(q) ||
        p.sellerName.toLowerCase().includes(q) ||
        p.deliveryPin.includes(q)
      );
    });
  }, [parcels, zoneFilter, search]);

  const recon = useMemo(() => reconcileBankUtrs(payments, bankText), [payments, bankText]);

  const handleSeedSamples = async () => {
    if (!isAdmin || !user) return;
    setSeeding(true);
    try {
      if (isDemo) {
        setParcels(createDemoParcels());
        setPayments(createDemoPayments());
        setSettlements(createDemoSettlements());
        setNotice({ type: 'ok', text: 'Reloaded 6 sandbox Hyderabad parcels across Loop A & B.' });
      } else {
        const count = await seedSampleCourierData(user.uid, user.displayName || 'Admin');
        setNotice({ type: 'ok', text: `Loaded ${count} sample Hyderabad parcels across Loop A & B.` });
      }
    } catch (e) {
      setNotice({ type: 'error', text: e?.message || 'Unable to seed sample data.' });
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    const amount = Number(batchAmount) || 0;
    if (!partyName.trim() || amount <= 0) return;
    try {
      const flagged = requiresFounderApproval(amount);
      if (isDemo) {
        setSettlements((prev) => [
          {
            id: `demo-stl-${Date.now()}`,
            type: batchType,
            partyName: partyName.trim(),
            amount,
            parcelCount: Math.max(1, Number(batchCount) || 1),
            requiresFounderApproval: flagged,
            status: 'PENDING',
          },
          ...prev,
        ]);
      } else {
        await createSettlementBatch({
          type: batchType,
          partyName: partyName.trim(),
          amount,
          parcelCount: Math.max(1, Number(batchCount) || 1),
          createdByUid: user.uid,
        });
      }
      setPartyName('');
      setBatchAmount('');
      setBatchCount('1');
      setNotice({
        type: 'ok',
        text: flagged
          ? 'Payout batch created and flagged for founder approval (> ₹5,000).'
          : 'Payout batch created.',
      });
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Failed to create batch.' });
    }
  };

  const handleUpdateSettlement = async (id, nextStatus) => {
    if (isDemo) {
      setSettlements((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: nextStatus } : s))
      );
      return;
    }
    await updateSettlementStatus(id, nextStatus);
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    if (!newUid.trim() || !newName.trim()) return;
    try {
      if (isDemo) {
        setStaff((prev) => [
          ...prev.filter((m) => m.uid !== newUid.trim()),
          {
            uid: newUid.trim(),
            displayName: newName.trim(),
            role: newRole,
            zoneId: newZone,
          },
        ]);
      } else {
        await addStaffMember({
          uid: newUid.trim(),
          displayName: newName.trim(),
          role: newRole,
          zoneId: newZone,
        });
      }
      setNewUid('');
      setNewName('');
      setNotice({ type: 'ok', text: `Staff access granted${isDemo ? ' (sandbox)' : ''}.` });
    } catch (err) {
      setNotice({ type: 'error', text: err?.message || 'Failed to add staff.' });
    }
  };

  const handleRemoveStaff = async (uid) => {
    if (isDemo) {
      setStaff((prev) => prev.filter((m) => m.uid !== uid));
      return;
    }
    await removeStaffMember(uid);
  };

  const handleExportCsv = () => {
    const blob = new Blob([buildParcelCsv(filteredParcels)], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hyderabadi-couriers-manifest.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex bg-[#EEF2F7]">
      {/* Desktop Obsidian Glass Sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col bg-[#0B1220] text-white border-r border-white/10 p-4 justify-between sticky top-0 h-screen">
        <div className="space-y-6">
          <div className="px-2 pt-1">
            <BrandMark size={32} dark />
            <div className="text-[11px] text-slate-400 mt-1.5">Desktop Web Control Tower</div>
          </div>
          <nav className="space-y-1">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`w-full h-10 px-3 rounded-xl text-xs font-medium flex items-center justify-between cursor-pointer transition-all ${
                    active
                      ? 'bg-orange-600 text-white shadow-lg shadow-orange-600/25'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.id === 'alerts' && alertParcels.length > 0 && (
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-red-500/80 text-white">
                      {alertParcels.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-slate-200 flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Portal
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {isDemo && (
          <div className="bg-amber-950/92 text-amber-50 border-b border-amber-500/30 px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="flex items-center gap-2">
              <FlaskConical className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>
                Sandbox Test Example active ·{' '}
                <span className="font-mono text-amber-200">{user?.email}</span>
                {' '}— changes stay local and do not touch live Firestore.
              </span>
            </span>
            <button
              type="button"
              onClick={exitDemoMode}
              className="px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/30 text-amber-100 font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              Exit Test Mode
            </button>
          </div>
        )}
        <div className="md:hidden bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900">
          Admin Control Tower is designed for desktop web browsers. Use a wider screen for full tables.
        </div>

        <header className="h-16 px-6 flex items-center justify-between gap-4 border-b border-white/80 bg-white/60 backdrop-blur-xl sticky top-0 z-20">
          <h1 className="text-lg font-bold text-slate-900">
            {NAV.find((n) => n.id === section)?.label}
          </h1>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedSamples}
                className="h-9 px-3 rounded-xl glass-input text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Database className="w-3.5 h-3.5 text-orange-600" />
                {seeding ? 'Loading…' : 'Load 6 sample parcels'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleTheme?.()}
              aria-label={settings.theme === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              title={settings.theme === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              className="h-9 w-9 rounded-xl glass-input flex items-center justify-center cursor-pointer shrink-0"
            >
              {settings.theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-700" />
              )}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="specular-dark-btn h-9 px-3.5 rounded-xl text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
        </header>

        <main className="p-6 space-y-6 flex-1">
          {notice && (
            <div
              className={`rounded-2xl px-4 py-3 text-xs font-medium flex items-center justify-between ${
                notice.type === 'error'
                  ? 'bg-red-50 border border-red-200 text-red-800'
                  : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
              }`}
            >
              <span>{notice.text}</span>
              <button type="button" onClick={() => setNotice(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
          )}

          {section === 'overview' && (
            <div className="space-y-6">
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  ['Active Parcels', String(parcels.length), `${codSummary.deliveredCount} delivered`],
                  ['COD Collected', formatINR(codSummary.totalCollected), `${formatINR(codSummary.pendingCod)} pending`],
                  ['First-Attempt SLA', `${codSummary.firstAttemptRatePct}%`, `${alertParcels.length} ${alertParcels.length === 1 ? 'exception' : 'exceptions'}`],
                  ['EV CO₂ Saved', `${totalCo2Saved.toFixed(1)} kg`, 'Across active loops'],
                ].map(([label, val, sub]) => (
                  <div key={label} className="glass-card rounded-2xl p-5">
                    <div className="text-xs text-slate-500">{label}</div>
                    <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">{val}</div>
                    <div className="text-[11px] text-slate-500 mt-1 tabular-nums">{sub}</div>
                  </div>
                ))}
              </div>

              <HyderabadiFleetMap
                parcels={parcels}
                selectedZone={zoneFilter}
                onSelectZone={(z) => {
                  setZoneFilter(z);
                  if (z) setSection('shipments');
                }}
              />
            </div>
          )}

          {section === 'shipments' && (
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[240px] max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter AWB, seller, recipient, PIN…"
                    className="glass-input w-full h-10 pl-9 pr-3 rounded-xl text-xs"
                  />
                </div>
                {zoneFilter && (
                  <button
                    type="button"
                    onClick={() => setZoneFilter(null)}
                    className="text-xs font-medium text-orange-600 hover:underline cursor-pointer"
                  >
                    Clear zone filter ({zoneFilter})
                  </button>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="text-left text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 pr-3">AWB</th>
                      <th className="py-2.5 pr-3">Seller</th>
                      <th className="py-2.5 pr-3">Recipient</th>
                      <th className="py-2.5 pr-3">Zone / Loop</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredParcels.map((p) => (
                      <tr
                        key={p.id}
                        onClick={() => setDrawerParcel(p)}
                        className="hover:bg-white/70 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 pr-3 font-mono font-semibold text-slate-900">{p.trackingCode}</td>
                        <td className="py-2.5 pr-3 text-slate-700">{p.sellerName}</td>
                        <td className="py-2.5 pr-3 text-slate-700">{p.recipientName}</td>
                        <td className="py-2.5 pr-3 font-mono text-slate-600">{p.deliveryZone} / {p.loop}</td>
                        <td className="py-2.5 pr-3">{PARCEL_STATUS_LABELS[p.status] || p.status}</td>
                        <td className="py-2.5 text-right font-mono tabular-nums">
                          {p.paymentMode === 'COD' ? `COD ${formatINR(p.codAmount)}` : formatINR(p.feeRupees)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'alerts' && (
            <div className="glass-panel rounded-3xl p-6 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">SLA Breaches & RTO Exceptions</h2>
                <p className="text-xs text-slate-500 mt-0.5">Parcels with failed attempts, 2+ retries, or returned status.</p>
              </div>
              {alertParcels.length === 0 ? (
                <div className="py-10 text-center text-sm text-emerald-700 flex items-center justify-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  All active shipments are inside SLA.
                </div>
              ) : (
                <div className="divide-y divide-slate-200/70">
                  {alertParcels.map((p) => (
                    <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-mono font-semibold text-sm text-slate-900">
                          {p.trackingCode} · {PARCEL_STATUS_LABELS[p.status]} ({p.attempts}/3)
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          {p.recipientName} · {p.deliveryZone} · {p.failReason || 'Needs follow-up'}
                        </div>
                      </div>
                      <a
                        href={buildWhatsAppLink(
                          p.recipientPhone,
                          `Hyderabadi Couriers support: Please confirm convenient delivery time for parcel ${p.trackingCode}.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 px-3 rounded-lg bg-emerald-700 text-white text-xs font-medium flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Escalate WA
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {section === 'payments' && (
            <div className="space-y-5">
              <div className="glass-panel rounded-3xl p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-blue-700" />
                  <h2 className="text-base font-bold text-slate-900">Bank Statement UTR Reconciliation</h2>
                </div>
                <textarea
                  rows={3}
                  value={bankText}
                  onChange={(e) => setBankText(e.target.value)}
                  placeholder="Paste bank CSV / NEFT / UPI statement lines containing UTR references to auto-match against Firestore payments…"
                  className="glass-input w-full rounded-2xl p-3 text-xs font-mono"
                />
                {bankText.trim() && (
                  <div className="grid sm:grid-cols-2 gap-3 text-xs tabular-nums">
                    <div className="rounded-xl bg-emerald-50/90 border border-emerald-200 p-3">
                      <div className="font-semibold text-emerald-900">Matched: {recon.matched.length} receipts</div>
                      <div className="text-emerald-700 mt-0.5">{formatINR(recon.matchedAmount)} verified</div>
                    </div>
                    <div className="rounded-xl bg-amber-50/90 border border-amber-200 p-3">
                      <div className="font-semibold text-amber-900">Unmatched: {recon.unmatched.length} receipts</div>
                      <div className="text-amber-700 mt-0.5">{formatINR(recon.unmatchedAmount)} pending bank credit</div>
                    </div>
                  </div>
                )}
              </div>

              <div className="glass-panel rounded-3xl p-6">
                <h3 className="text-sm font-bold text-slate-900 mb-3">All payments ledger ({payments.length})</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="text-left text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-2 pr-3">UTR Ref</th>
                        <th className="py-2 pr-3">AWB</th>
                        <th className="py-2 pr-3">Payer</th>
                        <th className="py-2 pr-3">Method</th>
                        <th className="py-2 text-right">Amount</th>
                        <th className="py-2 pl-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {payments.map((pay) => (
                        <tr key={pay.id}>
                          <td className="py-2 pr-3 font-mono font-medium">{pay.utrRef}</td>
                          <td className="py-2 pr-3 font-mono text-slate-600">{pay.trackingCode}</td>
                          <td className="py-2 pr-3">{pay.payerName}</td>
                          <td className="py-2 pr-3">{pay.method}</td>
                          <td className="py-2 text-right font-mono tabular-nums font-semibold">{formatINR(pay.amount)}</td>
                          <td className="py-2 pl-3 text-emerald-700 font-medium">{pay.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {section === 'payouts' && (
            <div className="space-y-5">
              <form onSubmit={handleCreateBatch} className="glass-panel rounded-3xl p-6 grid sm:grid-cols-5 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Party Name</label>
                  <input value={partyName} onChange={(e) => setPartyName(e.target.value)} required placeholder="Seller or Rider name" className="glass-input w-full h-10 px-3 rounded-xl text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Type</label>
                  <select value={batchType} onChange={(e) => setBatchType(e.target.value)} className="glass-input w-full h-10 px-2 rounded-xl text-xs">
                    <option value="SELLER_COD">Seller COD</option>
                    <option value="RIDER_DAILY">Rider Daily</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">Amount (₹)</label>
                  <input type="number" min={1} value={batchAmount} onChange={(e) => setBatchAmount(e.target.value)} required className="glass-input w-full h-10 px-3 rounded-xl text-xs font-mono" />
                </div>
                <button type="submit" className="specular-btn h-10 rounded-xl text-xs font-semibold text-white cursor-pointer">
                  Create batch
                </button>
              </form>

              <div className="glass-panel rounded-3xl p-6 space-y-3">
                <div className="text-xs text-slate-500">
                  Maker-checker rule: payouts above {formatINR(FOUNDER_APPROVAL_THRESHOLD)} require explicit founder approval.
                </div>
                {settlements.map((s) => (
                  <div key={s.id} className="rounded-2xl bg-white/75 border border-slate-200/80 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {s.partyName} · {formatINR(s.amount)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {s.type} · {s.status}{s.requiresFounderApproval ? ' · Founder approval required' : ''}
                      </div>
                    </div>
                    {isAdmin && s.status !== 'SETTLED' && (
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateSettlement(s.id, s.status === 'PENDING' ? 'APPROVED' : 'SETTLED')
                        }
                        className="h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-medium cursor-pointer"
                      >
                        {s.status === 'PENDING' ? 'Approve' : 'Mark settled'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {section === 'team' && (
            <div className="space-y-5">
              {isAdmin && (
                <form onSubmit={handleAddStaff} className="glass-panel rounded-3xl p-6 grid sm:grid-cols-5 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Google UID</label>
                    <input value={newUid} onChange={(e) => setNewUid(e.target.value)} required placeholder="Paste UID" className="glass-input w-full h-10 px-3 rounded-xl text-xs font-mono" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Display Name</label>
                    <input value={newName} onChange={(e) => setNewName(e.target.value)} required className="glass-input w-full h-10 px-3 rounded-xl text-xs" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Role</label>
                    <select value={newRole} onChange={(e) => setNewRole(e.target.value)} className="glass-input w-full h-10 px-2 rounded-xl text-xs">
                      <option value="ops">Ops Manager / Finance</option>
                      <option value="hub">Hub / Store Lead</option>
                      <option value="rider">Field Rider</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Assigned Zone</label>
                    <select value={newZone} onChange={(e) => setNewZone(e.target.value)} className="glass-input w-full h-10 px-2 rounded-xl text-xs">
                      <option value="HUB">HUB · Bowenpally</option>
                      {ZONES.map((z) => (
                        <option key={z.id} value={z.id}>{z.id} · {z.shortName}</option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="specular-btn h-10 rounded-xl text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer">
                    <UserPlus className="w-3.5 h-3.5" />
                    Grant
                  </button>
                </form>
              )}

              <div className="glass-panel rounded-3xl p-6 space-y-2">
                {staff.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">No extra staff records yet.</p>
                ) : (
                  staff.map((m) => (
                    <div key={m.uid} className="py-2.5 flex items-center justify-between border-b border-slate-100 last:border-0">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{m.displayName}</div>
                        <div className="text-xs text-slate-500 font-mono">{m.role} · {m.zoneId} · {m.uid}</div>
                      </div>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => handleRemoveStaff(m.uid)}
                          className="h-8 w-8 rounded-lg hover:bg-red-50 text-red-600 flex items-center justify-center cursor-pointer"
                          aria-label="Remove staff"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
          {section === 'track' && (
            <TrackingTab parcels={parcels} />
          )}
          {section === 'settings' && (
            <AppSettingsPanel
              appId="admin"
              settings={settings}
              onUpdateSettings={onUpdateSettings}
              onOpenPermissions={onOpenPermissions}
              onReplayWelcome={onReplayWelcome}
            />
          )}
        </main>
      </div>

      {/* Slide-out AWB Detail Drawer */}
      {drawerParcel && (
        <div className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-sm flex justify-end">
          <div className="bg-white/95 backdrop-blur-xl w-full max-w-md h-full p-6 overflow-y-auto space-y-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-mono text-xs text-slate-500">AWB Detail Drawer</div>
                <h2 className="text-xl font-bold text-slate-900">{drawerParcel.trackingCode}</h2>
              </div>
              <button type="button" onClick={() => setDrawerParcel(null)} className="cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <ShipmentTimeline status={drawerParcel.status} />
            <div className="rounded-2xl bg-slate-50 p-4 text-xs space-y-1.5">
              <div><span className="text-slate-500">Seller:</span> {drawerParcel.sellerName}</div>
              <div><span className="text-slate-500">Recipient:</span> {drawerParcel.recipientName} ({drawerParcel.recipientPhone})</div>
              <div><span className="text-slate-500">Address:</span> {drawerParcel.deliveryAddress}, {drawerParcel.deliveryPin}</div>
              <div><span className="text-slate-500">Route:</span> {drawerParcel.pickupZone} → {drawerParcel.deliveryZone} (Loop {drawerParcel.loop})</div>
              <div><span className="text-slate-500">Proof / Note:</span> {drawerParcel.proofNote || drawerParcel.failReason || '—'}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
