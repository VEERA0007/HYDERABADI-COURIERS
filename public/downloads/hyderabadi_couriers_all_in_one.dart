// =============================================================================
// HYDERABADI COURIERS — ALL-IN-ONE SINGLE-FILE DART / FLUTTER APPLICATION
// =============================================================================
// Contains ALL 4 applications inside THIS SINGLE FILE (no subfolders needed):
//   1. Seller Dashboard   (Day Mode · 7 tabs incl. Track · auto-hide bar)
//   2. Hub Sort Scanner   (Night Mode · 5 tabs incl. Track · auto-hide bar)
//   3. Rider Field App    (Day Mode · 5 tabs incl. Track · auto-hide bar)
//   4. Admin Control Tower(Night Mode · 6 sidebar tabs incl. Track)
//
// Features built in:
//   - Built-in glossy vector app icons for all 4 apps (no asset folders needed)
//   - Sequential OS-style Permission Popups (Location / Camera / Storage / Alerts)
//   - Calm Planner Pro-style 3-slide Welcome Carousel per app
//   - Login + 1-Tap Sandbox Test Example per app
//   - Embedded Tracking tab (AWB lookup, PIN ETA, milestones, 8 zones/126 PINs)
//   - Auto-hiding mobile bottom tab bar (scroll down hide / scroll up show)
//   - Day & Night Mode per app + organized Settings tab
//   - Real Volumetric L×W×H + EV Green (-₹5) + Cross-Loop + COD pricing engine
//
// How to run:
//   1. flutter create hyderabadi_couriers_app
//   2. cd hyderabadi_couriers_app
//   3. Replace lib/main.dart with this file & add shared_preferences to pubspec.yaml
//   4. flutter pub get && flutter run
// =============================================================================

import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const HyderabadiCouriersUnifiedApp());
}

// -----------------------------------------------------------------------------
// Data Models
// -----------------------------------------------------------------------------
enum AppRoleId { seller, hub, rider, admin }

class AppTabSpec {
  const AppTabSpec(this.id, this.label, this.icon);
  final String id;
  final String label;
  final IconData icon;
}

class PermissionStep {
  const PermissionStep(this.id, this.title, this.reason);
  final String id;
  final String title;
  final String reason;
}

class WelcomeSlide {
  const WelcomeSlide(this.title, this.subtitle, this.accent, this.icon);
  final String title;
  final String subtitle;
  final Color accent;
  final IconData icon;
}

class AppSpec {
  const AppSpec({
    required this.id,
    required this.name,
    required this.shortName,
    required this.subtitle,
    required this.platform,
    required this.defaultDark,
    required this.primary,
    required this.secondary,
    required this.icon,
    required this.ctaLabel,
    required this.isDesktopRail,
    required this.email,
    required this.role,
    required this.zone,
    required this.passcode,
    required this.permissions,
    required this.slides,
    required this.tabs,
  });

  final AppRoleId id;
  final String name;
  final String shortName;
  final String subtitle;
  final String platform;
  final bool defaultDark;
  final Color primary;
  final Color secondary;
  final IconData icon;
  final String ctaLabel;
  final bool isDesktopRail;
  final String email;
  final String role;
  final String zone;
  final String passcode;
  final List<PermissionStep> permissions;
  final List<WelcomeSlide> slides;
  final List<AppTabSpec> tabs;
}

class PinArea {
  const PinArea(this.pin, this.area);
  final String pin;
  final String area;
}

class ZoneStore {
  const ZoneStore(
    this.id,
    this.name,
    this.shortName,
    this.loop,
    this.stopOrder,
    this.arrivalTime,
    this.collectTime,
    this.pins,
  );
  final String id;
  final String name;
  final String shortName;
  final String loop;
  final int stopOrder;
  final String arrivalTime;
  final String collectTime;
  final List<PinArea> pins;
}

class ParcelItem {
  ParcelItem({
    required this.awb,
    required this.recipient,
    required this.area,
    required this.pin,
    required this.zoneId,
    required this.loop,
    required this.status,
    required this.codAmount,
    required this.otp,
  });
  final String awb;
  final String recipient;
  final String area;
  final String pin;
  final String zoneId;
  final String loop;
  String status;
  final int codAmount;
  final String otp;
}

