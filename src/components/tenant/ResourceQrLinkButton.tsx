import { memo, useMemo, useState } from 'react';
import { Check, Copy, Download, FileImage, QrCode, X } from 'lucide-react';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';
import { buildResourceQrUrl } from '@/src/lib/phase4Helpers';
import { buildQrSvgMarkup, downloadQrPosterPng, downloadQrSvgFile } from '@/src/lib/qrCode';
import { playUiSound } from '@/src/lib/soundEffects';

interface ResourceQrLinkButtonProps {
  tenantName: string;
  tenantSlug: string;
  resourceId: string;
  resourceName: string;
  accentHex?: string;
}

export const ResourceQrLinkButton = memo(function ResourceQrLinkButton({
  tenantName,
  tenantSlug,
  resourceId,
  resourceName,
  accentHex = '#0F766E',
}: ResourceQrLinkButtonProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const qrUrl = useMemo(
    () => buildResourceQrUrl(tenantSlug, resourceId),
    [tenantSlug, resourceId],
  );

  const qrDataUri = useMemo(() => {
    if (!open) return '';
    const svg = buildQrSvgMarkup(qrUrl, { fgColor: '#0F172A', bgColor: '#FFFFFF', quietZone: 3 });
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }, [open, qrUrl]);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(qrUrl).catch(() => undefined);
    }
    playUiSound('success');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <>
      <button
        type="button"
        aria-label={`QR اختصاصی ${resourceName}`}
        title={`QR اختصاصی ${resourceName}`}
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1.5 text-slate-700 dark:text-slate-300 hover:border-teal-700 dark:hover:border-blue-400 cursor-pointer"
      >
        <QrCode className="w-3.5 h-3.5" />
        <span>QR</span>
      </button>

      <MotionPortalModal
        isOpen={open}
        onClose={() => setOpen(false)}
        role="dialog"
        ariaLabelledBy={`kk-res-qr-${resourceId}`}
        backdropClassName="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        panelClassName="w-full max-w-sm rounded-2xl kk-popup-aura"
      >
        <div
          data-tone="default"
          className="kk-popup-aura-inner kk-popup-inner-stagger rounded-[14px] bg-white dark:bg-slate-900 p-5 space-y-4 text-right"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-0.5">
              <h3
                id={`kk-res-qr-${resourceId}`}
                className="text-sm font-extrabold text-slate-900 dark:text-slate-50 break-words"
              >
                QR اختصاصی «{resourceName}»
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                اسکن این کد مستقیماً همین میز/دستگاه/متخصص را در صفحه رزرو انتخاب می‌کند.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="بستن"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex justify-center py-2">
            {qrDataUri && (
              <img
                src={qrDataUri}
                alt={`کد QR رزرو مستقیم ${resourceName}`}
                className="w-48 h-48 rounded-xl border border-slate-200 dark:border-slate-700 bg-white p-2"
              />
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              dir="ltr"
              value={qrUrl}
              className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-2 text-[11px] font-mono-num text-slate-700 dark:text-slate-200"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'کپی شد' : 'کپی'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => downloadQrSvgFile(qrUrl, `${tenantSlug}-${resourceId}`)}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>دانلود SVG</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadQrPosterPng({
                  url: qrUrl,
                  businessName: `${tenantName} · ${resourceName}`,
                  categoryName: 'رزرو مستقیم با اسکن QR',
                  subdomainLabel: `${tenantSlug}.keykhalie.ir`,
                  slug: `${tenantSlug}-${resourceId}`,
                  accentHex,
                })
              }
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3 py-2 text-xs font-bold cursor-pointer"
            >
              <FileImage className="w-3.5 h-3.5" />
              <span>پوستر PNG</span>
            </button>
          </div>
        </div>
      </MotionPortalModal>
    </>
  );
});
