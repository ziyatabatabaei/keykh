import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react';
import { MotionPortalModal } from '@/src/components/MotionPrimitives';
import { playUiSound } from '@/src/lib/soundEffects';
import { toPersianDigits } from '@/src/lib/booking';

export interface SmartSelectOption {
  value: string;
  label: string;
  hint?: string;
  keywords?: string;
  disabled?: boolean;
}

function normalizeQuery(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
}

interface SmartSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SmartSelectOption[];
  title?: string;
  placeholder?: string;
  ariaLabel?: string;
  searchable?: boolean;
  compact?: boolean;
  disabled?: boolean;
  className?: string;
  /** Optional creatable combobox mode: allows adding a brand-new item from inside the popup */
  onCreateOption?: (label: string) => string | void;
  createPlaceholder?: string;
  createButtonLabel?: string;
}

/**
 * Unified sleek Select / Searchable Combobox built on centered MotionPortalModal
 * so opening options never pushes layouts or clips on mobile viewports.
 */
export function SmartSelect({
  value,
  onChange,
  options,
  title,
  placeholder = 'انتخاب کنید...',
  ariaLabel,
  searchable,
  compact = false,
  disabled = false,
  className = '',
  onCreateOption,
  createPlaceholder = 'عنوان جدید را بنویسید...',
  createButtonLabel = 'افزودن',
}: SmartSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [newDraft, setNewDraft] = useState('');
  const titleId = useId();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => options.find((o) => o.value === value),
    [options, value],
  );

  const showSearch = searchable ?? options.length >= 6;

  const filteredOptions = useMemo(() => {
    const q = normalizeQuery(query);
    if (!q) return options;
    return options.filter((o) =>
      normalizeQuery(`${o.label} ${o.hint ?? ''} ${o.keywords ?? ''}`).includes(q),
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playUiSound('close');
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const focusTimer = window.setTimeout(() => {
      if (showSearch) searchInputRef.current?.focus();
    }, 60);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open, showSearch]);

  const handleOpen = () => {
    if (disabled) return;
    playUiSound('open');
    setNewDraft('');
    setOpen(true);
  };

  const handleClose = () => {
    playUiSound('close');
    setOpen(false);
  };

  const handlePick = (nextVal: string) => {
    playUiSound('switch');
    onChange(nextVal);
    setOpen(false);
  };

  const handleCreate = () => {
    if (!onCreateOption) return;
    const clean = (newDraft.trim() || query.trim());
    if (clean.length < 2) return;
    const createdVal = onCreateOption(clean);
    playUiSound('success');
    if (typeof createdVal === 'string' && createdVal) {
      onChange(createdVal);
    }
    setNewDraft('');
    setQuery('');
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel ?? title ?? selectedOption?.label ?? placeholder}
        className={`w-full flex items-center justify-between gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-right transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:border-teal-600/70 dark:hover:border-blue-400/70 ${
          compact ? 'min-h-[34px] px-2.5 py-1 text-[11.5px]' : 'min-h-[40px] px-3 py-2 text-xs'
        } ${className}`}
      >
        <span
          className={`truncate font-semibold ${
            selectedOption
              ? 'text-slate-900 dark:text-slate-100'
              : 'text-slate-400 dark:text-slate-500'
          }`}
        >
          {selectedOption?.label ?? placeholder}
        </span>
        <ChevronDown
          className={`shrink-0 text-slate-400 dark:text-slate-500 transition-transform duration-150 ${
            compact ? 'w-3.5 h-3.5' : 'w-4 h-4'
          } ${open ? 'rotate-180 text-teal-700 dark:text-blue-400' : ''}`}
          aria-hidden="true"
        />
      </button>

      <MotionPortalModal
        isOpen={open}
        onClose={handleClose}
        role="dialog"
        aura={false}
        ariaLabelledBy={titleId}
        backdropClassName="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        panelClassName="w-full max-w-sm rounded-2xl kk-popup-aura"
        panelStyle={undefined}
      >
        <div
          data-tone="default"
          className="kk-popup-aura-inner kk-popup-inner-stagger rounded-[14px] bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3.5 text-right"
        >
          <div className="flex items-center justify-between gap-2">
            <h3
              id={titleId}
              className="text-sm font-extrabold text-slate-900 dark:text-slate-50 truncate"
            >
              {title ?? ariaLabel ?? 'انتخاب گزینه'}
            </h3>
            <button
              type="button"
              onClick={handleClose}
              aria-label="بستن"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {showSearch && (
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="جست‌وجو در گزینه‌ها..."
                className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pr-9 pl-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600 dark:focus:border-blue-400"
              />
            </div>
          )}

          <div
            role="listbox"
            aria-label={title ?? ariaLabel ?? 'گزینه‌ها'}
            className="max-h-64 overflow-y-auto rounded-xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800"
          >
            {filteredOptions.length === 0 ? (
              <div className="py-5 px-3 text-center text-xs text-slate-500 dark:text-slate-400">
                موردی یافت نشد.
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const selected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    disabled={opt.disabled}
                    onClick={() => handlePick(opt.value)}
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-right transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      selected
                        ? 'bg-teal-50/90 dark:bg-blue-950/45 text-teal-800 dark:text-blue-300'
                        : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{opt.label}</div>
                      {opt.hint && (
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {opt.hint}
                        </div>
                      )}
                    </div>
                    {selected && (
                      <Check
                        className="w-4 h-4 text-teal-700 dark:text-blue-400 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {onCreateOption && (
            <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
              <input
                type="text"
                value={newDraft}
                onChange={(e) => setNewDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCreate();
                  }
                }}
                placeholder={createPlaceholder}
                className="flex-1 min-w-0 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleCreate}
                disabled={(newDraft.trim() || query.trim()).length < 2}
                className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3 py-1.5 text-xs font-bold disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{createButtonLabel}</span>
              </button>
            </div>
          )}
        </div>
      </MotionPortalModal>
    </>
  );
}

