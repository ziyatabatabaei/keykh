import { memo, useMemo } from 'react';
import { BookOpenCheck, GitBranch } from 'lucide-react';
import { getCustomerPassports, getPassportTemplatesForVertical } from '@/src/lib/phase5Helpers';
import type { KeyKhalieDatabase, User } from '@/src/types/contracts';

interface CustomerServicePassportCardProps {
  db: KeyKhalieDatabase;
  currentUser: User;
}

export const CustomerServicePassportCard = memo(function CustomerServicePassportCard({
  db,
  currentUser,
}: CustomerServicePassportCardProps) {
  const passports = useMemo(() => getCustomerPassports(db, currentUser), [db, currentUser]);

  if (passports.length === 0) return null;

  return (
    <section className="kk-surface rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-slate-50">
        <BookOpenCheck className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
        <span>پاسپورت خدمت من</span>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {passports.map((entry) => {
          const scopeTenant = db.tenants.find((t) => t.id === entry.scopeTenantId);
          const templates = getPassportTemplatesForVertical(entry.vertical);
          const labelMap = new Map(templates.map((t) => [t.key, t.label]));
          const populated = Object.entries(entry.fields).filter(([, v]) => Boolean(v?.trim()));
          return (
            <div key={entry.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-900 dark:text-slate-100 break-words">
                  {scopeTenant?.name ?? 'مجموعه'}
                </span>
                {scopeTenant?.businessStructure === 'multi_branch' && (
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-teal-700 dark:text-blue-300">
                    <GitBranch className="w-3 h-3" />
                    <span>مشترک بین شعب</span>
                  </span>
                )}
              </div>
              {populated.length > 0 && (
                <div className="space-y-0.5 text-[11.5px] text-slate-700 dark:text-slate-300">
                  {populated.map(([k, v]) => (
                    <div key={k} className="break-words">
                      <span className="font-semibold text-slate-500 dark:text-slate-400">
                        {labelMap.get(k) ?? k}:{' '}
                      </span>
                      <span>{v}</span>
                    </div>
                  ))}
                </div>
              )}
              {entry.notes && (
                <p className="text-[11.5px] leading-5 text-slate-600 dark:text-slate-300 break-words">
                  {entry.notes}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
});
