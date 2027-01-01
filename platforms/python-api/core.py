"""Pure-Python core logistics logic for Hyderabadi Couriers (zero external deps)."""

from __future__ import annotations

import hashlib
import hmac
import json
import secrets
from pathlib import Path
from typing import Any

ZONES_PATH = Path(__file__).parent / "zones.json"
MAX_PARCEL_WEIGHT_KG = 5.0
RIDER_PAY_PER_PARCEL = 30
MAX_DELIVERY_ATTEMPTS = 3
FOUNDER_APPROVAL_THRESHOLD = 5000
_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def load_zones() -> list[dict[str, Any]]:
    with ZONES_PATH.open("r", encoding="utf-8") as fh:
        return json.load(fh)


ZONES: list[dict[str, Any]] = load_zones()
_PIN_INDEX: dict[str, dict[str, Any]] = {
    entry["pin"]: zone for zone in ZONES for entry in zone["pins"]
}


def lookup_zone_by_pin(pin: str) -> dict[str, Any] | None:
    clean = pin.strip()
    if len(clean) != 6 or not clean.isdigit():
        return None
    return _PIN_INDEX.get(clean)


def get_lifo_order(loop_id: str) -> list[dict[str, Any]]:
    return sorted(
        (z for z in ZONES if z["loop"] == loop_id),
        key=lambda z: z["stopOrder"],
        reverse=True,
    )


def calculate_volumetric_weight(length_cm: float = 0, width_cm: float = 0, height_cm: float = 0) -> float:
    if length_cm <= 0 or width_cm <= 0 or height_cm <= 0:
        return 0.0
    return round((length_cm * width_cm * height_cm) / 5000.0, 2)


def calculate_carbon_savings_kg(weight_kg: float = 1.0, ev_green: bool = True) -> float:
    base_factor = 0.42 if ev_green else 0.14
    return round(base_factor * min(2.5, 0.8 + max(0.1, weight_kg) * 0.25), 2)


def calculate_quote(
    pickup_pin: str,
    delivery_pin: str,
    weight_kg: float,
    service_tier: str = "NEXT_DAY",
    payment_mode: str = "PREPAID",
    length_cm: float = 0,
    width_cm: float = 0,
    height_cm: float = 0,
    ev_green: bool = True,
) -> dict[str, Any]:
    if not (0 < weight_kg <= MAX_PARCEL_WEIGHT_KG):
        raise ValueError(f"Weight must be between 0.1 and {MAX_PARCEL_WEIGHT_KG} kg.")

    vol_wt = calculate_volumetric_weight(length_cm, width_cm, height_cm)
    chargeable_wt = min(MAX_PARCEL_WEIGHT_KG, max(weight_kg, vol_wt))

    pickup_zone = lookup_zone_by_pin(pickup_pin)
    delivery_zone = lookup_zone_by_pin(delivery_pin)

    base = 70 if chargeable_wt <= 1 else 85 if chargeable_wt <= 2 else 105 if chargeable_wt <= 3 else 130
    cross_loop = (
        10
        if pickup_zone and delivery_zone and pickup_zone["loop"] != delivery_zone["loop"]
        else 0
    )
    express_fee = 40 if service_tier == "EXPRESS" else 0
    cod_fee = 20 if payment_mode == "COD" else 0
    green_discount = 5 if ev_green else 0
    total = min(500, max(50, base + cross_loop + express_fee + cod_fee - green_discount))
    cgst = round((total * 9) / 118)

    return {
        "pickup_zone": pickup_zone["id"] if pickup_zone else None,
        "delivery_zone": delivery_zone["id"] if delivery_zone else None,
        "volumetric_weight_kg": vol_wt,
        "chargeable_weight_kg": round(chargeable_wt, 2),
        "base_freight": base,
        "cross_loop_fee": cross_loop,
        "express_fee": express_fee,
        "cod_fee": cod_fee,
        "green_discount": green_discount,
        "cgst_inr": cgst,
        "sgst_inr": cgst,
        "total_inr": total,
        "carbon_saved_kg": calculate_carbon_savings_kg(chargeable_wt, ev_green),
        "eta": (
            "Today · 16:00–21:00 (Express)"
            if service_tier == "EXPRESS"
            else f"Tomorrow · Store {delivery_zone['arrivalTime']}" if delivery_zone else "Next-day (09:00–18:00)"
        ),
    }


def generate_tracking_code() -> str:
    return "HYD-" + "".join(secrets.choice(_CODE_ALPHABET) for _ in range(6))


def generate_otp() -> str:
    return f"{secrets.randbelow(9000) + 1000}"


def next_status_after_failure(current_attempts: int) -> dict[str, Any]:
    attempts = min(MAX_DELIVERY_ATTEMPTS, max(0, current_attempts) + 1)
    return {
        "attempts": attempts,
        "status": "RETURNED" if attempts >= MAX_DELIVERY_ATTEMPTS else "FAILED_ATTEMPT",
    }


def calculate_rider_earnings(delivered_count: int) -> int:
    return max(0, delivered_count) * RIDER_PAY_PER_PARCEL


def requires_founder_approval(amount_inr: float) -> bool:
    return amount_inr > FOUNDER_APPROVAL_THRESHOLD


def verify_razorpay_signature(secret: str, order_id: str, payment_id: str, signature: str) -> bool:
    expected = hmac.new(
        secret.encode("utf-8"),
        f"{order_id}|{payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature)
