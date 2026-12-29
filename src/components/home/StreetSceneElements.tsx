import { memo } from 'react';
import type { BusinessCategory, ThemePresetId } from '@/src/types/contracts';
import { STREET_PROP_IMAGES } from '@/src/data/defaults';
import { isSafeImageSrc } from '../ui/SafeImage';
import { CategoryActionIcon } from './CategoryAmbientDecor';
import { getCategoryTone } from '@/src/lib/topicColors';
import {
  resolvePresetFromCategory,
  withStreetRev,
  type StreetPropKind,
} from './streetBlueprints';

/**
 * Authentic Persian 3D Channelium (چلنیوم) fascia signboard.
 */
export const ArchitecturalSignboard = memo(function ArchitecturalSignboard({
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
});

/**
 * Pure optical lighting atmosphere layered inside the active lit shop interior at night.
 */
export const ShopLivingDetails = memo(function ShopLivingDetails({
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
});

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
        <span
          className="absolute bottom-[1px] left-[54%] -translate-x-1/2 w-[108%] h-3.5 rounded-[50%] blur-[2.5px] -skew-x-[34deg]"
          style={{
            background: `linear-gradient(90deg, transparent 4%, ${castTone} 22%, ${castTone} 78%, transparent 96%)`,
          }}
        />
        <span className="absolute bottom-[-2px] left-[6%] w-[20%] h-2 rounded-full blur-[1px]" style={{ backgroundColor: aoTone }} />
        <span className="absolute bottom-[-2px] right-[4%] w-[20%] h-2 rounded-full blur-[1px]" style={{ backgroundColor: aoTone }} />
      </>
    );
  }

  if (kind === 'bike') {
    return (
      <>
        <span
          className="absolute bottom-[1px] left-[55%] -translate-x-1/2 w-[92%] h-2.5 rounded-full blur-[2px] -skew-x-[32deg]"
          style={{ backgroundColor: castTone }}
        />
        <span className="absolute bottom-[-2px] left-[13%] w-[26%] h-2 rounded-full blur-[1px]" style={{ backgroundColor: aoTone }} />
        <span className="absolute bottom-[-2px] right-[12%] w-[26%] h-2 rounded-full blur-[1px]" style={{ backgroundColor: aoTone }} />
      </>
    );
  }

  if (kind === 'tree') {
    return (
      <>
        <span
          className="absolute bottom-[1px] left-[62%] -translate-x-1/2 w-[112%] h-5 rounded-full blur-[4px] -skew-x-[30deg]"
          style={{
            background: `radial-gradient(ellipse at 50% 50%, ${castTone} 0%, transparent 74%)`,
          }}
        />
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
        <span
          className="absolute bottom-[1px] left-[56%] -translate-x-1/2 w-[104%] h-4 rounded-full blur-[3px] -skew-x-[28deg]"
          style={{ backgroundColor: castTone }}
        />
        <span className="absolute bottom-[-2px] left-[14%] w-[16%] h-1.5 rounded-full blur-[1px]" style={{ backgroundColor: aoTone }} />
        <span className="absolute bottom-[-2px] left-1/2 -translate-x-1/2 w-[22%] h-2 rounded-full blur-[1px]" style={{ backgroundColor: aoTone }} />
        <span className="absolute bottom-[-2px] right-[14%] w-[16%] h-1.5 rounded-full blur-[1px]" style={{ backgroundColor: aoTone }} />
      </>
    );
  }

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

export const StreetPropIllustration = memo(function StreetPropIllustration({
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
});

export const StreetLampPost = memo(function StreetLampPost({ isNight }: { isNight: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex flex-col items-center justify-end pointer-events-none select-none shrink-0"
    >
      {!isNight && (
        <span
          className="absolute bottom-[1px] left-[110%] w-20 sm:w-24 h-2.5 rounded-full blur-[2px] -skew-x-[42deg]"
          style={{
            background:
              'linear-gradient(90deg, rgba(15,23,42,0.28) 0%, rgba(15,23,42,0.12) 58%, transparent 100%)',
          }}
        />
      )}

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
});

export const DynamicCategoryShop = memo(function DynamicCategoryShop({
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
});