// -----------------------------------------------------------------------------
// All 4 App Definitions (with Embedded Track Tab + Planner Pro Slides)
// -----------------------------------------------------------------------------
const List<AppSpec> kApps = [
  AppSpec(
    id: AppRoleId.seller,
    name: 'Seller Dashboard',
    shortName: 'Seller',
    subtitle: 'Daytime Merchant Desk',
    platform: 'Android · iOS · Web',
    defaultDark: false,
    primary: Color(0xFFEA580C),
    secondary: Color(0xFFF59E0B),
    icon: Icons.inventory_2_rounded,
    ctaLabel: 'Open Seller Dashboard',
    isDesktopRail: false,
    email: 'test.seller@hyderabadicouriers.in',
    role: 'seller',
    zone: 'Z5',
    passcode: 'SELLER-DEMO-2027',
    permissions: [
      PermissionStep('storage', 'Allow Storage access?', 'Save GST invoices, 4×6 thermal labels, CSV uploads, and offline drafts.'),
      PermissionStep('notifications', 'Allow Notifications?', 'Get pickup, delivery, and twice-weekly COD payout alerts.'),
    ],
    slides: [
      WelcomeSlide('Welcome to Seller Dashboard', 'Your calm workspace for booking parcels, tracking orders, and payouts.', Color(0xFFEA580C), Icons.inventory_2_rounded),
      WelcomeSlide('Smart Rates & Instant Labels', 'Compare volumetric & EV green pricing and batch orders cleanly.', Color(0xFFF59E0B), Icons.print_rounded),
      WelcomeSlide('Built-In Tracking & COD', 'Track any AWB or PIN in the Track tab and follow verified UTR payouts.', Color(0xFF059669), Icons.location_on_rounded),
    ],
    tabs: [
      AppTabSpec('book', 'Book', Icons.add_box_outlined),
      AppTabSpec('bulk', 'Bulk', Icons.upload_file_outlined),
      AppTabSpec('orders', 'Orders', Icons.list_alt_outlined),
      AppTabSpec('track', 'Track', Icons.location_on_outlined),
      AppTabSpec('pay', 'Pay', Icons.receipt_long_outlined),
      AppTabSpec('cod', 'COD', Icons.payments_outlined),
      AppTabSpec('settings', 'Set', Icons.settings_outlined),
    ],
  ),
  AppSpec(
    id: AppRoleId.hub,
    name: 'Hub Sort Scanner',
    shortName: 'Hub',
    subtitle: 'Night Sort Shift (11 PM – 6 AM)',
    platform: 'Tablet · Android · iOS',
    defaultDark: true,
    primary: Color(0xFF0284C7),
    secondary: Color(0xFF06B6D4),
    icon: Icons.qr_code_scanner_rounded,
    ctaLabel: 'Start Sort Shift',
    isDesktopRail: false,
    email: 'test.hub@hyderabadicouriers.in',
    role: 'hub',
    zone: 'HUB',
    passcode: 'HUB-DEMO-2027',
    permissions: [
      PermissionStep('camera', 'Allow Camera access?', 'Scan AWB barcodes and sealed zone bag QR codes at the hub bay.'),
      PermissionStep('storage', 'Allow Storage access?', 'Keep an offline scan queue and bag manifest logs safe if Wi-Fi drops.'),
      PermissionStep('location', 'Allow Location access?', 'Verify the active Bowenpally hub or zone store during handover.'),
    ],
    slides: [
      WelcomeSlide('Welcome to Hub Sort Scanner', 'Built for fast, glare-free night sorting at Bowenpally hub.', Color(0xFF0284C7), Icons.qr_code_scanner_rounded),
      WelcomeSlide('Sort, Seal & Weigh Bags', 'Organize Z1–Z8 racks with barcode chimes and mismatch alerts.', Color(0xFF06B6D4), Icons.view_module_rounded),
      WelcomeSlide('Dispatch & Track Live', 'Load Loop A & B bays and verify any AWB inside the Track tab.', Color(0xFF6366F1), Icons.location_on_rounded),
    ],
    tabs: [
      AppTabSpec('sort', 'Sort', Icons.qr_code_scanner_outlined),
      AppTabSpec('dispatch', 'Dispatch', Icons.local_shipping_outlined),
      AppTabSpec('receive', 'Receive', Icons.move_to_inbox_outlined),
      AppTabSpec('track', 'Track', Icons.location_on_outlined),
      AppTabSpec('settings', 'Settings', Icons.settings_outlined),
    ],
  ),
  AppSpec(
    id: AppRoleId.rider,
    name: 'Rider Field App',
    shortName: 'Rider',
    subtitle: 'Field Delivery Shift',
    platform: 'Android · iOS',
    defaultDark: false,
    primary: Color(0xFF059669),
    secondary: Color(0xFF0D9488),
    icon: Icons.alt_route_rounded,
    ctaLabel: 'Start Delivery Run',
    isDesktopRail: false,
    email: 'test.rider@hyderabadicouriers.in',
    role: 'rider',
    zone: 'Z4',
    passcode: 'RIDER-DEMO-2027',
    permissions: [
      PermissionStep('location', 'Allow Location access?', 'Pin GPS coordinates for doorstep proof and nearby stops.'),
      PermissionStep('camera', 'Allow Camera access?', 'Capture doorstep photo proof of delivery (POD).'),
      PermissionStep('storage', 'Allow Storage access?', 'Save POD photos and pending OTP updates offline.'),
      PermissionStep('notifications', 'Allow Notifications?', 'Get assigned stops, rain bonus, and ₹10,000 cash limit alerts.'),
    ],
    slides: [
      WelcomeSlide('Welcome to Rider Field App', 'A clear, distraction-free companion for every delivery run.', Color(0xFF059669), Icons.alt_route_rounded),
      WelcomeSlide('Verify Drops in Seconds', 'One-tap Maps, WhatsApp OTP reminders, GPS check-in & photo POD.', Color(0xFF0D9488), Icons.verified_rounded),
      WelcomeSlide('Track & Wallet Together', 'Check any AWB or PIN in the Track tab and monitor shift earnings.', Color(0xFFEA580C), Icons.account_balance_wallet_rounded),
    ],
    tabs: [
      AppTabSpec('stops', 'Stops', Icons.pin_drop_outlined),
      AppTabSpec('done', 'Done', Icons.task_alt_outlined),
      AppTabSpec('wallet', 'Wallet', Icons.account_balance_wallet_outlined),
      AppTabSpec('track', 'Track', Icons.location_on_outlined),
      AppTabSpec('settings', 'Settings', Icons.settings_outlined),
    ],
  ),
  AppSpec(
    id: AppRoleId.admin,
    name: 'Admin Control Tower',
    shortName: 'Admin',
    subtitle: '24/7 Operations Control Tower',
    platform: 'Desktop Web · macOS · Windows',
    defaultDark: true,
    primary: Color(0xFFEA580C),
    secondary: Color(0xFF334155),
    icon: Icons.grid_view_rounded,
    ctaLabel: 'Enter Control Tower',
    isDesktopRail: true,
    email: 'test.admin@hyderabadicouriers.in',
    role: 'admin',
    zone: 'HUB',
    passcode: 'ADMIN-DEMO-2027',
    permissions: [
      PermissionStep('notifications', 'Allow Notifications?', 'Alert immediately for SLA breaches, RTO retries & >₹5,000 payouts.'),
      PermissionStep('storage', 'Allow Storage access?', 'Save CSV manifests and bank UTR reconciliation files.'),
      PermissionStep('location', 'Allow Location access?', 'Center the Loop A/B fleet map on your active hub.'),
    ],
    slides: [
      WelcomeSlide('Welcome to Control Tower', 'Clarity across every zone store, rider loop, and settlement.', Color(0xFFEA580C), Icons.grid_view_rounded),
      WelcomeSlide('Built-In Tracking & Alerts', 'Track any shipment from the sidebar and catch RTO early.', Color(0xFFDC2626), Icons.notifications_active_rounded),
      WelcomeSlide('Reconcile & Approve Safely', 'Match bank UTR statements and approve payouts above ₹5,000.', Color(0xFF2563EB), Icons.shield_rounded),
    ],
    tabs: [
      AppTabSpec('overview', 'Overview', Icons.dashboard_outlined),
      AppTabSpec('shipments', 'Shipments', Icons.inventory_2_outlined),
      AppTabSpec('track', 'Track', Icons.location_on_outlined),
      AppTabSpec('alerts', 'Alerts', Icons.warning_amber_outlined),
      AppTabSpec('payments', 'Payments', Icons.receipt_long_outlined),
      AppTabSpec('settings', 'Settings', Icons.settings_outlined),
    ],
  ),
];

