import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

const Color brandOrange = Color(0xFFEA580C);
const Color brandNavy = Color(0xFF0B1220);
const Color brandCobalt = Color(0xFF1D4ED8);
const Color brandEmerald = Color(0xFF047857);
const String apiBaseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: 'http://10.0.2.2:8000');

void main() => runApp(const HyderabadiCouriersApp());

int calculateLocalQuote({
  required double weightKg,
  required bool express,
  required bool isCod,
  bool crossLoop = false,
}) {
  final base = weightKg <= 1 ? 70 : weightKg <= 2 ? 85 : weightKg <= 3 ? 105 : 130;
  final total = base + (crossLoop ? 10 : 0) + (express ? 40 : 0) + (isCod ? 20 : 0);
  return total.clamp(50, 500);
}

class HyderabadiCouriersApp extends StatelessWidget {
  const HyderabadiCouriersApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Hyderabadi Couriers',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: brandOrange, primary: brandOrange),
        scaffoldBackgroundColor: const Color(0xFFF3F4F6),
        useMaterial3: true,
      ),
      home: const CourierShell(),
    );
  }
}

class CourierShell extends StatefulWidget {
  const CourierShell({super.key});

  @override
  State<CourierShell> createState() => _CourierShellState();
}

class _CourierShellState extends State<CourierShell> {
  int _tab = 0;

  static const _screens = [
    SellerScreen(),
    HubScannerScreen(),
    RiderScreen(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: brandNavy,
        foregroundColor: Colors.white,
        title: const Text('Hyderabadi Couriers', style: TextStyle(fontWeight: FontWeight.w700)),
      ),
      body: _screens[_tab],
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        indicatorColor: brandOrange.withOpacity(0.16),
        onDestinationSelected: (i) => setState(() => _tab = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.local_shipping_outlined), label: 'Seller'),
          NavigationDestination(icon: Icon(Icons.qr_code_scanner), label: 'Hub'),
          NavigationDestination(icon: Icon(Icons.delivery_dining), label: 'Rider'),
        ],
      ),
    );
  }
}

class SellerScreen extends StatefulWidget {
  const SellerScreen({super.key});

  @override
  State<SellerScreen> createState() => _SellerScreenState();
}

class _SellerScreenState extends State<SellerScreen> {
  final _pickupCtrl = TextEditingController(text: '500003');
  final _deliveryCtrl = TextEditingController(text: '500034');
  double _weightKg = 1.0;
  bool _express = false;
  bool _isCod = false;
  String _status = 'Ready to calculate freight.';

  @override
  void dispose() {
    _pickupCtrl.dispose();
    _deliveryCtrl.dispose();
    super.dispose();
  }

