import { ZONES } from "../data/zones.js";

const FLAT_PARCEL_FEE = 70;
const MAX_PARCEL_WEIGHT_KG = 5;
const RIDER_PAY_PER_PARCEL = 30;
const FOUNDER_APPROVAL_THRESHOLD = 5000;
const MAX_DELIVERY_ATTEMPTS = 3;
const RIDER_CASH_LIMIT_INR = 10000;

const PARCEL_STATUS_LABELS = {
  BOOKED: "Booked",
  COLLECTED: "Collected",
  SORTED: "Sorted in bag",
  IN_TRANSIT: "In transit",
  AT_STORE: "At zone store",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  FAILED_ATTEMPT: "Failed attempt",
  RETURNED: "Returned",
};

const LOGO_URL = "/src/assets/images/hyderabadi_couriers_logo_1798828385127.jpg";
const HERO_HUB_URL = "/src/assets/images/logistics_hero_hub_1798828386325.jpg";

function lookupZoneByPin(pin, zones = ZONES) {
  const clean = String(pin ?? "").trim();
  if (!/^\d{6}$/.test(clean)) return null;
  for (const zone of zones) {
    if (zone.pins.some((p) => p.pin === clean)) {
      return zone;
    }
  }
  return null;
}

function getLifoLoadOrder(loop, zones = ZONES) {
  return zones.filter((z) => z.loop === loop).sort((a, b) => b.stopOrder - a.stopOrder);
}

function makeSafeId(prefix) {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${ts}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, "");
}

function generateTrackingCode(seed = Math.random()) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let part = "";
  let value = Math.floor(seed * 1e9) || Date.now();
  for (let i = 0; i < 6; i++) {
    part += chars[Math.abs(value) % chars.length];
    value = Math.floor(value / chars.length) + i * 7 + 13;
  }
  return `HYD-${part}`;
}

function generateBagCode(zoneId) {
  const num = String(Math.floor(1000 + Math.random() * 9000));
  return `BAG-${zoneId}-${num}`;
}

function generateOtp() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function calculateVolumetricWeight(lengthCm = 0, widthCm = 0, heightCm = 0) {
  const l = Math.max(0, Number(lengthCm) || 0);
  const w = Math.max(0, Number(widthCm) || 0);
  const h = Math.max(0, Number(heightCm) || 0);
  if (l === 0 || w === 0 || h === 0) return 0;
  return Number(((l * w * h) / 5000).toFixed(2));
}

function calculateCarbonSavingsKg(weightKg = 1, isElectric = true) {
  const w = Math.max(0.1, Number(weightKg) || 1);
  // Intra-city EV bike/van route saves ~0.21 kg CO2/km avg vs diesel van baseline over ~5.1 km
  const baseFactor = isElectric ? 0.42 : 0.14;
  return Number((baseFactor * Math.min(2.5, 0.8 + w * 0.25)).toFixed(2));
}

function estimateDeliverySlot(zone, serviceTier = "NEXT_DAY") {
  if (serviceTier === "EXPRESS") {
    return "Today · 16:00–21:00 (Express)";
  }
  if (zone?.arrivalTime) {
    return `Tomorrow · Store ${zone.arrivalTime} · Doorstep by 18:00`;
  }
  return "Next-day · 09:00–18:00";
}

function calculateFreightQuote({
  weightKg = 1,
  lengthCm = 0,
  widthCm = 0,
  heightCm = 0,
  serviceTier = "NEXT_DAY",
  paymentMode = "PREPAID",
  pickupZone = null,
  deliveryZone = null,
  evGreen = true,
}) {
  const deadWeight = Math.max(0.1, Math.min(MAX_PARCEL_WEIGHT_KG, Number(weightKg) || 1));
  const volumetricWeight = calculateVolumetricWeight(lengthCm, widthCm, heightCm);
  const chargeableWeight = Math.min(MAX_PARCEL_WEIGHT_KG, Math.max(deadWeight, volumetricWeight));
  const baseFreight =
    chargeableWeight <= 1 ? 70 : chargeableWeight <= 2 ? 85 : chargeableWeight <= 3 ? 105 : 130;
  const crossLoopFee = pickupZone && deliveryZone && pickupZone.loop !== deliveryZone.loop ? 10 : 0;
  const expressFee = serviceTier === "EXPRESS" ? 40 : 0;
  const codFee = paymentMode === "COD" ? 20 : 0;
  const greenDiscount = evGreen ? 5 : 0;
  const total = Math.min(500, Math.max(50, baseFreight + crossLoopFee + expressFee + codFee - greenDiscount));
  const cgst = Math.round((total * 9) / 118);
  const sgst = cgst;
  const taxableValue = total - cgst - sgst;

  return {
    weightKg: deadWeight,
    volumetricWeight,
    chargeableWeight: Number(chargeableWeight.toFixed(2)),
    serviceTier,
    baseFreight,
    crossLoopFee,
    expressFee,
    codFee,
    greenDiscount,
    total,
    taxableValue,
    cgst,
    sgst,
    carbonSavedKg: calculateCarbonSavingsKg(chargeableWeight, evGreen),
    etaLabel: estimateDeliverySlot(deliveryZone, serviceTier),
  };
}

