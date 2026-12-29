import { useEffect, useRef, useState } from 'react';
import {
  ChevronUp,
  ExternalLink,
  Headphones,
  Instagram,
  LifeBuoy,
  Mail,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Send,
  X,
} from 'lucide-react';
import { SUPPORT_CHANNELS, SupportChannel } from '@/src/data/landingContent';
import { sanitizeSafeHref } from '@/src/lib/security';
import { getContrastTextForHex, hexToRgba, isValidHexColor } from '@/src/lib/categoryDecor';
import { playUiSound } from '@/src/lib/soundEffects';

export interface TenantFloatingChannel {
  id: string;
  type: 'phone' | 'instagram' | 'whatsapp' | 'telegram' | 'navigation' | 'link';
  label: string;
  href: string;
  external?: boolean;
}

export interface TenantFloatingContactContext {
  name: string;
  channels: TenantFloatingChannel[];
}

interface FloatingQuickActionProps {
  supportChannels?: SupportChannel[];
  hasStickyBookingBar?: boolean;
  accentHex?: string;
  tenantContact?: TenantFloatingContactContext;
  onJumpToMap: () => void;
  onOpenManagerTicket: () => void;
}

/**
 * Minimalist vertical floating support launcher (RTL bottom-left).
 * - Closed by default; bottom-left circular anchor stays strictly stationary (Headphones <-> X).
 * - On business profile pages (`tenantContact` provided), shows THAT business's contact links
 *   instead of global platform support channels and adopts the business's chosen accent color.
 */