  Future<void> _fetchQuote() async {
    final fallback = calculateLocalQuote(weightKg: _weightKg, express: _express, isCod: _isCod);
    try {
      final res = await http.post(
        Uri.parse('$apiBaseUrl/api/quote'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'pickup_pin': _pickupCtrl.text.trim(),
          'delivery_pin': _deliveryCtrl.text.trim(),
          'weight_kg': _weightKg,
          'service_tier': _express ? 'EXPRESS' : 'NEXT_DAY',
          'payment_mode': _isCod ? 'COD' : 'PREPAID',
        }),
      );
      if (res.statusCode == 200) {
        final data = jsonDecode(res.body) as Map<String, dynamic>;
        setState(() => _status = '₹${data['total_inr']} · ${data['eta']} (API)');
        return;
      }
    } catch (_) {}
    setState(() => _status = '₹$fallback · Offline estimate');
  }

  @override
  Widget build(BuildContext context) {
    final quote = calculateLocalQuote(weightKg: _weightKg, express: _express, isCod: _isCod);
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('Book & Pay Freight', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                const SizedBox(height: 12),
                TextField(controller: _pickupCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Pickup PIN', border: OutlineInputBorder())),
                const SizedBox(height: 10),
                TextField(controller: _deliveryCtrl, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Delivery PIN', border: OutlineInputBorder())),
                const SizedBox(height: 10),
                Text('Weight: ${_weightKg.toStringAsFixed(1)} kg'),
                Slider(min: 0.5, max: 5.0, divisions: 9, value: _weightKg, activeColor: brandOrange, onChanged: (v) => setState(() => _weightKg = v)),
                SwitchListTile(title: const Text('Same-day express (+₹40)'), value: _express, onChanged: (v) => setState(() => _express = v)),
                SwitchListTile(title: const Text('Cash on Delivery (+₹20)'), value: _isCod, onChanged: (v) => setState(() => _isCod = v)),
                const SizedBox(height: 8),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: brandOrange, foregroundColor: Colors.white),
                  onPressed: _fetchQuote,
                  child: Text('Get Quote & Pay ₹$quote'),
                ),
                const SizedBox(height: 10),
                Text(_status, style: const TextStyle(fontWeight: FontWeight.w600, color: brandEmerald)),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class HubScannerScreen extends StatefulWidget {
  const HubScannerScreen({super.key});

  @override
  State<HubScannerScreen> createState() => _HubScannerScreenState();
}

class _HubScannerScreenState extends State<HubScannerScreen> {
  final _scanCtrl = TextEditingController();
  final List<String> _scanned = [];

  @override
  void dispose() {
    _scanCtrl.dispose();
    super.dispose();
  }

  void _recordScan() {
    final code = _scanCtrl.text.trim().toUpperCase();
    if (code.isEmpty) return;
    setState(() {
      _scanned.insert(0, code);
      _scanCtrl.clear();
    });
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('Bowenpally Hub Scanner', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: brandCobalt)),
                const SizedBox(height: 8),
                const Text('Loop A LIFO: Z2 -> Z1 -> Z4 -> Z5 (52 km)'),
                const Text('Loop B LIFO: Z7 -> Z8 -> Z6 -> Z3 (51 km)'),
                const SizedBox(height: 12),
                TextField(
                  controller: _scanCtrl,
                  onSubmitted: (_) => _recordScan(),
                  decoration: const InputDecoration(labelText: 'Scan AWB or Bag ID', border: OutlineInputBorder()),
                ),
                const SizedBox(height: 10),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: brandCobalt, foregroundColor: Colors.white),
                  onPressed: _recordScan,
                  child: const Text('Log Scan'),
                ),
                for (final code in _scanned.take(5))
                  ListTile(dense: true, leading: const Icon(Icons.check_circle, color: brandEmerald), title: Text(code)),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class RiderScreen extends StatefulWidget {
  const RiderScreen({super.key});

  @override
  State<RiderScreen> createState() => _RiderScreenState();
}

class _RiderScreenState extends State<RiderScreen> {
  final _otpCtrl = TextEditingController();
  int _delivered = 0;
  String _mode = 'UPI';
  String _msg = 'Enter 4-digit OTP to confirm drop.';

  @override
  void dispose() {
    _otpCtrl.dispose();
    super.dispose();
  }

  void _confirmDrop() {
    if (_otpCtrl.text.trim().length != 4) {
      setState(() => _msg = 'Enter a valid 4-digit OTP.');
      return;
    }
    setState(() {
      _delivered += 1;
      _otpCtrl.clear();
      _msg = 'Delivered via $_mode. Wallet: ₹${_delivered * 30}';
    });
  }

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Text('Rider Wallet: ₹${_delivered * 30} ($_delivered drops)', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                const SizedBox(height: 10),
                SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'UPI', label: Text('UPI QR')),
                    ButtonSegment(value: 'CASH', label: Text('Cash')),
                  ],
                  selected: {_mode},
                  onSelectionChanged: (s) => setState(() => _mode = s.first),
                ),
                const SizedBox(height: 10),
                TextField(controller: _otpCtrl, maxLength: 4, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Delivery OTP', border: OutlineInputBorder())),
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: brandEmerald, foregroundColor: Colors.white),
                  onPressed: _confirmDrop,
                  child: const Text('Confirm Delivery'),
                ),
                const SizedBox(height: 8),
                Text(_msg),
                const SizedBox(height: 12),
                const Text('Admin Control Tower is web-only.', style: TextStyle(fontSize: 12, color: Colors.grey)),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
