export type TopicTone =
  | 'sky'
  | 'amber'
  | 'violet'
  | 'emerald'
  | 'rose'
  | 'indigo'
  | 'teal';

export interface TopicStyle {
  tone: TopicTone;
  iconBox: string;
  text: string;
  numberBox: string;
  cardBorder: string;
  cardActive: string;
  progressBg: string;
  solidBg: string;
  softBox: string;
  barBg: string;
  accentHex: string;
}

const MINIMAL_PRIMARY: Omit<TopicStyle, 'tone'> = {
  iconBox:
    'bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 border border-teal-700/30 dark:border-teal-400/40',
  text: 'text-teal-700 dark:text-teal-300',
  numberBox:
    'bg-teal-50 dark:bg-teal-950/75 text-teal-800 dark:text-teal-200 border border-teal-700/25 dark:border-teal-400/35',
  cardBorder:
    'hover:border-teal-700/50 dark:hover:border-teal-400/55',
  cardActive:
    'border-teal-700 dark:border-teal-400 bg-teal-50/70 dark:bg-teal-950/40 shadow-[0_8px_24px_-14px_rgba(15,118,110,0.24)]',
  progressBg: 'bg-teal-700 dark:bg-teal-400',
  solidBg:
    'bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950',
  softBox:
    'bg-teal-50/85 dark:bg-teal-950/45 border border-teal-700/30 dark:border-teal-400/40 text-teal-900 dark:text-teal-100',
  barBg: 'bg-teal-700 dark:bg-teal-400',
  accentHex: '#0f766e',
};

const MINIMAL_SLATE: Omit<TopicStyle, 'tone'> = {
  iconBox:
    'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-300 dark:border-slate-600',
  text: 'text-slate-800 dark:text-slate-100',
  numberBox:
    'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-600',
  cardBorder:
    'hover:border-slate-400 dark:hover:border-slate-500',
  cardActive:
    'border-teal-700 dark:border-teal-400 bg-slate-100/90 dark:bg-slate-800/80 shadow-[0_8px_24px_-14px_rgba(15,23,42,0.2)]',
  progressBg: 'bg-teal-700 dark:bg-teal-400',
  solidBg:
    'bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-950',
  softBox:
    'bg-slate-100/90 dark:bg-slate-800/75 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100',
  barBg: 'bg-slate-700 dark:bg-slate-300',
  accentHex: '#334155',
};

/**
 * Minimalist KeyKhalie Palette System:
 * - Primary brand accent: Light = Deep Teal (#0f766e), Dark = Cobalt Blue (mapped via --color-teal-*)
 * - Architectural neutral: Crisp Slate borders & cards
 * - Strictly semantic status colors: Rose (errors/destructive), Emerald (success), Amber (star ratings)
 */
export const TOPIC_STYLES: Record<TopicTone, TopicStyle> = {
  teal: { tone: 'teal', ...MINIMAL_PRIMARY },
  sky: { tone: 'sky', ...MINIMAL_PRIMARY },
  indigo: { tone: 'indigo', ...MINIMAL_SLATE },
  violet: { tone: 'violet', ...MINIMAL_SLATE },
  // Semantic Gold — Ratings & Stars
  amber: {
    tone: 'amber',
    iconBox:
      'bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-600/35 dark:border-amber-400/45',
    text: 'text-amber-700 dark:text-amber-300',
    numberBox:
      'bg-amber-100/90 dark:bg-amber-950/90 text-amber-900 dark:text-amber-200 border border-amber-600/30 dark:border-amber-400/40',
    cardBorder:
      'hover:border-amber-600/55 dark:hover:border-amber-400/60',
    cardActive:
      'border-amber-600 dark:border-amber-400 bg-amber-50/75 dark:bg-amber-950/40 shadow-[0_8px_24px_-14px_rgba(217,119,6,0.22)]',
    progressBg: 'bg-amber-600 dark:bg-amber-400',
    solidBg:
      'bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950',
    softBox:
      'bg-amber-50/85 dark:bg-amber-950/40 border border-amber-600/30 dark:border-amber-400/40 text-amber-950 dark:text-amber-100',
    barBg: 'bg-amber-600 dark:bg-amber-400',
    accentHex: '#d97706',
  },
  // Semantic Green — Success & Confirmed states
  emerald: {
    tone: 'emerald',
    iconBox:
      'bg-emerald-50 dark:bg-emerald-950/75 text-emerald-700 dark:text-emerald-300 border border-emerald-600/35 dark:border-emerald-400/45',
    text: 'text-emerald-700 dark:text-emerald-300',
    numberBox:
      'bg-emerald-100/90 dark:bg-emerald-950/90 text-emerald-900 dark:text-emerald-200 border border-emerald-600/30 dark:border-emerald-400/40',
    cardBorder:
      'hover:border-emerald-600/55 dark:hover:border-emerald-400/60',
    cardActive:
      'border-emerald-600 dark:border-emerald-400 bg-emerald-50/75 dark:bg-emerald-950/40 shadow-[0_8px_24px_-14px_rgba(5,150,105,0.22)]',
    progressBg: 'bg-emerald-600 dark:bg-emerald-400',
    solidBg:
      'bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white dark:text-slate-950',
    softBox:
      'bg-emerald-50/85 dark:bg-emerald-950/40 border border-emerald-600/30 dark:border-emerald-400/40 text-emerald-950 dark:text-emerald-100',
    barBg: 'bg-emerald-600 dark:bg-emerald-400',
    accentHex: '#059669',
  },
  // Semantic Red — Errors, warnings & destructive actions
  rose: {
    tone: 'rose',
    iconBox:
      'bg-rose-50 dark:bg-rose-950/75 text-rose-700 dark:text-rose-300 border border-rose-600/35 dark:border-rose-400/45',
    text: 'text-rose-700 dark:text-rose-300',
    numberBox:
      'bg-rose-100/90 dark:bg-rose-950/90 text-rose-900 dark:text-rose-200 border border-rose-600/30 dark:border-rose-400/40',
    cardBorder:
      'hover:border-rose-600/55 dark:hover:border-rose-400/60',
    cardActive:
      'border-rose-600 dark:border-rose-400 bg-rose-50/75 dark:bg-rose-950/40 shadow-[0_8px_24px_-14px_rgba(225,29,72,0.22)]',
    progressBg: 'bg-rose-600 dark:bg-rose-400',
    solidBg:
      'bg-rose-700 hover:bg-rose-800 dark:bg-rose-500 dark:hover:bg-rose-400 text-white dark:text-slate-950',
    softBox:
      'bg-rose-50/85 dark:bg-rose-950/40 border border-rose-600/30 dark:border-rose-400/40 text-rose-950 dark:text-rose-100',
    barBg: 'bg-rose-600 dark:bg-rose-400',
    accentHex: '#e11d48',
  },
};

export function getCategoryTone(categoryId?: string): TopicStyle {
  if (categoryId === 'cat-beauty' || categoryId === 'beauty' || categoryId === 'cat-barber' || categoryId === 'barber') {
    return TOPIC_STYLES.teal;
  }
  return TOPIC_STYLES.teal;
}
