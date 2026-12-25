import {
  Activity,
  CalendarCheck,
  Car,
  Clock,
  Coffee,
  Cog,
  Compass,
  Cpu,
  CupSoda,
  Dumbbell,
  Flower2,
  Gamepad2,
  Heart,
  Joystick,
  Scissors,
  ShieldPlus,
  Sparkles,
  Stethoscope,
  Timer,
  Trophy,
  Utensils,
  Wrench,
} from 'lucide-react';
import { ThemePresetId } from '@/src/types/contracts';
import { AmbientGlyphName, CATEGORY_DECOR_MAP } from '@/src/lib/categoryDecor';

function renderAmbientGlyph(name: AmbientGlyphName, className: string) {
  switch (name) {
    case 'gamepad':
      return <Gamepad2 className={className} strokeWidth={1.5} />;
    case 'joystick':
      return <Joystick className={className} strokeWidth={1.5} />;
    case 'cpu':
      return <Cpu className={className} strokeWidth={1.5} />;
    case 'scissors':
      return <Scissors className={className} strokeWidth={1.5} />;
    case 'sparkles':
      return <Sparkles className={className} strokeWidth={1.5} />;
    case 'flower':
      return <Flower2 className={className} strokeWidth={1.5} />;
    case 'heart':
      return <Heart className={className} strokeWidth={1.5} />;
    case 'wrench':
      return <Wrench className={className} strokeWidth={1.5} />;
    case 'car':
      return <Car className={className} strokeWidth={1.5} />;
    case 'cog':
      return <Cog className={className} strokeWidth={1.5} />;
    case 'coffee':
      return <Coffee className={className} strokeWidth={1.5} />;
    case 'cup-soda':
      return <CupSoda className={className} strokeWidth={1.5} />;
    case 'utensils':
      return <Utensils className={className} strokeWidth={1.5} />;
    case 'stethoscope':
      return <Stethoscope className={className} strokeWidth={1.5} />;
    case 'activity':
      return <Activity className={className} strokeWidth={1.5} />;
    case 'shield-plus':
      return <ShieldPlus className={className} strokeWidth={1.5} />;
    case 'dumbbell':
      return <Dumbbell className={className} strokeWidth={1.5} />;
    case 'trophy':
      return <Trophy className={className} strokeWidth={1.5} />;
    case 'timer':
      return <Timer className={className} strokeWidth={1.5} />;
    case 'clock':
      return <Clock className={className} strokeWidth={1.5} />;
    case 'compass':
      return <Compass className={className} strokeWidth={1.5} />;
    case 'calendar':
    default:
      return <CalendarCheck className={className} strokeWidth={1.5} />;
  }
}

interface CategoryAmbientBackdropProps {
  presetId: ThemePresetId;
  accentColor?: string;
}

/**
 * Subtle, low-opacity GPU-animated category vector symbols floating behind
 * a business's identity header so each storefront reflects its trade without clutter.
 */
export function CategoryAmbientBackdrop({
  presetId,
  accentColor,
}: CategoryAmbientBackdropProps) {
  const decor = CATEGORY_DECOR_MAP[presetId] ?? CATEGORY_DECOR_MAP.neutral;
  const [g1, g2, g3] = decor.ambientGlyphs;
  const colorStyle = accentColor ? { color: accentColor } : undefined;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 overflow-hidden"
    >
      <div
        className="kk-ambient-drift-a absolute -top-4 -left-4 opacity-[0.03] dark:opacity-[0.05] text-slate-900 dark:text-slate-100"
        style={colorStyle}
      >
        {renderAmbientGlyph(g1, 'w-24 h-24 sm:w-28 sm:h-28 -rotate-12')}
      </div>
      <div
        className="kk-ambient-drift-b absolute bottom-2 left-10 opacity-[0.025] dark:opacity-[0.045] text-slate-900 dark:text-slate-100"
        style={colorStyle}
      >
        {renderAmbientGlyph(g2, 'w-14 h-14 sm:w-16 sm:h-16 rotate-12')}
      </div>
      <div
        className="kk-ambient-drift-c absolute top-1/2 -translate-y-1/2 -right-3 opacity-[0.025] dark:opacity-[0.04] text-slate-900 dark:text-slate-100"
        style={colorStyle}
      >
        {renderAmbientGlyph(g3, 'w-20 h-20 sm:w-24 sm:h-24 rotate-6')}
      </div>
    </div>
  );
}

/**
 * Minimal animated corner vector motif tucked inside cards (booking wizard, hours, reviews)
 * to give tactile category personality while leaving text crisp and uncluttered.
 */
export function CategoryBoxCornerDecor({
  presetId,
  accentColor,
  glyphIndex = 1,
}: {
  presetId: ThemePresetId;
  accentColor?: string;
  glyphIndex?: 0 | 1 | 2;
}) {
  const decor = CATEGORY_DECOR_MAP[presetId] ?? CATEGORY_DECOR_MAP.neutral;
  const glyph = decor.ambientGlyphs[glyphIndex] ?? decor.actionGlyph;
  const colorStyle = accentColor ? { color: accentColor } : undefined;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute -top-2.5 -left-2.5 opacity-[0.08] dark:opacity-[0.11] text-slate-800 dark:text-slate-200"
      style={colorStyle}
    >
      <div className="kk-corner-float">
        {renderAmbientGlyph(glyph, 'w-14 h-14 -rotate-12')}
      </div>
    </div>
  );
}

/** Compact animated glyph ornament beside section titles & headings. */
export function CategoryHeadingBadge({
  presetId,
  accentColor,
  glyphIndex = 0,
}: {
  presetId: ThemePresetId;
  accentColor?: string;
  glyphIndex?: 0 | 1 | 2;
}) {
  const decor = CATEGORY_DECOR_MAP[presetId] ?? CATEGORY_DECOR_MAP.neutral;
  const glyph = decor.ambientGlyphs[glyphIndex] ?? decor.actionGlyph;

  return (
    <span
      aria-hidden="true"
      className="kk-corner-float w-7 h-7 rounded-lg border border-slate-300/80 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center shrink-0 shadow-xs text-teal-700 dark:text-blue-300"
      style={accentColor ? { color: accentColor, borderColor: `${accentColor}44` } : undefined}
    >
      {renderAmbientGlyph(glyph, 'w-4 h-4')}
    </span>
  );
}

interface CategoryActionIconProps {
  presetId: ThemePresetId;
  className?: string;
}

/** Category-matched icon rendered on primary booking action buttons. */
export function CategoryActionIcon({
  presetId,
  className = 'w-4 h-4 shrink-0',
}: CategoryActionIconProps) {
  const decor = CATEGORY_DECOR_MAP[presetId] ?? CATEGORY_DECOR_MAP.neutral;
  return renderAmbientGlyph(decor.actionGlyph, className);
}
