import { useMemo, useState } from 'react';
import { ChevronDown, HelpCircle, LifeBuoy, Mail, MessageCircle, Phone } from 'lucide-react';
import {
  FAQ_ENTRIES,
  FaqAudience,
  SUPPORT_CHANNELS,
  SupportChannel,
} from '@/src/data/landingContent';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import { sanitizeSafeHref } from '@/src/lib/security';
import { toPersianDigits } from '@/src/lib/booking';

interface FaqSectionProps {
  title?: string;
  subtitle?: string;
  supportChannels?: SupportChannel[];
  onOpenManagerTicket?: () => void;
}

function getChannelIcon(type: SupportChannel['type']) {
  switch (type) {
    case 'ticket':
      return LifeBuoy;
    case 'phone':
      return Phone;
    case 'email':
      return Mail;
    default:
      return MessageCircle;
  }
}

/**
 * Sticky 2-column Boxed FAQ in minimalist Teal + Slate palette.
 */
export function FaqSection({
  title,
  subtitle,
  supportChannels,
  onOpenManagerTicket,
}: FaqSectionProps) {
  const [audience, setAudience] = useState<FaqAudience>('all');
  const [openId, setOpenId] = useState<string>('');

  const filteredFaqs = useMemo(() => {
    return FAQ_ENTRIES.filter((entry) => {
      if (!entry.enabled) return false;
      if (audience === 'all') return true;
      return entry.audience === audience;
    });
  }, [audience]);

  const activeChannels = useMemo(
    () => (supportChannels ?? SUPPORT_CHANNELS).filter((c) => c.enabled),
    [supportChannels],
  );

  const resolvedOpenId = openId || filteredFaqs[0]?.id || '';

  return (
    <section id="kk-faq" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)] gap-6 lg:gap-8 items-start">
        {/* Right Sticky Column (in RTL) */}
        <div className="lg:sticky lg:top-20 space-y-4">
          <div className="kk-reveal kk-surface rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-start gap-3">
              <span
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}
                aria-hidden="true"
              >
                <HelpCircle className="w-5 h-5" />
              </span>
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-50">
                  {title || 'سوالات پرتکرار'}
                </h2>
                <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                  {subtitle || 'پاسخ سوالات رایج مشتریان و صاحبان کسب‌وکار را بر اساس نقشت ببین.'}
                </p>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="دسته‌بندی سوالات پرتکرار"
              className="kk-box-sub flex items-center gap-1 p-1 rounded-xl w-full"
            >
              {(
                [
                  { id: 'all', label: 'همه', activeClass: 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 border-slate-300 dark:border-slate-600' },
                  { id: 'customer', label: 'برای مشتریان', activeClass: 'bg-teal-700 dark:bg-teal-500 text-white dark:text-slate-950 border-teal-700 dark:border-teal-400' },
                  { id: 'business', label: 'کسب‌وکارها', activeClass: 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 border-slate-900 dark:border-slate-200' },
                ] as { id: FaqAudience; label: string; activeClass: string }[]
              ).map((tab) => {
                const active = audience === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setAudience(tab.id);
                      setOpenId('');
                    }}
                    className={`flex-1 px-2.5 py-2 rounded-lg border text-xs font-bold transition-all cursor-pointer whitespace-nowrap min-h-[38px] ${
                      active
                        ? `${tab.activeClass} shadow-sm`
                        : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            id="kk-support-contact"
            className="hidden lg:block kk-surface rounded-2xl p-4 sm:p-5 space-y-3"
          >
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                پاسخ سوالت رو پیدا نکردی؟
              </h3>
              <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
                از یکی از راه‌های زیر مستقیم با پشتیبانی کی خالیه در تماس باش.
              </p>
            </div>
            <div className="space-y-2">
              {activeChannels.map((ch) => {
                const Icon = getChannelIcon(ch.type);
                const iconCls =
                  ch.type === 'ticket' ? TOPIC_STYLES.teal.iconBox : TOPIC_STYLES.indigo.iconBox;
                if (ch.type === 'ticket' && onOpenManagerTicket) {
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={onOpenManagerTicket}
                      className="kk-box-sub w-full group flex items-center gap-3 rounded-xl p-2.5 text-right transition-colors cursor-pointer hover:border-teal-700/60 dark:hover:border-teal-400/60"
                    >
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconCls}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:underline">
                          {ch.label}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                          {ch.value}
                        </div>
                      </div>
                    </button>
                  );
                }
                return (
                  <a
                    key={ch.id}
                    href={sanitizeSafeHref(ch.href)}
                    className="kk-box-sub group flex items-center gap-3 rounded-xl p-2.5 text-right transition-colors hover:border-teal-700/60 dark:hover:border-teal-400/60"
                  >
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconCls}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:underline">
                        {ch.label}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 truncate font-mono-num">
                        {ch.type === 'phone' ? toPersianDigits(ch.value) : ch.value}
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* Left Column (in RTL): Individual Crisply Bordered FAQ Cards */}
        <div className="space-y-3">
          {filteredFaqs.map((item) => {
            const isOpen = resolvedOpenId === item.id;
            const itemStyle =
              item.audience === 'customer' ? TOPIC_STYLES.teal : TOPIC_STYLES.indigo;

            return (
              <div
                key={item.id}
                className={`rounded-2xl border transition-all duration-200 ${
                  isOpen
                    ? `${itemStyle.cardActive}`
                    : 'kk-surface hover:border-slate-400/70 dark:hover:border-slate-500/70'
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? '__none__' : item.id)}
                  className="w-full flex items-center justify-between gap-4 p-4 sm:px-5 sm:py-4 text-right cursor-pointer"
                >
                  <div className="space-y-1.5 text-right">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold ${itemStyle.numberBox}`}
                    >
                      {item.audience === 'customer' ? 'مشتریان' : 'کسب‌وکارها'}
                    </span>
                    <div className="text-sm sm:text-[15px] font-bold text-slate-900 dark:text-slate-50 leading-7">
                      {item.question}
                    </div>
                  </div>
                  <span
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 transition-all duration-200 ${
                      isOpen
                        ? `${itemStyle.iconBox}`
                        : 'border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-250 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>

                <div className="kk-accordion-body" data-open={isOpen ? 'true' : 'false'}>
                  <div className="kk-accordion-inner">
                    <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-slate-300/60 dark:border-slate-700/70">
                      <p className="text-xs sm:text-sm leading-7 text-slate-700 dark:text-slate-200 max-w-2xl">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Mobile/Tablet Support Fallback */}
          <div className="lg:hidden kk-surface rounded-2xl p-4 space-y-3">
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50">
                پاسخ سوالت رو پیدا نکردی؟
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                تیم پشتیبانی کی خالیه از راه‌های زیر آماده پاسخ‌گویی است.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {activeChannels.map((ch) => {
                const Icon = getChannelIcon(ch.type);
                const iconCls =
                  ch.type === 'ticket' ? TOPIC_STYLES.teal.iconBox : TOPIC_STYLES.indigo.iconBox;
                if (ch.type === 'ticket' && onOpenManagerTicket) {
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={onOpenManagerTicket}
                      className="kk-box-sub flex items-center gap-2.5 rounded-xl p-2.5 text-right cursor-pointer hover:border-teal-700/60"
                    >
                      <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconCls}`}>
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                          {ch.label}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                          {ch.value}
                        </div>
                      </div>
                    </button>
                  );
                }
                return (
                  <a
                    key={ch.id}
                    href={sanitizeSafeHref(ch.href)}
                    className="kk-box-sub flex items-center gap-2.5 rounded-xl p-2.5 text-right hover:border-teal-700/60"
                  >
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconCls}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                        {ch.label}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate font-mono-num">
                        {ch.type === 'phone' ? toPersianDigits(ch.value) : ch.value}
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