function validateParcelBooking(draft) {
  if (!draft.sellerName.trim()) {
    return { valid: false, error: "Enter your shop or seller name." };
  }
  const pickupZone = lookupZoneByPin(draft.pickupPin);
  if (!pickupZone) {
    return { valid: false, error: "Pickup PIN is not inside our 8 Hyderabad zones (126 PINs)." };
  }
  if (!draft.recipientName.trim()) {
    return { valid: false, error: "Enter the customer recipient name." };
  }
  const phoneDigits = draft.recipientPhone.replace(/\D/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 13) {
    return { valid: false, error: "Enter a valid 10-digit mobile number." };
  }
  if (draft.deliveryAddress.trim().length < 5) {
    return { valid: false, error: "Enter a complete delivery address (at least 5 characters)." };
  }
  const deliveryZone = lookupZoneByPin(draft.deliveryPin);
  if (!deliveryZone) {
    return { valid: false, error: "Delivery PIN is not serviceable inside our 8 Hyderabad zones." };
  }
  if (!Number.isFinite(draft.weightKg) || draft.weightKg <= 0 || draft.weightKg > MAX_PARCEL_WEIGHT_KG) {
    return { valid: false, error: `Parcel weight must be between 0.1 and ${MAX_PARCEL_WEIGHT_KG} kg.` };
  }
  if (draft.paymentMode === "COD") {
    if (!Number.isFinite(draft.codAmount) || draft.codAmount <= 0 || draft.codAmount > 50000) {
      return { valid: false, error: "COD amount must be between ₹1 and ₹50,000." };
    }
  }
  if (!draft.bannedItemsConfirmed) {
    return {
      valid: false,
      error: "Confirm the parcel contains no cash, liquids, batteries, or cold-storage medicines.",
    };
  }
  return { valid: true, pickupZone, deliveryZone };
}

function parseBulkOrderCsv(csvText) {
  const lines = String(csvText ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];
  const startIdx = /recipient|pickup/i.test(lines[0]) ? 1 : 0;
  return lines.slice(startIdx).map((line, idx) => {
    const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
    const [
      recipientName = "",
      recipientPhone = "",
      deliveryAddress = "",
      deliveryPin = "",
      weightStr = "1",
      paymentModeRaw = "PREPAID",
      codStr = "0",
    ] = cols;
    const weightKg = Number(weightStr) || 1;
    const paymentMode = paymentModeRaw.toUpperCase() === "COD" ? "COD" : "PREPAID";
    const codAmount = paymentMode === "COD" ? Math.max(0, Number(codStr) || 0) : 0;
    const deliveryZone = lookupZoneByPin(deliveryPin);
    const errors = [];
    if (!recipientName) errors.push("Missing name");
    if (recipientPhone.replace(/\D/g, "").length < 10) errors.push("Invalid phone");
    if (deliveryAddress.length < 5) errors.push("Short address");
    if (!deliveryZone) errors.push("Unserviceable PIN");
    if (weightKg <= 0 || weightKg > MAX_PARCEL_WEIGHT_KG) errors.push("Weight > 5 kg");
    if (paymentMode === "COD" && codAmount <= 0) errors.push("COD amount needed");
    return {
      rowNum: idx + 1,
      recipientName,
      recipientPhone,
      deliveryAddress,
      deliveryPin,
      deliveryZone,
      weightKg,
      paymentMode,
      codAmount,
      valid: errors.length === 0,
      error: errors.join(", "),
    };
  });
}

function nextStatusAfterFailure(currentAttempts) {
  const attempts = Math.min(MAX_DELIVERY_ATTEMPTS, currentAttempts + 1);
  return {
    attempts,
    status: attempts >= MAX_DELIVERY_ATTEMPTS ? "RETURNED" : "FAILED_ATTEMPT",
  };
}

function calculateRiderEarnings(deliveredCount) {
  return Math.max(0, deliveredCount) * RIDER_PAY_PER_PARCEL;
}

function requiresFounderApproval(amount) {
  return amount > FOUNDER_APPROVAL_THRESHOLD;
}

