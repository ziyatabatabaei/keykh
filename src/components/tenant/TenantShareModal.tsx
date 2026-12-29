import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Mail,
  MessageCircle,
  MessageSquare,
  QrCode,
  Send,
  Share2,
  X,
} from 'lucide-react';
import { SafeImage } from '@/src/components/ui/SafeImage';
import { downloadQrSvgFile, encodeQrMatrix } from '@/src/lib/qrCode';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { playUiSound } from '@/src/lib/soundEffects';

interface TenantShareModalProps {
  open: boolean;
  onClose: () => void;
  businessName: string;
  tagline?: string;
  slug: string;
  logoImage?: string;
  logoText?: string;
  cityLabel?: string;
}

export function TenantShareModal({
  open,
  onClose,
  businessName,
  tagline,
  slug,
  logoImage,
  logoText,
  cityLabel,
}: TenantShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [nativeShared, setNativeShared] = useState(false);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') {
      return `https://keykhalie.ir/business/${slug}`;
    }
    return `${window.location.origin}/business/${encodeURIComponent(slug)}`;
  }, [slug]);

  const shareText = useMemo(
    () =>
      `رزرو آنلاین در «${businessName}»${cityLabel ? ` (${cityLabel})` : ''} از طریق کی خالیه:`,
    [businessName, cityLabel],
  );

  const qrMatrix = useMemo(() => {
    if (!open || !showQr) return null;
    try {
      return encodeQrMatrix(shareUrl);
    } catch {
      return null;
    }
  }, [open, showQr, shareUrl]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playUiSound('close');
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const input = document.createElement('input');
        input.value = shareUrl;
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        input.remove();
      }
      playUiSound('copy');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: businessName,
        text: shareText,
        url: shareUrl,
      });
      setNativeShared(true);
      window.setTimeout(() => setNativeShared(false), 2000);
    } catch {
      // User dismissed share sheet
    }
  };

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedFull = encodeURIComponent(`${shareText}\n${shareUrl}`);
  const encodedText = encodeURIComponent(shareText);

  const channels = [
    {
      id: 'whatsapp',
      label: 'واتساپ',
      href: `https://wa.me/?text=${encodedFull}`,
      icon: <MessageCircle className="w-5 h-5" />,
      color: 'bg-emerald-600/12 text-emerald-700 dark:text-emerald-300 border-emerald-600/25',
    },
    {
      id: 'telegram',
      label: 'تلگرام',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      icon: <Send className="w-5 h-5" />,
      color: 'bg-sky-600/12 text-sky-700 dark:text-sky-300 border-sky-600/25',
    },
    {
      id: 'eitaa',
      label: 'ایتا',
      href: `https://eitaa.com/share/url?url=${encodedUrl}&text=${encodedText}`,
      icon: <Share2 className="w-5 h-5" />,
      color: 'bg-amber-600/12 text-amber-800 dark:text-amber-300 border-amber-600/25',
    },
    {
      id: 'sms',
      label: 'پیامک',
      href: `sms:?body=${encodedFull}`,
      icon: <MessageSquare className="w-5 h-5" />,
      color: 'bg-teal-600/12 text-teal-700 dark:text-teal-300 border-teal-600/25',
    },
    {
      id: 'email',
      label: 'ایمیل',
      href: `mailto:?subject=${encodeURIComponent(businessName)}&body=${encodedFull}`,
      icon: <Mail className="w-5 h-5" />,
      color: 'bg-slate-600/12 text-slate-700 dark:text-slate-200 border-slate-400/40',
    },
  ];

  return (
    <MotionPortalModal
      isOpen={open}
      onClose={onClose}
      variant="sheet"
      openSound="share"
      ariaLabel={`اشتراک‌گذاری ${businessName}`}
      backdropClassName="kk-modal-backdrop fixed inset-0 z-[92] bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      panelClassName="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      panelStyle={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
    >
      <div className="pt-2.5 sm:pt-4 pb-3.5 px-5 border-b border-slate-200 dark:border-slate-800 space-y-2">
        <div className="sm:hidden w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto" aria-hidden="true" />
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
            اشتراک‌گذاری صفحه کسب‌وکار
          </h3>
          <button
            type="button"
            onClick={() => {
              playUiSound('close');
              onClose();
            }}
            aria-label="بستن پنجره اشتراک‌گذاری"
            className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

        <div className="p-5 space-y-5">
          {/* Business preview header */}
          <div className="flex items-center gap-3.5 pb-4 border-b border-slate-200/80 dark:border-slate-800">
            <div className="w-12 h-12 rounded-full overflow-hidden border border-slate-300/80 dark:border-slate-700 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-300 flex items-center justify-center text-base font-extrabold shrink-0">
              {logoImage ? (
                <SafeImage src={logoImage} alt={businessName} className="w-full h-full object-cover" />
              ) : (
                logoText || businessName.slice(0, 1)
              )}
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="text-sm font-extrabold leading-snug text-slate-900 dark:text-slate-50 break-words">
                {businessName}
              </div>
              {tagline && (
                <p className="text-xs leading-5 text-slate-500 dark:text-slate-400 break-words">
                  {tagline}
                </p>
              )}
            </div>
          </div>

          {/* Copy link row */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              لینک مستقیم صفحه رزرو
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                dir="ltr"
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 min-h-[42px] rounded-xl border border-slate-300/90 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-800 dark:text-slate-200 font-mono-num"
              />
              <button
                type="button"
                onClick={handleCopy}
                className={`min-h-[42px] px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 hover:bg-teal-800 dark:hover:bg-teal-400'
                }`}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'کپی شد' : 'کپی لینک'}</span>
              </button>
            </div>
          </div>

          {/* Channel buttons */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
              ارسال سریع از طریق
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {channels.map((ch) => (
                <a
                  key={ch.id}
                  href={ch.href}
                  target={ch.href.startsWith('http') ? '_blank' : undefined}
                  rel={ch.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="flex flex-col items-center gap-1.5 py-2.5 px-1.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-600/50 dark:hover:border-teal-400/50 transition-colors text-center"
                >
                  <span
                    className={`w-10 h-10 rounded-full border flex items-center justify-center ${ch.color}`}
                  >
                    {ch.icon}
                  </span>
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    {ch.label}
                  </span>
                </a>
              ))}
            </div>
          </div>

          {/* Native share + QR toggle */}
          <div className="flex items-center gap-2 pt-1">
            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="flex-1 min-h-[42px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center justify-center gap-1.5 cursor-pointer hover:border-teal-600/50"
              >
                {nativeShared ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
                <span>{nativeShared ? 'ارسال شد' : 'اشتراک با گوشی'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowQr((prev) => !prev)}
              className={`flex-1 min-h-[42px] rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                showQr
                  ? 'border-teal-700 dark:border-teal-400 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-teal-600/50'
              }`}
            >
              <QrCode className="w-4 h-4" />
              <span>{showQr ? 'بستن کد QR' : 'نمایش کد QR'}</span>
            </button>
          </div>

          {/* Inline QR preview rendered with pure SVG */}
          {showQr && qrMatrix && (
            <div className="flex flex-col items-center gap-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-sm">
                <svg
                  width={168}
                  height={168}
                  viewBox={`0 0 ${qrMatrix.size + 4} ${qrMatrix.size + 4}`}
                  role="img"
                  aria-label={`کد QR صفحه ${businessName}`}
                >
                  <rect width={qrMatrix.size + 4} height={qrMatrix.size + 4} fill="#ffffff" />
                  {qrMatrix.modules.map((row, r) =>
                    row.map((on, c) =>
                      on ? (
                        <rect
                          key={`${r}-${c}`}
                          x={c + 2}
                          y={r + 2}
                          width={1}
                          height={1}
                          fill="#0f172a"
                        />
                      ) : null,
                    ),
                  )}
                </svg>
              </div>
              <button
                type="button"
                onClick={() => downloadQrSvgFile(shareUrl, slug)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>دانلود فایل کد QR (SVG)</span>
              </button>
            </div>
          )}
        </div>
    </MotionPortalModal>
  );
}
