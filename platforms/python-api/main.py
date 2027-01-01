"""Hyderabadi Couriers — Python FastAPI Backend."""

from __future__ import annotations

import os
import secrets
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from core import (
    FOUNDER_APPROVAL_THRESHOLD,
    ZONES,
    calculate_quote,
    get_lifo_order,
    requires_founder_approval,
    verify_razorpay_signature,
)

load_dotenv()

app = FastAPI(title="Hyderabadi Couriers API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class QuoteRequest(BaseModel):
    pickup_pin: str = Field(..., pattern=r"^\d{6}$")
    delivery_pin: str = Field(..., pattern=r"^\d{6}$")
    weight_kg: float = Field(..., gt=0, le=5)
    service_tier: Literal["NEXT_DAY", "EXPRESS"] = "NEXT_DAY"
    payment_mode: Literal["PREPAID", "COD"] = "PREPAID"
    length_cm: float = Field(0, ge=0, le=120)
    width_cm: float = Field(0, ge=0, le=120)
    height_cm: float = Field(0, ge=0, le=120)
    ev_green: bool = True


class PaymentVerifyRequest(BaseModel):
    order_id: str
    payment_id: str
    signature: str


class SettlementCheckRequest(BaseModel):
    amount_inr: float = Field(..., gt=0)


@app.get("/health")
def health():
    return {"service": "hyderabadi-couriers-api", "status": "ok", "zones": len(ZONES)}


@app.get("/api/zones")
def list_zones():
    return {"zones": ZONES}


@app.post("/api/quote")
def quote(req: QuoteRequest):
    return calculate_quote(
        pickup_pin=req.pickup_pin,
        delivery_pin=req.delivery_pin,
        weight_kg=req.weight_kg,
        service_tier=req.service_tier,
        payment_mode=req.payment_mode,
        length_cm=req.length_cm,
        width_cm=req.width_cm,
        height_cm=req.height_cm,
        ev_green=req.ev_green,
    )


@app.get("/api/dispatch/lifo/{loop_id}")
def lifo_order(loop_id: Literal["A", "B"]):
    return {"loop": loop_id, "load_order_first_to_last": [z["id"] for z in get_lifo_order(loop_id)]}


@app.post("/api/payments/create-order")
def create_payment_order(amount_inr: int, tracking_code: str):
    key_id = os.getenv("RAZORPAY_KEY_ID")
    key_secret = os.getenv("RAZORPAY_KEY_SECRET")
    if key_id and key_secret:
        import razorpay

        client = razorpay.Client(auth=(key_id, key_secret))
        order = client.order.create(
            {"amount": amount_inr * 100, "currency": "INR", "receipt": tracking_code}
        )
        return {"mode": "live", "order": order}

    return {
        "mode": "sandbox",
        "order": {
            "id": f"order_{secrets.token_hex(6)}",
            "amount": amount_inr * 100,
            "currency": "INR",
            "receipt": tracking_code,
        },
    }


@app.post("/api/payments/verify")
def verify_payment(req: PaymentVerifyRequest):
    secret = os.getenv("RAZORPAY_KEY_SECRET")
    if not secret:
        raise HTTPException(status_code=400, detail="Set RAZORPAY_KEY_SECRET to verify signatures.")
    if not verify_razorpay_signature(secret, req.order_id, req.payment_id, req.signature):
        raise HTTPException(status_code=400, detail="Invalid payment signature.")
    return {"verified": True, "payment_id": req.payment_id}


@app.post("/api/settlements/check")
def check_settlement(req: SettlementCheckRequest):
    return {
        "amount_inr": req.amount_inr,
        "requires_founder_approval": requires_founder_approval(req.amount_inr),
        "threshold_inr": FOUNDER_APPROVAL_THRESHOLD,
    }
