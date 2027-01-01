import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "../firebase.js";
import {
  FLAT_PARCEL_FEE,
  generateBagCode,
  generateOtp,
  generateTrackingCode,
  lookupZoneByPin,
  makeSafeId,
  nextStatusAfterFailure,
  requiresFounderApproval,
  validateParcelBooking
} from "../utils/logistics.js";
function subscribeParcels(params) {
  const { uid, isStaff, onData, onError } = params;
  if (!isStaff && !uid) {
    onData?.([]);
    return () => {};
  }
  const colRef = collection(db, "parcels");
  const q = isStaff ? query(colRef, limit(100)) : query(colRef, where("sellerId", "==", uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
      list.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, "parcels");
      } catch (e) {
        onError?.(e);
      }
    }
  );
}
function subscribeRiderParcels(params) {
  const { uid, isStaff, onData, onError } = params;
  if (!isStaff && !uid) {
    onData?.([]);
    return () => {};
  }
  const colRef = collection(db, "parcels");
  const q = isStaff ? query(colRef, limit(100)) : query(colRef, where("assignedRiderId", "==", uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, "parcels");
      } catch (e) {
        onError?.(e);
      }
    }
  );
}
function subscribeBags(params) {
  const q = query(collection(db, "bags"), limit(60));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
      params.onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, "bags");
      } catch (e) {
        params.onError?.(e);
      }
    }
  );
}
function subscribeSettlements(params) {
  const { uid, isStaff, onData, onError } = params;
  if (!isStaff && !uid) {
    onData?.([]);
    return () => {};
  }
  const colRef = collection(db, "settlements");
  const q = isStaff ? query(colRef, limit(60)) : query(colRef, where("sellerId", "==", uid), limit(60));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, "settlements");
      } catch (e) {
        onError?.(e);
      }
    }
  );
}
function subscribeStaff(params) {
  const q = query(collection(db, "staff"), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ ...d.data(), uid: d.id }));
      params.onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, "staff");
      } catch (e) {
        params.onError?.(e);
      }
    }
  );
}
async function createParcelBooking(uid, draft) {
  const check = validateParcelBooking(draft);
  if (!check.valid || !check.pickupZone || !check.deliveryZone) {
    throw new Error(check.error ?? "Invalid parcel booking details.");
  }
  const id = makeSafeId("pcl");
  const trackingCode = generateTrackingCode();
  const otp = generateOtp();
  const payload = {
    id,
    trackingCode,
    sellerId: uid,
    sellerName: draft.sellerName.trim().slice(0, 100),
    pickupPin: draft.pickupPin.trim(),
    pickupZone: check.pickupZone.id,
    recipientName: draft.recipientName.trim().slice(0, 100),
    recipientPhone: draft.recipientPhone.trim().slice(0, 15),
    deliveryAddress: draft.deliveryAddress.trim().slice(0, 240),
    deliveryPin: draft.deliveryPin.trim(),
    deliveryZone: check.deliveryZone.id,
    loop: check.deliveryZone.loop,
    weightKg: Number(draft.weightKg.toFixed(2)),
    feeRupees: Math.min(500, Math.max(50, Math.round(Number(draft.feeRupees) || FLAT_PARCEL_FEE))),
    paymentMode: draft.paymentMode,
    codAmount: draft.paymentMode === "COD" ? Math.round(draft.codAmount) : 0,
    codCollectedMode: "NONE",
    otp,
    status: "BOOKED",
    attempts: 0,
    bannedItemsConfirmed: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  try {
    await setDoc(doc(db, "parcels", id), payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `parcels/${id}`);
  }
}
async function markParcelCollected(parcelId) {
  try {
    await updateDoc(doc(db, "parcels", parcelId), {
      status: "COLLECTED",
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `parcels/${parcelId}`);
  }
}
async function sortParcelsIntoBag(params) {
  const { zoneId, loop, parcels, sealedByUid } = params;
  const bagId = makeSafeId(`bag-${zoneId.toLowerCase()}`);
  const bagCode = generateBagCode(zoneId);
  const parcelIds = parcels.map((p) => p.id).slice(0, 200);
  const batch = writeBatch(db);
  batch.set(doc(db, "bags", bagId), {
    id: bagId,
    bagCode,
    zoneId,
    loop,
    parcelIds,
    parcelCount: parcelIds.length,
    status: "SEALED",
    sealedByUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
  for (const p of parcels.slice(0, 200)) {
    batch.update(doc(db, "parcels", p.id), {
      status: "SORTED",
      bagId,
      updatedAt: serverTimestamp()
    });
  }
  try {
    await batch.commit();
    return bagCode;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `bags/${bagId}`);
  }
}
async function dispatchBagOnLoop(bag) {
  const batch = writeBatch(db);
  batch.update(doc(db, "bags", bag.id), {
    status: "IN_TRANSIT",
    updatedAt: serverTimestamp()
  });
  for (const parcelId of bag.parcelIds) {
    batch.update(doc(db, "parcels", parcelId), {
      status: "IN_TRANSIT",
      updatedAt: serverTimestamp()
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bags/${bag.id}`);
  }
}
async function receiveBagAtStore(bag, receivedByUid) {
  const batch = writeBatch(db);
  batch.update(doc(db, "bags", bag.id), {
    status: "RECEIVED_AT_STORE",
    receivedByUid,
    updatedAt: serverTimestamp()
  });
  for (const parcelId of bag.parcelIds) {
    batch.update(doc(db, "parcels", parcelId), {
      status: "AT_STORE",
      updatedAt: serverTimestamp()
    });
  }
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `bags/${bag.id}`);
  }
}
async function startParcelDelivery(params) {
  try {
    await updateDoc(doc(db, "parcels", params.parcelId), {
      status: "OUT_FOR_DELIVERY",
      assignedRiderId: params.riderId,
      assignedRiderName: params.riderName.slice(0, 100),
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `parcels/${params.parcelId}`);
  }
}
async function completeParcelDelivery(params) {
  if (params.enteredOtp.trim() !== params.parcel.otp) {
    throw new Error("OTP does not match the 4-digit delivery code on the parcel.");
  }
  if (params.parcel.paymentMode === "COD" && params.codCollectedMode === "NONE") {
    throw new Error("Select whether COD was collected via UPI or Cash.");
  }
  try {
    await updateDoc(doc(db, "parcels", params.parcel.id), {
      status: "DELIVERED",
      attempts: Math.min(3, params.parcel.attempts + 1),
      codCollectedMode: params.parcel.paymentMode === "COD" ? params.codCollectedMode : "NONE",
      proofNote: (params.proofNote.trim() || `OTP verified`).slice(0, 240),
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `parcels/${params.parcel.id}`);
  }
}
async function failParcelDelivery(params) {
  const next = nextStatusAfterFailure(params.parcel.attempts);
  try {
    await updateDoc(doc(db, "parcels", params.parcel.id), {
      status: next.status,
      attempts: next.attempts,
      failReason: (params.reason.trim() || "Customer unavailable").slice(0, 200),
      updatedAt: serverTimestamp()
    });
    return next;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `parcels/${params.parcel.id}`);
  }
}
async function createSettlementBatch(params) {
  const id = makeSafeId("stl");
  const payload = {
    id,
    type: params.type,
    partyName: params.partyName.trim().slice(0, 100),
    amount: Math.round(params.amount),
    parcelCount: Math.max(1, params.parcelCount),
    requiresFounderApproval: requiresFounderApproval(params.amount),
    status: "PENDING",
    notes: (params.notes ?? "").slice(0, 240),
    createdByUid: params.createdByUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  if (params.sellerId) payload.sellerId = params.sellerId;
  if (params.riderId) payload.riderId = params.riderId;
  try {
    await setDoc(doc(db, "settlements", id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `settlements/${id}`);
  }
}
async function updateSettlementStatus(id, status, notes) {
  try {
    await updateDoc(doc(db, "settlements", id), {
      status,
      ...notes !== void 0 ? { notes: notes.slice(0, 240) } : {},
      updatedAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `settlements/${id}`);
  }
}
async function addStaffMember(params) {
  const cleanUid = params.uid.trim();
  if (!/^[a-zA-Z0-9_-]{4,128}$/.test(cleanUid)) {
    throw new Error("Enter a valid Firebase user UID.");
  }
  try {
    await setDoc(doc(db, "staff", cleanUid), {
      uid: cleanUid,
      displayName: params.displayName.trim().slice(0, 100),
      role: params.role,
      zoneId: params.zoneId,
      createdAt: serverTimestamp()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `staff/${cleanUid}`);
  }
}
async function removeStaffMember(uid) {
  try {
    await deleteDoc(doc(db, "staff", uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `staff/${uid}`);
  }
}
async function seedSampleCourierData(adminUid) {
  const samples = [
    {
      sellerName: "Secunderabad Apparel Co",
      pickupPin: "500003",
      recipientName: "Priya Reddy",
      recipientPhone: "9848011122",
      deliveryAddress: "Road No 12, Banjara Hills",
      deliveryPin: "500034",
      weightKg: 1.2,
      paymentMode: "COD",
      codAmount: 1450,
      status: "BOOKED",
      codCollectedMode: "NONE",
      attempts: 0,
      otp: "4821"
    },
    {
      sellerName: "Begum Bazar Essentials",
      pickupPin: "500012",
      recipientName: "Srinivas Rao",
      recipientPhone: "9848022233",
      deliveryAddress: "Plot 18, Miyapur Main Rd",
      deliveryPin: "500049",
      weightKg: 2.4,
      paymentMode: "PREPAID",
      codAmount: 0,
      status: "BOOKED",
      codCollectedMode: "NONE",
      attempts: 0,
      otp: "7390"
    },
    {
      sellerName: "Uppal Craft Studio",
      pickupPin: "500039",
      recipientName: "Ananya Nair",
      recipientPhone: "9848033344",
      deliveryAddress: "Lane 5, LB Nagar Ring Rd",
      deliveryPin: "500074",
      weightKg: 0.9,
      paymentMode: "COD",
      codAmount: 980,
      status: "AT_STORE",
      codCollectedMode: "NONE",
      attempts: 0,
      otp: "6154"
    },
    {
      sellerName: "Kukatpally Books",
      pickupPin: "500072",
      recipientName: "Vikram Verma",
      recipientPhone: "9848044455",
      deliveryAddress: "Flat 302, Sainikpuri Colony",
      deliveryPin: "500094",
      weightKg: 1.6,
      paymentMode: "COD",
      codAmount: 620,
      status: "AT_STORE",
      codCollectedMode: "NONE",
      attempts: 0,
      otp: "2947"
    },
    {
      sellerName: "Secunderabad Apparel Co",
      pickupPin: "500003",
      recipientName: "Meera Joshi",
      recipientPhone: "9848055566",
      deliveryAddress: "Near Charminar Bus Stand",
      deliveryPin: "500002",
      weightKg: 0.7,
      paymentMode: "COD",
      codAmount: 1850,
      status: "DELIVERED",
      codCollectedMode: "UPI",
      attempts: 1,
      otp: "5512"
    },
    {
      sellerName: "Begum Bazar Essentials",
      pickupPin: "500012",
      recipientName: "Kiran Kumar",
      recipientPhone: "9848066677",
      deliveryAddress: "HMT Township Rd, Jeedimetla",
      deliveryPin: "500054",
      weightKg: 3.1,
      paymentMode: "COD",
      codAmount: 3600,
      status: "DELIVERED",
      codCollectedMode: "CASH",
      attempts: 1,
      otp: "8823"
    }
  ];
  const batch = writeBatch(db);
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const pz = lookupZoneByPin(s.pickupPin);
    const dz = lookupZoneByPin(s.deliveryPin);
    const id = `seed-pcl-${i + 1}-${Date.now().toString(36)}`;
    batch.set(doc(db, "parcels", id), {
      id,
      trackingCode: `HYD-DM${i + 1}X${String(10 + i)}`,
      sellerId: adminUid,
      sellerName: s.sellerName,
      pickupPin: s.pickupPin,
      pickupZone: pz.id,
      recipientName: s.recipientName,
      recipientPhone: s.recipientPhone,
      deliveryAddress: s.deliveryAddress,
      deliveryPin: s.deliveryPin,
      deliveryZone: dz.id,
      loop: dz.loop,
      weightKg: s.weightKg,
      feeRupees: FLAT_PARCEL_FEE,
      paymentMode: s.paymentMode,
      codAmount: s.codAmount,
      codCollectedMode: s.codCollectedMode,
      otp: s.otp,
      status: s.status,
      attempts: s.attempts,
      bannedItemsConfirmed: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  }
  try {
    await batch.commit();
    return samples.length;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, "parcels");
  }
}
function subscribePayments({ uid, isStaff, onData, onError }) {
  if (!isStaff && !uid) {
    onData?.([]);
    return () => {};
  }
  const colRef = collection(db, "payments");
  const q = isStaff ? query(colRef, limit(100)) : query(colRef, where("payerUid", "==", uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
      list.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, "payments");
      } catch (e) {
        onError?.(e);
      }
    }
  );
}

async function createPaymentRecord({
  parcelId,
  trackingCode,
  payerUid,
  payerName,
  type,
  method,
  amount,
  status = "PAID",
  utrRef,
  notes = ""
}) {
  const id = makeSafeId("pay");
  const safeUtr = (utrRef || `HC${Date.now().toString(36).toUpperCase()}`).slice(0, 64);
  const payload = {
    id,
    parcelId,
    trackingCode,
    payerUid,
    payerName: (payerName || "Customer").trim().slice(0, 100),
    type,
    method,
    amount: Math.max(1, Math.round(Number(amount) || 70)),
    status,
    utrRef: safeUtr,
    notes: notes.trim().slice(0, 200),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  try {
    await setDoc(doc(db, "payments", id), payload);
    return payload;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `payments/${id}`);
  }
}

export {
  addStaffMember,
  completeParcelDelivery,
  createParcelBooking,
  createPaymentRecord,
  createSettlementBatch,
  dispatchBagOnLoop,
  failParcelDelivery,
  markParcelCollected,
  receiveBagAtStore,
  removeStaffMember,
  seedSampleCourierData,
  sortParcelsIntoBag,
  startParcelDelivery,
  subscribeBags,
  subscribeParcels,
  subscribePayments,
  subscribeRiderParcels,
  subscribeSettlements,
  subscribeStaff,
  updateSettlementStatus
};
