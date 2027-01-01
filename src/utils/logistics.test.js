import test from "node:test";
import assert from "node:assert/strict";
import {
  buildParcelCsv,
  calculateCarbonSavingsKg,
  calculateCodSummary,
  calculateFreightQuote,
  calculateRiderEarnings,
  calculateVolumetricWeight,
  getLifoLoadOrder,
  lookupZoneByPin,
  nextStatusAfterFailure,
  parseBulkOrderCsv,
  reconcileBankUtrs,
  requiresFounderApproval,
  validateParcelBooking,
} from "./logistics.js";

test("lookupZoneByPin resolves Hyderabad zones accurately and rejects invalid PINs", () => {
  assert.equal(lookupZoneByPin("500034")?.id, "Z4");
  assert.equal(lookupZoneByPin("500034")?.loop, "A");
  assert.equal(lookupZoneByPin("500039")?.id, "Z6");
  assert.equal(lookupZoneByPin("500039")?.loop, "B");
  assert.equal(lookupZoneByPin("500074")?.id, "Z8");
  assert.equal(lookupZoneByPin("110001"), null);
  assert.equal(lookupZoneByPin("5000"), null);
});

test("getLifoLoadOrder loads last store first and first store last", () => {
  assert.deepEqual(
    getLifoLoadOrder("A").map((z) => z.id),
    ["Z2", "Z1", "Z4", "Z5"]
  );
  assert.deepEqual(
    getLifoLoadOrder("B").map((z) => z.id),
    ["Z7", "Z8", "Z6", "Z3"]
  );
});

test("volumetric weight, freight quote, GST split, and EV green discount", () => {
  assert.equal(calculateVolumetricWeight(30, 20, 20), 2.4);
  const q = calculateFreightQuote({
    weightKg: 1,
    lengthCm: 30,
    widthCm: 20,
    heightCm: 20,
    serviceTier: "EXPRESS",
    paymentMode: "COD",
    pickupZone: lookupZoneByPin("500003"),
    deliveryZone: lookupZoneByPin("500039"),
    evGreen: true,
  });
  assert.equal(q.chargeableWeight, 2.4);
  assert.equal(q.baseFreight, 105);
  assert.equal(q.crossLoopFee, 10);
  assert.equal(q.expressFee, 40);
  assert.equal(q.codFee, 20);
  assert.equal(q.greenDiscount, 5);
  assert.equal(q.total, 170);
  assert.equal(q.taxableValue + q.cgst + q.sgst, q.total);
  assert.ok(calculateCarbonSavingsKg(2.4, true) > calculateCarbonSavingsKg(2.4, false));
});

test("bulk CSV order parser validates rows cleanly", () => {
  const csv = [
    "Recipient,Phone,Address,PIN,Weight,Mode,COD",
    "Ananya,9848011111,Road 12 Banjara Hills,500034,1.2,COD,850",
    "Invalid,123,Hi,110001,7,COD,0",
  ].join("\n");
  const rows = parseBulkOrderCsv(csv);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].valid, true);
  assert.equal(rows[0].deliveryZone?.id, "Z4");
  assert.equal(rows[1].valid, false);
  assert.ok(rows[1].error.includes("Unserviceable PIN"));
});

test("bank UTR reconciliation splits matched and unmatched payments", () => {
  const payments = [
    { id: "p1", utrRef: "HC270101AAA111", amount: 120 },
    { id: "p2", utrRef: "HC270101BBB222", amount: 300 },
  ];
  const res = reconcileBankUtrs(payments, "NEFT HC270101AAA111 CREDITED");
  assert.equal(res.matched.length, 1);
  assert.equal(res.matchedAmount, 120);
  assert.equal(res.unmatched.length, 1);
  assert.equal(res.unmatchedAmount, 300);
});

test("validateParcelBooking enforces 5 kg max, serviceable PINs, COD bounds, and banned items", () => {
  const valid = validateParcelBooking({
    sellerName: "Koti Textiles",
    pickupPin: "500003",
    recipientName: "Aarav Rao",
    recipientPhone: "9848012345",
    deliveryAddress: "Road No 12, Banjara Hills",
    deliveryPin: "500034",
    weightKg: 2.5,
    paymentMode: "COD",
    codAmount: 1200,
    bannedItemsConfirmed: true,
  });
  assert.equal(valid.valid, true);
  const overweight = validateParcelBooking({
    sellerName: "Koti Textiles",
    pickupPin: "500003",
    recipientName: "Aarav",
    recipientPhone: "9848012345",
    deliveryAddress: "Road No 12, Banjara Hills",
    deliveryPin: "500034",
    weightKg: 6,
    paymentMode: "PREPAID",
    codAmount: 0,
    bannedItemsConfirmed: true,
  });
  assert.equal(overweight.valid, false);
});

test("failed deliveries allow 2 retries then return on 3rd attempt", () => {
  assert.deepEqual(nextStatusAfterFailure(0), { attempts: 1, status: "FAILED_ATTEMPT" });
  assert.deepEqual(nextStatusAfterFailure(1), { attempts: 2, status: "FAILED_ATTEMPT" });
  assert.deepEqual(nextStatusAfterFailure(2), { attempts: 3, status: "RETURNED" });
});

test("rider pay, founder approval gate (> ₹5,000), COD summary, and CSV export", () => {
  assert.equal(calculateRiderEarnings(25), 750);
  assert.equal(requiresFounderApproval(5000), false);
  assert.equal(requiresFounderApproval(5001), true);
  const sample = [
    {
      id: "p1",
      trackingCode: "HYD-AAA111",
      sellerId: "s1",
      sellerName: "Koti Textiles",
      pickupPin: "500003",
      pickupZone: "Z5",
      recipientName: "Raju",
      recipientPhone: "9848000001",
      deliveryAddress: "Road 3, Jubilee Hills",
      deliveryPin: "500033",
      deliveryZone: "Z4",
      loop: "A",
      weightKg: 1.2,
      feeRupees: 70,
      paymentMode: "COD",
      codAmount: 1000,
      codCollectedMode: "UPI",
      otp: "1234",
      status: "DELIVERED",
      attempts: 1,
      bannedItemsConfirmed: true,
    },
  ];
  const summary = calculateCodSummary(sample);
  assert.equal(summary.upiCollected, 1000);
  assert.equal(summary.firstAttemptRatePct, 100);
  const csv = buildParcelCsv(sample);
  assert.ok(csv.includes("HYD-AAA111"));
});
