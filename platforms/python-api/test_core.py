"""Unit tests for Hyderabadi Couriers Python core logic."""

import hashlib
import hmac
import unittest

from core import (
    ZONES,
    calculate_carbon_savings_kg,
    calculate_quote,
    calculate_rider_earnings,
    calculate_volumetric_weight,
    generate_otp,
    generate_tracking_code,
    get_lifo_order,
    lookup_zone_by_pin,
    next_status_after_failure,
    requires_founder_approval,
    verify_razorpay_signature,
)


class CoreLogisticsTests(unittest.TestCase):
    def test_zones_and_pins_loaded(self):
        self.assertEqual(len(ZONES), 8)
        self.assertEqual(sum(len(z["pins"]) for z in ZONES), 126)
        self.assertEqual(lookup_zone_by_pin("500034")["id"], "Z4")
        self.assertEqual(lookup_zone_by_pin("500039")["id"], "Z6")
        self.assertIsNone(lookup_zone_by_pin("110001"))

    def test_lifo_load_order(self):
        self.assertEqual([z["id"] for z in get_lifo_order("A")], ["Z2", "Z1", "Z4", "Z5"])
        self.assertEqual([z["id"] for z in get_lifo_order("B")], ["Z7", "Z8", "Z6", "Z3"])

    def test_volumetric_ev_and_quote_pricing(self):
        self.assertEqual(calculate_volumetric_weight(30, 20, 20), 2.4)
        self.assertGreater(calculate_carbon_savings_kg(2.4, True), calculate_carbon_savings_kg(2.4, False))

        std = calculate_quote("500003", "500034", 1.0, "NEXT_DAY", "PREPAID", ev_green=True)
        self.assertEqual(std["total_inr"], 65)

        full = calculate_quote(
            "500003",
            "500039",
            1.0,
            "EXPRESS",
            "COD",
            length_cm=30,
            width_cm=20,
            height_cm=20,
            ev_green=True,
        )
        self.assertEqual(full["chargeable_weight_kg"], 2.4)
        self.assertEqual(full["total_inr"], 170)

        with self.assertRaises(ValueError):
            calculate_quote("500003", "500034", 6.0)

    def test_failure_retries_and_earnings(self):
        self.assertEqual(next_status_after_failure(0), {"attempts": 1, "status": "FAILED_ATTEMPT"})
        self.assertEqual(next_status_after_failure(2), {"attempts": 3, "status": "RETURNED"})
        self.assertEqual(calculate_rider_earnings(25), 750)
        self.assertFalse(requires_founder_approval(5000))
        self.assertTrue(requires_founder_approval(5001))

    def test_identifiers_and_hmac_verification(self):
        code = generate_tracking_code()
        self.assertTrue(code.startswith("HYD-") and len(code) == 10)
        otp = generate_otp()
        self.assertTrue(otp.isdigit() and len(otp) == 4)

        secret = "test_secret"
        sig = hmac.new(secret.encode(), b"order_1|pay_1", hashlib.sha256).hexdigest()
        self.assertTrue(verify_razorpay_signature(secret, "order_1", "pay_1", sig))
        self.assertFalse(verify_razorpay_signature(secret, "order_1", "pay_1", "bad_sig"))


if __name__ == "__main__":
    unittest.main()
