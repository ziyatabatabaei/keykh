import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// Global quota/auth handler for Google Maps Platform
(window as unknown as { gm_authFailure?: () => void }).gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
};

const origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  origConsoleError.apply(console, args);
  const msg = args.map((a) => String(a)).join(' ');
  if (msg.includes('OverQuotaMapError') || msg.includes('QuotaExceededError')) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
};

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    const isLocal =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    if (window.location.protocol === 'https:' || isLocal) {
      let hasReloadedForSw = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hasReloadedForSw) return;
        hasReloadedForSw = true;
        window.location.reload();
      });
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/sw.js', { updateViaCache: 'none' })
          .then((reg) => {
            if (reg.waiting) {
              reg.waiting.postMessage({ type: 'KK_SKIP_WAITING' });
            }
            reg.addEventListener('updatefound', () => {
              const installing = reg.installing;
              if (!installing) return;
              installing.addEventListener('statechange', () => {
                if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                  installing.postMessage({ type: 'KK_SKIP_WAITING' });
                }
              });
            });
            return reg.update().catch(() => undefined);
          })
          .catch(() => undefined);
      });
    }
  } else {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => regs.forEach((reg) => void reg.unregister()))
      .catch(() => undefined);
    if ('caches' in window) {
      window.caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter(
                (key) =>
                  key.startsWith('keykhalie-') &&
                  !key.startsWith('keykhalie-tenant-manifests-'),
              )
              .map((key) => window.caches.delete(key)),
          ),
        )
        .catch(() => undefined);
    }
  }
}
