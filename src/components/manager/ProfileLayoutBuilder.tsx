import { useState } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, Lock, RotateCcw } from 'lucide-react';
import { ProfileSectionKey, TenantVisibleSections } from '@/src/types/contracts';
import {
  DEFAULT_PROFILE_SECTION_ORDER,
  normalizeProfileSectionOrder,
  PROFILE_SECTION_META,
} from '@/src/lib/profileLayout';
import { toPersianDigits } from '@/src/lib/booking';

interface ProfileLayoutBuilderProps {
  order?: ProfileSectionKey[];
  visibleSections: TenantVisibleSections;
  canCustomize: boolean;
  onChangeOrder: (next: ProfileSectionKey[]) => void;
  onChangeVisibleSections: (next: TenantVisibleSections) => void;
}

/**
 * Graphical drag-and-drop profile layout builder with touch-friendly up/down controls
 * and visibility toggles so managers can arrange their public page effortlessly.
 */
export function ProfileLayoutBuilder({
  order,
  visibleSections,
  canCustomize,
  onChangeOrder,
  onChangeVisibleSections,
}: ProfileLayoutBuilderProps) {
  const currentOrder = normalizeProfileSectionOrder(order);
  const [draggingKey, setDraggingKey] = useState<ProfileSectionKey | null>(null);
  const [dropTargetKey, setDropTargetKey] = useState<ProfileSectionKey | null>(null);

  const moveItem = (fromIdx: number, toIdx: number) => {
    if (!canCustomize || toIdx < 0 || toIdx >= currentOrder.length || fromIdx === toIdx) return;
    const next = [...currentOrder];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChangeOrder(next);
  };

  const handleDrop = (targetKey: ProfileSectionKey) => {
    if (!draggingKey || draggingKey === targetKey) {
      setDraggingKey(null);
      setDropTargetKey(null);
      return;
    }
    const fromIdx = currentOrder.indexOf(draggingKey);
    const toIdx = currentOrder.indexOf(targetKey);
    moveItem(fromIdx, toIdx);
    setDraggingKey(null);
    setDropTargetKey(null);
  };

  const isDefaultOrder = currentOrder.every((k, i) => k === DEFAULT_PROFILE_SECTION_ORDER[i]);

  return (
    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            چیدمان گرافیکی و نمایش بخش‌های صفحه عمومی
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            کارت‌ها را بکشید و رها کنید یا با فلش بالا و پایین ترتیب نمایش آن‌ها را برای مشتریان بچینید.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!canCustomize && (
            <span className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-400">
              <Lock className="w-3.5 h-3.5" />
              <span>نیاز به پلن حرفه‌ای</span>
            </span>
          )}
          {canCustomize && !isDefaultOrder && (
            <button
              type="button"
              onClick={() => onChangeOrder([...DEFAULT_PROFILE_SECTION_ORDER])}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-blue-400 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ترتیب پیش‌فرض</span>
            </button>
          )}
        </div>
      </div>

      {/* Reorderable list — clean hairline rows inside one crisp border, zero nested box clutter */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden bg-slate-50/50 dark:bg-slate-950/35">
        {currentOrder.map((key, idx) => {
          const meta = PROFILE_SECTION_META[key];
          const visKey = meta.visibilityKey;
          const isVisible = visKey ? visibleSections[visKey] : true;
          const isDragging = draggingKey === key;
          const isDropTarget = dropTargetKey === key && draggingKey !== key;

          return (
            <div
              key={key}
              draggable={canCustomize}
              onDragStart={() => {
                if (canCustomize) setDraggingKey(key);
              }}
              onDragOver={(e) => {
                if (!canCustomize) return;
                e.preventDefault();
                setDropTargetKey(key);
              }}
              onDragLeave={() => setDropTargetKey((prev) => (prev === key ? null : prev))}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(key);
              }}
              onDragEnd={() => {
                setDraggingKey(null);
                setDropTargetKey(null);
              }}
              className={`px-3.5 py-3 flex items-center justify-between gap-3 transition-colors ${
                canCustomize ? 'cursor-grab active:cursor-grabbing' : 'opacity-60'
              } ${isDragging ? 'opacity-40 bg-teal-50/60 dark:bg-blue-950/40' : ''} ${
                isDropTarget ? 'bg-teal-50 dark:bg-blue-950/50 ring-2 ring-inset ring-teal-600/50 dark:ring-blue-400/50' : ''
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <GripVertical
                  className="w-4 h-4 text-slate-400 shrink-0"
                  aria-hidden="true"
                />
                <span className="w-6 h-6 rounded-md bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center shrink-0 tabular-nums">
                  {toPersianDigits(idx + 1)}
                </span>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 break-words">
                    {meta.label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 break-words leading-4">
                    {meta.hint}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {visKey && (
                  <button
                    type="button"
                    disabled={!canCustomize}
                    onClick={() =>
                      onChangeVisibleSections({
                        ...visibleSections,
                        [visKey]: !visibleSections[visKey],
                      })
                    }
                    aria-label={isVisible ? `مخفی کردن ${meta.label}` : `نمایش ${meta.label}`}
                    className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed ${
                      isVisible
                        ? 'border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/35'
                        : 'border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900'
                    }`}
                  >
                    {isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span className="hidden sm:inline">{isVisible ? 'نمایش' : 'مخفی'}</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={!canCustomize || idx === 0}
                  onClick={() => moveItem(idx, idx - 1)}
                  aria-label={`انتقال ${meta.label} به بالا`}
                  className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed hover:border-teal-600"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!canCustomize || idx === currentOrder.length - 1}
                  onClick={() => moveItem(idx, idx + 1)}
                  aria-label={`انتقال ${meta.label} به پایین`}
                  className="w-8 h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed hover:border-teal-600"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Extra header toggles for description & direct contact */}
      <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
        {(
          [
            { key: 'showDescription', label: 'نمایش توضیحات معرفی در هدر' },
            { key: 'showContact', label: 'نمایش اطلاعات تماس و آدرس' },
          ] as const
        ).map((item) => (
          <label
            key={item.key}
            className={`inline-flex items-center gap-2 ${
              canCustomize ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
            }`}
          >
            <input
              type="checkbox"
              disabled={!canCustomize}
              checked={visibleSections[item.key]}
              onChange={(e) =>
                onChangeVisibleSections({
                  ...visibleSections,
                  [item.key]: e.target.checked,
                })
              }
              className="accent-teal-600 w-4 h-4"
            />
            <span className="font-medium text-slate-700 dark:text-slate-200">{item.label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
