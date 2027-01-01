import {
  CheckCircle2,
  FlaskConical,
  KeyRound,
  LayoutDashboard,
  LogIn,
  Package,
  ScanBarcode,
  Search,
  Settings2,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';
import { APP_ACCESS_CONFIG } from '../data/demoExamples.js';
import { APP_EXPERIENCE } from '../data/appExperience.js';
import { loadPermissionRecord, PERM_META } from './PermissionPopupModal.jsx';

const GATE_ICONS = {
  seller: Package,
  hub: ScanBarcode,
  rider: Truck,
  track: Search,
  admin: LayoutDashboard,
};

export function AppAccessGate({ appId, onBack, onOpenPermissions, permissionVersion = 0 }) {
  const cfg = APP_ACCESS_CONFIG[appId];
  const {
    user,
    isStaff,
    isDemo,
    authLoading,
    authError,
    signInWithGoogle,
    signOutUser,
    enterDemoMode,
    exitDemoMode,
    acceptPermissions,
  } = useAuth();

  if (!cfg) return null;

  // Read saved popup decisions (permissionVersion forces fresh read after popup closes)
  const record = permissionVersion >= 0 ? loadPermissionRecord(appId) : null;
  const savedPerms = record?.permissions || {};
  const grantedCount = Object.values(savedPerms).filter((v) => v === 'granted').length;

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-600">
        Checking session…
      </div>
    );
  }

  // Case: Signed in with Google for staff app, but not authorized as staff — still offer Test Example!
  if (user && !isDemo && cfg.requireStaff && !isStaff) {
    return (
      <div className="max-w-lg mx-auto my-12 px-4">
        <div className="glass-panel rounded-3xl p-7 space-y-5">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 mx-auto flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Staff access required</h1>
            <p className="text-sm text-slate-600">
              Signed in as <span className="font-medium text-slate-900">{user.email}</span>. Ask your admin to grant staff access using this UID, or launch the sandbox example below.
            </p>
            <div className="glass-input rounded-xl px-3 py-2 font-mono text-xs text-slate-700 break-all">
              {user.uid}
            </div>
          </div>

          <button
            type="button"
            onClick={() => enterDemoMode(appId)}
            className="specular-btn w-full h-11 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <FlaskConical className="w-4 h-4" />
            Launch Test Example ({cfg.exampleAccount.email})
          </button>

          <div className="flex items-center justify-center gap-3 text-xs">
            <button type="button" onClick={onBack} className="text-slate-600 hover:text-slate-900 cursor-pointer">
              Back to Portal
            </button>
            <span className="text-slate-300">·</span>
            <button type="button" onClick={signOutUser} className="text-orange-600 font-medium cursor-pointer">
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const alreadySignedInForApp = Boolean(user && !isDemo);

  return (
    <div className="max-w-4xl mx-auto my-8 sm:my-14 px-4 pb-6">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        {/* Left: Compact Sign-In (no inline scrolling checkboxes) */}
        <div className="min-w-0 md:col-span-7 glass-panel rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-5">
            <div className="flex items-start gap-3.5">
              {(() => {
                const iconSrc = APP_EXPERIENCE[appId]?.iconSrc;
                const GateIcon = GATE_ICONS[appId] || ShieldCheck;
                const iconBg = APP_EXPERIENCE[appId]?.iconBg || 'bg-gradient-to-br from-orange-500 to-orange-600';
                return iconSrc ? (
                  <div className="w-12 h-12 rounded-2xl overflow-hidden shrink-0 shadow-lg bg-slate-900">
                    <img src={iconSrc} alt={APP_EXPERIENCE[appId]?.appName || cfg.title} className="w-full h-full object-cover scale-[1.22]" />
                  </div>
                ) : (
                  <div className={`w-12 h-12 rounded-2xl ${iconBg} text-white flex items-center justify-center shrink-0 shadow-lg`}>
                    <GateIcon className="w-6 h-6" />
                  </div>
                );
              })()}
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                  {APP_EXPERIENCE[appId]?.appName || cfg.title}
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">{cfg.subtitle}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/70">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="font-medium text-slate-800">
                  Permissions ({grantedCount}/{cfg.popupPermissions.length})
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-slate-500">
                  {cfg.popupPermissions.map((p) => PERM_META[p.id]?.label || p.id).join(', ')}
                </span>
              </div>
              {onOpenPermissions && (
                <button
                  type="button"
                  onClick={onOpenPermissions}
                  className="text-xs font-semibold text-blue-700 hover:text-blue-800 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  Manage
                </button>
              )}
            </div>

            {authError && (
              <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {authError}
              </div>
            )}
          </div>

          <div className="space-y-3">
            {alreadySignedInForApp ? (
              <button
                type="button"
                onClick={() => acceptPermissions(appId)}
                className="specular-btn w-full h-11 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Continue to {cfg.title}
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await signInWithGoogle();
                }}
                className="specular-dark-btn w-full h-11 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Continue with Google (Live Firestore)
              </button>
            )}
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {cfg.termsNote}
            </p>
            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={onBack}
                className="text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
              >
                Back to Portal
              </button>
              {alreadySignedInForApp && (
                <button
                  type="button"
                  onClick={signOutUser}
                  className="text-orange-600 font-medium cursor-pointer"
                >
                  Sign out
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: 1 Ready-to-Use Testing Example Account */}
        <div className="min-w-0 md:col-span-5 glass-dark rounded-3xl p-6 text-white flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-orange-300 text-xs font-semibold">
              <FlaskConical className="w-4 h-4" />
              Testing Example Account
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">{cfg.exampleAccount.name}</h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                {cfg.exampleAccount.summary}
              </p>
            </div>
            <div className="rounded-2xl bg-white/8 border border-white/12 p-4 space-y-2.5 text-xs">
              <div>
                <div className="text-[10px] text-slate-400">Example Email</div>
                <div className="font-mono text-white break-all">{cfg.exampleAccount.email}</div>
              </div>
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-2 pt-1.5 border-t border-white/10">
                <div>
                  <div className="text-[10px] text-slate-400">Role / Zone</div>
                  <div className="font-mono text-emerald-300">
                    {cfg.exampleAccount.role} · {cfg.exampleAccount.zoneId}
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] text-slate-400">Test Passcode</div>
                  <div className="font-mono text-orange-200 flex items-center gap-1 break-all">
                    <KeyRound className="w-3 h-3 shrink-0" />
                    <span>{cfg.exampleAccount.passcode}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => enterDemoMode(appId)}
              className="specular-btn w-full h-11 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              <FlaskConical className="w-4 h-4" />
              Try Test Example
            </button>
            <p className="text-[11px] text-slate-400 text-center">
              Runs safely in local sandbox mode without touching live Firestore data.
            </p>
            {isDemo && (
              <button
                type="button"
                onClick={exitDemoMode}
                className="w-full text-[11px] text-slate-300 hover:text-white underline cursor-pointer"
              >
                Switch back to Google login
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
