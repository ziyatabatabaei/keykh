import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  LifeBuoy,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
} from 'lucide-react';
import { ContactPageConfig, SupportChannelRecord } from '@/src/types/contracts';
import { DEFAULT_CONTACT_PAGE_CONFIG, SUPPORT_CHANNELS } from '@/src/data/landingContent';
import { toPersianDigits } from '@/src/lib/booking';
import { sanitizeSafeHref } from '@/src/lib/security';
import { StatefulButton, type StatefulButtonPhase } from '@/src/components/StatefulButton';
import { playUiSound } from '@/src/lib/soundEffects';

interface ContactViewProps {
  contactConfig?: ContactPageConfig;
  supportChannels?: SupportChannelRecord[];
  onSubmitMessage: (payload: {
    name: string;
    phone: string;
    email?: string;
    subject: string;
    message: string;
  }) => { ok: boolean; error?: string };
  onOpenManagerTicket: () => void;
}

export function ContactView({
  contactConfig,
  supportChannels,
  onSubmitMessage,
  onOpenManagerTicket,
}: ContactViewProps) {
  const cfg = contactConfig ?? DEFAULT_CONTACT_PAGE_CONFIG;
  const channels = (supportChannels ?? SUPPORT_CHANNELS).filter((c) => c.enabled);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitBtnStatus, setSubmitBtnStatus] = useState<StatefulButtonPhase>('idle');
  const statusTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  const flashSubmitStatus = (phase: StatefulButtonPhase, delayMs: number) => {
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
    }
    setSubmitBtnStatus(phase);
    statusTimerRef.current = window.setTimeout(() => {
      setSubmitBtnStatus('idle');
      statusTimerRef.current = null;
    }, delayMs);
  };

  const renderChannelIcon = (type: SupportChannelRecord['type']) => {
    const cls = 'w-4 h-4';
    switch (type) {
      case 'phone':
        return <Phone className={cls} />;
      case 'email':
        return <Mail className={cls} />;
      case 'ticket':
        return <LifeBuoy className={cls} />;
      case 'telegram':
      default:
        return <MessageSquare className={cls} />;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitted(false);

    if (name.trim().length < 2) {
      playUiSound('error');
      flashSubmitStatus('error', 950);
      setErrorMsg('لطفاً نام و نام خانوادگی خود را وارد کنید.');
      return;
    }
    if (phone.trim().length < 8) {
      playUiSound('error');
      flashSubmitStatus('error', 950);
      setErrorMsg('لطفاً شماره تماس معتبر وارد کنید.');
      return;
    }
    if (subject.trim().length < 3) {
      playUiSound('error');
      flashSubmitStatus('error', 950);
      setErrorMsg('لطفاً موضوع پیام را مشخص کنید.');
      return;
    }
    if (message.trim().length < 10) {
      playUiSound('error');
      flashSubmitStatus('error', 950);
      setErrorMsg('متن پیام باید حداقل ۱۰ کاراکتر باشد.');
      return;
    }

    const res = onSubmitMessage({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      subject: subject.trim(),
      message: message.trim(),
    });

    if (!res.ok) {
      playUiSound('error');
      flashSubmitStatus('error', 950);
      setErrorMsg(res.error ?? 'ثبت پیام با خطا مواجه شد.');
      return;
    }

    playUiSound('success');
    flashSubmitStatus('success', 1500);
    setName('');
    setPhone('');
    setEmail('');
    setSubject('');
    setMessage('');
    setSubmitted(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Open Editorial Header */}
      <section className="pb-6 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 flex-1 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-400">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{cfg.kicker}</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-slate-50 text-balance">
            {cfg.title}
          </h1>
          <p className="text-sm leading-7 text-slate-700 dark:text-slate-300 kk-prose-justify">
            {cfg.subtitle}
          </p>
        </div>

        <div className="space-y-2 lg:w-[320px] shrink-0 text-xs text-slate-700 dark:text-slate-300">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0 mt-0.5" />
            <span className="leading-5">{cfg.officeAddress}</span>
          </div>
          <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
            <Clock className="w-4 h-4 text-teal-700 dark:text-teal-300 shrink-0" />
            <span>{cfg.workingHoursText}</span>
          </div>
        </div>
      </section>

      {/* Main Split: Left Channels Cards + Right Contact Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-5 kk-surface rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
              {cfg.channelsHeading}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              مسیر مناسب خود را برای تماس سریع یا ثبت تیکت پشتیبانی انتخاب کنید.
            </p>
          </div>

          <div className="divide-y divide-slate-200/80 dark:divide-slate-800 border-t border-slate-200/80 dark:border-slate-800">
            {channels.map((ch) => {
              if (ch.type === 'ticket') {
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={onOpenManagerTicket}
                    className="w-full py-3.5 text-right hover:bg-slate-50/70 dark:hover:bg-slate-800/35 rounded-lg transition-colors cursor-pointer flex items-start gap-3"
                  >
                    <span className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                      {renderChannelIcon(ch.type)}
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
                        {ch.label}
                      </div>
                      <div className="text-xs font-bold text-teal-700 dark:text-teal-300">
                        {ch.value}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300">
                        {ch.hint}
                      </div>
                    </div>
                  </button>
                );
              }

              const safeHref = sanitizeSafeHref(ch.href);
              const isExternalLink = safeHref !== '#';
              return isExternalLink ? (
                <a
                  key={ch.id}
                  href={safeHref}
                  className="w-full py-3.5 text-right hover:bg-slate-50/70 dark:hover:bg-slate-800/35 rounded-lg transition-colors flex items-start gap-3"
                >
                  <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 flex items-center justify-center shrink-0">
                    {renderChannelIcon(ch.type)}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
                      {ch.label}
                    </div>
                    <div className="text-xs font-bold font-mono-num text-teal-700 dark:text-teal-300">
                      {ch.type === 'phone' ? toPersianDigits(ch.value) : ch.value}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      {ch.hint}
                    </div>
                  </div>
                </a>
              ) : (
                <div
                  key={ch.id}
                  className="w-full py-3.5 flex items-start gap-3"
                >
                  <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 flex items-center justify-center shrink-0">
                    {renderChannelIcon(ch.type)}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-extrabold text-slate-900 dark:text-slate-50">
                      {ch.label}
                    </div>
                    <div className="text-xs font-bold text-teal-700 dark:text-teal-300">
                      {ch.value}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300">
                      {ch.hint}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-7 kk-surface rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-50">
              {cfg.formHeading}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              {cfg.formSubtitle}
            </p>
          </div>

          {submitted && (
            <div className="rounded-2xl border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 flex items-start gap-2.5 text-xs font-bold text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>
                پیام شما با موفقیت ثبت شد. تیم پشتیبانی کی خالیه پس از بررسی با شما تماس می‌گیرد.
              </span>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl border border-rose-600/40 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs font-bold text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  نام و نام خانوادگی *
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثلاً: سارا محمدی"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-700 dark:focus:border-teal-400"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  شماره تماس *
                </span>
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09123456789"
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm text-left font-mono-num text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-700 dark:focus:border-teal-400"
                />
                <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                  برای پاسخ‌گویی سریع تیم پشتیبانی وارد کنید.
                </span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  ایمیل (اختیاری)
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  dir="ltr"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm text-left text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-700 dark:focus:border-teal-400"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  موضوع پیام *
                </span>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="مثلاً: همکاری کسب‌وکار یا سوال درباره پلن"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-700 dark:focus:border-teal-400"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                متن پیام *
              </span>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="توضیحات یا سوال خود را بنویسید..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm leading-6 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-700 dark:focus:border-teal-400"
              />
              <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                حداقل ۱۰ کاراکتر بنویسید تا پیام به واحد مربوطه ارجاع شود.
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                پیام‌های ثبت‌شده مستقیماً در صندوق پیام‌های مدیریت قابل پیگیری هستند.
              </span>
              <StatefulButton
                type="submit"
                status={submitBtnStatus}
                successLabel="پیام ثبت شد"
                errorLabel="بررسی اطلاعات"
                playSound={false}
                icon={<Send className="w-4 h-4 shrink-0" />}
                className="rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 px-6 py-2.5 text-xs sm:text-sm font-bold cursor-pointer"
              >
                <span>ارسال پیام</span>
              </StatefulButton>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
