import { useAutoHideOnScroll } from '../hooks/useAutoHideOnScroll.js';

export function MobileTabBar({ tabs, activeTab, onChange }) {
  const visible = useAutoHideOnScroll(activeTab);

  const gridCols =
    tabs.length === 2
      ? 'grid-cols-2'
      : tabs.length === 3
      ? 'grid-cols-3'
      : tabs.length === 4
      ? 'grid-cols-4'
      : tabs.length === 5
      ? 'grid-cols-5'
      : tabs.length === 6
      ? 'grid-cols-6'
      : 'grid-cols-7';

  return (
    <nav
      aria-label="Mobile app tabs"
      data-testid="mobile-tab-bar"
      data-visible={String(visible)}
      className={`md:hidden fixed inset-x-3 bottom-3 z-30 no-print transition-all duration-300 ease-out will-change-transform ${
        visible
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : 'translate-y-24 opacity-0 pointer-events-none'
      }`}
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div
        className={`grid ${gridCols} items-center rounded-2xl bg-[#0B1220]/90 backdrop-blur-2xl border border-white/15 shadow-[0_18px_40px_-10px_rgba(11,18,32,0.65)] p-1.5 gap-1`}
      >
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange(t.id)}
              className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[10px] font-semibold transition-all cursor-pointer min-w-0 ${
                active
                  ? 'bg-orange-600 text-white shadow-md shadow-orange-600/35'
                  : 'text-slate-300 hover:text-white active:bg-white/10'
              }`}
            >
              <span className="relative">
                <Icon className="w-[18px] h-[18px]" />
                {Number(t.badge) > 0 && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-mono font-bold flex items-center justify-center tabular-nums ${
                      active
                        ? 'bg-white text-orange-700'
                        : 'bg-orange-500 text-white'
                    }`}
                  >
                    {t.badge > 99 ? '99+' : t.badge}
                  </span>
                )}
              </span>
              <span className="mt-0.5 truncate max-w-full leading-tight">
                {t.shortLabel || t.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