// -----------------------------------------------------------------------------
// All 8 Hyderabad Zones & 126 Serviceable PIN Codes + Pricing Engine
// -----------------------------------------------------------------------------
const List<ZoneStore> kZones = [
  ZoneStore('Z1', "Chandanagar", "Chandanagar", 'A', 3, '08:05', '18:30', const [PinArea('500019', "Lingampalli"), PinArea('500046', "CUC"), PinArea('500049', "Miyapur"), PinArea('500050', "Chandanagar"), PinArea('500084', "Kothaguda"), PinArea('500085', "JNTU Kukatpally"), PinArea('500111', "ISB Campus"), PinArea('500118', "Bachupally"), PinArea('501203', "Shankarpalli"), PinArea('501504', "Moinabad"), PinArea('502032', "Ramachandrapuram"), PinArea('502033', "Ameenpur"), PinArea('502034', "Tellapur"), PinArea('502300', "Muthangi"), PinArea('502307', "Pashamylaram"), PinArea('502319', "Patancheru"), PinArea('502324', "ICRISAT"), PinArea('502325', "Bollaram")]),
  ZoneStore('Z2', "Chintal, Jeedimetla", "Jeedimetla", 'A', 4, '09:00', '17:30', const [PinArea('500010', "Bolarum"), PinArea('500014', "Hakimpet"), PinArea('500037', "Balanagar"), PinArea('500043', "Air Force Academy"), PinArea('500054', "HMT Township"), PinArea('500055', "Jeedimetla"), PinArea('500067', "Suchitra"), PinArea('500072', "Kukatpally"), PinArea('500090', "Nizampet"), PinArea('500100', "Kompally"), PinArea('500101', "Shamirpet"), PinArea('500117', "Kailash Hills"), PinArea('501401', "Medchal")]),
  ZoneStore('Z3', "Kushaiguda, Cherlapally", "Kushaiguda", 'B', 1, '06:30', '20:45', const [PinArea('500040', "Moulali"), PinArea('500047', "Malkajgiri"), PinArea('500051', "Hindustan Cables"), PinArea('500056', "Ramakrishnapuram"), PinArea('500062', "ECIL"), PinArea('500078', "NISA Hakimpet"), PinArea('500083', "Nagaram"), PinArea('500087', "JJ Nagar"), PinArea('500094', "Sainikpuri"), PinArea('500103', "Jai Jawan Colony"), PinArea('501302', "Rampally"), PinArea('501303', "Keesara")]),
  ZoneStore('Z4', "Shaikpet, Film Nagar", "Shaikpet", 'A', 2, '07:05', '19:45', const [PinArea('500006', "Karwan"), PinArea('500008', "Golconda"), PinArea('500018', "Sanathnagar"), PinArea('500028', "Humayunnagar"), PinArea('500031', "Ibrahim Bagh"), PinArea('500032', "MANUU"), PinArea('500033', "Jubilee Hills"), PinArea('500034', "Banjara Hills"), PinArea('500038', "SR Nagar"), PinArea('500045', "Yousufguda"), PinArea('500057', "Vijaynagar Colony"), PinArea('500073', "Srinagar Colony"), PinArea('500075', "CBIT Gandipet"), PinArea('500081', "Cyberabad"), PinArea('500086', "Don Bosco Nagar"), PinArea('500089', "Manikonda"), PinArea('500091', "Hydershahkote"), PinArea('500096', "Film Nagar"), PinArea('500104', "Chitrapuri"), PinArea('500110', "Prashasan Nagar"), PinArea('500114', "Motinagar")]),
  ZoneStore('Z5', "Rasoolpura, Secunderabad", "Secunderabad", 'A', 1, '06:15', '20:45', const [PinArea('500003', "Secunderabad"), PinArea('500004', "Khairatabad"), PinArea('500009', "Manovikasnagar"), PinArea('500011', "Bowenpally"), PinArea('500015', "Trimulgherry"), PinArea('500016', "Begumpet"), PinArea('500020', "Musheerabad"), PinArea('500026', "Nehrunagar"), PinArea('500029', "Himayathnagar"), PinArea('500042', "HAL"), PinArea('500044', "New Nallakunta"), PinArea('500061', "Sitaphalmandi"), PinArea('500080', "Gandhinagar"), PinArea('500082', "Somajiguda")]),
  ZoneStore('Z6', "Uppal", "Uppal", 'B', 2, '07:15', '19:40', const [PinArea('500007', "Jamia Osmania"), PinArea('500013', "Amberpet"), PinArea('500017', "Lallaguda"), PinArea('500039', "Uppal"), PinArea('500076', "Nacharam"), PinArea('500088', "Samskruthi"), PinArea('500092', "Boduppal"), PinArea('500098', "Medipally"), PinArea('501301', "Ghatkesar"), PinArea('508126', "Bibinagar"), PinArea('508284', "Pochampally")]),
  ZoneStore('Z7', "Falaknuma", "Falaknuma", 'B', 4, '08:30', '17:45', const [PinArea('500001', "GPO"), PinArea('500002', "Charminar"), PinArea('500005', "Keshogiri"), PinArea('500012', "Begum Bazar"), PinArea('500023', "Yakutpura"), PinArea('500024', "Sahifa"), PinArea('500027', "Barkatpura"), PinArea('500030', "Rajendranagar"), PinArea('500036', "Malakpet"), PinArea('500048', "Hyderguda"), PinArea('500052', "SVPNPA"), PinArea('500053', "Falaknuma"), PinArea('500058', "Kanchanbagh"), PinArea('500059', "Saidabad"), PinArea('500064', "Bahadurpura"), PinArea('500065', "Shalibanda"), PinArea('500066', "High Court"), PinArea('500077', "Kattedan"), PinArea('500108', "RGI Airport"), PinArea('501218', "Shamshabad"), PinArea('501359', "Mankhal"), PinArea('509325', "Palmakole")]),
  ZoneStore('Z8', "LB Nagar", "LB Nagar", 'B', 3, '07:50', '18:45', const [PinArea('500035', "Saroornagar"), PinArea('500060', "Gaddiannaram"), PinArea('500068', "Bandlaguda"), PinArea('500069', "RCI"), PinArea('500070', "Vanasthalipuram"), PinArea('500074', "LB Nagar"), PinArea('500079', "Vaishalinagar"), PinArea('500097', "Meerpet"), PinArea('500102', "Ramakrishnapuram"), PinArea('500112', "Badangpet"), PinArea('501505', "Hayathnagar"), PinArea('501506', "Ibrahimpatnam"), PinArea('501510', "Ragannaguda"), PinArea('501512', "Ramoji Film City"), PinArea('501513', "Pedda Amberpet")]),
];

