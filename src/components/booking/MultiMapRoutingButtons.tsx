import { CSSProperties, memo, useMemo, useState } from 'react';
import { ExternalLink, MapPin, Navigation, X } from 'lucide-react';
import { buildMapNavigationLinks } from '@/src/lib/mapLinks';
import { MotionPortalModal } from '@/src/components/ui/MotionPrimitives';

interface MultiMapRoutingButtonsProps {
  lat: number;
  lng: number;
  tenantName: string;
  address?: string;
  variant?: 'grid' | 'trigger';
  triggerClassName?: string;
  triggerStyle?: CSSProperties;
  iconStyle?: CSSProperties;
  compactIconOnly?: boolean;
  ariaLabel?: string;
}

export const MultiMapRoutingButtons = memo(function MultiMapRoutingButtons({
  lat,
  lng,
  tenantName,
  address,
  variant = 'grid',
  triggerClassName = '',
  triggerStyle,
  iconStyle,
  compactIconOnly = false,
  ariaLabel = 'مسیریابی روی نقشه (نشان، بلد، ویز، گوگل‌مپ)',
}: MultiMapRoutingButtonsProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const providers = useMemo(
    () => buildMapNavigationLinks(lat, lng, tenantName),
    [lat, lng, tenantName],
  );

  if (providers.length === 0) return null;

  if (variant === 'grid') {
    return (
      <div className="w-full space-y-1.5">
        <div className="text-[10.5px] font-bold text-slate-500 dark:text-slate-400">
          مسیریابی با نقشه دلخواه:
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {providers.map((p) => (
            <a
              key={p.id}
              href={p.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1.5 text-[11px] font-bold text-slate-800 dark:text-slate-100 hover:border-teal-600 dark:hover:border-blue-400 transition-colors whitespace-nowrap"
            >
              <Navigation className="w-3 h-3 text-teal-700 dark:text-blue-400 shrink-0" />
              <span>{p.shortLabel}</span>
            </a>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setModalOpen(true)}
        aria-label={ariaLabel}
        style={triggerStyle}
        className={triggerClassName}
      >
        <Navigation
          className={compactIconOnly ? 'w-4 h-4' : 'w-3.5 h-3.5 shrink-0'}
          style={iconStyle}
        />
        {!compactIconOnly && <span>مسیریابی</span>}
      </button>

      <MotionPortalModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        ariaLabel={`انتخاب مسیریاب برای ${tenantName}`}
        panelClassName="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-50">
              انتخاب برنامه مسیریابی
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 break-words leading-5">
              {tenantName}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            aria-label="بستن"
            className="w-8 h-8 rounded-xl inline-flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {address && (
            <div className="flex items-start gap-2 text-xs leading-5 text-slate-600 dark:text-slate-300 pb-3 border-b border-slate-100 dark:border-slate-800">
              <MapPin className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0 mt-0.5" />
              <span className="break-words">{address}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            {providers.map((p) => (
              <a
                key={p.id}
                href={p.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setModalOpen(false)}
                className="min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/60 hover:border-teal-600 dark:hover:border-blue-400 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-extrabold text-slate-900 dark:text-slate-100 transition-colors"
              >
                <span>{p.label}</span>
                <ExternalLink className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </MotionPortalModal>
    </>
  );
});
