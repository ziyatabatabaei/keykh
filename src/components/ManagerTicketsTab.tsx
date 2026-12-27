import { useState } from 'react';
import { LifeBuoy, Send } from 'lucide-react';
import {
  SupportTicket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '@/src/types/contracts';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import {
  getTicketCategoryLabel,
  getTicketPriorityMeta,
  getTicketStatusMeta,
  validateTicketInput,
  validateTicketReply,
} from '@/src/lib/tickets';
import { formatJalaliDate, toPersianDigits } from '@/src/lib/booking';
import { SmartSelect } from '@/src/components/SmartSelectField';

interface ManagerTicketsTabProps {
  tenantId: string;
  tenantTickets: SupportTicket[];
  onCreateTicket: (payload: {
    tenantId: string;
    subject: string;
    category: TicketCategory;
    priority: TicketPriority;
    message: string;
  }) => boolean;
  onReplyTicket: (ticketId: string, message: string) => boolean;
  onUpdateTicketStatus: (ticketId: string, status: TicketStatus) => void;
}

export function ManagerTicketsTab({
  tenantId,
  tenantTickets,
  onCreateTicket,
  onReplyTicket,
  onUpdateTicketStatus,
}: ManagerTicketsTabProps) {
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState<TicketCategory>('technical');
  const [ticketPriority, setTicketPriority] = useState<TicketPriority>('normal');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketError, setTicketError] = useState<string | null>(null);
  const [replyByTicket, setReplyByTicket] = useState<Record<string, string>>({});

  return (
    <div className="space-y-6">
      <div className="kk-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TOPIC_STYLES.teal.iconBox}`}>
            <LifeBuoy className="w-5 h-5" />
          </span>
          <div className="space-y-1 min-w-0">
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50">
              ارسال تیکت و پشتیبانی اختصاصی مدیران
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
              هر سوال فنی، درخواست قابلیت جدید یا تغییر پلن دارید مستقیم برای تیم کی خالیه پیام بفرستید.
            </p>
          </div>
        </div>
        <span className={`self-start sm:self-center shrink-0 whitespace-nowrap px-3 py-1 rounded-xl text-xs font-bold tabular-nums ${TOPIC_STYLES.teal.numberBox}`}>
          {toPersianDigits(tenantTickets.length)} تیکت ثبت‌شده
        </span>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const err = validateTicketInput(ticketSubject, ticketMessage);
          if (err) {
            setTicketError(err);
            return;
          }
          const ok = onCreateTicket({
            tenantId,
            subject: ticketSubject.trim(),
            category: ticketCategory,
            priority: ticketPriority,
            message: ticketMessage.trim(),
          });
          if (ok) {
            setTicketError(null);
            setTicketSubject('');
            setTicketMessage('');
            setTicketCategory('technical');
            setTicketPriority('normal');
          }
        }}
        className="kk-surface rounded-2xl p-5 sm:p-6 space-y-4"
      >
        <div className="text-sm font-bold text-slate-900 dark:text-slate-50">
          ثبت تیکت جدید به پشتیبانی کی خالیه
        </div>

        {ticketError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/45 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-semibold text-rose-800 dark:text-rose-200"
          >
            {ticketError}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-3.5">
          <div className="col-span-2 sm:col-span-1 space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              موضوع تیکت
            </label>
            <input
              type="text"
              value={ticketSubject}
              onChange={(e) => {
                setTicketSubject(e.target.value);
                if (ticketError) setTicketError(null);
              }}
              placeholder="مثال: راهنمایی فعال‌سازی درگاه یا تقویم"
              className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              بخش مرتبط
            </label>
            <SmartSelect
              value={ticketCategory}
              title="انتخاب بخش مرتبط تیکت"
              onChange={(val) => setTicketCategory(val as TicketCategory)}
              options={[
                { value: 'technical', label: 'فنی و راهنمایی پنل' },
                { value: 'billing', label: 'پلن و امور مالی' },
                { value: 'feature', label: 'درخواست قابلیت جدید' },
                { value: 'account', label: 'اطلاعات کسب‌وکار' },
              ]}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              اولویت بررسی
            </label>
            <SmartSelect
              value={ticketPriority}
              title="اولویت بررسی تیکت"
              onChange={(val) => setTicketPriority(val as TicketPriority)}
              options={[
                { value: 'normal', label: 'عادی' },
                { value: 'urgent', label: 'فوری' },
              ]}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            شرح درخواست یا پیام شما
          </label>
          <textarea
            rows={3}
            value={ticketMessage}
            onChange={(e) => {
              setTicketMessage(e.target.value);
              if (ticketError) setTicketError(null);
            }}
            placeholder="جزئیات درخواست یا مشکل خود را بنویسید..."
            className="w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100"
          />
        </div>

        <button
          type="submit"
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold cursor-pointer ${TOPIC_STYLES.teal.solidBg}`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>ارسال تیکت به تیم پشتیبانی</span>
        </button>
      </form>

      <div className="space-y-4">
        {tenantTickets.length === 0 ? (
          <div className="kk-surface rounded-2xl p-8 text-center text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            هنوز تیکتی برای این کسب‌وکار ثبت نکرده‌اید. از فرم بالا اولین پیام خود را ارسال کنید.
          </div>
        ) : (
          tenantTickets.map((ticket) => {
            const statusMeta = getTicketStatusMeta(ticket.status);
            const priorityMeta = getTicketPriorityMeta(ticket.priority);
            const replyDraft = replyByTicket[ticket.id] ?? '';
            return (
              <div
                key={ticket.id}
                className="kk-surface rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-700/80 pb-3.5">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-xs font-bold text-slate-700 dark:text-slate-200 px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800">
                        {ticket.ticketCode}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${statusMeta.badgeClass}`}>
                        {statusMeta.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${priorityMeta.badgeClass}`}>
                        اولویت {priorityMeta.label}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        · {getTicketCategoryLabel(ticket.category)}
                      </span>
                    </div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50">
                      {ticket.subject}
                    </h2>
                  </div>

                  {ticket.status !== 'closed' && (
                    <button
                      type="button"
                      onClick={() => onUpdateTicketStatus(ticket.id, 'closed')}
                      className="rounded-lg border border-slate-300 dark:border-slate-600 px-3 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-rose-500/60 cursor-pointer"
                    >
                      بستن تیکت
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {ticket.replies.map((reply) => {
                    const isAdmin = reply.senderRole === 'admin';
                    return (
                      <div
                        key={reply.id}
                        className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                          isAdmin
                            ? 'border-emerald-600/35 dark:border-emerald-400/40 bg-emerald-50/70 dark:bg-emerald-950/30'
                            : 'kk-box-sub'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`font-bold ${
                              isAdmin
                                ? 'text-emerald-800 dark:text-emerald-300'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {reply.senderName} {isAdmin ? '(تیم کی خالیه)' : '(شما)'}
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono-num">
                            {formatJalaliDate(reply.createdAt.slice(0, 10))}
                          </span>
                        </div>
                        <p className="text-slate-800 dark:text-slate-200 leading-6">
                          {reply.message}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {ticket.status !== 'closed' && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <input
                      type="text"
                      value={replyDraft}
                      onChange={(e) =>
                        setReplyByTicket((prev) => ({
                          ...prev,
                          [ticket.id]: e.target.value,
                        }))
                      }
                      placeholder="پاسخ یا توضیح تکمیلی خود را بنویسید..."
                      className="flex-1 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (validateTicketReply(replyDraft)) return;
                        if (onReplyTicket(ticket.id, replyDraft)) {
                          setReplyByTicket((prev) => ({ ...prev, [ticket.id]: '' }));
                        }
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer shrink-0 ${TOPIC_STYLES.indigo.softBox}`}
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>ارسال پاسخ</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
