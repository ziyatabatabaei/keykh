import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Footprints,
  Pause,
} from 'lucide-react';
import { BusinessCategory, ThemePresetId } from '@/src/types/contracts';
import { STREET_ELEVATION_IMAGES, STREET_PROP_IMAGES } from '@/src/data/defaults';
import { STREET_SHOWCASE_CONFIG } from '@/src/data/landingContent';
import { isSafeImageSrc } from './SafeImage';
import { CategoryActionIcon } from './CategoryAmbientDecor';
import { toPersianDigits } from '@/src/lib/booking';
import { getCategoryTone } from '@/src/lib/topicColors';
import { ErrorBoundary } from './ErrorBoundary';
import { playUiSound } from '@/src/lib/soundEffects';

const StreetPedestrian3D = lazy(() =>
  import('./StreetPedestrian3D').then((m) => ({
    default: m.StreetPedestrian3D,
  })),
);

interface BusinessStreetShowcaseProps {
  categories: BusinessCategory[];
  businessCountByCategory: Record<string, number>;
  onSelectCategory: (categoryId: string) => void;
}

interface LampCoord {
  x: number;
  y: number;
  spread: number;
  length: number;
}

interface ShopBlueprint {
  src: string;
  aspect: string;
  ratio: number;
  signTop: number;
  signHeight: number;
  signLeft: number;
  signRight: number;
  lamps: LampCoord[];
  ambientPoints?: { x: number; y: number; r: number }[];
}

const STREET_ASSET_REV = '20261224a';

function withStreetRev(src: string): string {
  return src.startsWith('/images/') ? `${src}?v=${STREET_ASSET_REV}` : src;
}

const BUILTIN_SHOP_BLUEPRINTS: Record<string, ShopBlueprint> = {
  barber: {
    src: STREET_ELEVATION_IMAGES.barber,
    aspect: '704 / 500',
    ratio: 704 / 500,
    signTop: 9.2,
    signHeight: 12.2,
    signLeft: 12.9,
    signRight: 12.8,
    lamps: [
      { x: 6.4, y: 34.0, spread: 14, length: 24 },
      { x: 35.1, y: 40.5, spread: 15, length: 28 },
      { x: 64.9, y: 40.5, spread: 15, length: 28 },
      { x: 94.3, y: 40.5, spread: 14, length: 28 },
    ],
    ambientPoints: [
      { x: 21.5, y: 58.0, r: 22 },
      { x: 78.5, y: 58.0, r: 22 },
    ],
  },
  beauty: {
    src: STREET_ELEVATION_IMAGES.beauty,
    aspect: '830 / 500',
    ratio: 830 / 500,
    signTop: 12.4,
    signHeight: 10.8,
    signLeft: 28.2,
    signRight: 28.2,
    lamps: [
      { x: 5.7, y: 50.5, spread: 12, length: 25 },
      { x: 94.3, y: 50.5, spread: 12, length: 25 },
    ],
    ambientPoints: [
      { x: 22.0, y: 60.0, r: 22 },
      { x: 50.0, y: 58.0, r: 18 },
      { x: 78.0, y: 60.0, r: 22 },
    ],
  },
  gamenet: {
    src: STREET_ELEVATION_IMAGES.gamenet,
    aspect: '798 / 500',
    ratio: 798 / 500,
    signTop: 6.6,
    signHeight: 19.6,
    signLeft: 23.8,
    signRight: 24.1,
    lamps: [{ x: 35.0, y: 50.5, spread: 22, length: 28 }],
    ambientPoints: [
      { x: 45.0, y: 74.0, r: 20 },
      { x: 64.0, y: 74.0, r: 20 },
      { x: 83.0, y: 74.0, r: 18 },
    ],
  },
  mechanic: {
    src: STREET_ELEVATION_IMAGES.mechanic,
    aspect: '998 / 500',
    ratio: 998 / 500,
    signTop: 2.6,
    signHeight: 21.4,
    signLeft: 26.0,
    signRight: 44.3,
    lamps: [
      { x: 17.0, y: 58.0, spread: 13, length: 24 },
      { x: 31.8, y: 35.5, spread: 12, length: 24 },
      { x: 40.3, y: 35.5, spread: 12, length: 24 },
      { x: 48.8, y: 35.5, spread: 12, length: 24 },
    ],
    ambientPoints: [
      { x: 75.0, y: 46.0, r: 24 },
      { x: 75.0, y: 68.0, r: 22 },
    ],
  },
  cafe: {
    src: STREET_ELEVATION_IMAGES.cafe,
    aspect: '845 / 500',
    ratio: 845 / 500,
    signTop: 7.0,
    signHeight: 13.8,
    signLeft: 5.3,
    signRight: 5.1,
    lamps: [
      { x: 2.1, y: 40.5, spread: 11, length: 24 },
      { x: 15.5, y: 48.0, spread: 12, length: 25 },
      { x: 21.0, y: 48.0, spread: 12, length: 25 },
      { x: 28.2, y: 48.0, spread: 12, length: 25 },
      { x: 35.8, y: 40.5, spread: 11, length: 24 },
      { x: 64.2, y: 40.5, spread: 11, length: 24 },
      { x: 74.5, y: 48.0, spread: 11, length: 25 },
      { x: 78.6, y: 48.0, spread: 11, length: 25 },
      { x: 97.9, y: 40.5, spread: 11, length: 24 },
    ],
    ambientPoints: [
      { x: 19.0, y: 62.0, r: 22 },
      { x: 81.0, y: 62.0, r: 22 },
    ],
  },
  clinic: {
    src: STREET_ELEVATION_IMAGES.clinic,
    aspect: '837 / 500',
    ratio: 837 / 500,
    signTop: 6.8,
    signHeight: 15.8,
    signLeft: 24.4,
    signRight: 25.6,
    lamps: [
      { x: 33.7, y: 54.9, spread: 13, length: 24 },
      { x: 64.9, y: 54.9, spread: 13, length: 24 },
    ],
    ambientPoints: [
      { x: 18.0, y: 64.0, r: 22 },
      { x: 50.0, y: 62.0, r: 18 },
      { x: 80.0, y: 64.0, r: 22 },
    ],
  },
  sports: {
    src: STREET_ELEVATION_IMAGES.sports,
    aspect: '917 / 500',
    ratio: 917 / 500,
    signTop: 17.6,
    signHeight: 15.0,
    signLeft: 38.1,
    signRight: 38.3,
    lamps: [
      { x: 30.8, y: 52.0, spread: 13, length: 26 },
      { x: 69.0, y: 51.8, spread: 13, length: 26 },
    ],
    ambientPoints: [
      { x: 20.0, y: 68.0, r: 22 },
      { x: 50.0, y: 64.0, r: 24 },
      { x: 80.0, y: 68.0, r: 22 },
    ],
  },
};

function resolvePresetFromCategory(cat: BusinessCategory): ThemePresetId {
  const valid: ThemePresetId[] = ['gamenet', 'barber', 'beauty', 'mechanic', 'cafe', 'clinic', 'sports', 'neutral'];
  return valid.includes(cat.themePreset) ? cat.themePreset : 'neutral';
}

/**
 * Authentic Persian 3D Channelium (چلنیوم) fascia signboard:
 * - Raised metallic rim + pearl-white acrylic letters + SMD LED halo when lit
 * - Container-query width/height scaling so every category title renders completely with zero ellipsis truncation
 */
