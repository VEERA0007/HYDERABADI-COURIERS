import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Moon,
  Package,
  ScanBarcode,
  Search,
  Sun,
  Truck,
} from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import { LauncherView } from './apps/LauncherView.jsx';
import { SellerApp } from './apps/SellerApp.jsx';
import { HubScannerApp } from './apps/HubScannerApp.jsx';
import { RiderApp } from './apps/RiderApp.jsx';
import { AdminApp } from './apps/AdminApp.jsx';
import { PublicTrackView } from './apps/PublicTrackView.jsx';
import { AppAccessGate } from './components/AppAccessGate.jsx';
import { AppWelcomeModal } from './components/AppWelcomeModal.jsx';
import {
  clearPermissionRecord,
  hasCompletedPermissionPrompts,
  PermissionPopupModal,
} from './components/PermissionPopupModal.jsx';
import {
  APP_EXPERIENCE,
  hasSeenWelcome,
  loadAppSettings,
  markWelcomeSeen,
  resetWelcomeSeen,
  saveAppSettings,
} from './data/appExperience.js';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { OfflineIndicator } from './components/PWAWidgets.jsx';

function parseRoute() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/seller') return { route: 'seller', param: '' };
  if (path === '/hub') return { route: 'hub', param: '' };
  if (path === '/rider') return { route: 'rider', param: '' };
  if (path === '/admin') return { route: 'admin', param: '' };
  if (path === '/track') return { route: 'track', param: '' };
  if (path.startsWith('/track/')) {
    return { route: 'track', param: decodeURIComponent(path.slice(7)) };
  }
  return { route: 'home', param: '' };
}

function routeToPath(route, param = '') {
  if (route === 'home') return '/';
  if (route === 'track' && param) return `/track/${encodeURIComponent(param)}`;
  return `/${route}`;
}

const APP_TITLES = {
  seller: 'Seller Dashboard',
  hub: 'Hub Sort Scanner',
  rider: 'Rider Field App',
  track: 'Live Tracker',
  admin: 'Admin Control Tower',
};

const APP_ICONS = {
  seller: Package,
  hub: ScanBarcode,
  rider: Truck,
  track: Search,
  admin: LayoutDashboard,
};

const STAFF_ROUTES = ['hub', 'rider', 'admin'];

