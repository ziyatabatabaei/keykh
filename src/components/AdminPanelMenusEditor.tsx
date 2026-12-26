import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  FolderKanban,
  RotateCcw,
} from 'lucide-react';
import { FieldInfoPopover } from '@/src/components/FieldInfoPopover';
import {
  PanelMenuGroupConfig,
  PanelMenuItemConfig,
  PanelMenuLayoutConfig,
  PanelMenusConfig,
  SiteConfig,
} from '@/src/types/contracts';
import { cloneDefaultPanelMenus } from '@/src/data/landingContent';
import { playUiSound } from '@/src/lib/soundEffects';

interface AdminPanelMenusEditorProps {
  siteConfig: SiteConfig;
  onUpdateSiteConfig: (next: SiteConfig) => void;
}

type PanelScope = 'manager' | 'customer';

function ensurePanelLayout(
  current: PanelMenusConfig | undefined,
  scope: PanelScope,
): PanelMenuLayoutConfig {
  const defaults = cloneDefaultPanelMenus()[scope];
  const raw = current?.[scope];
  if (!raw || !Array.isArray(raw.groups) || !Array.isArray(raw.items)) {
    return defaults;
  }

  // Merge any missing default groups/items so upgrades never hide tabs
  const groupMap = new Map<string, PanelMenuGroupConfig>();
  for (const g of raw.groups) groupMap.set(g.id, { ...g });
  for (const g of defaults.groups) {
    if (!groupMap.has(g.id)) groupMap.set(g.id, { ...g });
  }
  const groups = Array.from(groupMap.values()).sort((a, b) => a.order - b.order);

  const itemMap = new Map<string, PanelMenuItemConfig>();
  for (const i of raw.items) itemMap.set(i.id, { ...i });
  for (const i of defaults.items) {
    if (!itemMap.has(i.id)) itemMap.set(i.id, { ...i });
  }
  const items = Array.from(itemMap.values()).map((i) => ({
    ...i,
    groupId: groupMap.has(i.groupId) ? i.groupId : groups[0]?.id ?? i.groupId,
  }));

  return { groups, items };
}

