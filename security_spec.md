# Security Specification — Hyderabad Courier Platform

## 1. Data Invariants
1. Every document ID must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
2. All writes require `request.auth != null` and `request.auth.token.email_verified == true`.
3. `admins` membership cannot be modified by clients. Admin access requires either an existing `/admins/{uid}` document or verified email `veera.official1997@gmail.com` (`email_verified == true`).
4. `users/{uid}` is strictly isolated to owner (`request.auth.uid == uid`) or `isAdmin()`. Users cannot self-assign privileged roles (`hub`, `rider`, `admin`).
5. A `Parcel` on creation must have `sellerId == request.auth.uid`, `status == 'BOOKED'`, `weightKg > 0 && weightKg <= 5`, `bannedItemsConfirmed == true`, `feeRupees == 70`, `attempts == 0`, `createdAt == request.time`, and `updatedAt == request.time`.
6. Once a `Parcel` reaches a terminal state (`DELIVERED` or `RETURNED`), non-admin updates are strictly blocked.
7. Recipient PII (`recipientName`, `recipientPhone`, `deliveryAddress`) is never readable by unrelated sellers; `get`/`list` require `sellerId == uid`, `assignedRiderId == uid`, `isStaff()`, or `isAdmin()`.
8. A `Bag` can contain at most 200 parcel IDs (`parcelIds.size() <= 200`) and is only readable/writable by `isStaff()` or `isAdmin()`.
9. A `Settlement` with `amount > 5000` must have `requiresFounderApproval == true`; only `isAdmin()` can transition `status` to `APPROVED` or `SETTLED`.
10. Every `create` validates exact required + allowed keys via `hasAll` & `hasOnly`. Every `update` validates `isValid*()` plus action-scoped `affectedKeys().hasOnly(...)`.
11. Immutable fields (`id`, `sellerId`, `createdAt`, `trackingCode`, `otp`) cannot be altered after creation by non-admins.
12. All `createdAt` / `updatedAt` timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated read/write**: Reading `/parcels` without `request.auth`.
2. **Unverified admin email spoof**: `auth.token.email = "veera.official1997@gmail.com"` with `email_verified = false`.
3. **Self-role escalation**: Creating `/users/{uid}` with `role: "admin"` or updating `role` from `"seller"` to `"hub"`.
4. **Cross-seller PII read**: Seller B calling `get` or `list` on Seller A's parcel (`sellerId != uid`).
5. **Seller ID spoofing**: Seller B creating a parcel with `sellerId: "sellerA"`.
6. **Overweight / banned parcel**: Creating a parcel with `weightKg: 9` or `bannedItemsConfirmed: false`.
7. **Price tampering**: Creating a parcel with `feeRupees: 1`.
8. **Shadow field injection**: Creating a parcel with extra field `isFree: true`.
9. **Terminal state reopen**: Updating a `DELIVERED` parcel back to `BOOKED` as a non-admin.
10. **ID poisoning**: Writing to `/parcels/${'x'.repeat(300)}` or `/parcels/bad$id`.
11. **Non-admin payout approval**: Staff/seller updating a `Settlement` status from `PENDING` to `APPROVED`.
12. **Client timestamp forgery**: Creating a parcel with `createdAt` set to a past ISO string instead of `request.time`.
