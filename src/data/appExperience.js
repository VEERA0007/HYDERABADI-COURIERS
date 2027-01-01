const SETTINGS_PREFIX = 'hc_app_settings_v1:';
const WELCOME_PREFIX = 'hc_welcome_seen_v1:';

const APP_EXPERIENCE = {
  seller: {
    id: 'seller',
    recommendedTheme: 'light',
    shiftLabel: 'Daytime Merchant Desk',
    appName: 'Seller Dashboard',
    iconSrc: '/icons/seller-icon.jpg',
    themeHint: 'Day mode is recommended for bright shop counters, CSV imports, and invoice printing.',
    accentGradient: 'from-orange-500 to-amber-500',
    iconBg: 'bg-gradient-to-br from-orange-500 to-amber-500',
    accentText: 'text-orange-600',
    accentRing: 'ring-orange-500/20',
    softSurface: 'bg-orange-50 border-orange-200/80 text-orange-800',
    darkSoftSurface: 'bg-orange-500/15 border-orange-400/25 text-orange-200',
    welcomeTitle: 'Welcome to Seller Dashboard',
    welcomeSubtitle: 'Manage parcel bookings, EV freight quotes, thermal labels, and COD settlements from one merchant workspace.',
    previewHeading: 'Merchant Overview',
    previewTag: 'Today · Ready',
    previewStats: [
      { label: 'Active Orders', value: '3', note: '1 in transit' },
      { label: 'COD Balance', value: '₹5,450', note: 'Next payout' },
      { label: 'EV Savings', value: '−₹5', note: 'Per parcel' },
    ],
    previewRows: [
      { title: 'Book Parcel', sub: 'L×W×H volumetric quote & instant pickup' },
      { title: 'Bulk CSV & Labels', sub: 'Batch orders, 4×6 thermal labels & GST bills' },
      { title: 'Payments & COD Ledger', sub: 'Verified UTR receipts & settlement history' },
    ],
    highlights: [
      'Volumetric L×W×H rate calculator with instant EV green discount (−₹5)',
      'Bulk CSV order import plus one-click 4×6 thermal labels & GST invoices',
      'Live COD ledger & verified UTR payment receipts for every shipment',
    ],
    ctaLabel: 'Open Seller Dashboard',
    defaultSettings: {
      theme: 'light',
      defaultPickupPin: '500003',
      defaultServiceTier: 'NEXT_DAY',
      autoEvGreen: true,
    },
    settingFields: [
      { key: 'defaultPickupPin', label: 'Default Pickup PIN', type: 'text', placeholder: '500003' },
      {
        key: 'defaultServiceTier',
        label: 'Default Service Tier',
        type: 'select',
        options: [
          { value: 'NEXT_DAY', label: 'Next-Day Delivery' },
          { value: 'EXPRESS', label: 'Same-Day Express (+₹40)' },
        ],
      },
      { key: 'autoEvGreen', label: 'Auto-select EV Green Dispatch (−₹5)', type: 'toggle' },
    ],
  },
  hub: {
    id: 'hub',
    recommendedTheme: 'dark',
    shiftLabel: 'Night Sort Shift (11 PM – 6 AM)',
    appName: 'Hub Sort Scanner',
    iconSrc: '/icons/hub-icon.jpg',
    themeHint: 'Night mode is recommended for Bowenpally warehouse night sorting to reduce eye glare.',
    accentGradient: 'from-blue-600 to-cyan-500',
    iconBg: 'bg-gradient-to-br from-blue-600 to-cyan-500',
    accentText: 'text-cyan-400',
    accentRing: 'ring-cyan-500/25',
    softSurface: 'bg-blue-50 border-blue-200/80 text-blue-800',
    darkSoftSurface: 'bg-cyan-500/15 border-cyan-400/25 text-cyan-200',
    welcomeTitle: 'Welcome to Hub Sort Scanner',
    welcomeSubtitle: 'Bowenpally night sorting, barcode verification, sealed bag tagging, and Loop A/B bay dispatch.',
    previewHeading: 'Sort Deck',
    previewTag: 'Night Shift',
    previewStats: [
      { label: 'Active Racks', value: '8', note: 'Z1 – Z8 bays' },
      { label: 'Sealed Bags', value: '2', note: 'Loop A & B' },
      { label: 'Offline Queue', value: 'Ready', note: 'Auto-sync on' },
    ],
    previewRows: [
      { title: 'Sort & Bag Scan', sub: 'Camera or laser wedge scanner with beep feedback' },
      { title: 'Dispatch Bays', sub: 'LIFO truck loading for Loop A & Loop B routes' },
      { title: 'Receive & Verify', sub: 'Inbound bag check with weight mismatch alerts' },
    ],
    highlights: [
      'Camera & keyboard-wedge laser barcode scanner with instant audio confirmation',
      'Zone-coded racks (Z1–Z8) with sealed bag tags and scale weight checks',
      'Offline scan queue that saves scans safely whenever hub Wi-Fi drops',
    ],
    ctaLabel: 'Start Sort Shift',
    defaultSettings: {
      theme: 'dark',
      scanSoundOn: true,
      defaultStation: 'HUB',
      strictWeightCheck: true,
    },
    settingFields: [
      { key: 'scanSoundOn', label: 'Audio beep on barcode scan', type: 'toggle' },
      {
        key: 'defaultStation',
        label: 'Default Scan Station',
        type: 'select',
        options: [
          { value: 'HUB', label: 'HUB · Bowenpally Main' },
          { value: 'Z1', label: 'Z1 · Chandanagar' },
          { value: 'Z2', label: 'Z2 · Jeedimetla' },
          { value: 'Z3', label: 'Z3 · Kushaiguda' },
          { value: 'Z4', label: 'Z4 · Shaikpet' },
          { value: 'Z5', label: 'Z5 · Secunderabad' },
          { value: 'Z6', label: 'Z6 · Uppal' },
          { value: 'Z7', label: 'Z7 · Falaknuma' },
          { value: 'Z8', label: 'Z8 · LB Nagar' },
        ],
      },
      { key: 'strictWeightCheck', label: 'Highlight bag weight mismatches (> 0.3 kg)', type: 'toggle' },
    ],
  },
  rider: {
    id: 'rider',
    recommendedTheme: 'light',
    shiftLabel: 'Field Delivery Shift',
    appName: 'Rider Field App',
    iconSrc: '/icons/rider-icon.jpg',
    themeHint: 'Day mode suits bright outdoor sunlight; switch to Night mode for evening runs.',
    accentGradient: 'from-emerald-600 to-teal-500',
    iconBg: 'bg-gradient-to-br from-emerald-600 to-teal-500',
    accentText: 'text-emerald-600',
    accentRing: 'ring-emerald-500/20',
    softSurface: 'bg-emerald-50 border-emerald-200/80 text-emerald-800',
    darkSoftSurface: 'bg-emerald-500/15 border-emerald-400/25 text-emerald-200',
    welcomeTitle: 'Welcome to Rider Field App',
    welcomeSubtitle: 'OTP-verified doorstep deliveries, photo POD capture, and UPI QR-first COD collection.',
    previewHeading: 'Route Runsheet',
    previewTag: 'On Shift',
    previewStats: [
      { label: 'Active Stops', value: '3', note: 'Ready to drop' },
      { label: 'Delivered', value: '2', note: '₹60 earned' },
      { label: 'Cash Limit', value: '₹10k', note: 'Tracked live' },
    ],
    previewRows: [
      { title: 'Assigned Stops', sub: 'One-tap Call, WhatsApp OTP & Maps navigation' },
      { title: 'Doorstep Proof', sub: 'OTP verification, GPS check-in & photo POD' },
      { title: 'Earnings Wallet', sub: 'Daily payout, rain bonus & cash-in-hand bar' },
    ],
    highlights: [
      'Auto-hiding bottom tabs give full screen space while scrolling stops',
      'One-tap Call, WhatsApp OTP reminder, Google Maps, GPS pin & photo POD',
      'Live earnings wallet, rain surge tracker, and ₹10,000 cash limit meter',
    ],
    ctaLabel: 'Start Delivery Run',
    defaultSettings: {
      theme: 'light',
      defaultCodMode: 'UPI',
      autoRainBonus: false,
      whatsappAutoOtp: true,
    },
    settingFields: [
      {
        key: 'defaultCodMode',
        label: 'Preferred COD Collection Mode',
        type: 'select',
        options: [
          { value: 'UPI', label: 'UPI QR (Recommended)' },
          { value: 'CASH', label: 'Cash' },
        ],
      },
      { key: 'autoRainBonus', label: 'Show rain / peak bonus (+₹10/drop)', type: 'toggle' },
      { key: 'whatsappAutoOtp', label: 'Include OTP in WhatsApp reminder', type: 'toggle' },
    ],
  },
  track: {
    id: 'track',
    recommendedTheme: 'light',
    shiftLabel: 'Customer Tracking View',
    appName: 'Live Shipment Tracker',
    themeHint: 'Day mode provides crisp outdoor readability for quick PIN and AWB checks.',
    accentGradient: 'from-indigo-600 to-blue-500',
    iconBg: 'bg-gradient-to-br from-indigo-600 to-blue-500',
    accentText: 'text-indigo-600',
    accentRing: 'ring-indigo-500/20',
    softSurface: 'bg-indigo-50 border-indigo-200/80 text-indigo-800',
    darkSoftSurface: 'bg-indigo-500/15 border-indigo-400/25 text-indigo-200',
    welcomeTitle: 'Welcome to Live Tracker',
    welcomeSubtitle: 'Check parcel milestones, 126-PIN corridor ETAs, and EV delivery carbon savings.',
    previewHeading: 'Shipment Status',
    previewTag: 'Live Updates',
    previewStats: [
      { label: 'Coverage', value: '126', note: 'PIN codes' },
      { label: 'Zone Stores', value: '8', note: '2 loops' },
      { label: 'ETA Check', value: 'Instant', note: 'By PIN/AWB' },
    ],
    previewRows: [
      { title: 'AWB Lookup', sub: 'Real-time milestone steps from pickup to delivery' },
      { title: 'PIN Corridor ETA', sub: 'Fast zone store lookup & delivery window estimate' },
      { title: 'Fleet Network Map', sub: 'Interactive Loop A (West) & Loop B (East) view' },
    ],
    highlights: [
      'Instant PIN corridor ETA lookup for all 8 zone stores',
      'Step-by-step AWB milestone timeline with shareable link & WhatsApp update',
      'Interactive Loop A (West) and Loop B (East) fleet network map',
    ],
    ctaLabel: 'Open Live Tracker',
    defaultSettings: {
      theme: 'light',
      defaultPin: '500034',
      showCarbonOffset: true,
      compactTimeline: false,
    },
    settingFields: [
      { key: 'defaultPin', label: 'Saved Quick PIN', type: 'text', placeholder: '500034' },
      { key: 'showCarbonOffset', label: 'Show EV CO₂ savings badges', type: 'toggle' },
      { key: 'compactTimeline', label: 'Use compact status timeline', type: 'toggle' },
    ],
  },
  admin: {
    id: 'admin',
    recommendedTheme: 'dark',
    shiftLabel: '24/7 Operations Control Tower',
    appName: 'Admin Control Tower',
    iconSrc: '/icons/admin-icon.jpg',
    themeHint: 'Night mode is recommended for multi-hour desktop monitoring and fleet oversight.',
    accentGradient: 'from-slate-800 to-orange-600',
    iconBg: 'bg-gradient-to-br from-slate-700 to-orange-600',
    accentText: 'text-orange-400',
    accentRing: 'ring-orange-500/25',
    softSurface: 'bg-slate-100 border-slate-300 text-slate-800',
    darkSoftSurface: 'bg-orange-500/15 border-orange-400/25 text-orange-200',
    welcomeTitle: 'Welcome to Control Tower',
    welcomeSubtitle: 'Oversee Loop A/B corridors, SLA & RTO exceptions, UTR bank reconciliation, and COD payouts.',
    previewHeading: 'Operations Console',
    previewTag: '24/7 Live',
    previewStats: [
      { label: 'Zone Stores', value: '8 / 8', note: 'Loop A & B' },
      { label: 'Exceptions', value: 'Alert', note: 'SLA & RTO' },
      { label: 'Approvals', value: '> ₹5k', note: 'Maker-checker' },
    ],
    previewRows: [
      { title: 'Network Overview', sub: 'Live KPIs, zone health & corridor fleet map' },
      { title: 'UTR Reconciliation', sub: 'Bank statement matching & payout verification' },
      { title: 'Team & Exceptions', sub: 'Role permissions & slide-out AWB inspector' },
    ],
    highlights: [
      'Real-time zone KPIs across all 8 stores & 126 PIN codes',
      'Bank statement UTR auto-reconciliation and > ₹5,000 maker-checker approvals',
      'Slide-out AWB inspector drawer and role-based team access controls',
    ],
    ctaLabel: 'Enter Control Tower',
    defaultSettings: {
      theme: 'dark',
      autoHighlightRto: true,
      showMakerCheckerNote: true,
      defaultLandingSection: 'overview',
    },
    settingFields: [
      {
        key: 'defaultLandingSection',
        label: 'Default Landing Section',
        type: 'select',
        options: [
          { value: 'overview', label: 'Control Tower Overview' },
          { value: 'shipments', label: 'All Shipments' },
          { value: 'alerts', label: 'SLA & RTO Alerts' },
          { value: 'payments', label: 'Payments & Recon' },
        ],
      },
      { key: 'autoHighlightRto', label: 'Highlight 2+ retry RTO warnings', type: 'toggle' },
      { key: 'showMakerCheckerNote', label: 'Show > ₹5,000 founder approval notice', type: 'toggle' },
    ],
  },
};

