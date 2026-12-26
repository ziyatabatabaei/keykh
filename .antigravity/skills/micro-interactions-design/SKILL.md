---
name: micro-interactions-design
description: Tactile UI micro-interaction timing, mobile tap feedback, and modular Opt-In Web Audio UI SFX rules for KeyKhalie without autoplay violations.
---

# Micro-Interactions & Opt-In UI SFX — KeyKhalie

## Scope & Ownership
**Owns:** Tactile button/tab/card interaction feel (`120–240ms`), mobile touch feedback discipline, and the modular Opt-In **Web Audio UI SFX** engine (`src/lib/sfxEngine.ts`).
**Does NOT own (cross-references):**
- Scroll timelines (`gsap-motion`) | React state layout transitions (`motion-react`)
- `prefers-reduced-motion` & FPS limits → `motion-accessibility-performance`

## Tactile Interaction Rules
1. Keep primary micro-transitions short and calm (`120–220ms`); avoid bouncy rubber-band physics on serious forms, clinics, or payment/booking confirmations.
2. Ensure touch devices (`@media (hover: none)`) get clean `:active` scale/surface feedback without hover-stuck states.

## Modular Opt-In Web Audio UI SFX Rules
1. **Opt-In User Control:** Sound effects must expose an explicit UI toggle (stored in `localStorage` e.g. `kk_sfx_enabled`) and automatically stay muted when disabled or when `prefers-reduced-motion: reduce` is active.
2. **Browser Autoplay & iOS Safari Compliance:** Lazily create a single `AudioContext` and call `ctx.resume()` **strictly inside direct user pointer/key gesture handlers** — never in `useEffect`, scroll listeners, or timers.
3. **Zero-Asset Procedural Synthesis:** Synthesize ultra-short, subtle Web Audio envelopes (`OscillatorNode` + `GainNode`, duration `20–90ms`, peak gain `<= 0.06`) for soft UI cues (`tap_subtle`, `step_next`, `booking_confirmed`, `error_soft`) — `0 KB` external audio downloads.
4. **Rate/Overlap Guard:** Throttle rapid consecutive cues (`>= 50ms`) and never trigger audio on scroll or typing keystrokes.
