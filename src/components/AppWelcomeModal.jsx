import { useEffect, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Bell,
  Boxes,
  CheckCircle2,
  ChevronLeft,
  Leaf,
  MapPin,
  Moon,
  Package,
  Printer,
  Route,
  ScanBarcode,
  ShieldCheck,
  Sun,
  Truck,
  Wallet,
} from 'lucide-react';
import { APP_EXPERIENCE, WELCOME_SLIDES } from '../data/appExperience.js';

const SLIDE_ART = {
  'seller-box': { Main: Package, CornerA: CheckCircle2, CornerB: Leaf },
  'seller-label': { Main: Printer, CornerA: Boxes, CornerB: CheckCircle2 },
  'seller-wallet': { Main: Wallet, CornerA: CheckCircle2, CornerB: ShieldCheck },
  'hub-scan': { Main: ScanBarcode, CornerA: CheckCircle2, CornerB: Bell },
  'hub-racks': { Main: Boxes, CornerA: ScanBarcode, CornerB: CheckCircle2 },
  'hub-truck': { Main: Truck, CornerA: Route, CornerB: CheckCircle2 },
  'rider-route': { Main: Route, CornerA: MapPin, CornerB: Truck },
  'rider-check': { Main: CheckCircle2, CornerA: MapPin, CornerB: ShieldCheck },
  'rider-wallet': { Main: Wallet, CornerA: CheckCircle2, CornerB: Leaf },
  'track-pin': { Main: MapPin, CornerA: Package, CornerB: CheckCircle2 },
  'track-timeline': { Main: Route, CornerA: Activity, CornerB: CheckCircle2 },
  'track-eco': { Main: Leaf, CornerA: Truck, CornerB: CheckCircle2 },
  'admin-grid': { Main: Boxes, CornerA: Activity, CornerB: ShieldCheck },
  'admin-alert': { Main: Bell, CornerA: Activity, CornerB: Route },
  'admin-shield': { Main: ShieldCheck, CornerA: Wallet, CornerB: CheckCircle2 },
};