function ArchitecturalSignboard({
  name,
  presetId,
  accentHex,
  isLit,
}: {
  name: string;
  presetId: ThemePresetId;
  accentHex: string;
  isLit: boolean;
}) {
  const charCount = Math.max(6, name.trim().length);
  // Estimated total inline footprint in em (connected Persian text ~0.49em/char + 3D icon & spacing ~1.85em)
  const estUnitsEm = charCount * 0.49 + 1.85;
  const maxCqi = (89 / estUnitsEm).toFixed(2);
  const channelFontSize = `clamp(8px, min(52cqh, ${maxCqi}cqi), 21px)`;

  return (
    <div
      style={{
        containerType: 'size',
        ['--kk-sign-accent' as string]: accentHex,
      }}
      className="relative w-full h-full flex items-center justify-center"
    >
      <div
        className={`relative w-full h-full rounded-[3px] flex items-center justify-center px-1.5 sm:px-2 transition-all duration-300 ${
          isLit
            ? 'bg-gradient-to-b from-[#171c25]/92 via-[#0f131a]/95 to-[#0b0e14]/96 shadow-[inset_0_0_20px_rgba(253,224,71,0.18),0_0_16px_rgba(253,224,71,0.22)]'
            : 'bg-gradient-to-b from-[#191f29]/82 via-[#12161e]/88 to-[#0c1016]/90'
        }`}
      >
        {/* Subtle backlit SMD channelium wash behind letters */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[8%] inset-y-[16%] rounded-full blur-md transition-opacity duration-300"
          style={{
            opacity: isLit ? 0.48 : 0.14,
            background: `radial-gradient(ellipse at 50% 50%, ${accentHex}88 0%, rgba(254, 240, 138, 0.35) 45%, transparent 78%)`,
          }}
        />

        <div
          style={{ fontSize: channelFontSize }}
          className="relative z-10 flex items-center justify-center gap-[0.34em] leading-none"
        >
          <span
            className="w-[1.32em] h-[1.32em] rounded-[0.26em] flex items-center justify-center shrink-0 text-white border border-white/65 transition-shadow duration-300"
            style={{
              backgroundColor: accentHex,
              boxShadow: isLit
                ? `0 0.08em 0 #1e293b, 0 0.16em 0 #0f172a, 0 0 12px ${accentHex}, 0 0 16px rgba(254,240,138,0.55)`
                : '0 0.08em 0 #334155, 0 0.16em 0 #0f172a, 0 2px 5px rgba(0,0,0,0.6)',
            }}
          >
            <CategoryActionIcon presetId={presetId} className="w-[0.78em] h-[0.78em]" />
          </span>
          <span className="kk-shop-sign-text kk-channelium-text font-black leading-none tracking-[-0.015em] whitespace-nowrap select-none">
            {name}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Pure optical lighting atmosphere layered inside the active lit shop interior at night.
 */
function ShopLivingDetails({
  presetId,
  isLit,
  isNight,
}: {
  presetId: ThemePresetId;
  isLit: boolean;
  isNight: boolean;
}) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {isNight && isLit && (
        <div
          className="absolute inset-x-[9%] top-[49%] bottom-[10%] rounded-sm transition-opacity duration-300"
          style={{
            opacity: 0.62,
            background:
              presetId === 'gamenet'
                ? 'radial-gradient(circle at 28% 62%, rgba(56,189,248,0.52), transparent 46%), radial-gradient(circle at 72% 62%, rgba(168,85,247,0.48), transparent 46%)'
                : 'radial-gradient(ellipse at 50% 48%, rgba(254,240,138,0.52), rgba(245,158,11,0.18) 62%, transparent 82%)',
            mixBlendMode: 'screen',
          }}
        />
      )}
    </div>
  );
}

export type StreetPropKind = 'tree' | 'bistro' | 'bench' | 'planter' | 'bike';

/**
 * Physically grounded two-layer architectural shadows for every sidewalk prop:
 * - Tight dark contact AO strictly under actual legs, wheels, trunk grate, or pot foot
 * - Directional skewed ground cast shadow falling diagonally along the sidewalk slabs
 * Synced with upper-left outdoor key light (same direction as the 3D pedestrian).
 */
function PropGroundShadow({
  kind,
  isNight,
}: {
  kind: StreetPropKind;
  isNight: boolean;
}) {
  const aoTone = isNight ? 'rgba(2, 6, 23, 0.85)' : 'rgba(15, 23, 42, 0.52)';
  const castTone = isNight ? 'rgba(2, 6, 23, 0.58)' : 'rgba(15, 23, 42, 0.24)';

  if (kind === 'bench') {
    return (
      <>
        {/* Diagonal cast shadow behind bench slats onto sidewalk slabs */}
        <span
          className="absolute bottom-[1px] left-[54%] -translate-x-1/2 w-[108%] h-3.5 rounded-[50%] blur-[2.5px] -skew-x-[34deg]"
          style={{
            background: `linear-gradient(90deg, transparent 4%, ${castTone} 22%, ${castTone} 78%, transparent 96%)`,
          }}
        />
        {/* Crisp left & right iron leg contact AO footprints */}
        <span
          className="absolute bottom-[-2px] left-[6%] w-[20%] h-2 rounded-full blur-[1px]"
          style={{ backgroundColor: aoTone }}
        />
        <span
          className="absolute bottom-[-2px] right-[4%] w-[20%] h-2 rounded-full blur-[1px]"
          style={{ backgroundColor: aoTone }}
        />
      </>
    );
  }

  if (kind === 'bike') {
    return (
      <>
        {/* Angled frame cast shadow along sidewalk */}
        <span
          className="absolute bottom-[1px] left-[55%] -translate-x-1/2 w-[92%] h-2.5 rounded-full blur-[2px] -skew-x-[32deg]"
          style={{ backgroundColor: castTone }}
        />
        {/* Distinct rear & front tire contact shadows */}
        <span
          className="absolute bottom-[-2px] left-[13%] w-[26%] h-2 rounded-full blur-[1px]"
          style={{ backgroundColor: aoTone }}
        />
        <span
          className="absolute bottom-[-2px] right-[12%] w-[26%] h-2 rounded-full blur-[1px]"
          style={{ backgroundColor: aoTone }}
        />
      </>
    );
  }

  if (kind === 'tree') {
    return (
      <>
        {/* Wide dappled canopy shadow projected back-right onto paving slabs */}
        <span
          className="absolute bottom-[1px] left-[62%] -translate-x-1/2 w-[112%] h-5 rounded-full blur-[4px] -skew-x-[30deg]"
          style={{
            background: `radial-gradient(ellipse at 50% 50%, ${castTone} 0%, transparent 74%)`,
          }}
        />
        {/* Tight dark ambient occlusion hugging cast-iron tree grate */}
        <span
          className="absolute bottom-[-3px] left-1/2 -translate-x-1/2 w-12 sm:w-14 h-2.5 rounded-full blur-[1.5px]"
          style={{ backgroundColor: aoTone }}
        />
      </>
    );
  }

  if (kind === 'bistro') {
    return (
      <>
        {/* Soft circular parasol canopy shade on sidewalk */}
        <span
          className="absolute bottom-[1px] left-[56%] -translate-x-1/2 w-[104%] h-4 rounded-full blur-[3px] -skew-x-[28deg]"
          style={{ backgroundColor: castTone }}
        />
        {/* Left chair, center table pedestal, right chair contact AO points */}
        <span
          className="absolute bottom-[-2px] left-[14%] w-[16%] h-1.5 rounded-full blur-[1px]"
          style={{ backgroundColor: aoTone }}
        />
        <span
          className="absolute bottom-[-2px] left-1/2 -translate-x-1/2 w-[22%] h-2 rounded-full blur-[1px]"
          style={{ backgroundColor: aoTone }}
        />
        <span
          className="absolute bottom-[-2px] right-[14%] w-[16%] h-1.5 rounded-full blur-[1px]"
          style={{ backgroundColor: aoTone }}
        />
      </>
    );
  }

  // Terracotta planter
  return (
    <>
      <span
        className="absolute bottom-[0px] left-[60%] -translate-x-1/2 w-[98%] h-2.5 rounded-full blur-[2px] -skew-x-[32deg]"
        style={{ backgroundColor: castTone }}
      />
      <span
        className="absolute bottom-[-2px] left-1/2 -translate-x-1/2 w-[62%] h-2 rounded-full blur-[1px]"
        style={{ backgroundColor: aoTone }}
      />
    </>
  );
}

function StreetPropIllustration({
  kind,
  isNight,
}: {
  kind: StreetPropKind;
  isNight: boolean;
}) {
  const specs: Record<StreetPropKind, { src: string; heightRatio: number }> = {
    tree: { src: STREET_PROP_IMAGES.tree, heightRatio: 0.86 },
    bistro: { src: STREET_PROP_IMAGES.bistro, heightRatio: 0.45 },
    bike: { src: STREET_PROP_IMAGES.bike, heightRatio: 0.23 },
    bench: { src: STREET_PROP_IMAGES.bench, heightRatio: 0.195 },
    planter: { src: STREET_PROP_IMAGES.planter, heightRatio: 0.195 },
  };

  const spec = specs[kind];
  const isTree = kind === 'tree';

  return (
    <div
      aria-hidden="true"
      className="relative flex flex-col items-center justify-end pointer-events-none select-none shrink-0"
    >
      <PropGroundShadow kind={kind} isNight={isNight} />

      {isTree && (
        <span
          className={`absolute bottom-[-2px] left-1/2 -translate-x-1/2 z-10 w-10 sm:w-12 h-2.5 rounded-full border ${
            isNight
              ? 'bg-gradient-to-b from-slate-800 to-slate-950 border-slate-700/90 shadow-[0_2px_6px_rgba(2,6,23,0.85)]'
              : 'bg-gradient-to-b from-slate-600 to-slate-800 border-slate-700/80 shadow-[0_2px_4px_rgba(15,23,42,0.35)]'
          }`}
        />
      )}

      <img
        src={withStreetRev(spec.src)}
        alt=""
        aria-hidden="true"
        draggable={false}
        referrerPolicy="no-referrer"
        style={{ height: `calc(var(--kk-shop-h) * ${spec.heightRatio})` }}
        className={`relative z-0 w-auto object-contain transition-[filter] duration-500 ${
          isNight
            ? 'brightness-[0.72] contrast-[1.06] saturate-[0.86]'
            : 'brightness-[0.99] contrast-[1.02]'
        }`}
      />
    </div>
  );
}

/**
 * Cast-iron boulevard streetlamp post with octagonal plinth AO, diagonal daytime shadow,
 * and warm golden night pool resting naturally across sidewalk slabs.
 */
function StreetLampPost({ isNight }: { isNight: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex flex-col items-center justify-end pointer-events-none select-none shrink-0"
    >
      {/* Daytime diagonal cast shadow across sidewalk */}
      {!isNight && (
        <span
          className="absolute bottom-[1px] left-[110%] w-20 sm:w-24 h-2.5 rounded-full blur-[2px] -skew-x-[42deg]"
          style={{
            background:
              'linear-gradient(90deg, rgba(15,23,42,0.28) 0%, rgba(15,23,42,0.12) 58%, transparent 100%)',
          }}
        />
      )}

      {/* Plinth ground contact AO ring */}
      <span
        className="absolute bottom-[-2px] left-1/2 -translate-x-1/2 w-9 sm:w-11 h-2 rounded-full blur-[1.2px]"
        style={{
          backgroundColor: isNight ? 'rgba(2,6,23,0.88)' : 'rgba(15,23,42,0.52)',
        }}
      />

      {isNight && (
        <>
          <div
            className="absolute top-[5%] left-1/2 -translate-x-1/2 w-10 h-10 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(254,249,195,0.94) 0%, rgba(253,224,71,0.42) 45%, rgba(245,158,11,0) 78%)',
              mixBlendMode: 'screen',
            }}
          />
          <div
            className="absolute top-[13%] left-1/2 -translate-x-1/2 w-24 sm:w-28 h-[155px] sm:h-[185px] pointer-events-none"
            style={{
              clipPath: 'polygon(44% 0%, 56% 0%, 100% 100%, 0% 100%)',
              background:
                'linear-gradient(180deg, rgba(254,240,138,0.34) 0%, rgba(251,191,36,0.12) 48%, rgba(245,158,11,0) 100%)',
              mixBlendMode: 'screen',
            }}
          />
        </>
      )}

      <img
        src={withStreetRev(STREET_PROP_IMAGES.lamp)}
        alt=""
        aria-hidden="true"
        draggable={false}
        referrerPolicy="no-referrer"
        style={{ height: 'calc(var(--kk-shop-h) * 0.84)' }}
        className={`relative z-0 w-auto object-contain transition-[filter] duration-500 ${
          isNight ? 'brightness-[0.94] drop-shadow-[0_0_8px_rgba(253,224,71,0.32)]' : ''
        }`}
      />
    </div>
  );
}

