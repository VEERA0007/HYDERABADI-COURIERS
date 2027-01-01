import { useState } from 'react';
import { Bell, Camera, HardDrive, LocateFixed } from 'lucide-react';
import { APP_ACCESS_CONFIG } from '../data/demoExamples.js';
import { APP_EXPERIENCE } from '../data/appExperience.js';

const STORAGE_KEY_PREFIX = 'hc_install_perms_v1:';

const PERM_META = {
  location: {
    label: 'Location',
    Icon: LocateFixed,
    badgeClass: 'bg-blue-600/12 text-blue-700 border-blue-200/80',
  },
  camera: {
    label: 'Camera',
    Icon: Camera,
    badgeClass: 'bg-orange-600/12 text-orange-700 border-orange-200/80',
  },
  storage: {
    label: 'Storage',
    Icon: HardDrive,
    badgeClass: 'bg-emerald-600/12 text-emerald-700 border-emerald-200/80',
  },
  notifications: {
    label: 'Notifications',
    Icon: Bell,
    badgeClass: 'bg-indigo-600/12 text-indigo-700 border-indigo-200/80',
  },
};

export function loadPermissionRecord(appId) {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${appId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function hasCompletedPermissionPrompts(appId) {
  return Boolean(loadPermissionRecord(appId)?.completedAt);
}

export function savePermissionRecord(appId, decisions) {
  const record = {
    completedAt: new Date().toISOString(),
    permissions: decisions,
  };
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${appId}`, JSON.stringify(record));
  } catch {
    // Ignore storage quota errors
  }
  return record;
}

export function clearPermissionRecord(appId) {
  try {
    localStorage.removeItem(`${STORAGE_KEY_PREFIX}${appId}`);
  } catch {
    // Ignore storage errors
  }
}

async function triggerBrowserPermission(permId) {
  try {
    if (permId === 'notifications') {
      if (!('Notification' in window)) return 'granted';
      const res = await Notification.requestPermission();
      return res === 'granted' ? 'granted' : 'denied';
    }
    if (permId === 'camera') {
      if (!navigator.mediaDevices?.getUserMedia) return 'denied';
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      return 'granted';
    }
    if (permId === 'location') {
      if (!navigator.geolocation) return 'denied';
      return await new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          () => resolve('granted'),
          () => resolve('denied'),
          { timeout: 6000 }
        );
      });
    }
    if (permId === 'storage') {
      if (navigator.storage?.persist) {
        await navigator.storage.persist();
      }
      return 'granted';
    }
    return 'granted';
  } catch {
    return 'denied';
  }
}

export function PermissionPopupModal({ appId, onComplete }) {
  const cfg = APP_ACCESS_CONFIG[appId];
  const steps = cfg?.popupPermissions || [];
  const [stepIndex, setStepIndex] = useState(0);
  const [decisions, setDecisions] = useState({});
  const [busy, setBusy] = useState(false);

  if (!cfg || steps.length === 0) return null;

  const current = steps[stepIndex];
  const meta = PERM_META[current.id] || PERM_META.storage;
  const Icon = meta.Icon;

  const advance = (result) => {
    const nextDecisions = { ...decisions, [current.id]: result };
    setDecisions(nextDecisions);
    if (stepIndex + 1 < steps.length) {
      setStepIndex(stepIndex + 1);
    } else {
      const saved = savePermissionRecord(appId, nextDecisions);
      onComplete?.(saved);
    }
  };

  const handleAllow = async () => {
    setBusy(true);
    const status = await triggerBrowserPermission(current.id);
    setBusy(false);
    advance(status);
  };

  const handleDeny = () => {
    advance('denied');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="permission-popup-title"
    >
      <div className="w-full max-w-[340px] rounded-[28px] bg-white/95 backdrop-blur-2xl border border-white/80 shadow-[0_24px_60px_-12px_rgba(11,18,32,0.45)] p-6 text-center space-y-5">
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
          <span className="truncate">{APP_EXPERIENCE[appId]?.appName || cfg.title}</span>
          <span className="font-mono tabular-nums shrink-0 ml-2">
            {stepIndex + 1} / {steps.length}
          </span>
        </div>

        <div className="space-y-3">
          <div
            className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center border shadow-sm ${meta.badgeClass}`}
          >
            <Icon className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h2
              id="permission-popup-title"
              className="text-lg font-bold tracking-tight text-slate-900"
            >
              {current.title}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed px-1">
              {current.reason}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-1.5" aria-hidden="true">
          {steps.map((s, idx) => (
            <span
              key={s.id}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex
                  ? 'w-6 bg-orange-600'
                  : idx < stepIndex
                  ? 'w-1.5 bg-emerald-500'
                  : 'w-1.5 bg-slate-200'
              }`}
            />
          ))}
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={handleAllow}
            className="specular-btn w-full h-11 rounded-2xl text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
          >
            {busy ? 'Requesting…' : current.allowLabel || 'Allow'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleDeny}
            className="w-full h-11 rounded-2xl bg-slate-100 hover:bg-slate-200/80 text-sm font-semibold text-slate-700 cursor-pointer transition-colors disabled:opacity-60"
          >
            Don&apos;t allow
          </button>
        </div>
      </div>
    </div>
  );
}

export { PERM_META };