export function AppWelcomeModal({ appId, theme, onToggleTheme, onContinue }) {
  const exp = APP_EXPERIENCE[appId];
  const slides = WELCOME_SLIDES[appId] || [];
  const [index, setIndex] = useState(0);
  const [touchStartX, setTouchStartX] = useState(null);

  useEffect(() => {
    setIndex(0);
  }, [appId]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') {
        setIndex((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [slides.length]);

  if (!exp || slides.length === 0) return null;

  const isDark = theme === 'dark';
  const slide = slides[index] || slides[0];
  const isLast = index === slides.length - 1;
  const art = SLIDE_ART[slide.kind] || {
    Main: Package,
    CornerA: CheckCircle2,
    CornerB: ShieldCheck,
  };
  const { Main, CornerA, CornerB } = art;

  const handleNext = () => {
    if (isLast) {
      onContinue();
    } else {
      setIndex((i) => Math.min(slides.length - 1, i + 1));
    }
  };

  const handleBack = () => {
    setIndex((i) => Math.max(0, i - 1));
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col justify-between transition-colors duration-300 select-none ${
        isDark ? 'bg-[#0B0F1A] text-slate-50' : 'bg-white text-slate-900'
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-screen-title"
      onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchStartX === null) return;
        const delta = e.changedTouches[0].clientX - touchStartX;
        if (delta < -50) setIndex((i) => Math.min(slides.length - 1, i + 1));
        if (delta > 50) setIndex((i) => Math.max(0, i - 1));
        setTouchStartX(null);
      }}
    >
      {/* Minimal Planner Pro-style top bar: Day/Night icon + Skip */}
      <div className="px-5 sm:px-8 pt-5 pb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {index > 0 ? (
            <button
              type="button"
              onClick={handleBack}
              aria-label="Previous slide"
              className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                isDark
                  ? 'bg-white/8 hover:bg-white/15 text-slate-200'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          ) : (
            <span
              className={`text-xs font-semibold tracking-wide ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              {exp.appName}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleTheme(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Switch to Day Mode' : 'Switch to Night Mode'}
            className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
              isDark
                ? 'bg-white/8 hover:bg-white/15 text-amber-300'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {!isLast && (
            <button
              type="button"
              onClick={onContinue}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
                isDark
                  ? 'text-slate-400 hover:text-white hover:bg-white/8'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              Skip
            </button>
          )}
        </div>
      </div>

      {/* Centered calm Planner Pro-style illustration + title + subtitle */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="w-full max-w-sm flex flex-col items-center">
          {/* Minimalist layered emblem artwork */}
          <div className="relative mb-10 flex items-center justify-center">
            <div
              className="w-44 h-44 sm:w-48 sm:h-48 rounded-[48px] flex items-center justify-center transition-colors duration-500"
              style={{ backgroundColor: isDark ? slide.darkBg : slide.softBg }}
            >
              {index === 0 && exp.iconSrc ? (
                <div
                  className="w-28 h-28 sm:w-32 sm:h-32 rounded-[32px] overflow-hidden shadow-2xl"
                  style={{ boxShadow: `0 22px 44px -16px ${slide.accent}88` }}
                >
                  <img
                    src={exp.iconSrc}
                    alt={`${exp.appName} icon`}
                    className="w-full h-full object-cover scale-[1.22]"
                  />
                </div>
              ) : (
                <div
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-[32px] flex items-center justify-center shadow-xl transition-all duration-500"
                  style={{
                    backgroundColor: slide.accent,
                    boxShadow: `0 22px 44px -16px ${slide.accent}88`,
                  }}
                >
                  <Main className="w-12 h-12 sm:w-14 sm:h-14 text-white" strokeWidth={1.9} />
                </div>
              )}
            </div>

            {/* Subtle floating satellite badges */}
            <div
              className={`absolute -top-2 -right-3 w-12 h-12 rounded-2xl border shadow-lg flex items-center justify-center transition-colors duration-300 ${
                isDark
                  ? 'bg-slate-900 border-white/12 text-slate-100'
                  : 'bg-white border-slate-100 text-slate-800'
              }`}
            >
              <CornerA className="w-5 h-5" style={{ color: slide.accent }} />
            </div>

            <div
              className={`absolute -bottom-2 -left-3 w-11 h-11 rounded-2xl border shadow-lg flex items-center justify-center transition-colors duration-300 ${
                isDark
                  ? 'bg-slate-900 border-white/12 text-emerald-400'
                  : 'bg-white border-slate-100 text-emerald-600'
              }`}
            >
              <CornerB className="w-5 h-5" />
            </div>
          </div>

          <h1
            id="welcome-screen-title"
            className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight transition-all duration-300"
          >
            {slide.title}
          </h1>

          <p
            className={`mt-3 text-sm sm:text-base leading-relaxed max-w-xs sm:max-w-sm ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {slide.subtitle}
          </p>
        </div>
      </div>

      {/* Bottom controls: Expanding dot indicator + clean full-width pill button */}
      <div className="px-6 sm:px-8 pb-8 sm:pb-10 pt-4 flex flex-col items-center gap-6">
        <div className="flex items-center gap-2" role="tablist" aria-label="Onboarding slides">
          {slides.map((s, idx) => {
            const active = idx === index;
            return (
              <button
                key={s.title}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setIndex(idx)}
                className="h-2 rounded-full transition-all duration-300 cursor-pointer"
                style={{
                  width: active ? '28px' : '8px',
                  backgroundColor: active
                    ? slide.accent
                    : isDark
                    ? 'rgba(148,163,184,0.35)'
                    : 'rgba(148,163,184,0.45)',
                }}
              />
            );
          })}
        </div>

        <div className="w-full max-w-xs sm:max-w-sm space-y-2.5">
          <button
            type="button"
            onClick={handleNext}
            className="w-full h-13 rounded-2xl text-sm sm:text-base font-semibold text-white flex items-center justify-center gap-2 cursor-pointer transition-all duration-200 hover:brightness-105 active:scale-[0.98]"
            style={{
              backgroundColor: slide.accent,
              boxShadow: `0 14px 30px -10px ${slide.accent}99`,
            }}
          >
            {isLast ? exp.ctaLabel : 'Continue'}
            <ArrowRight className="w-4 h-4" />
          </button>

          <p
            className={`text-[11px] text-center ${
              isDark ? 'text-slate-500' : 'text-slate-400'
            }`}
          >
            {isLast
              ? `${exp.recommendedTheme === 'dark' ? 'Night' : 'Day'} mode recommended · tap icon above to switch`
              : `${index + 1} of ${slides.length}`}
          </p>
        </div>
      </div>
    </div>
  );
}
