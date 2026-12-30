import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileImage, Lock, Printer, QrCode } from 'lucide-react';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { Tenant } from '@/src/types/contracts';
import {
  downloadQrPosterPng,
  downloadQrSvgFile,
  encodeQrMatrix,
} from '@/src/lib/qrCode';
import {
  getContrastTextForHex,
  hexToRgba,
  resolveTenantAccentHex,
} from '@/src/lib/categoryDecor';
import { ThemePresetId } from '@/src/types/contracts';
import { TOPIC_STYLES } from '@/src/lib/topicColors';

interface TenantQrPosterCardProps {
  tenant: Tenant;
  categoryName?: string;
  fallbackPreset?: ThemePresetId;
  isFeatureEnabled: boolean;
  onUpgradePlan?: () => void;
  compact?: boolean;
}

export function TenantQrPosterCard({
  tenant,
  categoryName,
  fallbackPreset,
  isFeatureEnabled,
  onUpgradePlan,
  compact = false,
}: TenantQrPosterCardProps) {
  const [copiedUrl, setCopiedUrl] = useState(false);

  const subdomainLabel = `${tenant.slug}.keykhalie.ir`;
  const targetUrl = `https://${subdomainLabel}`;
  const accentHex = resolveTenantAccentHex(
    tenant.accentOverride,
    tenant.themePresetOverride,
    fallbackPreset,
  );
  const accentTextHex = getContrastTextForHex(accentHex);
  const solidAccentStyle = {
    backgroundColor: accentHex,
    color: accentTextHex,
    borderColor: accentHex,
  };
  const softAccentStyle = {
    backgroundColor: hexToRgba(accentHex, 0.1),
    borderColor: hexToRgba(accentHex, 0.4),
    color: accentHex,
  };

  const qr = useMemo(() => encodeQrMatrix(targetUrl), [targetUrl]);

  const handleCopy = () => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard
      .writeText(targetUrl)
      .then(() => {
        setCopiedUrl(true);
        window.setTimeout(() => setCopiedUrl(false), 1800);
      })
      .catch(() => undefined);
  };

  if (!isFeatureEnabled) {
    return (
      <div className="kk-surface rounded-2xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.amber.iconBox}`}>
            <Lock className="w-5 h-5" />
          </span>
          <div className="space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50">
              کد QR اختصاصی و پوستر پذیرش
            </h2>
            <p className="text-xs leading-6 text-slate-600 dark:text-slate-300">
              ساخت کد QR آماده چاپ برای میز پذیرش، ویترین مغازه و اسکن مستقیم صفحه رزرو در پلن «حرفه‌ای» و «رشد» فعال است.
            </p>
          </div>
        </div>
        {onUpgradePlan && (
          <button
            type="button"
            onClick={onUpgradePlan}
            style={solidAccentStyle}
            className="rounded-xl px-5 py-2.5 text-xs font-bold cursor-pointer hover:opacity-90 transition-opacity"
          >
            مشاهده و ارتقای پلن برای فعال‌سازی کد QR
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`kk-surface rounded-2xl ${compact ? 'p-4 space-y-4' : 'p-5 sm:p-6 space-y-6'}`}
    >
      {!compact && (
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-start gap-3">
            <span
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={solidAccentStyle}
            >
              <QrCode className="w-5 h-5" />
            </span>
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
                کد QR اختصاصی ویترین و میز پذیرش
              </h2>
              <FieldInfoPopover
                title="کد QR اختصاصی ویترین"
                description={`مشتریان با اسکن این کد مستقیم وارد صفحه رزرو و نصب وب‌اپ «${tenant.name}» می‌شوند.`}
              />
            </div>
          </div>
        </div>
      )}

      <div className={`grid grid-cols-1 ${compact ? '' : 'md:grid-cols-12'} gap-5 items-center`}>
        {/* Printable Poster Mockup Preview */}
        <div
          className={`${compact ? '' : 'md:col-span-5'} rounded-2xl border border-slate-200 dark:border-slate-700 bg-white text-slate-900 overflow-hidden shadow-sm`}
        >
          <div
            className="px-4 py-3 text-center space-y-0.5"
            style={solidAccentStyle}
          >
            <div className="text-sm font-black break-words leading-snug">{tenant.name}</div>
            {categoryName && (
              <div className="text-[11px] opacity-90 break-words leading-snug">{categoryName}</div>
            )}
          </div>

          <div className="p-5 flex flex-col items-center gap-3 bg-white">
            {/* Pure SVG QR Code strictly on crisp white quiet-zone for universal camera scan */}
            <div className="p-2.5 rounded-xl border border-slate-200 bg-white">
              <svg
                viewBox={`0 0 ${qr.size + 4} ${qr.size + 4}`}
                className={`${compact ? 'w-36 h-36' : 'w-44 h-44'} block`}
                shapeRendering="crispEdges"
                role="img"
                aria-label={`کد QR صفحه اختصاصی ${tenant.name}`}
              >
                <rect width={qr.size + 4} height={qr.size + 4} fill="#FFFFFF" />
                {qr.modules.map((row, r) =>
                  row.map((dark, c) =>
                    dark ? (
                      <rect
                        key={`${r}-${c}`}
                        x={c + 2}
                        y={r + 2}
                        width={1}
                        height={1}
                        fill="#0F172A"
                      />
                    ) : null,
                  ),
                )}
              </svg>
            </div>

            <div className="text-center space-y-1">
              <div className="text-xs font-extrabold text-slate-900">
                اسکن کنید و آنلاین نوبت بگیرید
              </div>
              <div
                className="text-xs font-mono-num font-bold"
                dir="ltr"
                style={{ color: accentHex }}
              >
                {subdomainLabel}
              </div>
            </div>
          </div>
        </div>

        {/* Actions & Guide */}
        <div className={`${compact ? '' : 'md:col-span-7'} space-y-4`}>
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
              لینک مستقیم مقصد QR
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs">
              <span className="font-mono-num text-slate-800 dark:text-slate-200 truncate" dir="ltr">
                {targetUrl}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                style={copiedUrl ? undefined : softAccentStyle}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold shrink-0 cursor-pointer transition-opacity hover:opacity-85 ${
                  copiedUrl
                    ? 'border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                    : ''
                }`}
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'کپی شد' : 'کپی لینک'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                downloadQrPosterPng({
                  url: targetUrl,
                  businessName: tenant.name,
                  categoryName,
                  subdomainLabel,
                  slug: tenant.slug,
                  accentHex,
                })
              }
              style={solidAccentStyle}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold cursor-pointer hover:opacity-90 transition-opacity"
            >
              <FileImage className="w-4 h-4 shrink-0" />
              <span>دانلود پوستر چاپی (PNG)</span>
            </button>

            <button
              type="button"
              onClick={() => downloadQrSvgFile(targetUrl, tenant.slug)}
              style={softAccentStyle}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold cursor-pointer hover:opacity-85 transition-opacity"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>دانلود وکتور (SVG)</span>
            </button>

            {!compact && (
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== 'undefined') window.print();
                }}
                style={{ borderColor: hexToRgba(accentHex, 0.3) }}
                className="sm:col-span-2 min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl border bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 px-4 py-2 text-xs font-semibold cursor-pointer transition-colors"
              >
                <Printer className="w-4 h-4 shrink-0" style={{ color: accentHex }} />
                <span>چاپ مستقیم کارت میز پذیرش</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