const List<String> kMilestones = [
  'BOOKED',
  'HUB_SORTED',
  'AT_STORE',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

ZoneStore? lookupZoneByPin(String pin) {
  final clean = pin.trim();
  if (clean.length != 6) return null;
  for (final zone in kZones) {
    for (final p in zone.pins) {
      if (p.pin == clean) return zone;
    }
  }
  return null;
}

int calculateQuoteInr({
  required double weightKg,
  double lengthCm = 0,
  double widthCm = 0,
  double heightCm = 0,
  bool express = false,
  bool cod = false,
  bool crossLoop = false,
  bool evGreen = true,
}) {
  final vol = (lengthCm > 0 && widthCm > 0 && heightCm > 0)
      ? (lengthCm * widthCm * heightCm) / 5000.0
      : 0.0;
  final billable = math.max(math.max(0.5, weightKg), vol);
  final base = billable <= 1.0 ? 70 : billable <= 2.0 ? 85 : billable <= 3.0 ? 105 : 130;
  return (base + (crossLoop ? 10 : 0) + (express ? 40 : 0) + (cod ? 20 : 0) - (evGreen ? 5 : 0))
      .clamp(50, 500);
}

List<ParcelItem> createDemoParcels() => [
      ParcelItem(awb: 'HYD-DM1X10', recipient: 'Priya Reddy', area: 'Banjara Hills', pin: '500034', zoneId: 'Z4', loop: 'A', status: 'OUT_FOR_DELIVERY', codAmount: 1450, otp: '4821'),
      ParcelItem(awb: 'HYD-DM2X11', recipient: 'Srinivas Rao', area: 'Miyapur', pin: '500049', zoneId: 'Z1', loop: 'A', status: 'BOOKED', codAmount: 0, otp: '7390'),
      ParcelItem(awb: 'HYD-DM3X12', recipient: 'Ananya Nair', area: 'LB Nagar', pin: '500074', zoneId: 'Z8', loop: 'B', status: 'AT_STORE', codAmount: 980, otp: '6154'),
      ParcelItem(awb: 'HYD-DM4X13', recipient: 'Vikram Verma', area: 'Sainikpuri', pin: '500094', zoneId: 'Z3', loop: 'B', status: 'FAILED_ATTEMPT', codAmount: 620, otp: '2947'),
      ParcelItem(awb: 'HYD-DM5X14', recipient: 'Meera Joshi', area: 'Charminar', pin: '500002', zoneId: 'Z7', loop: 'B', status: 'DELIVERED', codAmount: 1850, otp: '5512'),
    ];

// Glossy built-in squircle app icon (zero external image files required)
class _GlossyAppIcon extends StatelessWidget {
  const _GlossyAppIcon({required this.app, this.size = 44});
  final AppSpec app;
  final double size;

  @override
  Widget build(BuildContext context) {
    final radius = size * 0.28;
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [app.primary, app.secondary],
        ),
        borderRadius: BorderRadius.circular(radius),
        boxShadow: [
          BoxShadow(
            color: app.primary.withOpacity(0.35),
            blurRadius: size * 0.28,
            offset: Offset(0, size * 0.12),
          ),
        ],
      ),
      child: Icon(app.icon, color: Colors.white, size: size * 0.52),
    );
  }
}

// -----------------------------------------------------------------------------
// Root Unified App (Launcher -> Permissions -> Planner Pro Welcome -> Login -> App)
// -----------------------------------------------------------------------------
class HyderabadiCouriersUnifiedApp extends StatefulWidget {
  const HyderabadiCouriersUnifiedApp({super.key});
  @override
  State<HyderabadiCouriersUnifiedApp> createState() => _HyderabadiCouriersUnifiedAppState();
}

