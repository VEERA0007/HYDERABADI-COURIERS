import 'package:flutter_test/flutter_test.dart';
import 'package:hyderabadi_couriers_mobile/main.dart';

void main() {
  test('freight quote slabs match Hyderabad pricing rules', () {
    expect(calculateLocalQuote(weightKg: 1.0, express: false, isCod: false), 70);
    expect(calculateLocalQuote(weightKg: 1.0, express: true, isCod: true), 130);
    expect(calculateLocalQuote(weightKg: 1.0, express: true, isCod: true, crossLoop: true), 140);
    expect(calculateLocalQuote(weightKg: 4.0, express: false, isCod: false), 130);
  });
}