const WELCOME_SLIDES = {
  seller: [
    {
      title: 'Welcome to Seller Dashboard',
      subtitle: 'Your calm, focused workspace for booking parcels and managing orders.',
      accent: '#EA580C',
      softBg: '#FFF7ED',
      darkBg: '#2A180D',
      kind: 'seller-box',
    },
    {
      title: 'Smart Rates & Instant Labels',
      subtitle: 'Compare volumetric & EV green pricing, import CSV batches, and print 4×6 labels.',
      accent: '#F59E0B',
      softBg: '#FFFBEB',
      darkBg: '#261D0A',
      kind: 'seller-label',
    },
    {
      title: 'Track Every COD Payout',
      subtitle: 'Stay on top of verified UTR receipts and twice-weekly settlements.',
      accent: '#059669',
      softBg: '#ECFDF5',
      darkBg: '#0B241B',
      kind: 'seller-wallet',
    },
  ],
  hub: [
    {
      title: 'Welcome to Hub Sort Scanner',
      subtitle: 'Built for fast, glare-free night sorting at the Bowenpally hub.',
      accent: '#0284C7',
      softBg: '#F0F9FF',
      darkBg: '#0A1F33',
      kind: 'hub-scan',
    },
    {
      title: 'Sort, Seal & Weigh Bags',
      subtitle: 'Organize Z1–Z8 racks with instant barcode chimes and mismatch alerts.',
      accent: '#06B6D4',
      softBg: '#ECFEFF',
      darkBg: '#0A252B',
      kind: 'hub-racks',
    },
    {
      title: 'Dispatch Even Offline',
      subtitle: 'Load Loop A & B bays safely—your offline queue syncs automatically.',
      accent: '#6366F1',
      softBg: '#EEF2FF',
      darkBg: '#161835',
      kind: 'hub-truck',
    },
  ],
  rider: [
    {
      title: 'Welcome to Rider Field App',
      subtitle: 'A clear, distraction-free companion for every delivery run.',
      accent: '#059669',
      softBg: '#ECFDF5',
      darkBg: '#0B241B',
      kind: 'rider-route',
    },
    {
      title: 'Verify Drops in Seconds',
      subtitle: 'One-tap Maps, WhatsApp OTP reminders, GPS check-in, and photo POD.',
      accent: '#0D9488',
      softBg: '#F0FDFA',
      darkBg: '#0A2524',
      kind: 'rider-check',
    },
    {
      title: 'Earnings & Cash at a Glance',
      subtitle: 'Prefer UPI QR, watch your daily wallet grow, and stay inside the ₹10k limit.',
      accent: '#EA580C',
      softBg: '#FFF7ED',
      darkBg: '#2A180D',
      kind: 'rider-wallet',
    },
  ],
  track: [
    {
      title: 'Welcome to Live Tracker',
      subtitle: 'Follow your parcel smoothly from pickup straight to your doorstep.',
      accent: '#4F46E5',
      softBg: '#EEF2FF',
      darkBg: '#161835',
      kind: 'track-pin',
    },
    {
      title: 'Instant PIN Corridor ETAs',
      subtitle: 'Check delivery windows across all 8 zone stores and 126 PIN codes.',
      accent: '#2563EB',
      softBg: '#EFF6FF',
      darkBg: '#0F1E3A',
      kind: 'track-timeline',
    },
    {
      title: 'Greener Local Delivery',
      subtitle: 'Share live AWB links and view EV CO₂ savings on every shipment.',
      accent: '#059669',
      softBg: '#ECFDF5',
      darkBg: '#0B241B',
      kind: 'track-eco',
    },
  ],
  admin: [
    {
      title: 'Welcome to Control Tower',
      subtitle: 'Clarity across every zone store, rider loop, and daily settlement.',
      accent: '#EA580C',
      softBg: '#FFF7ED',
      darkBg: '#26170E',
      kind: 'admin-grid',
    },
    {
      title: 'Catch SLA & RTO Early',
      subtitle: 'Surface delayed shipments and 2+ retry warnings before they escalate.',
      accent: '#DC2626',
      softBg: '#FEF2F2',
      darkBg: '#2B1316',
      kind: 'admin-alert',
    },
    {
      title: 'Reconcile & Approve Safely',
      subtitle: 'Match bank UTR statements and approve payouts above ₹5,000 cleanly.',
      accent: '#2563EB',
      softBg: '#EFF6FF',
      darkBg: '#0F1E3A',
      kind: 'admin-shield',
    },
  ],
};