export function FloatingQuickAction({
  supportChannels,
  hasStickyBookingBar = false,
  accentHex,
  tenantContact,
  onJumpToMap,
  onOpenManagerTicket,
}: FloatingQuickActionProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const isTenantScoped = Boolean(tenantContact);
  const globalChannels = (supportChannels ?? SUPPORT_CHANNELS).filter((c) => c.enabled);
  const safeAccent = isValidHexColor(accentHex) ? accentHex.trim() : undefined;
  const accentText = safeAccent ? getContrastTextForHex(safeAccent) : undefined;
  const accentSolidStyle = safeAccent
    ? { backgroundColor: safeAccent, color: accentText }
    : undefined;
  const accentShadowStyle = safeAccent
    ? {
        backgroundColor: safeAccent,
        color: accentText,
        boxShadow: `0 12px 28px -8px ${hexToRgba(safeAccent, 0.58)}`,
      }
    : undefined;

  const mobileBottomClass = hasStickyBookingBar
    ? 'bottom-[calc(10.1rem+env(safe-area-inset-bottom))] lg:bottom-6'
    : 'bottom-[calc(5.65rem+env(safe-area-inset-bottom))] lg:bottom-6';

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  const scrollToTop = () => {
    setOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderChannelIcon = (type: SupportChannel['type'] | TenantFloatingChannel['type']) => {
    switch (type) {
      case 'phone':
        return <Phone className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />;
      case 'email':
        return <Mail className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />;
      case 'telegram':
        return <Send className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />;
      case 'instagram':
        return <Instagram className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />;
      case 'whatsapp':
        return <MessageCircle className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />;
      case 'navigation':
        return <Navigation className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />;
      case 'link':
        return <ExternalLink className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />;
      case 'ticket':
      default:
        return <LifeBuoy className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />;
    }
  };

  const mobileLabelClass =
    'lg:hidden text-[12px] font-bold text-slate-900 dark:text-slate-50 bg-white/95 dark:bg-slate-900/95 border border-slate-300/90 dark:border-slate-700/90 px-3 py-1.5 rounded-xl shadow-lg whitespace-nowrap pointer-events-auto select-none';

  const rowIconBtnClass =
    'w-10 h-10 lg:w-full lg:h-9 lg:px-2.5 rounded-full lg:rounded-xl text-slate-700 dark:text-slate-200 bg-white/95 dark:bg-[#111827]/95 lg:bg-transparent lg:dark:bg-transparent border border-slate-300/85 dark:border-slate-700/85 lg:border-0 shadow-sm lg:shadow-none hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center lg:justify-start lg:gap-2.5 transition-colors cursor-pointer whitespace-nowrap shrink-0';

  const launcherTitle = isTenantScoped
    ? `ارتباط با ${tenantContact!.name}`
    : 'پشتیبانی';

  return (
    <>
      {open && (
        <div
          aria-hidden="true"
          onClick={() => {
            playUiSound('drawer-close', { pan: -0.65 });
            setOpen(false);
          }}
          className="fixed inset-0 z-[40] bg-slate-950/45 backdrop-blur-xs transition-opacity"
        />
      )}
      <div
        ref={rootRef}
        dir="ltr"
        className={`fixed ${mobileBottomClass} left-3 lg:left-5 z-[45] flex flex-col items-start transition-[bottom] duration-200`}
      >
        <div
          aria-hidden={!open}
          dir="ltr"
          className={`flex flex-col items-start gap-2 lg:gap-1 lg:rounded-2xl lg:bg-white/95 lg:dark:bg-[#111827]/95 lg:backdrop-blur-md lg:shadow-[0_18px_40px_-14px_rgba(15,23,42,0.28)] lg:dark:shadow-[0_18px_44px_-12px_rgba(0,0,0,0.65)] transition-all duration-200 origin-bottom-left ${
            open
              ? 'mb-2.5 lg:p-1.5 lg:border lg:border-slate-300/85 lg:dark:border-slate-700/85 opacity-100 translate-y-0 scale-100 pointer-events-auto lg:min-w-[188px]'
              : 'mb-0 p-0 h-0 border-0 opacity-0 translate-y-2 scale-95 pointer-events-none overflow-hidden'
          }`}
        >
          {/* Top scroll-to-top action */}
          <div className="flex items-center gap-2.5 lg:w-full">
            <button
              type="button"
              tabIndex={open ? 0 : -1}
              onClick={scrollToTop}
              aria-label="بازگشت به بالای صفحه"
              dir="rtl"
              style={accentSolidStyle}
              className={`w-10 h-10 lg:w-full lg:h-9 lg:px-2.5 rounded-2xl lg:rounded-xl shadow-sm lg:shadow-none inline-flex items-center justify-center lg:justify-start lg:gap-2.5 text-xs font-bold transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0 ${
                safeAccent
                  ? ''
                  : 'bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950'
              }`}
            >
              <ChevronUp className="w-4 h-4 shrink-0" strokeWidth={2.5} />
              <span className="hidden lg:inline">بازگشت به بالا</span>
            </button>
            <span className={mobileLabelClass}>بازگشت به بالا</span>
          </div>

          <span
            className="hidden lg:block w-full h-px bg-slate-200 dark:bg-slate-700/80 my-0.5"
            aria-hidden="true"
          />

          {isTenantScoped ? (
            <>
              <div
                dir="rtl"
                className="hidden lg:block w-full px-2.5 pt-0.5 pb-1 text-[10.5px] font-bold text-slate-500 dark:text-slate-400 truncate max-w-[196px]"
              >
                ارتباط با {tenantContact!.name}
              </div>

              {tenantContact!.channels.length === 0 ? (
                <div
                  dir="rtl"
                  className="text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white/95 dark:bg-slate-900/95 lg:bg-transparent lg:dark:bg-transparent border border-slate-300/80 dark:border-slate-700 lg:border-0 rounded-xl px-3 py-2 lg:px-2.5 lg:py-1.5 shadow-sm lg:shadow-none"
                >
                  اطلاعات تماس مستقیم ثبت نشده است.
                </div>
              ) : (
                tenantContact!.channels.map((ch) => (
                  <div key={ch.id} className="flex items-center gap-2.5 lg:w-full">
                    <a
                      href={sanitizeSafeHref(ch.href)}
                      target={ch.external ? '_blank' : undefined}
                      rel={ch.external ? 'noopener noreferrer' : undefined}
                      tabIndex={open ? 0 : -1}
                      onClick={() => setOpen(false)}
                      aria-label={ch.label}
                      dir="rtl"
                      className={rowIconBtnClass}
                    >
                      <span
                        className="inline-flex items-center justify-center shrink-0"
                        style={safeAccent ? { color: safeAccent } : undefined}
                      >
                        {renderChannelIcon(ch.type)}
                      </span>
                      <span className="hidden lg:inline text-xs font-semibold truncate">
                        {ch.label}
                      </span>
                    </a>
                    <span className={mobileLabelClass}>{ch.label}</span>
                  </div>
                ))
              )}
            </>
          ) : (
            <>
              {/* Quick map jump (global platform pages only) */}
              <div className="flex items-center gap-2.5 lg:w-full">
                <button
                  type="button"
                  tabIndex={open ? 0 : -1}
                  onClick={() => {
                    setOpen(false);
                    onJumpToMap();
                  }}
                  aria-label="نقشه کسب‌وکارهای اطراف"
                  dir="rtl"
                  className={`${rowIconBtnClass} hover:text-teal-700 dark:hover:text-blue-400`}
                >
                  <MapPin className="w-[18px] h-[18px] shrink-0" strokeWidth={1.85} />
                  <span className="hidden lg:inline text-xs font-semibold">جستجو روی نقشه</span>
                </button>
                <span className={mobileLabelClass}>نقشه اطراف</span>
              </div>

              {/* Dynamic platform support channels from Admin Dashboard */}
              {globalChannels.map((ch) => {
                if (ch.type === 'ticket') {
                  return (
                    <div key={ch.id} className="flex items-center gap-2.5 lg:w-full">
                      <button
                        type="button"
                        tabIndex={open ? 0 : -1}
                        onClick={() => {
                          setOpen(false);
                          onOpenManagerTicket();
                        }}
                        aria-label={ch.label}
                        dir="rtl"
                        className={`${rowIconBtnClass} hover:text-teal-700 dark:hover:text-blue-400`}
                      >
                        {renderChannelIcon(ch.type)}
                        <span className="hidden lg:inline text-xs font-semibold">{ch.label}</span>
                      </button>
                      <span className={mobileLabelClass}>{ch.label}</span>
                    </div>
                  );
                }

                return (
                  <div key={ch.id} className="flex items-center gap-2.5 lg:w-full">
                    <a
                      href={sanitizeSafeHref(ch.href)}
                      tabIndex={open ? 0 : -1}
                      onClick={() => setOpen(false)}
                      aria-label={ch.label}
                      dir="rtl"
                      className={`${rowIconBtnClass} hover:text-teal-700 dark:hover:text-blue-400`}
                    >
                      {renderChannelIcon(ch.type)}
                      <span className="hidden lg:inline text-xs font-semibold">{ch.label}</span>
                    </a>
                    <span className={mobileLabelClass}>{ch.label}</span>
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Stationary circular anchor button: Headphones (closed) <-> X (open) with zero position shift */}
        <button
          type="button"
          onClick={() => {
            setOpen((v) => {
              playUiSound(v ? 'drawer-close' : 'drawer-open', { pan: -0.65 });
              return !v;
            });
          }}
          aria-expanded={open}
          aria-label={open ? `بستن منوی ${launcherTitle}` : `باز کردن منوی ${launcherTitle}`}
          title={open ? 'بستن' : launcherTitle}
          style={!open ? accentShadowStyle : undefined}
          className={`w-11 h-11 rounded-full inline-flex items-center justify-center transition-all duration-200 cursor-pointer shrink-0 ${
            open
              ? 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.45)]'
              : safeAccent
                ? 'hover:opacity-90 ring-2 ring-white/85 dark:ring-slate-900'
                : 'bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 shadow-[0_12px_28px_-8px_rgba(15,118,110,0.6)] dark:shadow-[0_12px_28px_-8px_rgba(59,130,246,0.55)] ring-2 ring-white/85 dark:ring-slate-900'
          }`}
        >
          {open ? (
            <X className="w-5 h-5" strokeWidth={2.3} />
          ) : isTenantScoped ? (
            <Phone className="w-5 h-5" strokeWidth={2.1} />
          ) : (
            <Headphones className="w-5 h-5" strokeWidth={2.1} />
          )}
        </button>
      </div>
    </>
  );
}
