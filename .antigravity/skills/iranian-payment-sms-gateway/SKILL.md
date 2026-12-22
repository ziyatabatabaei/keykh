---
name: iranian-payment-sms-gateway
description: Secure integration patterns for Iranian payment gateways (Zarinpal, Zibal, IDPay) and SMS/OTP providers (Kavenegar, Melipayamak, FarazSMS) with server-side verification in WordPress kk/v1.
---

# Iranian Payment & SMS Gateway — KeyKhalie

## When to use
Use whenever implementing real online payments, booking deposits, subscription plan upgrades, phone OTP verification (especially for `kk_manager` registration), or appointment SMS reminders.

## Payment Security Rules (Server-Side Only)
1. **Never Trust Client Prices or Status**: Always compute the exact payable amount (in Rials/Tomans) on the WordPress server (`class-kk-rest-api.php`) from the database (`kk_service` / `plans`) before requesting a payment token.
2. **Keep Merchant Keys on Server**: Store `ZARINPAL_MERCHANT_ID` / `ZIBAL_MERCHANT` in `wp-config.php` or server env vars — never expose them in `src/` or Next.js `NEXT_PUBLIC_*`.
3. **Mandatory Callback Verification**:
   - Store a pending transaction record (`authority` / `trackId`, `amount`, `tenant_id`, `booking_id`, `status = pending`) in MySQL before redirecting the user.
   - In the callback endpoint, verify the transaction amount and `ref_id` with the gateway's `verify` API inside a DB transaction, ensure idempotency (cannot verify the same `authority` twice), and only then mark `payment_status = paid`.

## SMS & OTP Rules
1. **Rate Limiting & Expiration**:
   - Generate 5–6 digit OTP codes using CSPRNG (`random_int`), store hashed (`wp_hash_password` or HMAC) with a 2–3 minute TTL, max 5 verification attempts, and cooldown (60–120s) between resends.
   - Rate limit by **both** normalized phone number and real client IP (forwarded securely from Next.js BFF, never trusting raw spoofable headers).
2. **Manager Registration & Anti-Abuse**:
   - Require verified phone OTP before activating `kk_manager` accounts or reserving a `*.keykhalie.ir` subdomain.
3. **Preview Mode Parity**:
   - When `isWordPressApiEnabled()` is false, keep a clearly labeled sandbox simulation in `src/` so local UI flows continue to work without real SMS/payment credentials.
