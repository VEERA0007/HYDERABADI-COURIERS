import { useEffect, useState } from 'react';
import { ArrowLeft, LogIn, Shield } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import { LauncherView } from './apps/LauncherView.jsx';
import { SellerApp } from './apps/SellerApp.jsx';
import { HubScannerApp } from './apps/HubScannerApp.jsx';
import { RiderApp } from './apps/RiderApp.jsx';
import { AdminApp } from './apps/AdminApp.jsx';
import { PublicTrackView } from './apps/PublicTrackView.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { OfflineIndicator } from './components/PWAWidgets.jsx';
import { BrandMark } from './components/BrandMark.jsx';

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

function AuthGate({ title, description, requireStaff, onBack }) {
  const { user, isStaff, authLoading, authError, signIn, signOut } = useAuth();

  if (authLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-600">
        Checking session…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-14 px-4">
        <div className="glass-panel rounded-3xl p-7 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 text-white mx-auto flex items-center justify-center shadow-lg shadow-orange-500/30">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{title}</h1>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{description}</p>
          </div>
          {authError && (
            <div className="text-xs text-red-700 bg-red-50/90 border border-red-200 rounded-xl px-3 py-2 text-left">
              {authError}
            </div>
          )}
          <button
            type="button"
            onClick={signIn}
            className="specular-btn w-full h-11 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Continue with Google
          </button>
          <button
            type="button"
            onClick={onBack}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            Back to all applications
          </button>
        </div>
      </div>
    );
  }

  if (requireStaff && !isStaff) {
    return (
      <div className="max-w-md mx-auto my-14 px-4">
        <div className="glass-panel rounded-3xl p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 mx-auto flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Staff access required</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Signed in as <span className="font-medium text-slate-900">{user.email}</span>. Ask your admin to grant access using your UID below.
          </p>
          <div className="glass-input rounded-xl px-3 py-2 font-mono text-xs text-slate-700 break-all">
            {user.uid}
          </div>
          <div className="flex gap-2 justify-center pt-1">
            <button
              type="button"
              onClick={onBack}
              className="h-10 px-4 rounded-xl glass-input text-xs font-medium text-slate-700 cursor-pointer"
            >
              Portal
            </button>
            <button
              type="button"
              onClick={signOut}
              className="specular-dark-btn h-10 px-4 rounded-xl text-xs font-semibold text-white cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}

const APP_TITLES = {
  seller: 'Seller Shipping Portal',
  hub: 'Hub & Store Scanner',
  rider: 'Rider Field App',
  track: 'Live Tracking',
  admin: 'Admin Control Tower',
};

function AppShell() {
  const [navState, setNavState] = useState(parseRoute);
  const { route, param } = navState;
  const { user, isStaff } = useAuth();

  useEffect(() => {
    const onPop = () => setNavState(parseRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = (next, nextParam = '') => {
    const targetPath = routeToPath(next, nextParam);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setNavState({ route: next, param: nextParam });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (route === 'home') {
    return (
      <>
        <LauncherView onOpenApp={navigate} />
        <OfflineIndicator />
      </>
    );
  }

  if (route === 'admin' && user && isStaff) {
    return (
      <>
        <AdminApp onBackHome={() => navigate('home')} />
        <OfflineIndicator />
      </>
    );
  }

  const navItems = [
    ['seller', 'Seller'],
    ['hub', 'Hub'],
    ['rider', 'Rider'],
    ['track', 'Track'],
    ['admin', 'Admin'],
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <header className="glass-nav sticky top-0 z-30 text-white no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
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
              <BrandMark size={26} dark showWordmark={false} />
              <span className="text-sm font-semibold text-white truncate">
                {APP_TITLES[route]}
              </span>
            </div>
          </div>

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
        </div>
      </header>

      <main className="flex-1">
        {route === 'track' && <PublicTrackView initialCode={param} />}

        {route === 'seller' &&
          (!user ? (
            <AuthGate
              title="Seller Shipping Portal"
              description="Sign in with Google to calculate volumetric freight, upload bulk CSV orders, pay online, print GST invoices & 4×6 labels, and track COD."
              requireStaff={false}
              onBack={() => navigate('home')}
            />
          ) : (
            <SellerApp />
          ))}

        {route === 'hub' &&
          (!user || !isStaff ? (
            <AuthGate
              title="Hub & Store Scanner"
              description="Authorized Bowenpally hub and partner store staff only. Sign in with Google to sort, scan, verify bag weights, and dispatch loops."
              requireStaff
              onBack={() => navigate('home')}
            />
          ) : (
            <HubScannerApp />
          ))}

        {route === 'rider' &&
          (!user || !isStaff ? (
            <AuthGate
              title="Rider Field App"
              description="Authorized Hyderabad delivery riders only. Sign in to view stops, capture photo POD, verify OTP, and record UPI or Cash COD receipts."
              requireStaff
              onBack={() => navigate('home')}
            />
          ) : (
            <RiderApp />
          ))}

        {route === 'admin' && (
          <AuthGate
            title="Admin Control Tower"
            description="Desktop web application for authorized admins and ops managers only."
            requireStaff
            onBack={() => navigate('home')}
          />
        )}
      </main>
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