class _HyderabadiCouriersUnifiedAppState extends State<HyderabadiCouriersUnifiedApp> {
  AppSpec? _activeApp;
  bool _isDark = false;
  final Map<AppRoleId, bool> _darkPrefs = {for (final a in kApps) a.id: a.defaultDark};
  final Map<AppRoleId, bool> _permsDone = {};
  final Map<AppRoleId, bool> _welcomeSeen = {};
  final Map<AppRoleId, bool> _signedIn = {};
  final Map<AppRoleId, Map<String, bool>> _permDecisions = {};
  SharedPreferences? _sp;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final sp = await SharedPreferences.getInstance();
    setState(() {
      _sp = sp;
      for (final a in kApps) {
        final key = a.id.name;
        _darkPrefs[a.id] = sp.getBool('dark_$key') ?? a.defaultDark;
        _permsDone[a.id] = sp.getBool('perms_$key') ?? false;
        _welcomeSeen[a.id] = sp.getBool('welcome_$key') ?? false;
      }
    });
  }

  void _openApp(AppSpec app) {
    setState(() {
      _activeApp = app;
      _isDark = _darkPrefs[app.id] ?? app.defaultDark;
    });
  }

  Future<void> _toggleTheme() async {
    final app = _activeApp;
    final next = !_isDark;
    setState(() {
      _isDark = next;
      if (app != null) _darkPrefs[app.id] = next;
    });
    if (app != null) {
      await _sp?.setBool('dark_${app.id.name}', next);
    }
  }

  Future<void> _runPermissions(BuildContext ctx, AppSpec app) async {
    final res = <String, bool>{};
    for (int i = 0; i < app.permissions.length; i++) {
      final step = app.permissions[i];
      final ok = await showDialog<bool>(
        context: ctx,
        barrierDismissible: false,
        builder: (dCtx) => AlertDialog(
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(28)),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(app.name, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
                  Text('${i + 1} / ${app.permissions.length}', style: const TextStyle(fontSize: 11)),
                ],
              ),
              const SizedBox(height: 16),
              _GlossyAppIcon(app: app, size: 58),
              const SizedBox(height: 14),
              Text(step.title, textAlign: TextAlign.center, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
              const SizedBox(height: 6),
              Text(step.reason, textAlign: TextAlign.center, style: const TextStyle(fontSize: 12)),
              const SizedBox(height: 18),
              SizedBox(
                width: double.infinity,
                height: 44,
                child: FilledButton(
                  style: FilledButton.styleFrom(backgroundColor: app.primary),
                  onPressed: () => Navigator.pop(dCtx, true),
                  child: const Text('Allow'),
                ),
              ),
              TextButton(onPressed: () => Navigator.pop(dCtx, false), child: const Text("Don't allow")),
            ],
          ),
        ),
      );
      res[step.id] = ok ?? false;
    }
    setState(() {
      _permDecisions[app.id] = res;
      _permsDone[app.id] = true;
    });
    await _sp?.setBool('perms_${app.id.name}', true);
  }

  ThemeData _buildTheme(Brightness b, AppSpec? app) {
    final seed = app?.primary ?? const Color(0xFFEA580C);
    return ThemeData(
      useMaterial3: true,
      brightness: b,
      colorScheme: ColorScheme.fromSeed(seedColor: seed, primary: seed, brightness: b),
      scaffoldBackgroundColor: b == Brightness.dark ? const Color(0xFF070D19) : const Color(0xFFF3F6FA),
      appBarTheme: const AppBarTheme(
        elevation: 0,
        backgroundColor: Color(0xFF0B1220),
        foregroundColor: Colors.white,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final app = _activeApp;
    return MaterialApp(
      title: app?.name ?? 'Hyderabadi Couriers',
      debugShowCheckedModeBanner: false,
      themeMode: (app != null && _isDark) ? ThemeMode.dark : ThemeMode.light,
      theme: _buildTheme(Brightness.light, app),
      darkTheme: _buildTheme(Brightness.dark, app),
      home: app == null
          ? _PortalLauncherScreen(onSelectApp: _openApp)
          : Builder(
              builder: (ctx) {
                if (!(_permsDone[app.id] ?? false)) {
                  WidgetsBinding.instance.addPostFrameCallback((_) => _runPermissions(ctx, app));
                  return const Scaffold(body: SizedBox.shrink());
                }
                if (!(_welcomeSeen[app.id] ?? false)) {
                  return _PlannerWelcomeScreen(
                    app: app,
                    isDark: _isDark,
                    onToggleTheme: _toggleTheme,
                    onDone: () async {
                      setState(() => _welcomeSeen[app.id] = true);
                      await _sp?.setBool('welcome_${app.id.name}', true);
                    },
                  );
                }
                if (!(_signedIn[app.id] ?? false)) {
                  final granted = (_permDecisions[app.id] ?? {}).values.where((v) => v).length;
                  return _LoginGateScreen(
                    app: app,
                    grantedCount: granted,
                    onBackPortal: () => setState(() => _activeApp = null),
                    onEnterDemo: () => setState(() => _signedIn[app.id] = true),
                    onManagePermissions: () => setState(() => _permsDone[app.id] = false),
                  );
                }
                return _UnifiedAppShell(
                  app: app,
                  isDark: _isDark,
                  permissions: _permDecisions[app.id] ?? const {},
                  onBackPortal: () => setState(() => _activeApp = null),
                  onSwitchApp: _openApp,
                  onToggleTheme: _toggleTheme,
                  onReplayPermissions: () => setState(() => _permsDone[app.id] = false),
                  onReplayWelcome: () => setState(() => _welcomeSeen[app.id] = false),
                  onSignOut: () => setState(() => _signedIn[app.id] = false),
                );
              },
            ),
    );
  }
}

// -----------------------------------------------------------------------------
// Unified Portal Launcher (Choose any of the 4 Apps)
// -----------------------------------------------------------------------------
class _PortalLauncherScreen extends StatelessWidget {
  const _PortalLauncherScreen({required this.onSelectApp});
  final ValueChanged<AppSpec> onSelectApp;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Hyderabadi Couriers', style: TextStyle(fontWeight: FontWeight.w800)),
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const Text('Choose an Application', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
          const SizedBox(height: 6),
          const Text(
            'All 4 apps live inside this single Dart file. Tracking is included as a tab inside every app.',
            style: TextStyle(fontSize: 13, color: Color(0xFF64748B)),
          ),
          const SizedBox(height: 18),
          for (final app in kApps)
            Card(
              margin: const EdgeInsets.only(bottom: 12),
              child: ListTile(
                contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                leading: _GlossyAppIcon(app: app, size: 48),
                title: Text(app.name, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                subtitle: Text('${app.platform} · ${app.defaultDark ? 'Night Mode' : 'Day Mode'}'),
                trailing: const Icon(Icons.chevron_right_rounded),
                onTap: () => onSelectApp(app),
              ),
            ),
        ],
      ),
    );
  }
}

