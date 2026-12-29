import { memo, useState } from 'react';
import { Send } from 'lucide-react';
import { SupportTicket, TicketStatus } from '@/src/types/contracts';
import { TOPIC_STYLES } from '@/src/lib/topicColors';
import {
  getTicketCategoryLabel,
  getTicketPriorityMeta,
  getTicketStatusMeta,
  validateTicketReply,
} from '@/src/lib/tickets';
import { toPersianDigits } from '@/src/lib/booking';
import { FieldInfoPopover } from '@/src/components/ui/FieldInfoPopover';
import { SmartSelect } from '@/src/components/ui/SmartSelectField';

interface AdminTicketsTabProps {
  allTickets: SupportTicket[];
  onReplyTicket: (ticketId: string, message: string) => boolean;
  onUpdateTicketStatus: (ticketId: string, status: TicketStatus) => void;
}

export const AdminTicketsTab = memo(function AdminTicketsTab({
  allTickets,
  onReplyTicket,
  onUpdateTicketStatus,
}: AdminTicketsTabProps) {
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'all' | TicketStatus>('all');
  const [adminReplyDrafts, setAdminReplyDrafts] = useState<Record<string, string>>({});

  return (
    <div key="admin-tickets" className="space-y-5 kk-tab-panel-enter">
      <div className="kk-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            صندوق تیکت‌های مدیران کسب‌وکار ({toPersianDigits(allTickets.length)})
          </h1>
          <FieldInfoPopover
            title="صندوق تیکت‌های مدیران"
            description="پیام‌های ارسال‌شده از پنل مدیران را بررسی کنید، وضعیت را تغییر دهید و پاسخ مستقیم ارسال نمایید."
          />
        </div>
        <div className="self-start sm:self-center shrink-0 min-w-[160px]">
          <SmartSelect
            compact
            value={ticketStatusFilter}
            title="فیلتر وضعیت تیکت‌ها"
            onChange={(val) =>
              setTicketStatusFilter(val as 'all' | TicketStatus)
            }
            options={[
              { value: 'all', label: 'همه وضعیت‌ها' },
              { value: 'open', label: 'ثبت‌شده (باز)' },
              { value: 'in_progress', label: 'در حال پیگیری' },
              { value: 'answered', label: 'پاسخ داده‌شده' },
              { value: 'closed', label: 'بسته‌شده' },
            ]}
          />
        </div>
      </div>

      <div className="space-y-4">
        {allTickets
          .filter((tk) => ticketStatusFilter === 'all' || tk.status === ticketStatusFilter)
          .map((tk) => {
            const sMeta = getTicketStatusMeta(tk.status);
            const pMeta = getTicketPriorityMeta(tk.priority);
            const draft = adminReplyDrafts[tk.id] ?? '';
            return (
              <div key={tk.id} className="kk-surface rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-700/80 pb-3.5">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded-md border border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                        {tk.ticketCode}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${sMeta.badgeClass}`}>
                        {sMeta.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${pMeta.badgeClass}`}>
                        اولویت {pMeta.label}
                      </span>
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {tk.tenantName} ({tk.managerName})
                      </span>
                    </div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50">
                      {tk.subject}
                    </h2>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      دسته‌بندی: {getTicketCategoryLabel(tk.category)}
                    </div>
                  </div>

                  <div className="min-w-[140px]">
                    <SmartSelect
                      compact
                      value={tk.status}
                      title={`وضعیت تیکت ${tk.ticketCode}`}
                      onChange={(val) =>
                        onUpdateTicketStatus(tk.id, val as TicketStatus)
                      }
                      options={[
                        { value: 'open', label: 'ثبت‌شده' },
                        { value: 'in_progress', label: 'در حال پیگیری' },
                        { value: 'answered', label: 'پاسخ داده‌شده' },
                        { value: 'closed', label: 'بسته‌شده' },
                      ]}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  {tk.replies.map((r) => {
                    const isAdmin = r.senderRole === 'admin';
                    return (
                      <div
                        key={r.id}
                        className={`rounded-xl border p-3.5 text-xs space-y-1 ${
                          isAdmin
                            ? 'border-emerald-600/35 dark:border-emerald-400/40 bg-emerald-50/70 dark:bg-emerald-950/30'
                            : 'kk-box-sub'
                        }`}
                      >
                        <div className="font-bold text-slate-900 dark:text-slate-100">
                          {r.senderName} {isAdmin ? '(پشتیبانی)' : '(مدیر کسب‌وکار)'}
                        </div>
                        <p className="text-slate-700 dark:text-slate-200 leading-6">
                          {r.message}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) =>
                      setAdminReplyDrafts((prev) => ({ ...prev, [tk.id]: e.target.value }))
                    }
                    className="flex-1 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (validateTicketReply(draft)) return;
                      if (onReplyTicket(tk.id, draft)) {
                        setAdminReplyDrafts((prev) => ({ ...prev, [tk.id]: '' }));
                      }
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer shrink-0 ${TOPIC_STYLES.emerald.solidBg}`}
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>ارسال پاسخ پشتیبانی</span>
                  </button>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
});