const DOWNLOADABLE_FLUTTER_APPS = [
  {
    id: 'single-dart',
    name: 'All 4 Apps — Single Dart File',
    platform: 'One self-contained file: Seller, Hub, Rider & Admin (no folders)',
    meta: '52 KB · 1,223 lines',
    file: '/downloads/hyderabadi_couriers_all_in_one.dart',
    filename: 'hyderabadi_couriers_all_in_one.dart',
    buttonLabel: 'Download .dart',
    accent: 'from-orange-500 to-amber-500',
  },
  {
    id: 'single-zip',
    name: 'All 4 Apps — Flat Flutter ZIP',
    platform: 'No subfolders: main.dart, pubspec.yaml & README.md only',
    meta: '13 KB · Android, iOS & Web',
    file: '/downloads/hyderabadi-couriers-single-file.zip',
    filename: 'hyderabadi-couriers-single-file.zip',
    buttonLabel: 'Download ZIP',
    accent: 'from-slate-800 to-orange-600',
  },
];

function loadAppSettings(appId) {
  const defaults = APP_EXPERIENCE[appId]?.defaultSettings || { theme: 'light' };
  try {
    const raw = localStorage.getItem(`${SETTINGS_PREFIX}${appId}`);
    if (!raw) return { ...defaults };
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return { ...defaults };
  }
}

function saveAppSettings(appId, settings) {
  try {
    localStorage.setItem(`${SETTINGS_PREFIX}${appId}`, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

function hasSeenWelcome(appId) {
  try {
    return localStorage.getItem(`${WELCOME_PREFIX}${appId}`) === '1';
  } catch {
    return false;
  }
}

function markWelcomeSeen(appId) {
  try {
    localStorage.setItem(`${WELCOME_PREFIX}${appId}`, '1');
  } catch {
    // Ignore storage errors
  }
}

function resetWelcomeSeen(appId) {
  try {
    localStorage.removeItem(`${WELCOME_PREFIX}${appId}`);
  } catch {
    // Ignore storage errors
  }
}

export {
  APP_EXPERIENCE,
  DOWNLOADABLE_FLUTTER_APPS,
  WELCOME_SLIDES,
  hasSeenWelcome,
  loadAppSettings,
  markWelcomeSeen,
  resetWelcomeSeen,
  saveAppSettings,
};
