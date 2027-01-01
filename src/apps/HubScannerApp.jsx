import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Lock,
  MapPin,
  Package,
  Printer,
  Scale,
  ScanBarcode,
  Settings,
  Truck,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import {
  dispatchBagOnLoop,
  markParcelCollected,
  receiveBagAtStore,
  sortParcelsIntoBag,
  subscribeBags,
  subscribeParcels,
} from '../services/firestoreService.js';
import { ZONES } from '../data/zones.js';
import { createDemoBags, createDemoParcels } from '../data/demoExamples.js';
import {
  getLifoLoadOrder,
  loadOfflineQueue,
  playScanTone,
  saveOfflineQueue,
} from '../utils/logistics.js';
import { BarcodeSvg } from '../components/BarcodeSvg.jsx';
import { MobileTabBar } from '../components/MobileTabBar.jsx';
import { AppSettingsPanel } from '../components/AppSettingsPanel.jsx';
import { TrackingTab } from '../components/TrackingTab.jsx';

const HUB_QUEUE_KEY = 'hc_hub_offline_scans_v1';

export function HubScannerApp({
  settings = { theme: 'dark', scanSoundOn: true, defaultStation: 'HUB', strictWeightCheck: true },
  onUpdateSettings,
  onOpenPermissions,
  onReplayWelcome,
}) {
  const { user, staffZone, isDemo } = useAuth();
  const [station, setStation] = useState(
    () => settings.defaultStation || (staffZone && staffZone !== 'HUB' ? staffZone : 'HUB')
  );
  const [tab, setTab] = useState('sort');
  const [scanInput, setScanInput] = useState('');
  const [soundOn, setSoundOn] = useState(settings.scanSoundOn !== false);
  const [feedback, setFeedback] = useState(null);
  const [parcels, setParcels] = useState([]);
  const [bags, setBags] = useState([]);
  const [printBag, setPrintBag] = useState(null);
  const [busyZone, setBusyZone] = useState('');

  // Bag weight check & seal lock
  const [scaleWeights, setScaleWeights] = useState({});
  const [sealNumber, setSealNumber] = useState('');
  const [exceptionNote, setExceptionNote] = useState('');
  const [offlineQueue, setOfflineQueue] = useState(() => loadOfflineQueue(HUB_QUEUE_KEY));

  // Camera scanner state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraNote, setCameraNote] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    if (isDemo) {
      setParcels(createDemoParcels());
      setBags(createDemoBags());
      return undefined;
    }
    const u1 = subscribeParcels({ uid: user?.uid, isStaff: true, onData: setParcels });
    const u2 = subscribeBags({ onData: setBags });
    return () => {
      u1?.();
      u2?.();
    };
  }, [user?.uid, isDemo]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks?.().forEach((t) => t.stop());
    };
  }, []);

  const flash = (type, text) => {
    setFeedback({ type, text });
    if (soundOn) playScanTone(type === 'ok');
  };

  const stopCamera = () => {
    streamRef.current?.getTracks?.().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  const startCamera = async () => {
    setCameraNote('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraNote('Camera API unavailable here. Use the barcode input box below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(async () => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        if (!('BarcodeDetector' in window)) {
          setCameraNote('Live preview active. This browser lacks native BarcodeDetector — type or use handheld laser.');
          return;
        }
        const detector = new window.BarcodeDetector({ formats: ['code_128', 'qr_code', 'ean_13'] });
        const tick = async () => {
          if (!streamRef.current || !videoRef.current) return;
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              setScanInput(codes[0].rawValue);
              stopCamera();
              await processScan(codes[0].rawValue);
              return;
            }
          } catch {}
          if (streamRef.current) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, 100);
    } catch {
      setCameraNote('Camera permission denied. Use keyboard-wedge scanner or manual entry.');
    }
  };

  const pushOfflineScan = (code, reason) => {
    const next = [{ code, station, ts: new Date().toISOString(), reason }, ...offlineQueue].slice(0, 50);
    setOfflineQueue(next);
    saveOfflineQueue(HUB_QUEUE_KEY, next);
  };

  const processScan = async (rawCode) => {
    const code = String(rawCode ?? scanInput).trim().toUpperCase();
    if (!code) return;
    setScanInput('');

    if (!navigator.onLine) {
      pushOfflineScan(code, 'Queued offline');
      flash('ok', `Offline: queued ${code} for sync.`);
      return;
    }

    const parcel = parcels.find((p) => p.trackingCode.toUpperCase() === code);
    if (parcel) {
      if (parcel.status === 'BOOKED') {
        if (isDemo) {
          setParcels((prev) =>
            prev.map((item) => (item.id === parcel.id ? { ...item, status: 'COLLECTED' } : item))
          );
        } else {
          await markParcelCollected(parcel.id);
        }
        flash('ok', `Collected ${parcel.trackingCode} → ready for ${parcel.deliveryZone} rack.`);
      } else {
        flash('ok', `${parcel.trackingCode} · ${parcel.status} · Zone ${parcel.deliveryZone} (Loop ${parcel.loop}).`);
      }
      return;
    }

    const bag = bags.find((b) => b.bagCode.toUpperCase() === code);
    if (bag) {
      if (station !== 'HUB' && bag.status === 'IN_TRANSIT') {
        if (isDemo) {
          setBags((prev) =>
            prev.map((item) => (item.id === bag.id ? { ...item, status: 'RECEIVED' } : item))
          );
          setParcels((prev) =>
            prev.map((p) =>
              (bag.parcelIds || []).includes(p.id) ? { ...p, status: 'AT_STORE' } : p
            )
          );
        } else {
          await receiveBagAtStore(bag, user.uid);
        }
        flash('ok', `Received sealed bag ${bag.bagCode} at ${station} store.`);
      } else {
        flash('ok', `Bag ${bag.bagCode} · ${bag.parcelCount} parcels · ${bag.status}.`);
      }
      return;
    }

    flash('error', `Code "${code}" not found in parcels or bags.`);
  };

  const handleSyncOffline = async () => {
    const pending = [...offlineQueue];
    setOfflineQueue([]);
    saveOfflineQueue(HUB_QUEUE_KEY, []);
    for (const item of pending) {
      await processScan(item.code);
    }
    flash('ok', `Synced ${pending.length} queued scans.`);
  };

  const toSortByZone = useMemo(() => {
    const map = {};
    for (const z of ZONES) map[z.id] = [];
    for (const p of parcels) {
      if ((p.status === 'BOOKED' || p.status === 'COLLECTED') && map[p.deliveryZone]) {
        map[p.deliveryZone].push(p);
      }
    }
    return map;
  }, [parcels]);

  const handleSealZoneBag = async (zone) => {
    const list = toSortByZone[zone.id] || [];
    if (list.length === 0) return;
    setBusyZone(zone.id);
    try {
      let bagCode;
      if (isDemo) {
        bagCode = `BAG-${zone.id}-${Math.floor(1000 + Math.random() * 9000)}`;
        const ids = list.map((p) => p.id);
        const newBag = {
          id: `demo-bag-${Date.now()}`,
          bagCode,
          zoneId: zone.id,
          loop: zone.loop,
          parcelIds: ids,
          parcelCount: list.length,
          status: 'SEALED',
        };
        setBags((prev) => [newBag, ...prev]);
        setParcels((prev) =>
          prev.map((p) => (ids.includes(p.id) ? { ...p, status: 'SORTED' } : p))
        );
      } else {
        bagCode = await sortParcelsIntoBag({
          zoneId: zone.id,
          loop: zone.loop,
          parcels: list,
          sealedByUid: user.uid,
        });
      }
      setPrintBag({ bagCode, zoneId: zone.id, loop: zone.loop, parcelCount: list.length });
      flash('ok', `Sealed ${bagCode} with ${list.length} parcels for ${zone.id}.`);
    } catch (e) {
      flash('error', e?.message || 'Unable to seal bag.');
    } finally {
      setBusyZone('');
    }
  };

  const handleDispatchBag = async (bag) => {
    try {
      if (isDemo) {
        setBags((prev) =>
          prev.map((b) => (b.id === bag.id ? { ...b, status: 'IN_TRANSIT' } : b))
        );
        setParcels((prev) =>
          prev.map((p) =>
            (bag.parcelIds || []).includes(p.id) ? { ...p, status: 'IN_TRANSIT' } : p
          )
        );
      } else {
        await dispatchBagOnLoop(bag);
      }
      flash(
        'ok',
        `Loaded ${bag.bagCode} onto Loop ${bag.loop}${sealNumber ? ` · Seal #${sealNumber}` : ''}.`
      );
    } catch (e) {
      flash('error', e?.message || 'Dispatch failed.');
    }
  };

  const handleReceiveBag = async (bag) => {
    try {
      if (isDemo) {
        setBags((prev) =>
          prev.map((b) => (b.id === bag.id ? { ...b, status: 'RECEIVED' } : b))
        );
        setParcels((prev) =>
          prev.map((p) =>
            (bag.parcelIds || []).includes(p.id) ? { ...p, status: 'AT_STORE' } : p
          )
        );
      } else {
        await receiveBagAtStore(bag, user.uid);
      }
      flash('ok', `Confirmed ${bag.bagCode} at ${bag.zoneId} store${exceptionNote ? ` · Exception logged` : ''}.`);
      setExceptionNote('');
    } catch (e) {
      flash('error', e?.message || 'Receipt confirmation failed.');
    }
  };

  const expectedWeight = (bag) => {
    const sum = (bag.parcelIds || []).reduce((s, id) => {
      const found = parcels.find((p) => p.id === id);
      return s + (Number(found?.weightKg) || 1);
    }, 0);
    return Number(sum.toFixed(2));
  };

  const loopABags = bags.filter((b) => b.loop === 'A' && b.status === 'SEALED');
  const loopBBags = bags.filter((b) => b.loop === 'B' && b.status === 'SEALED');
  const storeIncoming = bags.filter(
    (b) => b.status === 'IN_TRANSIT' && (station === 'HUB' || b.zoneId === station)
  );

  const hubTabs = [
    { id: 'sort', label: 'Night Sort (8 Racks)', shortLabel: 'Sort', icon: Package },
    { id: 'dispatch', label: 'LIFO Truck Bays & Seal', shortLabel: 'Dispatch', badge: loopABags.length + loopBBags.length, icon: Truck },
    { id: 'receive', label: `Store Handover (${storeIncoming.length})`, shortLabel: 'Receive', badge: storeIncoming.length, icon: CheckCircle2 },
    { id: 'track', label: 'Track & Map', shortLabel: 'Track', icon: MapPin },
    { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-6 pb-24 md:pb-6 space-y-6">
      {/* Glossy dark scan deck */}
      <div className="glass-dark rounded-3xl p-5 sm:p-6 text-white space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
              <ScanBarcode className="w-5 h-5 text-orange-400" />
              Bowenpally Hub & Store Scanner
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Active station: {station} · Keyboard laser wedge & camera supported
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={station}
              onChange={(e) => setStation(e.target.value)}
              className="h-9 px-3 rounded-xl bg-white/10 border border-white/15 text-xs text-white focus:outline-none"
            >
              <option value="HUB" className="text-slate-900">HUB · Bowenpally</option>
              {ZONES.map((z) => (
                <option key={z.id} value={z.id} className="text-slate-900">
                  {z.id} · {z.shortName}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={cameraOpen ? stopCamera : startCamera}
              className="h-9 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-xs font-medium text-white flex items-center gap-1.5 cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              {cameraOpen ? 'Stop camera' : 'Camera scan'}
            </button>
            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              className="h-9 w-9 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center cursor-pointer"
              aria-label="Toggle scan sound"
            >
              {soundOn ? <Volume2 className="w-4 h-4 text-emerald-300" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            processScan();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={scanInput}
            onChange={(e) => setScanInput(e.target.value)}
            placeholder="Scan AWB (HYD-XXXXXX) or Bag Code (BAG-Z4-1234) and press Enter"
            className="flex-1 h-12 px-4 rounded-2xl bg-white/10 border border-white/20 text-sm font-mono text-white placeholder:text-slate-400 focus:outline-none focus:border-orange-400"
          />
          <button
            type="submit"
            className="specular-btn h-12 px-6 rounded-2xl text-sm font-semibold text-white cursor-pointer"
          >
            Process scan
          </button>
        </form>

        {cameraOpen && (
          <div className="rounded-2xl overflow-hidden bg-black/70 border border-white/15 relative max-w-md">
            <video ref={videoRef} playsInline muted className="w-full h-48 object-cover" />
            <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 h-0.5 bg-orange-500/90 shadow-[0_0_12px_rgba(234,88,12,0.8)]" />
          </div>
        )}
        {cameraNote && <p className="text-xs text-amber-300">{cameraNote}</p>}

        {feedback && (
          <div
            className={`rounded-xl px-4 py-2.5 text-xs font-medium flex items-center gap-2 ${
              feedback.type === 'ok'
                ? 'bg-emerald-500/20 border border-emerald-400/30 text-emerald-100'
                : 'bg-red-500/20 border border-red-400/30 text-red-100'
            }`}
          >
            {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
            <span>{feedback.text}</span>
          </div>
        )}

        {offlineQueue.length > 0 && (
          <div className="rounded-xl bg-amber-500/20 border border-amber-400/30 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-amber-100">
            <span className="flex items-center gap-2">
              <WifiOff className="w-4 h-4" />
              {offlineQueue.length} offline scans queued locally
            </span>
            <button
              type="button"
              onClick={handleSyncOffline}
              className="px-3 py-1 rounded-lg bg-amber-400 text-slate-950 font-semibold cursor-pointer"
            >
              Sync now
            </button>
          </div>
        )}
      </div>

      {/* Mode tabs (desktop) */}
      <div className="hidden md:flex items-center gap-1 p-1 rounded-2xl glass-panel w-fit no-print">
        {hubTabs.map((t) => {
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

      {tab === 'sort' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
          {ZONES.map((z) => {
            const list = toSortByZone[z.id] || [];
            return (
              <div key={z.id} className="glass-card rounded-2xl p-4 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-white px-2 py-0.5 rounded-md" style={{ backgroundColor: z.color }}>
                      {z.id}
                    </span>
                    <span className="text-xs text-slate-500 font-mono">Loop {z.loop}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 mt-2">{z.name}</h3>
                  <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
                    {list.length} <span className="text-xs font-normal text-slate-500">parcels</span>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={list.length === 0 || busyZone === z.id}
                  onClick={() => handleSealZoneBag(z)}
                  className="h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
                >
                  {busyZone === z.id ? 'Sealing…' : `Seal ${z.id} bag`}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'dispatch' && (
        <div className="space-y-5 no-print">
          <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Lock className="w-4 h-4 text-orange-600" />
              Truck seal lock #
            </div>
            <input
              type="text"
              value={sealNumber}
              onChange={(e) => setSealNumber(e.target.value)}
              placeholder="e.g. SEAL-HYD-8821"
              className="glass-input h-9 px-3 rounded-xl text-xs font-mono max-w-xs flex-1"
            />
            <span className="text-xs text-slate-500">Rule: Load last stop first (LIFO) before 06:00 departure.</span>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {[
              ['A', 'Loop A · West (52 km)', loopABags],
              ['B', 'Loop B · East (51 km)', loopBBags],
            ].map(([loopId, title, sealed]) => {
              const lifo = getLifoLoadOrder(loopId);
              return (
                <div key={loopId} className="glass-panel rounded-3xl p-5 space-y-4">
                  <h3 className="text-base font-bold text-slate-900">{title}</h3>
                  <div className="grid grid-cols-4 gap-2">
                    {lifo.map((z, idx) => (
                      <div key={z.id} className="rounded-xl p-2.5 text-center bg-white/75 border border-slate-200/80">
                        <div className="text-[10px] text-slate-500">Load #{idx + 1}</div>
                        <div className="font-mono font-bold text-sm" style={{ color: z.color }}>{z.id}</div>
                        <div className="text-[10px] text-slate-600 truncate">{z.shortName}</div>
                      </div>
                    ))}
                  </div>
                  {sealed.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">No sealed bags waiting on Loop {loopId}.</p>
                  ) : (
                    <div className="space-y-3">
                      {sealed.map((bag) => {
                        const exp = expectedWeight(bag);
                        const entered = Number(scaleWeights[bag.id] ?? '');
                        const mismatch = entered > 0 && Math.abs(entered - exp) > 0.3;
                        return (
                          <div key={bag.id} className="rounded-2xl bg-white/80 border border-slate-200/80 p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="font-mono font-bold text-sm text-slate-900">{bag.bagCode}</div>
                                <div className="text-xs text-slate-500 tabular-nums">
                                  {bag.zoneId} · {bag.parcelCount} parcels · Expected ~{exp} kg
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setPrintBag(bag)}
                                className="h-8 px-2.5 rounded-lg glass-input text-xs flex items-center gap-1 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                Tag
                              </button>
                            </div>
                            <div className="flex items-center gap-2">
                              <Scale className="w-4 h-4 text-slate-400 shrink-0" />
                              <input
                                type="number"
                                step="0.1"
                                placeholder="Scale kg"
                                value={scaleWeights[bag.id] ?? ''}
                                onChange={(e) => setScaleWeights((prev) => ({ ...prev, [bag.id]: e.target.value }))}
                                className={`glass-input h-8 px-2.5 rounded-lg text-xs font-mono w-28 ${mismatch ? 'border-red-500 text-red-700' : ''}`}
                              />
                              {mismatch && (
                                <span className="text-[11px] font-medium text-red-600">Weight mismatch!</span>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDispatchBag(bag)}
                                className="ml-auto specular-btn h-8 px-3 rounded-lg text-xs font-semibold text-white cursor-pointer"
                              >
                                Dispatch
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'receive' && (
        <div className="glass-panel rounded-3xl p-6 space-y-4 no-print">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">Partner store handover (15-min window)</h2>
            <input
              type="text"
              value={exceptionNote}
              onChange={(e) => setExceptionNote(e.target.value)}
              placeholder="Optional damage / short-parcel note"
              className="glass-input h-9 px-3 rounded-xl text-xs w-64"
            />
          </div>
          {storeIncoming.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">No bags currently in transit for {station}.</p>
          ) : (
            <div className="divide-y divide-slate-200/70">
              {storeIncoming.map((bag) => (
                <div key={bag.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono font-bold text-sm text-slate-900">{bag.bagCode}</div>
                    <div className="text-xs text-slate-500">
                      Zone {bag.zoneId} · Loop {bag.loop} · {bag.parcelCount} parcels
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleReceiveBag(bag)}
                    className="h-9 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Confirm received
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {printBag && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-5 space-y-4 print-label">
            <div className="flex items-center justify-between no-print">
              <span className="text-xs font-semibold text-slate-500">Sealed Zone Bag Barcode</span>
              <button type="button" onClick={() => setPrintBag(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="border-2 border-slate-900 rounded-xl p-4 text-center space-y-2">
              <div className="text-xs font-semibold text-slate-500">Loop {printBag.loop} · Zone {printBag.zoneId}</div>
              <BarcodeSvg value={printBag.bagCode} height={54} />
              <div className="font-mono font-bold text-lg">{printBag.bagCode}</div>
              <div className="text-xs text-slate-600">{printBag.parcelCount} parcels sealed</div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print specular-dark-btn w-full h-10 rounded-xl text-xs font-semibold text-white cursor-pointer"
            >
              Print bag tag
            </button>
          </div>
        </div>
      )}

      {tab === 'track' && (
        <TrackingTab parcels={parcels} />
      )}

      {tab === 'settings' && (
        <AppSettingsPanel
          appId="hub"
          settings={settings}
          onUpdateSettings={(next) => {
            onUpdateSettings?.(next);
            if (typeof next.scanSoundOn === 'boolean') setSoundOn(next.scanSoundOn);
            if (next.defaultStation) setStation(next.defaultStation);
          }}
          onOpenPermissions={onOpenPermissions}
          onReplayWelcome={onReplayWelcome}
        />
      )}

      <MobileTabBar tabs={hubTabs} activeTab={tab} onChange={setTab} />
    </div>
  );
}