function AppShell() {
  const [navState, setNavState] = useState(parseRoute);
  const { route, param } = navState;
  const [permPopupApp, setPermPopupApp] = useState(null);
  const [welcomeApp, setWelcomeApp] = useState(null);
  const [permVersion, setPermVersion] = useState(0);
  const [appSettings, setAppSettings] = useState(() =>
    route === 'home' ? { theme: 'light' } : loadAppSettings(route)
  );
  const {
    user,
    isStaff,
    isDemo,
    demoApp,
    exitDemoMode,
    hasAcceptedPermissions,
  } = useAuth();

  useEffect(() => {
    const onPop = () => setNavState(parseRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Load operation-specific settings (and recommended Day/Night mode) per app
  useEffect(() => {
    if (route === 'home') {
      document.documentElement.dataset.theme = 'light';
      setPermPopupApp(null);
      setWelcomeApp(null);
      return;
    }
    const nextSettings = loadAppSettings(route);
    setAppSettings(nextSettings);
    document.documentElement.dataset.theme = nextSettings.theme || 'light';

    if (!hasCompletedPermissionPrompts(route)) {
      setPermPopupApp(route);
      setWelcomeApp(null);
    } else if (!hasSeenWelcome(route)) {
      setPermPopupApp(null);
      setWelcomeApp(route);
    } else {
      setPermPopupApp(null);
      setWelcomeApp(null);
    }
  }, [route]);

  const navigate = (next, nextParam = '') => {
    const targetPath = routeToPath(next, nextParam);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setNavState({ route: next, param: nextParam });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateSettings = (next) => {
    setAppSettings(next);
    if (route !== 'home') {
      saveAppSettings(route, next);
      document.documentElement.dataset.theme = next.theme || 'light';
    }
  };

  const handleToggleTheme = (forced) => {
    const nextTheme = forced || (appSettings.theme === 'dark' ? 'light' : 'dark');
    handleUpdateSettings({ ...appSettings, theme: nextTheme });
  };

  const handleOpenPermissions = (appId) => {
    clearPermissionRecord(appId);
    setPermPopupApp(appId);
  };

  const handlePermissionsComplete = () => {
    setPermPopupApp(null);
    setPermVersion((v) => v + 1);
    if (route !== 'home' && !hasSeenWelcome(route)) {
      setWelcomeApp(route);
    }
  };

  const handleWelcomeContinue = () => {
    if (welcomeApp) {
      markWelcomeSeen(welcomeApp);
    }
    setWelcomeApp(null);
  };

  const handleReplayWelcome = () => {
    if (route !== 'home') {
      resetWelcomeSeen(route);
      setWelcomeApp(route);
    }
  };

  if (route === 'home') {
    return (
      <>
        <LauncherView onOpenApp={navigate} />
        <OfflineIndicator />
      </>
    );
  }

  const requireStaff = STAFF_ROUTES.includes(route);
  const hasDemoAccess = isDemo && demoApp === route;
  const needsGate =
    !hasDemoAccess &&
    (!user || isDemo || !hasAcceptedPermissions(route) || (requireStaff && !isStaff));

  const sharedAppProps = {
    settings: appSettings,
    onUpdateSettings: handleUpdateSettings,
    onOpenPermissions: () => handleOpenPermissions(route),
    onReplayWelcome: handleReplayWelcome,
    onToggleTheme: handleToggleTheme,
  };

  if (route === 'admin' && !needsGate) {
    return (
      <>
        <AdminApp onBackHome={() => navigate('home')} {...sharedAppProps} />
        {permPopupApp && (
          <PermissionPopupModal
            key={permPopupApp}
            appId={permPopupApp}
            onComplete={handlePermissionsComplete}
          />
        )}
        {!permPopupApp && welcomeApp && (
          <AppWelcomeModal
            appId={welcomeApp}
            theme={appSettings.theme}
            onToggleTheme={handleToggleTheme}
            onContinue={handleWelcomeContinue}
          />
        )}
        <OfflineIndicator />
      </>
    );
  }

  const navItems = [
    ['seller', 'Seller'],
    ['hub', 'Hub'],
    ['rider', 'Rider'],
    ['admin', 'Admin'],
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="glass-nav sticky top-0 z-30 text-white no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Portal
            </button>
            <span className="text-white/25" aria-hidden="true">/</span>
            <div className="flex items-center gap-2 min-w-0">
              {(() => {
                const iconSrc = APP_EXPERIENCE[route]?.iconSrc;
                const AppIcon = APP_ICONS[route] || Package;
                const iconBg = APP_EXPERIENCE[route]?.iconBg || 'bg-gradient-to-br from-orange-500 to-orange-600';
                return iconSrc ? (
                  <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0 shadow-sm bg-slate-900">
                    <img src={iconSrc} alt={APP_TITLES[route]} className="w-full h-full object-cover scale-[1.22]" />
                  </div>
                ) : (
                  <div className={`w-7 h-7 rounded-lg ${iconBg} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                    <AppIcon className="w-4 h-4" />
                  </div>
                );
              })()}
              <span className="text-sm font-semibold text-white truncate">
                {APP_TITLES[route]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <nav className="hidden sm:flex items-center gap-1.5 text-xs font-medium" aria-label="Switch application">
              {navItems.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigate(id)}
                  className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    route === id
                      ? 'bg-orange-600 text-white shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
            <button
              type="button"
              onClick={() => handleToggleTheme()}
              aria-label={appSettings.theme === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              title={appSettings.theme === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0 transition-colors"
            >
              {appSettings.theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4 text-blue-200" />
              )}
            </button>
          </div>
        </div>
      </header>

      {hasDemoAccess && (
        <div className="bg-amber-950/92 text-amber-50 border-b border-amber-500/30 no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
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
        </div>
      )}

      <main className="flex-1">
        {needsGate ? (
          <AppAccessGate
            key={route}
            appId={route}
            permissionVersion={permVersion}
            onOpenPermissions={() => handleOpenPermissions(route)}
            onBack={() => navigate('home')}
          />
        ) : (
          <>
            {route === 'track' && <PublicTrackView initialCode={param} {...sharedAppProps} />}
            {route === 'seller' && <SellerApp {...sharedAppProps} />}
            {route === 'hub' && <HubScannerApp {...sharedAppProps} />}
            {route === 'rider' && <RiderApp {...sharedAppProps} />}
          </>
        )}
      </main>

      {permPopupApp && (
        <PermissionPopupModal
          key={permPopupApp}
          appId={permPopupApp}
          onComplete={handlePermissionsComplete}
        />
      )}
      {!permPopupApp && welcomeApp && (
        <AppWelcomeModal
          appId={welcomeApp}
          theme={appSettings.theme}
          onToggleTheme={handleToggleTheme}
          onContinue={handleWelcomeContinue}
        />
      )}
      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
