import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Check, Link2, MessageCircle, MoreHorizontal, Send, Share2, X } from 'lucide-react';
import { AnimatePresence, m } from '@/src/components/ui/MotionPrimitives';
import { KK_SPRING_SNAPPY, prefersReducedMotion } from '@/src/lib/motionTokens';
import { playUiSound } from '@/src/lib/soundEffects';

export interface ShareBloomButtonProps {
  url: string;
  title: string;
  variant?: 'overlay' | 'inline';
  label?: string;
  isCustomBg?: boolean;
  headingStyle?: CSSProperties;
  iconColor?: string;
  onOpenFullModal: () => void;
  className?: string;
}

/**
 * Compact Share Bloom action button expanding 4 lightweight satellite share orbs
 * (Copy link, WhatsApp, Telegram, Full share/QR sheet) with GPU spring motion.
 * Avoids heavy global SVG gooey filters and preserves crisp WCAG contrast.
 */
export function ShareBloomButton({
  url,
  title,
  variant = 'inline',
  label = 'اشتراک‌گذاری',
  isCustomBg = false,
  headingStyle,
  iconColor,
  onOpenFullModal,
  className = '',
}: ShareBloomButtonProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const reduced = prefersReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playUiSound('close');
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const safeUrl = url.startsWith('http://') || url.startsWith('https://') ? url : '';
  const shareText = encodeURIComponent(`${title}\n${safeUrl}`);
  const waHref = safeUrl ? `https://wa.me/?text=${shareText}` : '';
  const tgHref = safeUrl
    ? `https://t.me/share/url?url=${encodeURIComponent(safeUrl)}&text=${encodeURIComponent(title)}`
    : '';

  const handleCopy = async () => {
    playUiSound('copy', { pan: 0.12 });
    try {
      if (safeUrl && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(safeUrl);
      }
      setCopied(true);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        setOpen(false);
      }, 1100);
    } catch {
      setOpen(false);
      onOpenFullModal();
    }
  };

  const orbBase =
    'w-9 h-9 rounded-full border border-slate-300/90 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 shadow-lg inline-flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer';

  const triggerClass =
    variant === 'overlay'
      ? 'w-8 h-8 rounded-full bg-slate-950/55 backdrop-blur-md text-white ring-1 ring-white/15 flex items-center justify-center cursor-pointer active:scale-95 transition-transform'
      : `min-h-[34px] inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          isCustomBg
            ? 'hover:bg-white/15'
            : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100/90 dark:hover:bg-slate-800/70'
        }`;

  return (
    <div ref={rootRef} className={`relative inline-flex items-center ${className}`}>
      <button
        type="button"
        onClick={() => {
          playUiSound(open ? 'close' : 'share');
          setOpen((v) => !v);
        }}
        aria-label={open ? 'بستن گزینه‌های اشتراک‌گذاری' : `اشتراک‌گذاری صفحه ${title}`}
        aria-expanded={open}
        aria-haspopup="menu"
        style={variant === 'inline' && isCustomBg ? headingStyle : undefined}
        className={triggerClass}
      >
        {open ? (
          <X
            className={variant === 'overlay' ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'}
            style={variant === 'inline' ? { color: iconColor } : undefined}
          />
        ) : (
          <Share2
            className={variant === 'overlay' ? 'w-3.5 h-3.5 shrink-0' : 'w-4 h-4 shrink-0'}
            style={variant === 'inline' ? { color: iconColor } : undefined}
          />
        )}
        {variant === 'inline' && <span>{label}</span>}
      </button>

      <AnimatePresence>
        {open && (
          <m.div
            role="menu"
            aria-label="گزینه‌های اشتراک‌گذاری سریع"
            initial={reduced ? { opacity: 1 } : { opacity: 0, scale: 0.78, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: -4 }}
            transition={KK_SPRING_SNAPPY}
            className={`absolute top-[calc(100%+8px)] ${
              variant === 'overlay' ? 'left-0' : 'left-1/2 -translate-x-1/2'
            } z-40 flex items-center gap-1.5 rounded-full border border-slate-300/80 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md p-1.5 shadow-xl`}
          >
            <m.button
              type="button"
              role="menuitem"
              onClick={handleCopy}
              initial={reduced ? false : { scale: 0.65, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ ...KK_SPRING_SNAPPY, delay: reduced ? 0 : 0.02 }}
              title="کپی لینک صفحه"
              aria-label="کپی لینک صفحه"
              className={`${orbBase} ${
                copied
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  : 'hover:border-teal-600 dark:hover:border-blue-400 hover:text-teal-700 dark:hover:text-blue-300'
              }`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
            </m.button>

            {waHref && (
              <m.a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                onClick={() => {
                  playUiSound('tap');
                  setOpen(false);
                }}
                initial={reduced ? false : { scale: 0.65, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ ...KK_SPRING_SNAPPY, delay: reduced ? 0 : 0.05 }}
                title="اشتراک در واتساپ"
                aria-label="اشتراک در واتساپ"
                className={`${orbBase} hover:border-emerald-600 hover:text-emerald-700 dark:hover:text-emerald-400`}
              >
                <MessageCircle className="w-4 h-4" />
              </m.a>
            )}

            {tgHref && (
              <m.a
                href={tgHref}
                target="_blank"
                rel="noopener noreferrer"
                role="menuitem"
                onClick={() => {
                  playUiSound('tap');
                  setOpen(false);
                }}
                initial={reduced ? false : { scale: 0.65, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ ...KK_SPRING_SNAPPY, delay: reduced ? 0 : 0.08 }}
                title="اشتراک در تلگرام"
                aria-label="اشتراک در تلگرام"
                className={`${orbBase} hover:border-blue-600 hover:text-blue-700 dark:hover:text-blue-400`}
              >
                <Send className="w-4 h-4" />
              </m.a>
            )}

            <m.button
              type="button"
              role="menuitem"
              onClick={() => {
                playUiSound('open');
                setOpen(false);
                onOpenFullModal();
              }}
              initial={reduced ? false : { scale: 0.65, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ ...KK_SPRING_SNAPPY, delay: reduced ? 0 : 0.11 }}
              title="کارت اشتراک و گزینه‌های بیشتر"
              aria-label="کارت اشتراک و گزینه‌های بیشتر"
              className={`${orbBase} hover:border-teal-600 dark:hover:border-blue-400 hover:text-teal-700 dark:hover:text-blue-300`}
            >
              <MoreHorizontal className="w-4 h-4" />
            </m.button>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
