import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, ExternalLink, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '@/src/hooks/usePWAInstall';
import { getContrastTextForHex, isValidHexColor } from '@/src/lib/categoryDecor';
import { formatShortAppName, getAppScopeKey, sanitizeManifestSlug } from '@/src/lib/tenantPwa';
import { playUiSound } from '@/src/lib/soundEffects';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
  appearance?: 'bordered' | 'minimal';
  className?: string;
  /** Optional business slug isolating this install prompt strictly to that business (`tenant:<slug>`) */
  tenantSlug?: string;
  /** Optional business name to brand the installable web app specifically for that business */
  appName?: string;
  /** Optional custom hex color matching the business profile */
  accentColor?: string;
  /** Optional standalone subdomain URL shown in guide modal (e.g. barber.keykhalie.ir) */
  tenantSubdomain?: string;
  /** When true, always show install button (falling back to browser/mobile install guide if prompt hasn't fired) */
  alwaysVisible?: boolean;
  /** Optional short label override for compact variant on narrow mobile bars */
  compactLabelText?: string;
  /** Render as a compact square icon button on narrow mobile screens (<640px) to prevent header overflow */
  iconOnlyOnMobile?: boolean;
  /** Optional callback fired before opening modal/install (e.g. to close mobile drawer cleanly) */
  onTrigger?: () => void;
  /** Optional async hook run right before navigating to standalone business install page */
  onPrepareStandaloneInstall?: () => Promise<void> | void;
}

/**
 * Smart in-app PWA install prompt.
 * Supports both platform-wide ("کی خالیه") and independent per-business installation ("نصب اپ اختصاصی ...").
 * Enforces strict scope isolation so a `/` platform prompt never hijacks a business app install.
 */
