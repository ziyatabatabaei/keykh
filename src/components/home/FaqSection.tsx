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
import { playUiSound } from '@/src/lib/soundEffects';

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
  const [isSectionExpanded, setIsSectionExpanded] = useState<boolean>(false);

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
      <div className="kk-surface rounded-2xl overflow-hidden">
        {/* Compact always-visible header bar */}
        <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}
              aria-hidden="true"
            >
              <HelpCircle className="w-5 h-5" />
            </span>
            <div className="space-y-0.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-slate-50">
                  {title || 'سوالات پرتکرار'}
                </h2>
                <span className="text-[11px] font-bold text-teal-700 dark:text-blue-400 tabular-nums">
                  ({toPersianDigits(filteredFaqs.length)} سوال)
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
                {subtitle || 'پاسخ سوالات رایج مشتریان و صاحبان کسب‌وکار، جمع‌وجور و سریع.'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
            <div
              role="tablist"
              aria-label="دسته‌بندی سوالات پرتکرار"
              className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80"
            >
              {(
                [
                  { id: 'all', label: 'همه', activeClass: 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm' },
                  { id: 'customer', label: 'مشتریان', activeClass: 'bg-teal-700 dark:bg-blue-500 text-white dark:text-slate-950 shadow-sm' },
                  { id: 'business', label: 'کسب‌وکارها', activeClass: 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-950 shadow-sm' },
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
                      playUiSound('switch');
                      setAudience(tab.id);
                      setOpenId('');
                      setIsSectionExpanded(true);
                    }}
                    className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap min-h-[34px] ${
                      active
                        ? tab.activeClass
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-expanded={isSectionExpanded}
              onClick={() => {
                playUiSound('accordion');
                setIsSectionExpanded((prev) => !prev);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-teal-700/35 dark:border-blue-400/40 bg-teal-50/70 dark:bg-blue-950/40 hover:bg-teal-100/80 dark:hover:bg-blue-950/70 px-4 py-2 text-xs font-bold text-teal-800 dark:text-blue-300 transition-colors cursor-pointer whitespace-nowrap min-h-[40px]"
            >
              <span>{isSectionExpanded ? 'بستن سوالات' : 'مشاهده سوالات'}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-200 ${
                  isSectionExpanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>
        </div>

        {/* Collapsible FAQ Accordion & Support Strip */}
        <div className="kk-accordion-body" data-open={isSectionExpanded ? 'true' : 'false'}>
          <div className="kk-accordion-inner">
            <div className="border-t border-slate-200 dark:border-slate-800 divide-y divide-slate-200/80 dark:divide-slate-800">
              {filteredFaqs.map((item) => {
                const isOpen = resolvedOpenId === item.id;
                const itemStyle =
                  item.audience === 'customer' ? TOPIC_STYLES.teal : TOPIC_STYLES.indigo;

                return (
                  <div key={item.id} className={isOpen ? 'bg-slate-50/70 dark:bg-slate-800/35' : ''}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => {
                        playUiSound('accordion');
                        setOpenId(isOpen ? '__none__' : item.id);
                      }}
                      className="w-full flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 text-right cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 min-w-0 text-right">
                        <span
                          className={`inline-flex items-center self-start sm:self-center px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${itemStyle.numberBox}`}
                        >
                          {item.audience === 'customer' ? 'مشتریان' : 'کسب‌وکارها'}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-50 leading-6">
                          {item.question}
                        </span>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-teal-700 dark:text-blue-400' : ''
                        }`}
                      />
                    </button>

                    <div className="kk-accordion-body" data-open={isOpen ? 'true' : 'false'}>
                      <div className="kk-accordion-inner">
                        <p className="px-4 sm:px-6 pb-4 pt-0.5 text-xs sm:text-sm leading-7 text-slate-700 dark:text-slate-200 kk-prose-justify">
                          {item.answer}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Clean inline support footer inside the same single frame */}
            <div
              id="kk-support-contact"
              className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
            >
              <div className="space-y-0.5 flex-1 min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-50">
                  پاسخ سوالت رو پیدا نکردی؟
                </h3>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  مستقیم با پشتیبانی کی خالیه در تماس باش.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {activeChannels.map((ch) => {
                  const Icon = getChannelIcon(ch.type);
                  const cls =
                    'inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-700/60 dark:hover:border-blue-400/60 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0';
                  if (ch.type === 'ticket' && onOpenManagerTicket) {
                    return (
                      <button key={ch.id} type="button" onClick={onOpenManagerTicket} className={cls}>
                        <Icon className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400" />
                        <span>{ch.label}</span>
                      </button>
                    );
                  }
                  return (
                    <a key={ch.id} href={sanitizeSafeHref(ch.href)} className={cls}>
                      <Icon className="w-3.5 h-3.5 text-teal-700 dark:text-blue-400" />
                      <span>{ch.label}</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                        {ch.type === 'phone' ? toPersianDigits(ch.value) : ch.value}
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
