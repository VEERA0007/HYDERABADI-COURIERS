import {
  ArrowRight,
  CheckCircle2,
  LayoutDashboard,
  Moon,
  Package,
  ScanBarcode,
  Search,
  Sun,
  Truck,
} from 'lucide-react';
import { APP_EXPERIENCE } from '../data/appExperience.js';

const APP_ICONS = {
  seller: Package,
  hub: ScanBarcode,
  rider: Truck,
  track: Search,
  admin: LayoutDashboard,
};

export function AppWelcomeModal({ appId, theme, onToggleTheme, onContinue }) {
  const exp = APP_EXPERIENCE[appId];
  if (!exp) return null;
  const Icon = APP_ICONS[appId] || Package;
  const isDark = theme === 'dark';

  return (
    <div
      className={`fixed inset-0 z-50 overflow-y-auto flex flex-col transition-colors duration-200 ${
        isDark
          ? 'bg-[#070D19] text-slate-100'
          : 'bg-[#F3F6FA] text-slate-900'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-screen-title"
    >
      {/* Subtle app-specific ambient glow smoothly faded to transparent */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 h-96 bg-gradient-to-b ${exp.accentGradient} ${
          isDark ? 'opacity-[0.20]' : 'opacity-[0.14]'
        } [mask-image:linear-gradient(to_bottom,black_0%,transparent_100%)]`}
      />

      {/* Minimal app-only top bar (no generic portal branding) */}
      <header
        className={`relative z-10 px-5 sm:px-8 h-16 flex items-center justify-between gap-4 border-b shrink-0 ${
          isDark
            ? 'border-white/10 bg-[#070D19]/80 backdrop-blur-xl'
            : 'border-slate-200/80 bg-white/80 backdrop-blur-xl'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl ${exp.iconBg} text-white flex items-center justify-center shadow-md shrink-0`}
          >
            <Icon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold leading-tight truncate">{exp.appName}</div>
            <div className={`text-[11px] leading-tight truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {exp.shiftLabel}
            </div>
          </div>
        </div>

        {/* Day / Night switcher */}
        <div
          className={`flex items-center gap-1 p-1 rounded-xl shrink-0 border ${
            isDark
              ? 'bg-slate-900/90 border-white/10'
              : 'bg-slate-100 border-slate-200/80'
          }`}
        >
          <button
            type="button"
            onClick={() => isDark && onToggleTheme('light')}
            aria-label="Day Mode"
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-all ${
              !isDark
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden sm:inline">Day</span>
          </button>
          <button
            type="button"
            onClick={() => !isDark && onToggleTheme('dark')}
            aria-label="Night Mode"
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-all ${
              isDark
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Moon className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden sm:inline">Night</span>
          </button>
        </div>
      </header>

      {/* Main full-page welcome layout tailored to this app's dashboard */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-5 sm:px-8 py-8 sm:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left: Welcome headline, highlights & primary action */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <div
                className={`inline-flex items-center gap-2 text-[11px] font-semibold px-3 py-1 rounded-full border ${
                  isDark ? exp.darkSoftSurface : exp.softSurface
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {exp.shiftLabel}
              </div>
              <h1
                id="welcome-screen-title"
                className="text-3xl sm:text-4xl font-bold tracking-tight leading-[1.12]"
              >
                {exp.welcomeTitle}
              </h1>
              <p
                className={`text-sm sm:text-base leading-relaxed ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {exp.welcomeSubtitle}
              </p>
            </div>

            <ul className="space-y-2.5 text-sm">
              {exp.highlights.map((line) => (
                <li key={line} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-1" />
                  <span className={isDark ? 'text-slate-200' : 'text-slate-700'}>
                    {line}
                  </span>
                </li>
              ))}
            </ul>

            <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={onContinue}
                className={`bg-gradient-to-r ${exp.accentGradient} hover:brightness-105 active:scale-[0.98] transition-all h-12 px-7 rounded-2xl text-sm font-semibold text-white shadow-lg flex items-center justify-center gap-2 cursor-pointer`}
              >
                {exp.ctaLabel}
                <ArrowRight className="w-4 h-4" />
              </button>
              <span
                className={`text-xs text-center sm:text-left ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Recommended: {exp.recommendedTheme === 'dark' ? 'Night' : 'Day'} mode
              </span>
            </div>
          </div>

          {/* Right: Dedicated dashboard preview card matching this app */}
          <div className="lg:col-span-6">
            <div
              className={`rounded-3xl border overflow-hidden shadow-2xl ${
                isDark
                  ? 'bg-slate-900/85 border-white/10 shadow-black/50'
                  : 'bg-white border-slate-200/90 shadow-slate-900/10'
              }`}
            >
              {/* Preview header bar */}
              <div className={`bg-gradient-to-r ${exp.accentGradient} px-5 py-4 text-white flex items-center justify-between gap-3`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold truncate">{exp.previewHeading}</div>
                    <div className="text-[11px] text-white/85 truncate">{exp.appName}</div>
                  </div>
                </div>
                <span className="text-[11px] font-medium bg-black/20 backdrop-blur-sm border border-white/20 px-2.5 py-1 rounded-full shrink-0">
                  {exp.previewTag}
                </span>
              </div>

              {/* Preview KPI strip */}
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-2.5">
                  {exp.previewStats.map((stat) => (
                    <div
                      key={stat.label}
                      className={`rounded-2xl p-3 border ${
                        isDark
                          ? 'bg-slate-950/60 border-white/8'
                          : 'bg-slate-50 border-slate-200/80'
                      }`}
                    >
                      <div className={`text-[10px] font-medium truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {stat.label}
                      </div>
                      <div className="text-lg sm:text-xl font-bold tabular-nums mt-0.5 leading-tight">
                        {stat.value}
                      </div>
                      <div className={`text-[10px] mt-0.5 truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {stat.note}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Preview dashboard modules */}
                <div className="space-y-2">
                  {exp.previewRows.map((row, idx) => (
                    <div
                      key={row.title}
                      className={`rounded-2xl px-3.5 py-3 border flex items-center justify-between gap-3 ${
                        isDark
                          ? 'bg-slate-800/50 border-white/8'
                          : 'bg-white border-slate-200/80'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-xl text-[11px] font-bold flex items-center justify-center shrink-0 ${
                            isDark
                              ? 'bg-white/10 text-slate-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold truncate">
                            {row.title}
                          </div>
                          <div className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            {row.sub}
                          </div>
                        </div>
                      </div>
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
