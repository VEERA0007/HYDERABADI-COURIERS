import {
  Download,
  LogOut,
  Moon,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { APP_EXPERIENCE, DOWNLOADABLE_FLUTTER_APPS } from '../data/appExperience.js';
import { loadPermissionRecord, PERM_META } from './PermissionPopupModal.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

export function AppSettingsPanel({
  appId,
  settings,
  onUpdateSettings,
  onOpenPermissions,
  onReplayWelcome,
}) {
  const exp = APP_EXPERIENCE[appId];
  const { user, isDemo, staffRole, staffZone, exitDemoMode, signOutUser } = useAuth();
  if (!exp) return null;

  const permRecord = loadPermissionRecord(appId);
  const savedPerms = permRecord?.permissions || {};
  const isDark = settings.theme === 'dark';

  const setField = (key, value) => {
    onUpdateSettings({ ...settings, [key]: value });
  };

  return (
    <div className="space-y-5 no-print">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Settings className="w-4 h-4 text-orange-600" />
            App Settings & Preferences
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {exp.shiftLabel} · saved automatically on this device
          </p>
        </div>
        <button
          type="button"
          onClick={() => onUpdateSettings({ ...exp.defaultSettings })}
          className="h-9 px-3 rounded-xl glass-input text-xs font-medium text-slate-700 flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset defaults
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {/* Operation-based Day / Night Mode */}
        <div className="glass-panel rounded-3xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Display Mode (Day / Night)</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{exp.themeHint}</p>
            </div>
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-md bg-orange-500/15 text-orange-600 shrink-0">
              Best: {exp.recommendedTheme === 'dark' ? 'Night' : 'Day'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setField('theme', 'light')}
              className={`h-12 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                !isDark
                  ? 'bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-500/25'
                  : 'glass-input text-slate-700 hover:border-orange-400'
              }`}
            >
              <Sun className="w-4 h-4" />
              Day Mode
            </button>
            <button
              type="button"
              onClick={() => setField('theme', 'dark')}
              className={`h-12 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                isDark
                  ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-600/25'
                  : 'glass-input text-slate-700 hover:border-blue-400'
              }`}
            >
              <Moon className="w-4 h-4" />
              Night Mode
            </button>
          </div>
        </div>

        {/* Device Permissions Summary */}
        <div className="glass-panel rounded-3xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Device Permissions
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Review or re-trigger Location, Camera, Storage, and Notification popups.
              </p>
            </div>
            {onOpenPermissions && (
              <button
                type="button"
                onClick={onOpenPermissions}
                className="h-8 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Manage Popups
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {Object.entries(savedPerms).length === 0 ? (
              <span className="text-xs text-slate-500">No permission decisions saved yet.</span>
            ) : (
              Object.entries(savedPerms).map(([id, status]) => {
                const label = PERM_META[id]?.label || id;
                const ok = status === 'granted';
                return (
                  <span
                    key={id}
                    className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${
                      ok
                        ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-700'
                        : 'bg-slate-500/10 border-slate-400/25 text-slate-600'
                    }`}
                  >
                    {label}: {ok ? 'Allowed' : 'Skipped'}
                  </span>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* App-Specific Operation Settings */}
      <div className="glass-panel rounded-3xl p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">Operation Preferences</h3>
        <div className="divide-y divide-slate-200/70">
          {exp.settingFields.map((field) => {
            const val = settings[field.key];
            return (
              <div
                key={field.key}
                className="py-3.5 first:pt-1 last:pb-1 flex flex-wrap items-center justify-between gap-3"
              >
                <span className="text-xs sm:text-sm font-medium text-slate-800">{field.label}</span>
                {field.type === 'toggle' && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(val)}
                    onClick={() => setField(field.key, !val)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                      val ? 'bg-orange-600' : 'bg-slate-400/50'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        val ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                )}
                {field.type === 'select' && (
                  <select
                    value={val ?? ''}
                    onChange={(e) => setField(field.key, e.target.value)}
                    className="glass-input h-9 px-3 rounded-xl text-xs font-medium min-w-[180px]"
                  >
                    {field.options.map((opt) => (
                      <option key={opt.value} value={opt.value} className="text-slate-900">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
                {field.type === 'text' && (
                  <input
                    type="text"
                    value={val ?? ''}
                    placeholder={field.placeholder}
                    onChange={(e) => setField(field.key, e.target.value.slice(0, 12))}
                    className="glass-input h-9 px-3 rounded-xl text-xs font-mono w-32"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Account & Welcome Screen Replay */}
      <div className="glass-panel rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs text-slate-500">
            {isDemo ? 'Sandbox Test Session' : 'Google Account Session'}
          </div>
          <div className="text-sm font-bold text-slate-900 truncate mt-0.5">
            {user?.email || 'Guest'}
          </div>
          <div className="text-[11px] font-mono text-slate-500 mt-0.5">
            {staffRole ? `${staffRole} · ${staffZone || 'HUB'}` : 'seller'}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onReplayWelcome && (
            <button
              type="button"
              onClick={onReplayWelcome}
              className="h-9 px-3.5 rounded-xl glass-input text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-orange-600" />
              Welcome Screen
            </button>
          )}
          <button
            type="button"
            onClick={() => (isDemo ? exitDemoMode() : signOutUser())}
            className="h-9 px-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {isDemo ? 'Exit Test Mode' : 'Sign out'}
          </button>
        </div>
      </div>
      {/* Download single-file all-in-one Dart / Flutter code */}
      <div className="glass-panel rounded-3xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-sm font-bold text-slate-900">
            Single-File Dart / Flutter Code (All 4 Apps)
          </div>
          <div className="text-xs text-slate-600 mt-0.5">
            Seller, Hub, Rider & Admin combined in one file with no subfolders ·{' '}
            <span className="font-mono">hyderabadi_couriers_all_in_one.dart</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {DOWNLOADABLE_FLUTTER_APPS.map((dl) => (
            <a
              key={dl.id}
              href={dl.file}
              download={dl.filename}
              className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                dl.id === 'single-dart'
                  ? 'bg-orange-600 hover:bg-orange-700 text-white'
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              {dl.buttonLabel}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