export function AdminPanelMenusEditor({
  siteConfig,
  onUpdateSiteConfig,
}: AdminPanelMenusEditorProps) {
  const [scope, setScope] = useState<PanelScope>('manager');
  const layout = ensurePanelLayout(siteConfig.panelMenus, scope);

  const commitLayout = (next: PanelMenuLayoutConfig) => {
    const normalizedGroups = next.groups
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((g, idx) => ({ ...g, order: idx }));

    const normalizedItems = next.items.map((item) => ({ ...item }));

    const base = siteConfig.panelMenus ?? cloneDefaultPanelMenus();
    onUpdateSiteConfig({
      ...siteConfig,
      panelMenus: {
        ...base,
        [scope]: {
          groups: normalizedGroups,
          items: normalizedItems,
        },
      },
    });
  };

  const moveGroup = (groupId: string, dir: -1 | 1) => {
    const idx = layout.groups.findIndex((g) => g.id === groupId);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= layout.groups.length) return;
    const copy = layout.groups.slice();
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    playUiSound('switch');
    commitLayout({
      groups: copy.map((g, i) => ({ ...g, order: i })),
      items: layout.items,
    });
  };

  const renameGroup = (groupId: string, title: string) => {
    commitLayout({
      groups: layout.groups.map((g) => (g.id === groupId ? { ...g, title } : g)),
      items: layout.items,
    });
  };

  const moveItemInGroup = (groupId: string, itemId: string, dir: -1 | 1) => {
    const groupItems = layout.items
      .filter((i) => i.groupId === groupId)
      .sort((a, b) => a.order - b.order);
    const idx = groupItems.findIndex((i) => i.id === itemId);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= groupItems.length) return;
    const copy = groupItems.slice();
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    const orderMap = new Map(copy.map((item, i) => [item.id, i]));
    playUiSound('switch');
    commitLayout({
      groups: layout.groups,
      items: layout.items.map((item) =>
        orderMap.has(item.id) ? { ...item, order: orderMap.get(item.id)! } : item,
      ),
    });
  };

  const moveItemToGroup = (itemId: string, nextGroupId: string) => {
    const maxOrder = layout.items
      .filter((i) => i.groupId === nextGroupId)
      .reduce((max, i) => Math.max(max, i.order), -1);
    playUiSound('switch');
    commitLayout({
      groups: layout.groups,
      items: layout.items.map((i) =>
        i.id === itemId ? { ...i, groupId: nextGroupId, order: maxOrder + 1 } : i,
      ),
    });
  };

  const updateItem = (itemId: string, patch: Partial<PanelMenuItemConfig>) => {
    commitLayout({
      groups: layout.groups,
      items: layout.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)),
    });
  };

  const handleResetScope = () => {
    playUiSound('switch');
    const defaults = cloneDefaultPanelMenus()[scope];
    commitLayout(defaults);
  };

  return (
    <div className="kk-surface rounded-2xl p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0" />
            <span>چیدمان، گروه‌بندی و نام بخش‌های پنل مدیر و مشتری</span>
          </h2>
          <FieldInfoPopover
            title="چیدمان و گروه‌بندی منوهای پنل"
            description="از اینجا می‌توانید ترتیب گروه‌ها را عوض کنید، هر بخش را به گروه دیگری منتقل کنید، نام نمایشی آن را تغییر دهید یا نمایش آن را روشن و خاموش کنید."
          />
        </div>

        <button
          type="button"
          onClick={handleResetScope}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>بازگردانی پیش‌فرض</span>
        </button>
      </div>

      {/* Scope switcher */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800/80">
        {(
          [
            { id: 'manager', label: 'منوی پنل مدیر کسب‌وکار' },
            { id: 'customer', label: 'منوی پنل مشتری' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              playUiSound('switch');
              setScope(tab.id);
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              scope === tab.id
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Groups list (hairline dividers, no nested box soup) */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {layout.groups.map((group, gIdx) => {
          const groupItems = layout.items
            .filter((i) => i.groupId === group.id)
            .sort((a, b) => a.order - b.order);

          return (
            <div key={group.id} className="py-4 first:pt-1 last:pb-1 space-y-3">
              {/* Group header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex-1 min-w-[180px] space-y-0.5">
                  <label className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                    عنوان گروه منو (مثال: عملیات روزانه)
                  </label>
                  <input
                    type="text"
                    value={group.title}
                    onChange={(e) => renameGroup(group.id, e.target.value)}
                    className="w-full max-w-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs font-bold text-slate-900 dark:text-slate-100"
                  />
                </div>
                {layout.groups.length > 1 && (
                  <div className="flex items-center gap-1 pt-4">
                    <button
                      type="button"
                      disabled={gIdx === 0}
                      onClick={() => moveGroup(group.id, -1)}
                      aria-label={`انتقال گروه ${group.title} به بالا`}
                      className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={gIdx === layout.groups.length - 1}
                      onClick={() => moveGroup(group.id, 1)}
                      aria-label={`انتقال گروه ${group.title} به پایین`}
                      className="w-7 h-7 rounded-lg border border-slate-300 dark:border-slate-700 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Group items */}
              {groupItems.length === 0 ? (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 pr-2">
                  هیچ بخشی در این گروه قرار ندارد. از منوی کشویی کنار هر بخش می‌توانید آن را به اینجا منتقل کنید.
                </p>
              ) : (
                <div className="space-y-1.5 pr-1 sm:pr-3 border-r-2 border-teal-700/20 dark:border-blue-500/30">
                  {groupItems.map((item, iIdx) => (
                    <div
                      key={item.id}
                      className={`flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-xl px-2.5 py-2 transition-colors ${
                        item.visible
                          ? 'bg-slate-50 dark:bg-slate-800/50'
                          : 'bg-slate-100/70 dark:bg-slate-900/50 opacity-60'
                      }`}
                    >
                      <input
                        type="text"
                        value={item.label}
                        onChange={(e) => updateItem(item.id, { label: e.target.value })}
                        aria-label={`نام نمایشی بخش ${item.id}`}
                        className="flex-1 min-w-[140px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-900 dark:text-slate-100"
                      />

                      {layout.groups.length > 1 && (
                        <select
                          value={item.groupId}
                          onChange={(e) => moveItemToGroup(item.id, e.target.value)}
                          aria-label={`گروه بخش ${item.label}`}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          {layout.groups.map((targetG) => (
                            <option key={targetG.id} value={targetG.id}>
                              گروه: {targetG.title}
                            </option>
                          ))}
                        </select>
                      )}

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={iIdx === 0}
                          onClick={() => moveItemInGroup(group.id, item.id, -1)}
                          aria-label={`بالا بردن ${item.label}`}
                          className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={iIdx === groupItems.length - 1}
                          onClick={() => moveItemInGroup(group.id, item.id, 1)}
                          aria-label={`پایین آوردن ${item.label}`}
                          className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playUiSound('switch');
                            updateItem(item.id, { visible: !item.visible });
                          }}
                          title={item.visible ? 'مخفی کردن در منو' : 'نمایش در منو'}
                          aria-label={item.visible ? `مخفی کردن ${item.label}` : `نمایش ${item.label}`}
                          className={`w-7 h-7 rounded-lg border inline-flex items-center justify-center cursor-pointer ${
                            item.visible
                              ? 'border-teal-600/40 text-teal-700 dark:text-teal-400 bg-white dark:bg-slate-950'
                              : 'border-rose-500/40 text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-950'
                          }`}
                        >
                          {item.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