function calculateCodSummary(parcels) {
  let totalCodExpected = 0;
  let cashCollected = 0;
  let upiCollected = 0;
  let pendingCod = 0;
  let deliveredCount = 0;
  let firstAttemptDelivered = 0;
  let failedCount = 0;
  let returnedCount = 0;
  for (const p of parcels) {
    if (p.paymentMode === "COD") {
      totalCodExpected += p.codAmount;
    }
    if (p.status === "DELIVERED") {
      deliveredCount += 1;
      if (p.attempts <= 1) firstAttemptDelivered += 1;
      if (p.paymentMode === "COD") {
        if (p.codCollectedMode === "CASH") cashCollected += p.codAmount;
        else if (p.codCollectedMode === "UPI") upiCollected += p.codAmount;
      }
    } else if (p.status === "FAILED_ATTEMPT") {
      failedCount += 1;
      if (p.paymentMode === "COD") pendingCod += p.codAmount;
    } else if (p.status === "RETURNED") {
      returnedCount += 1;
    } else if (p.paymentMode === "COD") {
      pendingCod += p.codAmount;
    }
  }
  return {
    totalCodExpected,
    cashCollected,
    upiCollected,
    totalCollected: cashCollected + upiCollected,
    pendingCod,
    deliveredCount,
    failedCount,
    returnedCount,
    firstAttemptRatePct:
      deliveredCount === 0 ? 100 : Math.round((firstAttemptDelivered / deliveredCount) * 100),
  };
}

function buildParcelCsv(parcels) {
  const headers = [
    "Tracking Code",
    "Status",
    "Seller",
    "Pickup Zone",
    "Recipient",
    "Phone",
    "Delivery PIN",
    "Delivery Zone",
    "Loop",
    "Weight (kg)",
    "Fee (INR)",
    "Payment Mode",
    "COD Amount",
    "COD Collected",
    "Bag ID",
    "Attempts",
  ];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = parcels.map((p) =>
    [
      p.trackingCode,
      p.status,
      p.sellerName,
      p.pickupZone,
      p.recipientName,
      p.recipientPhone,
      p.deliveryPin,
      p.deliveryZone,
      p.loop,
      p.weightKg,
      p.feeRupees,
      p.paymentMode,
      p.codAmount,
      p.codCollectedMode,
      p.bagId ?? "",
      p.attempts,
    ]
      .map(esc)
      .join(",")
  );
  return [headers.map(esc).join(","), ...rows].join("\n");
}

function reconcileBankUtrs(payments, bankStatementText) {
  const tokens = String(bankStatementText ?? "")
    .toUpperCase()
    .split(/[\s,;|\t]+/)
    .filter((t) => t.length >= 6);
  const utrSet = new Set(tokens);
  const matched = [];
  const unmatched = [];
  for (const p of payments) {
    const ref = String(p.utrRef ?? "").toUpperCase();
    if (ref && utrSet.has(ref)) {
      matched.push(p);
    } else {
      unmatched.push(p);
    }
  }
  return {
    matched,
    unmatched,
    matchedAmount: matched.reduce((s, p) => s + (Number(p.amount) || 0), 0),
    unmatchedAmount: unmatched.reduce((s, p) => s + (Number(p.amount) || 0), 0),
  };
}

function buildWhatsAppLink(phone, message) {
  const digits = String(phone ?? "").replace(/\D/g, "");
  const formatted = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${formatted}?text=${encodeURIComponent(message)}`;
}

function generateUtrRef(prefix = "HC") {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}${datePart}${rand}`;
}

function playScanTone(success = true) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = success ? "sine" : "sawtooth";
    osc.frequency.setValueAtTime(success ? 880 : 210, ctx.currentTime);
    if (success) {
      osc.frequency.exponentialRampToValueAtTime(1180, ctx.currentTime + 0.08);
    }
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (success ? 0.14 : 0.24));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (success ? 0.15 : 0.25));
  } catch {
    // Ignore browsers blocking autoplay audio
  }
}

function loadOfflineQueue(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveOfflineQueue(key, items) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore quota failures
  }
}

function formatINR(amount) {
  const sign = amount < 0 ? "-" : "";
  return `${sign}₹${Math.round(Math.abs(amount)).toLocaleString("en-IN")}`;
}

export {
  FLAT_PARCEL_FEE,
  FOUNDER_APPROVAL_THRESHOLD,
  HERO_HUB_URL,
  LOGO_URL,
  MAX_DELIVERY_ATTEMPTS,
  PARCEL_STATUS_LABELS,
  RIDER_CASH_LIMIT_INR,
  RIDER_PAY_PER_PARCEL,
  buildParcelCsv,
  buildWhatsAppLink,
  calculateCarbonSavingsKg,
  calculateCodSummary,
  calculateFreightQuote,
  calculateRiderEarnings,
  calculateVolumetricWeight,
  estimateDeliverySlot,
  formatINR,
  generateBagCode,
  generateOtp,
  generateTrackingCode,
  generateUtrRef,
  getLifoLoadOrder,
  loadOfflineQueue,
  lookupZoneByPin,
  makeSafeId,
  nextStatusAfterFailure,
  parseBulkOrderCsv,
  playScanTone,
  reconcileBankUtrs,
  requiresFounderApproval,
  saveOfflineQueue,
  validateParcelBooking,
};