/**
 * Fallback matching architectural shop elevation for new Admin categories.
 */
function DynamicCategoryShop({
  category,
  isLit,
}: {
  category: BusinessCategory;
  isLit: boolean;
}) {
  const tone = getCategoryTone(category.id);
  const presetId = resolvePresetFromCategory(category);
  const hasCustomImage =
    category.streetImage && isSafeImageSrc(category.streetImage);
  const lamps = [22, 50, 78];

  return (
    <div className="relative w-full h-full shrink-0 flex flex-col justify-end">
      <div className="h-[6.5%] w-full bg-[#e6e3d8] dark:bg-[#2a3140] border-t-2 border-x border-slate-700/80 dark:border-slate-500/80 rounded-t-[2px]" />

      <div className="relative h-[19%] mx-[4%] rounded-[4px] border border-slate-500/70 bg-[#151a22] flex items-center justify-center shadow-sm">
        <ArchitecturalSignboard
          name={category.name}
          presetId={presetId}
          accentHex={tone.accentHex}
          isLit={isLit}
        />
      </div>

      <div
        className="h-[15%] mx-[1.5%] border-b-2 border-x border-slate-800/75 dark:border-slate-900/90"
        style={{
          backgroundImage: `repeating-linear-gradient(90deg, ${tone.accentHex} 0px, ${tone.accentHex} 14px, #f2efe4 14px, #f2efe4 28px)`,
        }}
      />

      <div className="relative flex-1 mx-[2.5%] bg-[#f1eee5] dark:bg-[#262e3d] border-x border-slate-700/70 dark:border-slate-600/80 px-[6%] pt-0 pb-[5%] flex items-stretch gap-[4%]">
        <div className="relative flex-1 bg-[#cfd6db] dark:bg-[#18202c] border-[3px] border-[#8f6c47] dark:border-[#6e5236] overflow-hidden flex items-center justify-center">
          {hasCustomImage ? (
            <img
              src={category.streetImage}
              alt=""
              aria-hidden="true"
              className="kk-shop-art w-full h-full object-cover opacity-90"
            />
          ) : (
            <CategoryActionIcon
              presetId={presetId}
              className="w-10 h-10 sm:w-12 sm:h-12 text-slate-600/65 dark:text-slate-300/60"
            />
          )}

          {lamps.map((lx) => (
            <div
              key={lx}
              style={{ left: `${lx}%` }}
              className="absolute top-0 -translate-x-1/2 flex flex-col items-center pointer-events-none"
            >
              <span className="w-[1.5px] h-4 sm:h-5 bg-slate-800" />
              <span className="w-4 h-2 sm:w-5 sm:h-2.5 rounded-t-full bg-slate-800 border-b border-slate-600" />
              <span
                className={`kk-shop-lamp-glow absolute top-5 sm:top-6 w-20 h-24 sm:w-28 sm:h-32 -translate-y-1 ${
                  isLit ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  background:
                    'radial-gradient(ellipse 46% 62% at 50% 6%, rgba(255,251,235,0.95) 0%, rgba(253,224,71,0.52) 26%, rgba(245,158,11,0.22) 55%, rgba(245,158,11,0) 78%)',
                  mixBlendMode: 'screen',
                }}
              />
            </div>
          ))}
        </div>
      </div>

      <div className="h-[3.5%] w-full bg-[#9ca3af] dark:bg-[#475569] border-t border-slate-700/75" />
    </div>
  );
}

interface StreetMetrics {
  shopWorldW: number[];
  firstCenterAtZero: number;
  lastCenterAtEnd: number;
  forwardPhase1Dist: number;
  returnPhase1Dist: number;
  maxScroll: number;
  totalSpan: number;
}

/**
 * Interactive 3D Pedestrian Street Showcase (Day & Night reactive):
 * - Full-width 2.5-shop architectural framing with zero scale/layout jump when storefronts illuminate
 * - Silky subpixel-interpolated walk & symmetric two-phase forward/return path with 180-degree 3D turnaround
 * - Hover-revealed left/right directional controls (`قدم زدن خودکار` & single-shop `قدم تا مغازه بعدی/قبلی`)
 */
export function BusinessStreetShowcase({
  categories,
  businessCountByCategory,
  onSelectCategory,
}: BusinessStreetShowcaseProps) {
  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories],
  );

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const cursorHintRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const trackInnerRef = useRef<HTMLDivElement>(null);
  const pedestrianWrapRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const shopButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startWalk: number;
    moved: boolean;
  }>({ active: false, startX: 0, startWalk: 0, moved: false });
  const suppressClickRef = useRef(false);

  const [activeScrollShopId, setActiveScrollShopId] = useState<string | null>(
    () => activeCategories[0]?.id ?? null,
  );
  const [gazeYawOffset, setGazeYawOffset] = useState(0);
  const [isWalkable, setIsWalkable] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isStageHovered, setIsStageHovered] = useState(false);
  const [isNight, setIsNight] = useState<boolean>(() =>
    typeof document !== 'undefined' &&
    Boolean(document.documentElement?.classList?.contains('dark')),
  );
  const [autoStroll, setAutoStroll] = useState(false);
  const [autoStrollDir, setAutoStrollDir] = useState<-1 | 1>(-1);
  const [holdScrollDir, setHoldScrollDir] = useState<'prev' | 'next' | null>(null);
  const [isPedestrianWalking, setIsPedestrianWalking] = useState(false);
  const [walkHeading, setWalkHeading] = useState<-1 | 1>(-1);
  const [walkSpeedPx, setWalkSpeedPx] = useState(0);
  const [canMoveLeft, setCanMoveLeft] = useState(true);
  const [canMoveRight, setCanMoveRight] = useState(false);
  const [showScrollGuide, setShowScrollGuide] = useState(false);
  const [stageNearViewport, setStageNearViewport] = useState(false);
  const [mobile3dOptIn, setMobile3dOptIn] = useState(false);
  const [isLightweightMobile, setIsLightweightMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const narrow = typeof window.innerWidth === 'number' && window.innerWidth < 768;
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    const lowMem = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2;
    const saveData = Boolean(nav.connection?.saveData);
    return narrow || lowMem || saveData;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateViewportWeight = () => {
      const narrow = window.innerWidth < 768;
      const nav = navigator as Navigator & {
        deviceMemory?: number;
        connection?: { saveData?: boolean };
      };
      const lowMem = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2;
      const saveData = Boolean(nav.connection?.saveData);
      setIsLightweightMobile(narrow || lowMem || saveData);
    };
    window.addEventListener('resize', updateViewportWeight, { passive: true });
    return () => window.removeEventListener('resize', updateViewportWeight);
  }, []);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setStageNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setStageNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const hasShownGuideRef = useRef(false);
  const autoStrollRef = useRef(false);
  const autoStrollDirRef = useRef<-1 | 1>(-1);
  const holdScrollDirRef = useRef<'prev' | 'next' | null>(null);
  const singleStepTargetRef = useRef<number | null>(null);
  const singleStepStartRef = useRef(0);
  const turnPauseUntilRef = useRef(0);
  const activeShopIdRef = useRef<string | null>(activeCategories[0]?.id ?? null);
  const walkHeadingRef = useRef<-1 | 1>(-1);
  const walkSpeedPxRef = useRef(0);
  const isWalkingRef = useRef(false);
  const canMoveLeftRef = useRef(true);
  const canMoveRightRef = useRef(false);
  const isStreetVisibleRef = useRef(true);
  const prefersReducedRef = useRef(
    typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const wakeLoopRef = useRef<() => void>(() => undefined);

  const emitWalkSpeed = useCallback((speed: number) => {
    if (walkSpeedPxRef.current !== speed) {
      walkSpeedPxRef.current = speed;
      setWalkSpeedPx(speed);
    }
  }, []);

  const currentWalkRef = useRef(0);
  const targetWalkRef = useRef(0);
  const virtualScrollLeftRef = useRef(0);
  const scrollPosRef = useRef(0);
  const pedXRef = useRef(0);
  const idleTimerRef = useRef<number | null>(null);
  const holdDelayTimerRef = useRef<number | null>(null);
  const holdActivatedRef = useRef(false);
  const audioArmedRef = useRef(false);
  const prevLitShopAudioRef = useRef<string | null>(activeCategories[0]?.id ?? null);
  const footstepAccumRef = useRef(0);
  const footstepStrideRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      audioArmedRef.current = true;
    }, 260);
    return () => window.clearTimeout(timer);
  }, []);

  const metricsRef = useRef<StreetMetrics>({
    shopWorldW: [],
    firstCenterAtZero: 0,
    lastCenterAtEnd: 0,
    forwardPhase1Dist: 0,
    returnPhase1Dist: 0,
    maxScroll: 0,
    totalSpan: 0,
  });

  useEffect(() => {
    autoStrollRef.current = autoStroll;
    if (autoStroll) wakeLoopRef.current();
  }, [autoStroll]);

  useEffect(() => {
    holdScrollDirRef.current = holdScrollDir;
    if (holdScrollDir) wakeLoopRef.current();
  }, [holdScrollDir]);

  // Sync Day/Night mode automatically with site light/dark theme
  useEffect(() => {
    if (
      typeof document === 'undefined' ||
      !document.documentElement ||
      typeof MutationObserver === 'undefined'
    ) {
      return;
    }
    const syncTheme = () => {
      setIsNight(Boolean(document.documentElement?.classList?.contains('dark')));
    };
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => observer.disconnect();
  }, []);

  // Solve symmetric two-phase scroll position using directional hysteresis bounds
  const solveScrollPos = useCallback((w: number, prevScroll: number): number => {
    const m = metricsRef.current;
    if (m.maxScroll <= 2 || m.totalSpan <= 2) return 0;

    const fwdRemain = Math.max(1, m.totalSpan - m.forwardPhase1Dist);
    const sForward =
      w <= m.forwardPhase1Dist
        ? 0
        : ((w - m.forwardPhase1Dist) / fwdRemain) * m.maxScroll;

    const retRemain = Math.max(1, m.totalSpan - m.returnPhase1Dist);
    const sReturn =
      w >= m.totalSpan - m.returnPhase1Dist
        ? m.maxScroll
        : (w / retRemain) * m.maxScroll;

    return Math.max(sForward, Math.min(sReturn, prevScroll));
  }, []);

  const syncDomFromState = useCallback(
    (nextWalk: number, nextScroll: number, nextHeading?: -1 | 1, emitWalkPulse = false) => {
      const scroller = scrollContainerRef.current;
      const trackInner = trackInnerRef.current;
      const pedWrap = pedestrianWrapRef.current;
      const progressBar = progressBarRef.current;
      const m = metricsRef.current;
      if (!scroller) return;

      const prevWalk = currentWalkRef.current;
      currentWalkRef.current = nextWalk;
      scrollPosRef.current = nextScroll;
      virtualScrollLeftRef.current = -nextScroll;

      // Subpixel-exact horizontal street pan: integer native scrollLeft + GPU fractional remainder
      const intScroll = Math.round(nextScroll);
      const fracPx = nextScroll - intScroll;
      scroller.scrollLeft = -intScroll;
      if (trackInner) {
        trackInner.style.transform = `translate3d(${fracPx.toFixed(3)}px, 0, 0)`;
      }

      const nextPedX = m.firstCenterAtZero - nextWalk + nextScroll;
      pedXRef.current = nextPedX;
      if (pedWrap) {
        pedWrap.style.left = '0px';
        pedWrap.style.transform = `translate3d(${nextPedX.toFixed(2)}px, 0, 0) translateX(-50%)`;
      }

      if (progressBar) {
        const pct = m.totalSpan > 0 ? Math.max(0.1, Math.min(1, nextWalk / m.totalSpan)) : 0.1;
        progressBar.style.transform = `scaleX(${pct.toFixed(4)})`;
      }

      // Discrete availability toggles for left/right hover buttons (zero extra re-renders during walk)
      const nextCanLeft = nextWalk < m.totalSpan - 4;
      const nextCanRight = nextWalk > 4;
      if (nextCanLeft !== canMoveLeftRef.current) {
        canMoveLeftRef.current = nextCanLeft;
        setCanMoveLeft(nextCanLeft);
      }
      if (nextCanRight !== canMoveRightRef.current) {
        canMoveRightRef.current = nextCanRight;
        setCanMoveRight(nextCanRight);
      }

      // Find closest shop in world coordinates (rock-solid zero DOM layout thrash!)
      if (m.shopWorldW.length === activeCategories.length && activeCategories.length > 0) {
        let bestIdx = 0;
        let bestDist = Infinity;
        let bestDiff = 0;
        for (let i = 0; i < m.shopWorldW.length; i += 1) {
          const d = nextWalk - m.shopWorldW[i];
          const abs = Math.abs(d);
          if (abs < bestDist) {
            bestDist = abs;
            bestIdx = i;
            bestDiff = d;
          }
        }
        const closestCat = activeCategories[bestIdx];
        if (closestCat && closestCat.id !== activeShopIdRef.current) {
          activeShopIdRef.current = closestCat.id;
          setActiveScrollShopId(closestCat.id);
        }
        const nextYaw = Math.round(Math.max(-0.28, Math.min(0.28, bestDiff / 750)) * 20) / 20;
        setGazeYawOffset((prev) => (Math.abs(prev - nextYaw) >= 0.05 ? nextYaw : prev));
      }

      if (nextHeading && nextHeading !== walkHeadingRef.current) {
        walkHeadingRef.current = nextHeading;
        setWalkHeading(nextHeading);
      }

      if (emitWalkPulse) {
        const movedDist = Math.abs(nextWalk - prevWalk);
        if (movedDist > 0.25) {
          footstepAccumRef.current += movedDist;
          if (footstepAccumRef.current >= 46) {
            footstepAccumRef.current %= 46;
            footstepStrideRef.current = (footstepStrideRef.current + 1) % 2;
          }
        }

        if (!isWalkingRef.current) {
          isWalkingRef.current = true;
          setIsPedestrianWalking(true);
        }
        if (idleTimerRef.current !== null) {
          window.clearTimeout(idleTimerRef.current);
        }
        idleTimerRef.current = window.setTimeout(() => {
          isWalkingRef.current = false;
          setIsPedestrianWalking(false);
          emitWalkSpeed(0);
        }, 180);
      }
    },
    [activeCategories, emitWalkSpeed],
  );

  // Compatibility hook kept clean & zero-thrash for closest shop inspection
  const computeClosestShopToPedestrian = useCallback(
    (pedX: number) => {
      const m = metricsRef.current;
      const scroller = scrollContainerRef.current;
      if (!scroller || activeCategories.length === 0) return null;
      const worldOffset = m.firstCenterAtZero + scrollPosRef.current - pedX;
      let bestId: string | null = null;
      let bestDist = Infinity;
      let bestNorm = 0;
      for (let i = 0; i < activeCategories.length; i += 1) {
        const wPos = m.shopWorldW[i] ?? 0;
        const dist = Math.abs(worldOffset - wPos);
        if (dist < bestDist) {
          bestDist = dist;
          bestId = activeCategories[i].id;
          bestNorm = Math.max(-1, Math.min(1, (worldOffset - wPos) / 220));
        }
      }
      return bestId ? { id: bestId, norm: bestNorm } : null;
    },
    [activeCategories],
  );
  void computeClosestShopToPedestrian;

  // Measure geometric world coordinates cleanly without reading transformed children
  const measureWalkMetrics = useCallback(() => {
    const scroller = scrollContainerRef.current;
    const trackInner = trackInnerRef.current;
    if (
      !scroller ||
      typeof scroller.getBoundingClientRect !== 'function' ||
      activeCategories.length === 0
    ) {
      return;
    }

    const prevTransform = trackInner ? trackInner.style.transform : '';
    if (trackInner) trackInner.style.transform = 'translate3d(0, 0, 0)';

    const scrollerRect = scroller.getBoundingClientRect();
    const viewW = scroller.clientWidth;
    const maxScroll = Math.max(0, scroller.scrollWidth - viewW);
    const currentScrollLeft = scroller.scrollLeft;

    const centersAtZero: number[] = [];
    for (const cat of activeCategories) {
      const btn = shopButtonRefs.current[cat.id];
      if (!btn) continue;
      const r = btn.getBoundingClientRect();
      centersAtZero.push(r.left + r.width / 2 - scrollerRect.left + currentScrollLeft);
    }

    if (trackInner) trackInner.style.transform = prevTransform;
    if (centersAtZero.length === 0) return;

    const firstCenterAtZero = centersAtZero[0];
    const lastCenterAtZero = centersAtZero[centersAtZero.length - 1];
    const lastCenterAtEnd = lastCenterAtZero + maxScroll;
    const shopWorldW = centersAtZero.map((cx) => Math.max(0, firstCenterAtZero - cx));
    const totalSpan = Math.max(0, firstCenterAtZero - lastCenterAtZero);

    // Forward Phase 1 stop: leftmost comfortably-visible shop at scrollLeft = 0
    const minComfortLeft = Math.min(viewW * 0.42, 130);
    const visibleAtStart = centersAtZero.filter((cx) => cx >= minComfortLeft && cx <= viewW - 24);
    const forwardAnchorX =
      maxScroll <= 2
        ? lastCenterAtEnd
        : visibleAtStart.length > 0
          ? Math.min(...visibleAtStart)
          : Math.max(76, Math.min(firstCenterAtZero, viewW * 0.34));

    // Symmetric Return Phase 1 stop: rightmost comfortably-visible shop at scrollLeft = -maxScroll
    const centersAtEnd = centersAtZero.map((cx) => cx + maxScroll);
    const maxComfortRight = viewW - Math.min(viewW * 0.42, 130);
    const visibleAtEnd = centersAtEnd.filter((cx) => cx <= maxComfortRight && cx >= lastCenterAtEnd + 40);
    const returnAnchorX =
      maxScroll <= 2
        ? firstCenterAtZero
        : visibleAtEnd.length > 0
          ? Math.max(...visibleAtEnd)
          : Math.min(viewW - 76, Math.max(lastCenterAtEnd, viewW * 0.66));

    const forwardPhase1Dist = Math.max(0, firstCenterAtZero - forwardAnchorX);
    const returnPhase1Dist = Math.max(0, returnAnchorX - lastCenterAtEnd);

    const prevSpan = metricsRef.current.totalSpan;
    const prevRatio = prevSpan > 0 ? Math.min(1, Math.max(0, currentWalkRef.current / prevSpan)) : 0;

    metricsRef.current = {
      shopWorldW,
      firstCenterAtZero,
      lastCenterAtEnd,
      forwardPhase1Dist,
      returnPhase1Dist,
      maxScroll,
      totalSpan,
    };

    const nextWalk = prevRatio * totalSpan;
    targetWalkRef.current = nextWalk;
    const nextScroll = solveScrollPos(nextWalk, prevRatio * maxScroll);
    setIsWalkable(totalSpan > 6);
    syncDomFromState(nextWalk, nextScroll, walkHeadingRef.current, false);
  }, [activeCategories, solveScrollPos, syncDomFromState]);

  useEffect(() => {
    measureWalkMetrics();
    const el = scrollContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measureWalkMetrics);
    ro.observe(el);
    return () => ro.disconnect();
  }, [activeCategories.length, measureWalkMetrics]);

  // Show dismissible translucent scroll guide overlay once when section enters desktop viewport
  useEffect(() => {
    const sectionEl = sectionRef.current;
    if (!sectionEl || typeof IntersectionObserver === 'undefined') return;

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry || !entry.isIntersecting) return;
        if (window.innerWidth < 1024) return;
        if (hasShownGuideRef.current) return;
        hasShownGuideRef.current = true;
        setShowScrollGuide(true);
      },
      { threshold: 0.45 },
    );

    io.observe(sectionEl);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!showScrollGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowScrollGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showScrollGuide]);

  // On-demand subpixel animation loop: runs ONLY while moving/visible (0% CPU when idle or off-viewport)
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const needsAnimationFrame = () => {
      if (dragStateRef.current.active) return false;
      if (metricsRef.current.totalSpan <= 2) return false;
      if (!isStreetVisibleRef.current) return false;
      if (typeof document !== 'undefined' && document.hidden) return false;
      return Boolean(
        holdScrollDirRef.current ||
          (autoStrollRef.current && !prefersReducedRef.current) ||
          singleStepTargetRef.current !== null ||
          Math.abs(targetWalkRef.current - currentWalkRef.current) > 0.12,
      );
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const loop = (ts: number) => {
      rafId = 0;
      const dt = Math.min(40, Math.max(1, ts - lastTs));
      lastTs = ts;
      const m = metricsRef.current;

      if (m.totalSpan > 2 && !dragStateRef.current.active) {
        const now = ts;

        if (holdScrollDirRef.current) {
          singleStepTargetRef.current = null;
          const sign = holdScrollDirRef.current === 'next' ? 1 : -1;
          const nextTarget = Math.max(
            0,
            Math.min(m.totalSpan, currentWalkRef.current + sign * 0.24 * dt),
          );
          targetWalkRef.current = nextTarget;
          const nextScroll = solveScrollPos(nextTarget, scrollPosRef.current);
          emitWalkSpeed(210);
          syncDomFromState(nextTarget, nextScroll, sign > 0 ? -1 : 1, true);
        } else if (autoStrollRef.current && !prefersReducedRef.current) {
          singleStepTargetRef.current = null;
          if (now < turnPauseUntilRef.current) {
            if (isWalkingRef.current) {
              isWalkingRef.current = false;
              setIsPedestrianWalking(false);
            }
            emitWalkSpeed(0);
          } else {
            const speed = 0.092 * dt;
            const nextLeft = virtualScrollLeftRef.current + autoStrollDirRef.current * speed;
            const nextWalk =
              currentWalkRef.current + (autoStrollDirRef.current < 0 ? speed : -speed);

            if (autoStrollDirRef.current < 0 && nextWalk >= m.totalSpan) {
              const s = solveScrollPos(m.totalSpan, scrollPosRef.current);
              targetWalkRef.current = m.totalSpan;
              syncDomFromState(m.totalSpan, s, 1, false);
              autoStrollDirRef.current = 1;
              setAutoStrollDir(1);
              turnPauseUntilRef.current = now + 520;
              isWalkingRef.current = false;
              setIsPedestrianWalking(false);
              emitWalkSpeed(0);
            } else if (autoStrollDirRef.current > 0 && nextWalk <= 0) {
              const s = solveScrollPos(0, scrollPosRef.current);
              targetWalkRef.current = 0;
              syncDomFromState(0, s, -1, false);
              autoStrollDirRef.current = -1;
              setAutoStrollDir(-1);
              turnPauseUntilRef.current = now + 520;
              isWalkingRef.current = false;
              setIsPedestrianWalking(false);
              emitWalkSpeed(0);
            } else if (autoStrollDirRef.current < 0 && nextLeft <= -m.maxScroll && nextWalk >= m.totalSpan) {
              targetWalkRef.current = m.totalSpan;
              syncDomFromState(m.totalSpan, m.maxScroll, 1, false);
              autoStrollDirRef.current = 1;
              setAutoStrollDir(1);
              turnPauseUntilRef.current = now + 520;
              isWalkingRef.current = false;
              setIsPedestrianWalking(false);
              emitWalkSpeed(0);
            } else if (autoStrollDirRef.current > 0 && nextLeft >= 0 && nextWalk <= 0) {
              targetWalkRef.current = 0;
              syncDomFromState(0, 0, -1, false);
              autoStrollDirRef.current = -1;
              setAutoStrollDir(-1);
              turnPauseUntilRef.current = now + 520;
              isWalkingRef.current = false;
              setIsPedestrianWalking(false);
              emitWalkSpeed(0);
            } else {
              const nextScroll = solveScrollPos(nextWalk, scrollPosRef.current);
              targetWalkRef.current = nextWalk;
              emitWalkSpeed(92);
              syncDomFromState(
                nextWalk,
                nextScroll,
                autoStrollDirRef.current < 0 ? -1 : 1,
                true,
              );
            }
          }
        } else if (singleStepTargetRef.current !== null) {
          if (prefersReducedRef.current) {
            const destW = singleStepTargetRef.current;
            const nextScroll = solveScrollPos(destW, scrollPosRef.current);
            targetWalkRef.current = destW;
            singleStepTargetRef.current = null;
            syncDomFromState(destW, nextScroll, undefined, false);
            isWalkingRef.current = false;
            setIsPedestrianWalking(false);
            emitWalkSpeed(0);
          } else if (now < turnPauseUntilRef.current) {
            if (isWalkingRef.current) {
              isWalkingRef.current = false;
              setIsPedestrianWalking(false);
            }
            emitWalkSpeed(0);
          } else {
            const destW = singleStepTargetRef.current;
            const diff = destW - currentWalkRef.current;
            if (Math.abs(diff) <= 0.8) {
              const nextScroll = solveScrollPos(destW, scrollPosRef.current);
              targetWalkRef.current = destW;
              singleStepTargetRef.current = null;
              syncDomFromState(destW, nextScroll, undefined, false);
              if (idleTimerRef.current !== null) {
                window.clearTimeout(idleTimerRef.current);
                idleTimerRef.current = null;
              }
              isWalkingRef.current = false;
              setIsPedestrianWalking(false);
              emitWalkSpeed(0);
            } else {
              const traveled = Math.abs(currentWalkRef.current - singleStepStartRef.current);
              const edgeFactor = Math.min(
                1,
                Math.max(0.45, Math.min(traveled + 8, Math.abs(diff)) / 30),
              );
              const stepMag = Math.min(Math.abs(diff), 0.158 * dt * edgeFactor);
              const nextWalk = currentWalkRef.current + Math.sign(diff) * stepMag;
              const nextScroll = solveScrollPos(nextWalk, scrollPosRef.current);
              targetWalkRef.current = nextWalk;
              emitWalkSpeed(158);
              syncDomFromState(nextWalk, nextScroll, diff > 0 ? -1 : 1, true);
            }
          }
        } else {
          // Smooth exponential glide toward targetWalk (wheel / inertia)
          const diff = targetWalkRef.current - currentWalkRef.current;
          if (Math.abs(diff) > 0.12 && !prefersReducedRef.current) {
            const factor = 1 - Math.exp(-0.0085 * dt);
            const step = diff * factor;
            const nextWalk = currentWalkRef.current + step;
            const nextScroll = solveScrollPos(nextWalk, scrollPosRef.current);
            const isMoving = Math.abs(diff) > 1.5;
            emitWalkSpeed(isMoving ? 130 : 0);
            syncDomFromState(nextWalk, nextScroll, diff > 0 ? -1 : 1, isMoving);
          } else if (Math.abs(diff) > 0) {
            const nextWalk = targetWalkRef.current;
            const nextScroll = solveScrollPos(nextWalk, scrollPosRef.current);
            emitWalkSpeed(0);
            syncDomFromState(nextWalk, nextScroll, undefined, false);
          }
        }
      }

      if (needsAnimationFrame()) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const wakeLoop = () => {
      if (rafId !== 0 || !needsAnimationFrame()) return;
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(loop);
    };
    wakeLoopRef.current = wakeLoop;

    const sectionEl = sectionRef.current;
    const visibilityIo =
      sectionEl && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              isStreetVisibleRef.current = entry.isIntersecting;
              if (entry.isIntersecting) {
                wakeLoop();
              } else {
                stopLoop();
                emitWalkSpeed(0);
              }
            },
            { rootMargin: '140px 0px' },
          )
        : null;
    if (visibilityIo && sectionEl) {
      visibilityIo.observe(sectionEl);
    }

    const reducedMq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const onReducedChange = () => {
      prefersReducedRef.current = Boolean(reducedMq?.matches);
      if (prefersReducedRef.current) {
        autoStrollRef.current = false;
        setAutoStroll(false);
        stopLoop();
        emitWalkSpeed(0);
      } else {
        wakeLoop();
      }
    };
    reducedMq?.addEventListener?.('change', onReducedChange);

    const onDocVisibility = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        wakeLoop();
      }
    };
    document.addEventListener('visibilitychange', onDocVisibility);

    wakeLoop();

    return () => {
      wakeLoopRef.current = () => undefined;
      stopLoop();
      visibilityIo?.disconnect();
      reducedMq?.removeEventListener?.('change', onReducedChange);
      document.removeEventListener('visibilitychange', onDocVisibility);
    };
  }, [emitWalkSpeed, solveScrollPos, syncDomFromState]);

  // Smooth horizontal trackpad / Shift+wheel walking without blocking vertical page scroll
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const horizDelta =
        Math.abs(e.deltaX) > Math.abs(e.deltaY)
          ? e.deltaX
          : e.shiftKey
            ? e.deltaY
            : 0;
      if (Math.abs(horizDelta) < 0.5 || metricsRef.current.totalSpan <= 2) return;
      e.preventDefault();
      singleStepTargetRef.current = null;
      setShowScrollGuide(false);
      setAutoStroll(false);
      const step = horizDelta > 0 ? Math.abs(horizDelta) : -Math.abs(horizDelta);
      targetWalkRef.current = Math.max(
        0,
        Math.min(metricsRef.current.totalSpan, targetWalkRef.current + step),
      );
      wakeLoopRef.current();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
      if (holdDelayTimerRef.current !== null) window.clearTimeout(holdDelayTimerRef.current);
    };
  }, []);

  // Brisk controlled step walk ONCE to the next ('next' = leftward) or previous ('prev' = rightward) shop center
  const stepSingleShop = useCallback(
    (direction: 'prev' | 'next') => {
      audioArmedRef.current = true;
      const m = metricsRef.current;
      if (m.shopWorldW.length === 0 || m.totalSpan <= 2) return;
      setShowScrollGuide(false);
      setAutoStroll(false);
      setHoldScrollDir(null);

      const curW = currentWalkRef.current;
      const targetHeading: -1 | 1 = direction === 'next' ? -1 : 1;
      let destW = curW;

      if (direction === 'next') {
        const nextShopW = m.shopWorldW.find((w) => w > curW + 24);
        destW = nextShopW !== undefined ? nextShopW : m.totalSpan;
      } else {
        const prevCandidates = m.shopWorldW.filter((w) => w < curW - 24);
        destW = prevCandidates.length > 0 ? prevCandidates[prevCandidates.length - 1] : 0;
      }

      if (targetHeading !== walkHeadingRef.current) {
        walkHeadingRef.current = targetHeading;
        setWalkHeading(targetHeading);
        turnPauseUntilRef.current = performance.now() + 280;
      } else {
        turnPauseUntilRef.current = 0;
      }

      if (Math.abs(destW - curW) < 2) return;

      singleStepStartRef.current = curW;
      singleStepTargetRef.current = destW;
      targetWalkRef.current = destW;
      emitWalkSpeed(prefersReducedRef.current ? 0 : 158);
      wakeLoopRef.current();
    },
    [emitWalkSpeed],
  );

  // Start lively auto-stroll explicitly in the requested travel direction (-1 = left, +1 = right)
  const triggerAutoStrollInDir = useCallback((dir: -1 | 1) => {
    audioArmedRef.current = true;
    setShowScrollGuide(false);
    setHoldScrollDir(null);
    singleStepTargetRef.current = null;
    turnPauseUntilRef.current = 0;

    if (prefersReducedRef.current) {
      setAutoStroll(false);
      emitWalkSpeed(0);
      return;
    }

    if (autoStrollRef.current && autoStrollDirRef.current === dir) {
      setAutoStroll(false);
      emitWalkSpeed(0);
      return;
    }

    autoStrollDirRef.current = dir;
    setAutoStrollDir(dir);
    walkHeadingRef.current = dir < 0 ? -1 : 1;
    setWalkHeading(dir < 0 ? -1 : 1);
    emitWalkSpeed(92);
    setAutoStroll(true);
    wakeLoopRef.current();
  }, [emitWalkSpeed]);

  const startHoldWalk = (dir: 'prev' | 'next') => {
    holdActivatedRef.current = false;
    if (holdDelayTimerRef.current !== null) window.clearTimeout(holdDelayTimerRef.current);
    holdDelayTimerRef.current = window.setTimeout(() => {
      holdActivatedRef.current = true;
      singleStepTargetRef.current = null;
      setAutoStroll(false);
      setHoldScrollDir(dir);
    }, 180);
  };

  const stopHoldWalk = () => {
    if (holdDelayTimerRef.current !== null) {
      window.clearTimeout(holdDelayTimerRef.current);
      holdDelayTimerRef.current = null;
    }
    setHoldScrollDir(null);
  };

  const hideCursorHint = useCallback(() => {
    if (cursorHintRef.current) {
      cursorHintRef.current.style.opacity = '0';
    }
  }, []);

  const handleStageMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const hint = cursorHintRef.current;
      const stage = stageRef.current;
      if (!hint || !stage) return;

      if (dragStateRef.current.active || showScrollGuide) {
        hint.style.opacity = '0';
        return;
      }

      const shopEl = (e.target as HTMLElement | null)?.closest('[data-street-shop]');
      if (!shopEl) {
        hint.style.opacity = '0';
        return;
      }

      const rect = stage.getBoundingClientRect();
      const hw = Math.round((hint.offsetWidth || 180) / 2);
      const hh = Math.round(hint.offsetHeight || 34);
      const x = Math.round(Math.max(hw + 12, Math.min(rect.width - hw - 12, e.clientX - rect.left)));
      const y = Math.round(Math.max(hh + 18, e.clientY - rect.top));
      const tx = Math.round(x - hw);
      const ty = Math.round(y - hh - 14);
      hint.style.transform = `translate(${tx}px, ${ty}px)`;
      hint.style.opacity = '1';
    },
    [showScrollGuide],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    audioArmedRef.current = true;
    hideCursorHint();
    singleStepTargetRef.current = null;
    setShowScrollGuide(false);
    setAutoStroll(false);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startWalk: currentWalkRef.current,
      moved: false,
    };
    suppressClickRef.current = false;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragStateRef.current.moved = true;
      suppressClickRef.current = true;
    }
    const nextWalk = Math.max(
      0,
      Math.min(metricsRef.current.totalSpan, dragStateRef.current.startWalk + dx),
    );
    const delta = nextWalk - currentWalkRef.current;
    const nextScroll = solveScrollPos(nextWalk, scrollPosRef.current);
    targetWalkRef.current = nextWalk;
    const moving = Math.abs(delta) > 0.35;
    emitWalkSpeed(moving ? 130 : 0);
    syncDomFromState(
      nextWalk,
      nextScroll,
      moving ? (delta > 0 ? -1 : 1) : undefined,
      moving,
    );
  };

  const handlePointerUpOrCancel = () => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);
    emitWalkSpeed(0);
    wakeLoopRef.current();
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 60);
  };

  const litShopId = activeScrollShopId ?? activeCategories[0]?.id ?? null;

  useEffect(() => {
    if (!litShopId || litShopId === prevLitShopAudioRef.current) return;
    prevLitShopAudioRef.current = litShopId;
    // Passive scroll/viewport changes stay quiet; sound plays strictly on deliberate shop selection.
  }, [litShopId, activeCategories]);

  const activeCategory = useMemo(
    () =>
      activeCategories.find((c) => c.id === litShopId) ??
      activeCategories[0] ??
      null,
    [activeCategories, litShopId],
  );

  if (activeCategories.length === 0) return null;

  const seamPropSequence: Array<{ type: 'lamp' } | { type: 'prop'; kind: StreetPropKind }> = [
    { type: 'lamp' },
    { type: 'prop', kind: 'tree' },
    { type: 'prop', kind: 'bench' },
    { type: 'prop', kind: 'bike' },
    { type: 'lamp' },
    { type: 'prop', kind: 'bistro' },
  ];

  const showLeftDock = isWalkable && canMoveLeft && (isStageHovered || (autoStroll && autoStrollDir === -1));
  const showRightDock = isWalkable && canMoveRight && (isStageHovered || (autoStroll && autoStrollDir === 1));

  return (
    <section
      ref={sectionRef}
      id="kk-street-showcase"
      aria-labelledby="kk-street-heading"
      className="w-full scroll-mt-20 space-y-4 overflow-x-clip"
    >
      {/* Clean Editorial header + touch-friendly fallback controls ONLY on mobile (< lg) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-3">
        <div className="space-y-1 w-full">
          <h2
            id="kk-street-heading"
            className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 leading-tight"
          >
            هر کسب‌وکاری که بخوای، توی یه خیابون
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            با پیاده‌روی در خیابان، هر مغازه‌ای که جلوی چشم قرار بگیرد روشن می‌شود؛ روی نمای دلخواه بزن و وارد آن صنف شو.
          </p>
        </div>

        {/* Mobile / tablet touch navigation (hidden on desktop where edge hover controls take over) */}
        {isWalkable && (
          <div className="flex lg:hidden flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
            <button
              type="button"
              onClick={() => triggerAutoStrollInDir(-1)}
              aria-pressed={autoStroll}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                autoStroll
                  ? 'border-teal-700 bg-teal-700 text-white dark:border-blue-500 dark:bg-blue-500 dark:text-slate-950'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
              }`}
            >
              {autoStroll ? <Pause className="w-3.5 h-3.5" /> : <Footprints className="w-3.5 h-3.5" />}
              <span>{autoStroll ? 'توقف قدم‌زدن' : 'قدم زدن خودکار'}</span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onPointerDown={() => startHoldWalk('prev')}
                onPointerUp={stopHoldWalk}
                onPointerLeave={stopHoldWalk}
                onPointerCancel={stopHoldWalk}
                onClick={() => {
                  if (holdActivatedRef.current) {
                    holdActivatedRef.current = false;
                    return;
                  }
                  stepSingleShop('prev');
                }}
                aria-label="قدم تا مغازه قبلی"
                className="w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onPointerDown={() => startHoldWalk('next')}
                onPointerUp={stopHoldWalk}
                onPointerLeave={stopHoldWalk}
                onPointerCancel={stopHoldWalk}
                onClick={() => {
                  if (holdActivatedRef.current) {
                    holdActivatedRef.current = false;
                    return;
                  }
                  stepSingleShop('next');
                }}
                aria-label="قدم تا مغازه بعدی"
                className="w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {isLightweightMobile && !prefersReducedRef.current && (
              <button
                type="button"
                onClick={() => {
                  playUiSound('switch');
                  setMobile3dOptIn((v) => !v);
                }}
                aria-pressed={mobile3dOptIn}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  mobile3dOptIn
                    ? 'border-teal-700 bg-teal-50 text-teal-800 dark:border-blue-400 dark:bg-blue-950/50 dark:text-blue-200'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                }`}
              >
                <span>{mobile3dOptIn ? 'حالت سبک موبایل' : 'کاراکتر ۳بعدی'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Sky + Full-Width Living Avenue Stage (Locked Option 2 + Hover Edge Walk Controls) */}
      <div
        ref={stageRef}
        onMouseEnter={() => setIsStageHovered(true)}
        onMouseMove={handleStageMouseMove}
        onMouseLeave={() => {
          setIsStageHovered(false);
          hideCursorHint();
        }}
        className={`kk-street-stage-two-half relative w-full overflow-hidden border-y transition-colors duration-500 ${
          isNight
            ? 'kk-street-night border-slate-800 bg-gradient-to-b from-[#070d1b] via-[#101c34] to-[#1a2742]'
            : 'border-slate-300/80 dark:border-slate-800 bg-gradient-to-b from-[#dceaf7] via-[#ecf3fa] to-[#e4e9ef] dark:from-[#0c1425] dark:via-[#121d33] dark:to-[#192438]'
        }`}
      >
        {/* Celestial Sky Backdrop */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-28 overflow-hidden">
          {isNight ? (
            <>
              <div
                className="absolute top-4 left-[12%] w-10 h-10 rounded-full"
                style={{
                  boxShadow: 'inset -10px -4px 0 0 #fef08a',
                  filter: 'drop-shadow(0 0 10px rgba(254,240,138,0.45))',
                }}
              />
              {[
                { x: '8%', y: '18%', d: '0s' },
                { x: '22%', y: '12%', d: '0.7s' },
                { x: '34%', y: '25%', d: '1.3s' },
                { x: '47%', y: '14%', d: '0.4s' },
                { x: '59%', y: '22%', d: '1.8s' },
                { x: '71%', y: '10%', d: '1.1s' },
                { x: '84%', y: '24%', d: '0.2s' },
                { x: '93%', y: '15%', d: '1.5s' },
              ].map((star, i) => (
                <span
                  key={i}
                  className="absolute w-1 h-1 rounded-full bg-amber-100 kk-twinkle"
                  style={{ left: star.x, top: star.y, animationDelay: star.d }}
                />
              ))}
            </>
          ) : (
            <div
              className="absolute -top-6 left-[10%] w-28 h-28 rounded-full opacity-75"
              style={{
                background:
                  'radial-gradient(circle, rgba(254,240,138,0.85) 0%, rgba(253,224,71,0.22) 48%, rgba(253,224,71,0) 75%)',
              }}
            />
          )}
        </div>

        {/* Non-snapping smooth subpixel pedestrian-walk track */}
        <div
          ref={scrollContainerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUpOrCancel}
          onPointerCancel={handlePointerUpOrCancel}
          onMouseLeave={handlePointerUpOrCancel}
          style={{ touchAction: 'pan-y' }}
          className={`kk-street-track kk-scrollbar-none overflow-x-hidden select-none pt-4 sm:pt-6 ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div ref={trackInnerRef} className="min-w-full w-max relative flex flex-col will-change-transform">
            {/* Plane 1 & 2: Storefront Terrace Block + Boulevard Perimeter Parapet */}
            <div className="relative w-full flex items-end justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[20px] sm:h-[24px] z-0 border-t border-slate-500/35 bg-[#e2dfd5] dark:bg-[#1e2636]"
              />

              <div className="flex items-end justify-start px-3 sm:px-4 lg:px-5 relative z-20">
                {activeCategories.map((cat, idx) => {
                  const blueprint = BUILTIN_SHOP_BLUEPRINTS[cat.slug];
                  const isLit = litShopId === cat.id;
                  const tone = getCategoryTone(cat.id);
                  const presetId = resolvePresetFromCategory(cat);
                  const seamProp = seamPropSequence[idx % seamPropSequence.length];

                  const isFirstShop = idx === 0;
                  const isLastShop = idx === activeCategories.length - 1;
                  const shopRatio = blueprint ? blueprint.ratio : 740 / 500;

                  return (
                    <div key={cat.id} className="relative flex items-end shrink-0">
                      {isFirstShop && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-0 right-1 sm:right-1.5 translate-y-[38px] sm:translate-y-[44px] lg:translate-y-[50px] z-30"
                        >
                          <StreetPropIllustration kind="planter" isNight={isNight} />
                        </div>
                      )}

                      <button
                        ref={(node) => {
                          shopButtonRefs.current[cat.id] = node;
                        }}
                        type="button"
                        data-street-shop={cat.id}
                        onClick={(e) => {
                          if (suppressClickRef.current) {
                            e.preventDefault();
                            return;
                          }
                          playUiSound('lamp');
                          onSelectCategory(cat.id);
                        }}
                        aria-label={`مشاهده ${cat.name}`}
                        style={{
                          height: 'var(--kk-shop-h)',
                          width: `calc(var(--kk-shop-h) * ${shopRatio})`,
                        }}
                        className={`kk-shop-elevation relative block shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-600 focus-visible:outline-offset-2 text-center select-none drop-shadow-[0_6px_12px_rgba(15,23,42,0.2)] ${
                          isLit ? 'is-lit z-10' : 'z-0'
                        }`}
                      >
                        {blueprint ? (
                          <div className="relative w-full h-full">
                            <img
                              src={withStreetRev(blueprint.src)}
                              alt={`نمای مغازه ${cat.name} — رزرو آنلاین نوبت ${cat.name} در کی خالیه`}
                              draggable={false}
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="kk-shop-art h-full w-full block object-fill pointer-events-none select-none transition-[filter] duration-300"
                            />

                            <ShopLivingDetails
                              presetId={presetId}
                              isLit={isLit}
                              isNight={isNight}
                            />

                            <div
                              style={{
                                top: `${blueprint.signTop}%`,
                                height: `${blueprint.signHeight}%`,
                                left: `${blueprint.signLeft}%`,
                                right: `${blueprint.signRight}%`,
                              }}
                              className="absolute pointer-events-none"
                            >
                              <ArchitecturalSignboard
                                name={cat.name}
                                presetId={presetId}
                                accentHex={tone.accentHex}
                                isLit={isLit}
                              />
                            </div>

                            {blueprint.lamps.map((lamp, lIdx) => (
                              <div
                                key={lIdx}
                                aria-hidden="true"
                                className="kk-shop-lamp-glow absolute pointer-events-none"
                                style={{
                                  left: `${lamp.x}%`,
                                  top: `${lamp.y}%`,
                                  width: `${lamp.spread}%`,
                                  height: `${lamp.length}%`,
                                  transform: 'translateX(-50%)',
                                }}
                              >
                                <div
                                  className="absolute inset-0"
                                  style={{
                                    clipPath: 'polygon(36% 0%, 64% 0%, 100% 100%, 0% 100%)',
                                    background:
                                      'linear-gradient(180deg, rgba(254,240,138,0.68) 0%, rgba(251,191,36,0.34) 42%, rgba(245,158,11,0.06) 100%)',
                                    mixBlendMode: 'screen',
                                  }}
                                />
                                <div
                                  className="absolute left-1/2 -top-[2px] -translate-x-1/2 w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full"
                                  style={{
                                    background:
                                      'radial-gradient(circle, #FFFFFF 0%, #FEF08A 45%, rgba(245,158,11,0) 80%)',
                                    boxShadow: '0 0 12px 3px rgba(253,224,71,0.85)',
                                  }}
                                />
                              </div>
                            ))}

                            {blueprint.ambientPoints?.map((pt, pIdx) => (
                              <div
                                key={pIdx}
                                aria-hidden="true"
                                className="kk-shop-lamp-glow absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
                                style={{
                                  left: `${pt.x}%`,
                                  top: `${pt.y}%`,
                                  width: `${pt.r}%`,
                                  height: `${pt.r * 1.45}%`,
                                  background:
                                    'radial-gradient(circle, rgba(254,243,199,0.52) 0%, rgba(251,191,36,0.16) 55%, rgba(245,158,11,0) 80%)',
                                  mixBlendMode: 'screen',
                                }}
                              />
                            ))}
                          </div>
                        ) : (
                          <DynamicCategoryShop category={cat} isLit={isLit} />
                        )}
                      </button>

                      {isLastShop && activeCategories.length > 1 && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-0 left-1 sm:left-1.5 translate-y-[38px] sm:translate-y-[44px] lg:translate-y-[50px] z-30"
                        >
                          <StreetLampPost isNight={isNight} />
                        </div>
                      )}

                      {idx < activeCategories.length - 1 && (
                        <div
                          aria-hidden="true"
                          className="relative w-[12px] sm:w-[18px] lg:w-[24px] bg-[#e2dfd5] dark:bg-slate-800 border-x border-slate-600/35 shrink-0 pointer-events-none overflow-visible"
                          style={{ height: 'calc(var(--kk-shop-h) * 0.94)' }}
                        >
                          <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-max translate-y-[38px] sm:translate-y-[44px] lg:translate-y-[50px] z-30">
                            {seamProp.type === 'lamp' ? (
                              <StreetLampPost isNight={isNight} />
                            ) : (
                              <StreetPropIllustration kind={seamProp.kind} isNight={isNight} />
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Plane 2 & 3 & 4 Base: Full-Width Limestone Sidewalk, Granite Curb, and Dark Asphalt Street */}
            <div aria-hidden="true" className="w-full -mt-[3px] relative z-10 pointer-events-none">
              <div className="kk-cobblestone-sidewalk relative h-[48px] sm:h-[56px] lg:h-[64px] w-full border-t border-slate-500/50 dark:border-slate-700" />

              <div
                className="relative h-2 sm:h-2.5 w-full border-y border-slate-600/75"
                style={{
                  backgroundColor: isNight ? '#334155' : '#b8c2ce',
                  backgroundImage:
                    'repeating-linear-gradient(90deg, transparent 0px, transparent 66px, rgba(15,23,42,0.35) 66px, rgba(15,23,42,0.35) 68px)',
                }}
              />

              <div className="kk-asphalt-road relative h-[56px] sm:h-[64px] lg:h-[72px] w-full overflow-hidden flex items-center justify-center">
                <div className="absolute inset-x-0 top-1 h-[2px] bg-white/40" />

                <div
                  className="w-full h-[3px] opacity-85 translate-y-1"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(90deg, rgba(248,250,252,0.9) 0px, rgba(248,250,252,0.9) 42px, transparent 42px, transparent 84px)',
                  }}
                />

                <div className="hidden sm:flex flex-col justify-between py-2 w-14 h-full absolute left-[10%] opacity-75">
                  {[0, 1, 2, 3].map((stripe) => (
                    <span key={stripe} className="w-full h-[5px] rounded-[1px] bg-slate-100/85" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Plane 4 Foreground Actor: High-Detail 3D Pedestrian on desktop, lightweight crisp vector guide on mobile/reduced-motion */}
        <div
          ref={pedestrianWrapRef}
          aria-hidden="true"
          style={{ left: '0px', transform: 'translate3d(0px, 0, 0)' }}
          className="pointer-events-none absolute bottom-[14px] sm:bottom-[18px] lg:bottom-[22px] z-40 w-[104px] h-[130px] sm:w-[120px] sm:h-[150px] lg:w-[144px] lg:h-[176px] will-change-transform"
        >
          {stageNearViewport && (!isLightweightMobile || mobile3dOptIn) && !prefersReducedRef.current ? (
            <ErrorBoundary variant="inline" boundaryName="StreetPedestrian3D" fallback={null}>
              <Suspense fallback={null}>
                <StreetPedestrian3D
                  isWalking={isPedestrianWalking}
                  walkHeading={walkHeading}
                  isLookingAtShop={Boolean(litShopId) && !isPedestrianWalking}
                  isNight={isNight}
                  gazeYawOffset={gazeYawOffset}
                  walkSpeedPx={walkSpeedPx}
                />
              </Suspense>
            </ErrorBoundary>
          ) : stageNearViewport ? (
            <div className="w-full h-full flex items-end justify-center pb-2">
              <svg
                viewBox="0 0 64 96"
                className="w-16 h-24 drop-shadow-md transition-transform duration-300"
                style={{ transform: walkHeading > 0 ? 'scaleX(-1)' : undefined }}
              >
                <ellipse cx="32" cy="91" rx="16" ry="3.5" fill="rgba(15,23,42,0.32)" />
                <circle cx="32" cy="18" r="8.5" fill="#f1c29b" stroke="#0f172a" strokeWidth="1.5" />
                <path d="M24 16c0-5.5 4-9 8.5-9 4.5 0 7.8 3.2 8 8.2-2.2-2-6.5-2.6-10.5-1.5-2.2.6-4.1 1.5-6 2.3z" fill="#1e293b" />
                <rect x="23" y="29" width="18" height="28" rx="6" fill={isNight ? '#3b82f6' : '#0f766e'} />
                <path d="M26 57l-4 28M38 57l4 28" stroke="#1e293b" strokeWidth="5.5" strokeLinecap="round" />
                <path d="M23 33l-7 18M41 33l7 16" stroke={isNight ? '#60a5fa' : '#0d9488'} strokeWidth="4.5" strokeLinecap="round" />
              </svg>
            </div>
          ) : null}
        </div>

        {/* Desktop Hover Left-Edge Dock (shown when hovering street stage & pedestrian can advance left) */}
        <div
          className={`hidden lg:flex flex-col gap-1.5 absolute left-4 top-1/2 -translate-y-1/2 z-40 transition-all duration-200 ${
            showLeftDock
              ? 'opacity-100 translate-x-0 pointer-events-auto'
              : 'opacity-0 -translate-x-2 pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={() => triggerAutoStrollInDir(-1)}
            aria-pressed={autoStroll && autoStrollDir === -1}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold shadow-lg backdrop-blur-md border transition-colors cursor-pointer whitespace-nowrap ${
              autoStroll && autoStrollDir === -1
                ? 'bg-teal-700/95 border-teal-500 text-white dark:bg-blue-500/95 dark:border-blue-300 dark:text-slate-950'
                : 'bg-slate-900/78 border-white/20 text-white hover:bg-slate-900/92'
            }`}
          >
            {autoStroll && autoStrollDir === -1 ? (
              <Pause className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Footprints className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {autoStroll && autoStrollDir === -1 ? 'توقف قدم‌زدن' : 'قدم زدن خودکار'}
            </span>
            <ChevronLeft className="w-3.5 h-3.5 opacity-80 shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => stepSingleShop('next')}
            title="با زدن این دکمه آدمک یک‌بار بین مغازه‌ها قدم می‌زند و به مغازه بعدی می‌رود"
            className="flex flex-col items-start gap-0.5 rounded-xl px-3.5 py-2 bg-white/92 dark:bg-slate-900/88 hover:bg-white dark:hover:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300/80 dark:border-slate-700 shadow-lg backdrop-blur-md cursor-pointer transition-colors text-right"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold whitespace-nowrap">
              <span>قدم تا مغازه بعدی</span>
              <ChevronLeft className="w-3.5 h-3.5 text-teal-700 dark:text-blue-300 shrink-0" />
            </span>
            <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
              یک‌بار بین مغازه‌ها جابجا می‌شود
            </span>
          </button>
        </div>

        {/* Desktop Hover Right-Edge Dock (shown when hovering street stage & pedestrian can return right) */}
        <div
          className={`hidden lg:flex flex-col gap-1.5 absolute right-4 top-1/2 -translate-y-1/2 z-40 transition-all duration-200 ${
            showRightDock
              ? 'opacity-100 translate-x-0 pointer-events-auto'
              : 'opacity-0 translate-x-2 pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={() => triggerAutoStrollInDir(1)}
            aria-pressed={autoStroll && autoStrollDir === 1}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold shadow-lg backdrop-blur-md border transition-colors cursor-pointer whitespace-nowrap ${
              autoStroll && autoStrollDir === 1
                ? 'bg-teal-700/95 border-teal-500 text-white dark:bg-blue-500/95 dark:border-blue-300 dark:text-slate-950'
                : 'bg-slate-900/78 border-white/20 text-white hover:bg-slate-900/92'
            }`}
          >
            <ChevronRight className="w-3.5 h-3.5 opacity-80 shrink-0" />
            {autoStroll && autoStrollDir === 1 ? (
              <Pause className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Footprints className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {autoStroll && autoStrollDir === 1 ? 'توقف قدم‌زدن' : 'قدم زدن خودکار'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => stepSingleShop('prev')}
            title="با زدن این دکمه آدمک یک‌بار بین مغازه‌ها برمی‌گردد و به مغازه قبلی می‌رود"
            className="flex flex-col items-start gap-0.5 rounded-xl px-3.5 py-2 bg-white/92 dark:bg-slate-900/88 hover:bg-white dark:hover:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300/80 dark:border-slate-700 shadow-lg backdrop-blur-md cursor-pointer transition-colors text-right"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold whitespace-nowrap">
              <ChevronRight className="w-3.5 h-3.5 text-teal-700 dark:text-blue-300 shrink-0" />
              <span>قدم تا مغازه قبلی</span>
            </span>
            <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
              یک‌بار بین مغازه‌ها برمی‌گردد
            </span>
          </button>
        </div>

        {/* Mouse-following shop click prompt positioned cleanly above the cursor (integer pixels for razor-sharp text) */}
        <div
          ref={cursorHintRef}
          aria-hidden="true"
          style={{
            top: '0px',
            left: '0px',
            opacity: 0,
            transform: 'translate(0px, 0px)',
          }}
          className="pointer-events-none hidden sm:flex items-center justify-center absolute z-50 rounded-lg px-3.5 py-2 text-xs font-bold leading-none antialiased whitespace-nowrap shadow-[0_8px_20px_rgba(15,23,42,0.32)] transition-opacity duration-150 bg-[#0F172A] text-white border border-slate-700 dark:bg-[#020617] dark:text-slate-50 dark:border-blue-400/75"
        >
          <span>برای دیدن کسب‌وکار کلیک کنید</span>
          <span
            className="absolute -bottom-[5px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-[#0F172A] dark:bg-[#020617] border-r border-b border-slate-700 dark:border-blue-400/75"
          />
        </div>

        {/* One-time dismissible desktop scroll guide overlay with animated hand vector */}
        {showScrollGuide && (
          <div
            role="dialog"
            aria-label="راهنمای اسکرول افقی خیابان"
            onClick={() => setShowScrollGuide(false)}
            className="hidden lg:flex absolute inset-0 z-50 flex-col items-center justify-center gap-4 bg-slate-950/65 backdrop-blur-[2px] text-white px-6 text-center cursor-pointer transition-opacity duration-300"
          >
            <div className="relative flex items-center justify-center gap-4">
              <ChevronRight className="w-7 h-7 text-teal-300 dark:text-blue-300 opacity-85" aria-hidden="true" />
              <div className="kk-swipe-guide-hand">
                <svg
                  width="56"
                  height="56"
                  viewBox="0 0 64 64"
                  fill="none"
                  aria-hidden="true"
                  className="drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
                >
                  <path
                    d="M27 33V16a4 4 0 0 1 8 0v14m0-4a4 4 0 0 1 8 0v5m0-3a4 4 0 0 1 8 0v14c0 9-6.5 16-16 16h-4c-7.5 0-12.5-4.5-15.5-11l-4.2-8.8a3.8 3.8 0 0 1 6.7-3.5L27 41V33Z"
                    fill="#f8fafc"
                    stroke="#0f172a"
                    strokeWidth="2.4"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <ChevronLeft className="w-7 h-7 text-teal-300 dark:text-blue-300 opacity-85" aria-hidden="true" />
            </div>

            <div className="space-y-1.5 max-w-xl">
              <div className="text-base font-black tracking-tight">
                برای دیدن همه کسب‌وکارها به چپ و راست بکشید
              </div>
              <p className="text-xs leading-6 text-slate-200/95">
                با کشیدن ماوس، چرخ افقی یا دکمه‌های قدم‌زدن کنار خیابان به آرامی حرکت کنید و هر مغازه را باز کنید.
              </p>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowScrollGuide(false);
              }}
              className="rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-blue-500 dark:hover:bg-blue-400 text-white dark:text-slate-950 px-5 py-2 text-xs font-bold cursor-pointer shadow-lg transition-colors"
            >
              متوجه شدم
            </button>
          </div>
        )}

        {/* GPU-scaled pedestrian walk progress bar (zero layout reflow) */}
        {isWalkable && (
          <div
            aria-hidden="true"
            className="h-[3px] w-full bg-slate-900/20 dark:bg-slate-950/60 overflow-hidden"
          >
            <div
              ref={progressBarRef}
              style={{ transformOrigin: 'right center', transform: 'scaleX(0.12)' }}
              className="h-full w-full bg-teal-600 dark:bg-blue-400 will-change-transform"
            />
          </div>
        )}
      </div>

      {/* Quiet rock-solid interactive readout bar below street (fixed min-h prevents vertical shift) */}
      {activeCategory && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="min-h-[42px] flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 pt-1 pb-2 border-b border-slate-300/80 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm min-w-0">
              <span className="font-black text-slate-900 dark:text-slate-50 whitespace-nowrap">
                {activeCategory.name}
              </span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                {toPersianDigits(businessCountByCategory[activeCategory.id] ?? 0)} مرکز فعال
              </span>
              <span className="hidden md:inline text-slate-400" aria-hidden="true">·</span>
              <span className="hidden md:inline text-slate-500 dark:text-slate-400 truncate max-w-md">
                {activeCategory.description}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onSelectCategory(activeCategory.id)}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-blue-300 hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>ورود به صنف {activeCategory.name}</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <span className="sr-only">
        {STREET_SHOWCASE_CONFIG.expandedTitle} — {toPersianDigits(activeCategories.length)} دسته‌بندی
      </span>
    </section>
  );
}