export function PWAInstallButton({
  variant = 'compact',
  appearance = 'bordered',
  className = '',
  tenantSlug,
  appName,
  accentColor,
  tenantSubdomain,
  alwaysVisible = false,
  compactLabelText,
  iconOnlyOnMobile = false,
  onTrigger,
  onPrepareStandaloneInstall,
}: PWAInstallButtonProps) {
  const cleanSlug = tenantSlug ? sanitizeManifestSlug(tenantSlug) : undefined;
  const expectedScopeKey = getAppScopeKey(cleanSlug);
  const {
    isInstallable,
    isScopeMismatch,
    isBootedInDifferentScope,
    isInstalled,
    isIOS,
    install,
  } = usePWAInstall(expectedScopeKey);
  const [showGuide, setShowGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!showGuide || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  // Auto-surface install modal/banner once when user navigated cleanly into `?install=1` dedicated context
  useEffect(() => {
    if (!cleanSlug || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('install') === '1') {
      setShowGuide(true);
    }
  }, [cleanSlug]);

  if (isInstalled) return null;
  if (!isInstallable && !isIOS && !alwaysVisible) return null;

  const isFull = variant === 'full';
  const shortName = appName ? formatShortAppName(appName) : 'کی خالیه';
  const fullLabel = appName ? 'نصب اپ این کسب‌وکار' : 'نصب اپلیکیشن کی خالیه';
  const compactLabel = compactLabelText ?? (appName ? 'نصب اپ این کسب‌وکار' : 'نصب اپ');
  const buttonLabel = isFull ? fullLabel : compactLabel;

  const needsStandaloneReload = Boolean(
    cleanSlug && !isIOS && !isInstallable && (isScopeMismatch || isBootedInDifferentScope),
  );

  const isMinimal = appearance === 'minimal' && !isFull;
  const customHex = isValidHexColor(accentColor) ? accentColor : undefined;
  const customStyle = isMinimal
    ? customHex
      ? { color: customHex }
      : undefined
    : customHex && isFull
      ? {
          backgroundColor: `${customHex}14`,
          borderColor: `${customHex}55`,
          color: customHex,
        }
      : customHex
        ? {
            borderColor: `${customHex}55`,
            color: customHex,
            backgroundColor: `${customHex}10`,
          }
        : undefined;

  const baseBtnClass = isFull
    ? 'w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-teal-700/35 dark:border-teal-400/45 bg-teal-50 dark:bg-teal-950/45 px-4 py-2.5 text-sm font-bold text-teal-800 dark:text-teal-200 hover:border-teal-700/70 transition-colors cursor-pointer'
    : isMinimal
      ? 'inline-flex items-center justify-center gap-1.5 min-h-[34px] rounded-lg px-2.5 py-1.5 text-xs font-bold text-teal-800 dark:text-teal-200 hover:bg-slate-100/90 dark:hover:bg-slate-800/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
      : iconOnlyOnMobile
        ? 'inline-flex items-center justify-center w-9 h-9 rounded-xl border border-teal-700/35 dark:border-teal-400/45 bg-teal-50 dark:bg-teal-950/45 p-0 text-xs font-bold text-teal-800 dark:text-teal-200 hover:border-teal-700/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer'
        : 'inline-flex items-center justify-center gap-1.5 min-h-[36px] rounded-xl border border-teal-700/35 dark:border-teal-400/45 bg-teal-50 dark:bg-teal-950/45 px-3 py-1.5 text-xs font-bold text-teal-800 dark:text-teal-200 hover:border-teal-700/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer';

  const handleAction = async () => {
    onTrigger?.();
    if (isInstallable) {
      try {
        const accepted = await install();
        if (accepted) return;
      } catch {
        // Fallback smoothly to guided install popup if native prompt cannot run
      }
    }
    playUiSound('open');
    setShowGuide(true);
  };

  const handleOpenDedicatedInstallPage = async () => {
    if (!cleanSlug || typeof window === 'undefined') return;
    try {
      await onPrepareStandaloneInstall?.();
    } catch {
      // Non-fatal
    }
    window.location.assign(`/business/${cleanSlug}?install=1`);
  };

  const handleCopySubdomain = () => {
    if (!tenantSubdomain || typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard
      .writeText(`https://${tenantSubdomain}`)
      .then(() => {
        playUiSound('copy');
        setCopiedLink(true);
        window.setTimeout(() => setCopiedLink(false), 1800);
      })
      .catch(() => undefined);
  };

  const guideModal =
    showGuide && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="kk-modal-backdrop fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`راهنمای نصب ${appName ?? 'کی خالیه'}`}
            onClick={() => {
              playUiSound('close');
              setShowGuide(false);
            }}
          >
            <div
              className="relative kk-modal-pop kk-surface-elevated kk-popup-halo kk-popup-inner-stagger w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 p-5 space-y-4 text-right overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <span aria-hidden="true" className="kk-popup-aura-ring" />
              <div className="flex items-center justify-between border-b border-slate-300/70 dark:border-slate-700 pb-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Smartphone className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
                  <h2 className="text-sm font-black text-slate-900 dark:text-slate-50 truncate">
                    {appName ? `نصب مستقل «${appName}»` : 'نصب وب‌اپلیکیشن «کی خالیه»'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playUiSound('close');
                    setShowGuide(false);
                  }}
                  aria-label="بستن"
                  className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-700 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isInstallable && cleanSlug && (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-50/80 dark:bg-emerald-950/40 p-3 space-y-2.5">
                  <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200 leading-5">
                    نسخه مستقل اپلیکیشن «{shortName}» آماده نصب است.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void install().then((ok) => {
                        if (ok) setShowGuide(false);
                      });
                    }}
                    style={
                      customHex
                        ? { backgroundColor: customHex, color: getContrastTextForHex(customHex) }
                        : undefined
                    }
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>نصب مستقیم اپلیکیشن «{shortName}»</span>
                  </button>
                </div>
              )}

              {needsStandaloneReload && (
                <div className="rounded-xl border border-teal-700/35 dark:border-blue-400/40 bg-teal-50/80 dark:bg-blue-950/35 p-3 space-y-2.5">
                  <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 leading-5">
                    برای اینکه به‌جای پلتفرم «کی خالیه»، اپلیکیشن مستقل «{appName ?? shortName}» نصب شود، صفحه را در آدرس اختصاصی خودش باز کنید:
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleOpenDedicatedInstallPage()}
                    style={
                      customHex
                        ? { backgroundColor: customHex, color: getContrastTextForHex(customHex) }
                        : undefined
                    }
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>ورود به صفحه مستقل نصب «{shortName}»</span>
                  </button>
                </div>
              )}

              {tenantSubdomain && (
                <div className="kk-box-sub rounded-xl p-3 space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    آدرس مستقیم اپلیکیشن این کسب‌وکار:
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span dir="ltr" className="font-mono-num text-xs font-bold text-teal-700 dark:text-blue-300 truncate">
                      https://{tenantSubdomain}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopySubdomain}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-bold cursor-pointer shrink-0"
                    >
                      {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedLink ? 'کپی شد' : 'کپی'}</span>
                    </button>
                  </div>
                </div>
              )}

              <ol className="divide-y divide-slate-200 dark:divide-slate-800 text-xs leading-6 text-slate-700 dark:text-slate-300">
                {isIOS ? (
                  <>
                    <li className="py-3 flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-teal-700/15 dark:bg-teal-400/20 text-teal-800 dark:text-teal-200 font-black inline-flex items-center justify-center shrink-0">
                        ۱
                      </span>
                      <span>
                        در نوار پایین مرورگر <strong>Safari</strong> دکمه{' '}
                        <span className="inline-flex items-center gap-1 font-bold text-teal-800 dark:text-teal-300">
                          Share <Share className="w-3.5 h-3.5" />
                        </span>{' '}
                        را لمس کنید.
                      </span>
                    </li>
                    <li className="py-3 flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-teal-700/15 dark:bg-teal-400/20 text-teal-800 dark:text-teal-200 font-black inline-flex items-center justify-center shrink-0">
                        ۲
                      </span>
                      <span>
                        گزینه <strong>Add to Home Screen</strong> را بزنید تا آیکون مستقیم «{shortName}» روی گوشی نصب شود.
                      </span>
                    </li>
                  </>
                ) : (
                  <>
                    <li className="py-3 flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-teal-700/15 dark:bg-teal-400/20 text-teal-800 dark:text-teal-200 font-black inline-flex items-center justify-center shrink-0">
                        ۱
                      </span>
                      <span>
                        در مرورگر <strong>Chrome / Edge</strong> منوی{' '}
                        <span className="inline-flex items-center font-bold">
                          سه نقطه <MoreVertical className="w-3.5 h-3.5" />
                        </span>{' '}
                        یا آیکون نصب در نوار آدرس را بزنید.
                      </span>
                    </li>
                    <li className="py-3 flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-lg bg-teal-700/15 dark:bg-teal-400/20 text-teal-800 dark:text-teal-200 font-black inline-flex items-center justify-center shrink-0">
                        ۲
                      </span>
                      <span>
                        گزینه <strong>نصب برنامه (Install App)</strong> یا{' '}
                        <strong>افزودن به صفحه اصلی</strong> را تایید کنید؛ از این پس بدون نیاز به جستجو در مرورگر، مستقیم وارد همین وب‌اپ می‌شوید.
                      </span>
                    </li>
                  </>
                )}
              </ol>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={() => void handleAction()}
        aria-label={buttonLabel}
        title={buttonLabel}
        style={customStyle}
        className={`${baseBtnClass} whitespace-nowrap shrink-0 ${className}`}
      >
        <Download className="w-4 h-4 shrink-0" strokeWidth={2} />
        <span
          className={`${iconOnlyOnMobile ? 'sr-only' : ''} whitespace-nowrap text-[11px] sm:text-xs`}
        >
          {buttonLabel}
        </span>
      </button>
      {guideModal}
    </>
  );
}
