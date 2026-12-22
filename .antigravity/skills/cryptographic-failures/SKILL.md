---
name: cryptographic-failures
description: Strict password hashing, CSPRNG token generation, encryption-in-transit, and credential storage standards (OWASP A04/A07) for KeyKhalie.
---

# Cryptography & Credential Security — KeyKhalie

## When to use
Use whenever handling passwords, sessions, tracking codes, tokens, cookies, or any sensitive customer/business data.

## Mandatory Rules
1. **Zero Plain-Text Passwords**: Never store or compare passwords in plain text—even in local prototypes or `localStorage`.
2. **Strong Adaptive Hashing**:
   - **Browser MVP**: Web Crypto API `PBKDF2-SHA256` (`>= 120,000` iterations) with a unique `16-byte` random salt per user and constant-time comparison.
   - **Production Server / WordPress**: `Argon2id` or `bcrypt` (cost >= 12) / PHP `password_hash()`.
3. **CSPRNG Only**: Never use `Math.random()` for security IDs, tokens, or tracking codes. Use `crypto.getRandomValues()` or `crypto.randomUUID()`.
4. **Transport & Session Cookies (Production)**: HTTPS/TLS 1.2+ everywhere, `HttpOnly; Secure; SameSite` cookies or server-verified short-lived Bearer tokens in memory (never long-lived tokens in `localStorage`).