interface SmartMultiSelectProps {
  values: string[];
  onChange: (nextValues: string[]) => void;
  options: SmartSelectOption[];
  title?: string;
  placeholder?: string;
  emptySummary?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
  /** Optional creatable combobox capability — adds a new item & checks it immediately */
  onCreateOption?: (label: string) => string | void;
  createPlaceholder?: string;
  createButtonLabel?: string;
}

/**
 * Compact Multi-Select Combobox replacing long scattered tag clouds & quick-add inputs.
 * Shows a concise 1-line summary on the form and opens a centered MotionPortalModal
 * supporting search, multi-toggle checkboxes, Select-None/All, and optional new item creation.
 */
export function SmartMultiSelect({
  values,
  onChange,
  options,
  title,
  placeholder = 'انتخاب موارد...',
  emptySummary = 'موردی انتخاب نشده (پیش‌فرض)',
  ariaLabel,
  disabled = false,
  className = '',
  onCreateOption,
  createPlaceholder = 'افزودن مورد جدید...',
  createButtonLabel = 'افزودن',
}: SmartMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [createDraft, setCreateDraft] = useState('');
  const titleId = useId();
  const searchRef = useRef<HTMLInputElement>(null);

  const selectedLabels = useMemo(() => {
    const labelMap = new Map(options.map((o) => [o.value, o.label]));
    return values.map((v) => labelMap.get(v) ?? v).filter(Boolean);
  }, [options, values]);

  const filteredOptions = useMemo(() => {
    const q = normalizeQuery(query);
    if (!q) return options;
    return options.filter((o) =>
      normalizeQuery(`${o.label} ${o.hint ?? ''} ${o.keywords ?? ''}`).includes(q),
    );
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setCreateDraft('');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playUiSound('close');
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const t = window.setTimeout(() => {
      searchRef.current?.focus();
    }, 60);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(t);
    };
  }, [open]);

  const toggleValue = (val: string) => {
    playUiSound('switch');
    if (values.includes(val)) {
      onChange(values.filter((v) => v !== val));
    } else {
      onChange([...values, val]);
    }
  };

  const handleCreate = () => {
    if (!onCreateOption) return;
    const clean = (createDraft.trim() || query.trim());
    if (clean.length < 2) return;
    const createdVal = onCreateOption(clean);
    playUiSound('success');
    if (typeof createdVal === 'string' && createdVal && !values.includes(createdVal)) {
      onChange([...values, createdVal]);
    }
    setCreateDraft('');
    setQuery('');
  };

  const summaryText =
    selectedLabels.length === 0
      ? emptySummary || placeholder
      : selectedLabels.length <= 2
        ? selectedLabels.join(' · ')
        : `${selectedLabels.slice(0, 2).join(' · ')} (+${toPersianDigits(selectedLabels.length - 2)})`;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (disabled) return;
          playUiSound('open');
          setOpen(true);
        }}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel ?? title ?? placeholder}
        className={`w-full min-h-[40px] flex items-center justify-between gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-right transition-colors cursor-pointer disabled:opacity-50 hover:border-teal-600/70 dark:hover:border-blue-400/70 ${className}`}
      >
        <span
          className={`truncate font-semibold ${
            selectedLabels.length > 0
              ? 'text-slate-900 dark:text-slate-100'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {summaryText}
        </span>

        <span className="inline-flex items-center gap-1.5 shrink-0">
          {selectedLabels.length > 0 && (
            <span className="tabular-nums text-[10.5px] font-extrabold text-teal-700 dark:text-blue-300">
              {toPersianDigits(selectedLabels.length)} مورد
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-slate-400 dark:text-slate-500 transition-transform duration-150 ${
              open ? 'rotate-180 text-teal-700 dark:text-blue-400' : ''
            }`}
            aria-hidden="true"
          />
        </span>
      </button>

      <MotionPortalModal
        isOpen={open}
        onClose={() => {
          playUiSound('close');
          setOpen(false);
        }}
        role="dialog"
        aura={false}
        ariaLabelledBy={titleId}
        backdropClassName="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
        panelClassName="w-full max-w-sm rounded-2xl kk-popup-aura"
        panelStyle={undefined}
      >
        <div
          data-tone="default"
          className="kk-popup-aura-inner kk-popup-inner-stagger rounded-[14px] bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3.5 text-right"
        >
          <div className="flex items-center justify-between gap-2">
            <h3
              id={titleId}
              className="text-sm font-extrabold text-slate-900 dark:text-slate-50 truncate"
            >
              {title ?? ariaLabel ?? 'انتخاب چندتایی'}
            </h3>
            <button
              type="button"
              onClick={() => {
                playUiSound('close');
                setOpen(false);
              }}
              aria-label="بستن"
              className="w-8 h-8 rounded-lg inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="جست‌وجو..."
                className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pr-9 pl-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600 dark:focus:border-blue-400"
              />
            </div>
            {values.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  playUiSound('switch');
                  onChange([]);
                }}
                className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:border-rose-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer whitespace-nowrap shrink-0"
              >
                پاک‌کردن ({toPersianDigits(values.length)})
              </button>
            )}
          </div>

          <div
            role="listbox"
            aria-multiselectable="true"
            aria-label={title ?? ariaLabel ?? 'فهرست انتخاب'}
            className="max-h-60 overflow-y-auto rounded-xl border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800"
          >
            {filteredOptions.length === 0 ? (
              <div className="py-5 px-3 text-center text-xs text-slate-500 dark:text-slate-400">
                موردی یافت نشد.
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const checked = values.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={checked}
                    disabled={opt.disabled}
                    onClick={() => toggleValue(opt.value)}
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-right transition-colors cursor-pointer disabled:opacity-45 ${
                      checked
                        ? 'bg-teal-50/90 dark:bg-blue-950/45 text-teal-800 dark:text-blue-300'
                        : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{opt.label}</div>
                      {opt.hint && (
                        <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {opt.hint}
                        </div>
                      )}
                    </div>
                    <span
                      className={`w-4 h-4 rounded-md border inline-flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? 'bg-teal-700 border-teal-700 text-white dark:bg-blue-500 dark:border-blue-500 dark:text-slate-950'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950'
                      }`}
                      aria-hidden="true"
                    >
                      {checked && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {onCreateOption && (
            <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
              <input
                type="text"
                value={createDraft}
                onChange={(e) => setCreateDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleCreate();
                  }
                }}
                placeholder={createPlaceholder}
                className="flex-1 min-w-0 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleCreate}
                disabled={(createDraft.trim() || query.trim()).length < 2}
                className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-3 py-1.5 text-xs font-bold disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{createButtonLabel}</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              playUiSound('close');
              setOpen(false);
            }}
            className="w-full min-h-[40px] rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-4 py-2 text-xs font-extrabold cursor-pointer"
          >
            تایید و بستن
          </button>
        </div>
      </MotionPortalModal>
    </>
  );
}
