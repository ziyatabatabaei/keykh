---
name: webgl-threejs-motion
description: Three.js and WebGL lifecycle, VRAM cleanup, context-loss recovery, DPR throttling, and low-end mobile static fallback standards for KeyKhalie.
---

# WebGL & Three.js Motion — KeyKhalie

## Scope & Ownership
**Owns:** All Three.js / WebGL canvases (`StreetPedestrian3D.tsx`, interactive storefronts), GPU memory lifecycle, context recovery, and device capability fallbacks.
**Does NOT own (cross-references):**
- ScrollTrigger/GSAP timelines → `gsap-motion` | React UI state transitions → `motion-react`
- Global a11y/reduced-motion laws → `motion-accessibility-performance`

## Mandatory Standards
1. **Strict Resource Disposal:** Dispose every `BufferGeometry`, `Material`, `Texture`, `PMREMGenerator`, and `WebGLRenderer` on unmount (`dispose()`), and cancel `requestAnimationFrame` loops cleanly.
2. **Context Loss & Visibility Pause:** Pause rendering whenever off-screen (`IntersectionObserver`) or hidden (`document.visibilityState`), and handle `webglcontextlost` / `webglcontextrestored` events gracefully.
3. **Mobile GPU Protection & Static Fallback:** Cap `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`, respect `prefers-reduced-motion`, `navigator.connection?.saveData`, and low-core/low-memory devices by rendering a fast crisp `.webp` fallback instead of booting WebGL.
4. **Next.js SSR Safety:** Guard WebGL/canvas setup strictly inside client effects and load Three.js modules lazily via `dynamic(..., { ssr: false })` in Next.js.