// -----------------------------------------------------------------------------
// Calm Planner Pro-Style 3-Slide Welcome Carousel
// -----------------------------------------------------------------------------
class _PlannerWelcomeScreen extends StatefulWidget {
  const _PlannerWelcomeScreen({
    required this.app,
    required this.isDark,
    required this.onToggleTheme,
    required this.onDone,
  });
  final AppSpec app;
  final bool isDark;
  final VoidCallback onToggleTheme;
  final VoidCallback onDone;
  @override
  State<_PlannerWelcomeScreen> createState() => _PlannerWelcomeScreenState();
}

class _PlannerWelcomeScreenState extends State<_PlannerWelcomeScreen> {
  final _ctrl = PageController();
  int _index = 0;

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final slide = widget.app.slides[_index];
    final isLast = _index == widget.app.slides.length - 1;
    final bg = widget.isDark ? const Color(0xFF0B0F1A) : Colors.white;
    final muted = widget.isDark ? const Color(0xFF94A3B8) : const Color(0xFF64748B);

    return Scaffold(
      backgroundColor: bg,
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
              child: Row(
                children: [
                  if (_index > 0)
                    IconButton(
                      onPressed: () => _ctrl.previousPage(duration: const Duration(milliseconds: 260), curve: Curves.easeOutCubic),
                      icon: const Icon(Icons.chevron_left_rounded),
                    )
                  else
                    Text(widget.app.name, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: muted)),
                  const Spacer(),
                  IconButton(
                    onPressed: widget.onToggleTheme,
                    icon: Icon(widget.isDark ? Icons.wb_sunny_outlined : Icons.nightlight_outlined),
                  ),
                  if (!isLast) TextButton(onPressed: widget.onDone, child: Text('Skip', style: TextStyle(color: muted))),
                ],
              ),
            ),
            Expanded(
              child: PageView.builder(
                controller: _ctrl,
                itemCount: widget.app.slides.length,
                onPageChanged: (i) => setState(() => _index = i),
                itemBuilder: (ctx, i) {
                  final s = widget.app.slides[i];
                  return Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 32),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Container(
                          width: 176,
                          height: 176,
                          decoration: BoxDecoration(
                            color: s.accent.withOpacity(widget.isDark ? 0.18 : 0.10),
                            borderRadius: BorderRadius.circular(48),
                          ),
                          alignment: Alignment.center,
                          child: i == 0
                              ? _GlossyAppIcon(app: widget.app, size: 104)
                              : Container(
                                  width: 96,
                                  height: 96,
                                  decoration: BoxDecoration(color: s.accent, borderRadius: BorderRadius.circular(30)),
                                  child: Icon(s.icon, size: 48, color: Colors.white),
                                ),
                        ),
                        const SizedBox(height: 36),
                        Text(s.title, textAlign: TextAlign.center, style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 12),
                        Text(s.subtitle, textAlign: TextAlign.center, style: TextStyle(fontSize: 15, color: muted, height: 1.5)),
                      ],
                    ),
                  );
                },
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(28, 12, 28, 32),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(widget.app.slides.length, (idx) {
                      final active = idx == _index;
                      return AnimatedContainer(
                        duration: const Duration(milliseconds: 240),
                        margin: const EdgeInsets.symmetric(horizontal: 4),
                        width: active ? 28 : 8,
                        height: 8,
                        decoration: BoxDecoration(
                          color: active ? slide.accent : muted.withOpacity(0.35),
                          borderRadius: BorderRadius.circular(99),
                        ),
                      );
                    }),
                  ),
                  const SizedBox(height: 24),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 360),
                    child: SizedBox(
                      width: double.infinity,
                      height: 52,
                      child: FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: slide.accent,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                        ),
                        onPressed: () {
                          if (isLast) {
                            widget.onDone();
                          } else {
                            _ctrl.nextPage(duration: const Duration(milliseconds: 280), curve: Curves.easeOutCubic);
                          }
                        },
                        child: Text(isLast ? widget.app.ctaLabel : 'Continue', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// -----------------------------------------------------------------------------
// Login + 1-Tap Sandbox Test Example
// -----------------------------------------------------------------------------
class _LoginGateScreen extends StatelessWidget {
  const _LoginGateScreen({
    required this.app,
    required this.grantedCount,
    required this.onBackPortal,
    required this.onEnterDemo,
    required this.onManagePermissions,
  });
  final AppSpec app;
  final int grantedCount;
  final VoidCallback onBackPortal;
  final VoidCallback onEnterDemo;
  final VoidCallback onManagePermissions;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Row(
                        children: [
                          _GlossyAppIcon(app: app, size: 48),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(app.name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                                Text(app.subtitle, style: Theme.of(context).textTheme.bodySmall),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Text('Permissions ($grantedCount/${app.permissions.length})', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600)),
                          TextButton(onPressed: onManagePermissions, child: const Text('Manage')),
                        ],
                      ),
                      const Divider(),
                      Container(
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(color: app.primary.withOpacity(0.10), borderRadius: BorderRadius.circular(14)),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('Testing Example Account', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                            const SizedBox(height: 4),
                            Text(app.email, style: const TextStyle(fontFamily: 'monospace', fontSize: 12)),
                            Text('Role: ${app.role} · Zone: ${app.zone} · Code: ${app.passcode}', style: const TextStyle(fontSize: 11)),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),
                      SizedBox(
                        height: 48,
                        child: FilledButton.icon(
                          style: FilledButton.styleFrom(backgroundColor: app.primary),
                          onPressed: onEnterDemo,
                          icon: const Icon(Icons.science_outlined),
                          label: const Text('Launch Test Example'),
                        ),
                      ),
                      TextButton(onPressed: onBackPortal, child: const Text('Back to App Selector')),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// -----------------------------------------------------------------------------
// Active App Shell (Embedded Track Tab + Settings + Auto-Hide Mobile Tabs / Rail)
// -----------------------------------------------------------------------------
class _UnifiedAppShell extends StatefulWidget {
  const _UnifiedAppShell({
    required this.app,
    required this.isDark,
    required this.permissions,
    required this.onBackPortal,
    required this.onSwitchApp,
    required this.onToggleTheme,
    required this.onReplayPermissions,
    required this.onReplayWelcome,
    required this.onSignOut,
  });
  final AppSpec app;
  final bool isDark;
  final Map<String, bool> permissions;
  final VoidCallback onBackPortal;
  final ValueChanged<AppSpec> onSwitchApp;
  final VoidCallback onToggleTheme;
  final VoidCallback onReplayPermissions;
  final VoidCallback onReplayWelcome;
  final VoidCallback onSignOut;

  @override
  State<_UnifiedAppShell> createState() => _UnifiedAppShellState();
}

class _UnifiedAppShellState extends State<_UnifiedAppShell> {
  int _tab = 0;
  bool _barVisible = true;
  final List<ParcelItem> _parcels = createDemoParcels();
  final _pinCtrl = TextEditingController(text: '500034');
  final _trackCtrl = TextEditingController(text: 'HYD-DM1X10');
  String _trackQuery = 'HYD-DM1X10';
  double _weightKg = 1.0;

  @override
  void didUpdateWidget(covariant _UnifiedAppShell oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.app.id != widget.app.id) {
      _tab = 0;
      _barVisible = true;
    }
  }

  @override
  void dispose() {
    _pinCtrl.dispose();
    _trackCtrl.dispose();
    super.dispose();
  }

  void _openTrack(String awb) {
    final idx = widget.app.tabs.indexWhere((t) => t.id == 'track');
    setState(() {
      _trackCtrl.text = awb;
      _trackQuery = awb;
      if (idx >= 0) _tab = idx;
      _barVisible = true;
    });
  }

  Widget _buildTrackView() {
    final q = _trackQuery.trim().toUpperCase();
    final pinZone = lookupZoneByPin(q);
    ParcelItem? matched;
    if (pinZone == null) {
      for (final p in _parcels) {
        if (p.awb.toUpperCase() == q) {
          matched = p;
          break;
        }
      }
    }
    final stepIdx = matched == null ? -1 : kMilestones.indexOf(matched.status).clamp(0, kMilestones.length - 1);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('Track Shipment or Check PIN', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                const SizedBox(height: 10),
                TextField(
                  controller: _trackCtrl,
                  onSubmitted: (v) => setState(() => _trackQuery = v),
                  decoration: const InputDecoration(
                    prefixIcon: Icon(Icons.search),
                    labelText: 'AWB (e.g. HYD-DM1X10) or 6-digit PIN',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 10),
                FilledButton(
                  style: FilledButton.styleFrom(backgroundColor: widget.app.primary),
                  onPressed: () => setState(() => _trackQuery = _trackCtrl.text),
                  child: const Text('Track'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        if (pinZone != null)
          Card(
            child: ListTile(
              leading: CircleAvatar(child: Text(pinZone.id)),
              title: Text('${pinZone.id} · ${pinZone.name}', style: const TextStyle(fontWeight: FontWeight.w700)),
              subtitle: Text('Loop ${pinZone.loop} · Drop ${pinZone.arrivalTime} · Collect ${pinZone.collectTime}'),
            ),
          ),
        if (matched != null)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('AWB ${matched.awb} · ${matched.recipient}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                  Text('${matched.area} (${matched.pin}) · Loop ${matched.loop} · ${matched.zoneId}'),
                  const SizedBox(height: 10),
                  for (int i = 0; i < kMilestones.length; i++)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 3),
                      child: Row(
                        children: [
                          Icon(i <= stepIdx ? Icons.check_circle : Icons.radio_button_unchecked,
                              size: 18, color: i <= stepIdx ? Colors.green : Colors.grey),
                          const SizedBox(width: 8),
                          Text(kMilestones[i], style: TextStyle(fontWeight: i <= stepIdx ? FontWeight.w700 : FontWeight.normal)),
                        ],
                      ),
                    ),
                ],
              ),
            ),
          ),
        const SizedBox(height: 10),
        const Text('All 8 Hyderabad Zones (126 PIN Codes)', style: TextStyle(fontWeight: FontWeight.w700)),
        const SizedBox(height: 6),
        for (final z in kZones)
          Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              dense: true,
              leading: CircleAvatar(child: Text(z.id, style: const TextStyle(fontSize: 11))),
              title: Text(z.shortName, style: const TextStyle(fontWeight: FontWeight.w700)),
              subtitle: Text('Loop ${z.loop} · ${z.arrivalTime} / ${z.collectTime} · ${z.pins.length} PINs'),
            ),
          ),
      ],
    );
  }

  Widget _buildSettingsView() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: SwitchListTile(
            title: Text(widget.isDark ? 'Night Mode active' : 'Day Mode active'),
            subtitle: Text('Recommended: ${widget.app.defaultDark ? 'Night' : 'Day'} mode'),
            secondary: Icon(widget.isDark ? Icons.nightlight_round : Icons.wb_sunny_rounded),
            value: widget.isDark,
            onChanged: (_) => widget.onToggleTheme(),
          ),
        ),
        const SizedBox(height: 10),
        Card(
          child: Column(
            children: [
              ListTile(
                title: const Text('Device Permissions', style: TextStyle(fontWeight: FontWeight.w700)),
                trailing: TextButton(onPressed: widget.onReplayPermissions, child: const Text('Manage')),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                child: Wrap(
                  spacing: 8,
                  children: widget.app.permissions
                      .map((p) => Chip(label: Text('${p.id}: ${(widget.permissions[p.id] ?? false) ? 'Allowed' : 'Skipped'}')))
                      .toList(),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 10),
        Card(
          child: Column(
            children: [
              ListTile(
                leading: const Icon(Icons.auto_awesome_outlined),
                title: const Text('Replay Welcome Screen'),
                onTap: widget.onReplayWelcome,
              ),
              ListTile(
                leading: const Icon(Icons.apps_rounded),
                title: const Text('Switch Application'),
                onTap: widget.onBackPortal,
              ),
              ListTile(
                leading: const Icon(Icons.logout_rounded, color: Colors.red),
                title: const Text('Exit Test Mode / Sign Out', style: TextStyle(color: Colors.red, fontWeight: FontWeight.w600)),
                onTap: widget.onSignOut,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildBody() {
    final tabId = widget.app.tabs[_tab].id;
    if (tabId == 'track') return _buildTrackView();
    if (tabId == 'settings') return _buildSettingsView();

    final zone = lookupZoneByPin(_pinCtrl.text);
    final quote = calculateQuoteInr(weightKg: _weightKg, crossLoop: zone?.loop == 'B');

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('${widget.app.name} · ${widget.app.tabs[_tab].label}', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                const SizedBox(height: 4),
                Text('8 Zones · 126 PIN Codes · EV Quote: ₹$quote (${_weightKg.toStringAsFixed(1)} kg)'),
                const SizedBox(height: 12),
                TextField(
                  controller: _pinCtrl,
                  maxLength: 6,
                  keyboardType: TextInputType.number,
                  onChanged: (_) => setState(() {}),
                  decoration: InputDecoration(
                    labelText: 'Quick PIN Check',
                    helperText: zone != null ? '${zone.id} · ${zone.shortName} (Loop ${zone.loop})' : 'Enter valid 6-digit PIN',
                    border: const OutlineInputBorder(),
                  ),
                ),
                Slider(min: 0.5, max: 5.0, divisions: 9, value: _weightKg, onChanged: (v) => setState(() => _weightKg = v)),
              ],
            ),
          ),
        ),
        const SizedBox(height: 10),
        for (final p in _parcels)
          Card(
            margin: const EdgeInsets.only(bottom: 8),
            child: ListTile(
              leading: CircleAvatar(child: Text(p.zoneId)),
              title: Text('${p.awb} · ${p.recipient}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
              subtitle: Text('${p.area} (${p.pin}) · ${p.status}'),
              trailing: TextButton(onPressed: () => _openTrack(p.awb), child: const Text('Track')),
            ),
          ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final app = widget.app;
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          tooltip: 'All Apps',
          onPressed: widget.onBackPortal,
          icon: const Icon(Icons.arrow_back_rounded),
        ),
        title: Row(
          children: [
            _GlossyAppIcon(app: app, size: 28),
            const SizedBox(width: 10),
            Flexible(child: Text(app.name, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700))),
          ],
        ),
        actions: [
          PopupMenuButton<AppSpec>(
            tooltip: 'Switch app',
            icon: const Icon(Icons.apps_rounded),
            onSelected: widget.onSwitchApp,
            itemBuilder: (ctx) => [
              for (final a in kApps)
                PopupMenuItem(
                  value: a,
                  child: Row(
                    children: [
                      _GlossyAppIcon(app: a, size: 22),
                      const SizedBox(width: 8),
                      Text(a.name),
                    ],
                  ),
                ),
            ],
          ),
          IconButton(
            tooltip: widget.isDark ? 'Day Mode' : 'Night Mode',
            onPressed: widget.onToggleTheme,
            icon: Icon(widget.isDark ? Icons.wb_sunny_outlined : Icons.nightlight_outlined),
          ),
        ],
      ),
      body: app.isDesktopRail
          ? Row(
              children: [
                NavigationRail(
                  extended: MediaQuery.of(context).size.width >= 960,
                  selectedIndex: _tab,
                  onDestinationSelected: (i) => setState(() => _tab = i),
                  destinations: [
                    for (final t in app.tabs)
                      NavigationRailDestination(icon: Icon(t.icon), label: Text(t.label)),
                  ],
                ),
                const VerticalDivider(width: 1),
                Expanded(child: _buildBody()),
              ],
            )
          : NotificationListener<ScrollNotification>(
              onNotification: (n) {
                if (n is ScrollUpdateNotification && n.metrics.axis == Axis.vertical) {
                  final d = n.scrollDelta ?? 0;
                  if (n.metrics.pixels <= 16) {
                    if (!_barVisible) setState(() => _barVisible = true);
                  } else if (d > 6 && _barVisible) {
                    setState(() => _barVisible = false);
                  } else if (d < -6 && !_barVisible) {
                    setState(() => _barVisible = true);
                  }
                }
                return false;
              },
              child: _buildBody(),
            ),
      bottomNavigationBar: app.isDesktopRail
          ? null
          : AnimatedSlide(
              duration: const Duration(milliseconds: 220),
              curve: Curves.easeOutCubic,
              offset: _barVisible ? Offset.zero : const Offset(0, 1.2),
              child: AnimatedOpacity(
                duration: const Duration(milliseconds: 180),
                opacity: _barVisible ? 1 : 0,
                child: NavigationBar(
                  labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
                  selectedIndex: _tab,
                  onDestinationSelected: (i) => setState(() {
                    _tab = i;
                    _barVisible = true;
                  }),
                  destinations: [
                    for (final t in app.tabs)
                      NavigationDestination(icon: Icon(t.icon), label: t.label),
                  ],
                ),
              ),
            ),
    );
  }
}
