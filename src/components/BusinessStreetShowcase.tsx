import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Footprints,
  Moon,
  Pause,
  Sun,
} from 'lucide-react';
import { BusinessCategory, ThemePresetId } from '@/src/types/contracts';
import { STREET_ELEVATION_IMAGES, STREET_PROP_IMAGES } from '@/src/data/seed';
import { STREET_SHOWCASE_CONFIG } from '@/src/data/landingContent';
import { isSafeImageSrc } from './SafeImage';
import { CategoryActionIcon } from './CategoryAmbientDecor';
import { toPersianDigits } from '@/src/lib/booking';
import { getCategoryTone } from '@/src/lib/topicColors';
import { StreetPedestrian3D } from './StreetPedestrian3D';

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
  signInsetX: number;
  lamps: LampCoord[];
  ambientPoints?: { x: number; y: number; r: number }[];
}

const BUILTIN_SHOP_BLUEPRINTS: Record<string, ShopBlueprint> = {
  barber: {
    src: STREET_ELEVATION_IMAGES.barber,
    aspect: '745 / 500',
    ratio: 745 / 500,
    signTop: 7.4,
    signHeight: 18.8,
    signInsetX: 5.0,
    lamps: [
      { x: 24.6, y: 56.2, spread: 19, length: 30 },
      { x: 28.3, y: 58.6, spread: 18, length: 28 },
      { x: 50.9, y: 58.6, spread: 16, length: 28 },
      { x: 71.7, y: 58.6, spread: 19, length: 28 },
      { x: 74.9, y: 56.2, spread: 18, length: 30 },
    ],
  },
  beauty: {
    src: STREET_ELEVATION_IMAGES.beauty,
    aspect: '735 / 500',
    ratio: 735 / 500,
    signTop: 7.4,
    signHeight: 16.5,
    signInsetX: 5.0,
    lamps: [
      { x: 20.5, y: 53.0, spread: 17, length: 30 },
      { x: 23.7, y: 54.4, spread: 17, length: 29 },
      { x: 70.3, y: 65.5, spread: 15, length: 21 },
      { x: 79.8, y: 53.2, spread: 18, length: 30 },
    ],
    ambientPoints: [
      { x: 63.0, y: 66.0, r: 13 },
      { x: 75.8, y: 66.0, r: 13 },
    ],
  },
  gamenet: {
    src: STREET_ELEVATION_IMAGES.gamenet,
    aspect: '754 / 500',
    ratio: 754 / 500,
    signTop: 7.2,
    signHeight: 19.6,
    signInsetX: 5.0,
    lamps: [
      { x: 16.8, y: 57.2, spread: 18, length: 29 },
      { x: 32.5, y: 57.2, spread: 18, length: 29 },
      { x: 67.5, y: 57.2, spread: 18, length: 29 },
      { x: 83.2, y: 57.2, spread: 18, length: 29 },
    ],
  },
  mechanic: {
    src: STREET_ELEVATION_IMAGES.mechanic,
    aspect: '765 / 500',
    ratio: 765 / 500,
    signTop: 6.4,
    signHeight: 19.6,
    signInsetX: 5.5,
    lamps: [
      { x: 20.3, y: 52.8, spread: 18, length: 34 },
      { x: 24.7, y: 55.2, spread: 17, length: 32 },
      { x: 41.8, y: 52.8, spread: 19, length: 34 },
    ],
    ambientPoints: [{ x: 69.2, y: 70.0, r: 12 }],
  },
  cafe: {
    src: STREET_ELEVATION_IMAGES.cafe,
    aspect: '770 / 500',
    ratio: 770 / 500,
    signTop: 6.6,
    signHeight: 18.6,
    signInsetX: 4.5,
    lamps: [
      { x: 31.4, y: 55.8, spread: 18, length: 29 },
      { x: 68.7, y: 55.8, spread: 17, length: 29 },
      { x: 75.5, y: 55.2, spread: 16, length: 29 },
      { x: 81.8, y: 55.8, spread: 17, length: 29 },
    ],
  },
};

function resolvePresetFromCategory(cat: BusinessCategory): ThemePresetId {
  const valid: ThemePresetId[] = ['gamenet', 'barber', 'beauty', 'mechanic', 'cafe', 'neutral'];
  return valid.includes(cat.themePreset) ? cat.themePreset : 'neutral';
}

/**
 * Clean architectural signboard inside the shop fascia with warm perimeter bulbs.
 */
function ArchitecturalSignboard({
  name,
  presetId,
  accentHex,
  isLit,
  isNight,
}: {
  name: string;
  presetId: ThemePresetId;
  accentHex: string;
  isLit: boolean;
  isNight: boolean;
}) {
  const bulbsOn = isLit || isNight;
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      <div
        className={`relative w-full h-full rounded-[5px] border-[1.5px] flex items-center justify-center px-3 shadow-[0_3px_10px_rgba(15,23,42,0.34)] transition-all duration-300 ${
          isLit
            ? 'border-amber-300 bg-gradient-to-b from-[#253042] via-[#1b2432] to-[#131924]'
            : isNight
              ? 'border-amber-400/70 bg-gradient-to-b from-[#202a3b] via-[#171f2d] to-[#101622]'
              : 'border-[#64748b] dark:border-slate-500 bg-gradient-to-b from-[#2a3444] via-[#1e2736] to-[#161e2b]'
        }`}
      >
        <div
          className="pointer-events-none absolute inset-[2px] rounded-[3px] border"
          style={{
            borderColor: bulbsOn ? 'rgba(253, 224, 71, 0.45)' : 'rgba(203, 213, 225, 0.25)',
          }}
        />

        <div className="relative z-10 flex items-center justify-center gap-1.5 min-w-0">
          <span
            className="w-4 h-4 sm:w-5 sm:h-5 rounded-[4px] flex items-center justify-center shrink-0 text-white shadow-xs border border-white/25"
            style={{ backgroundColor: accentHex }}
          >
            <CategoryActionIcon presetId={presetId} className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
          </span>
          <span className="kk-shop-sign-text text-[11px] sm:text-[13px] lg:text-[14px] font-black leading-none tracking-tight whitespace-nowrap truncate">
            {name}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Pure optical lighting atmosphere layered inside shop interiors (zero cartoon SVG shapes)
 * so the realistic architectural storefront artwork stays crisp and cohesive.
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
      {/* Subtle night window interior warmth across display glazing */}
      {isNight && (
        <div
          className="absolute inset-x-[9%] top-[49%] bottom-[10%] rounded-sm transition-opacity duration-300"
          style={{
            opacity: isLit ? 0.52 : 0.32,
            background:
              presetId === 'gamenet'
                ? 'radial-gradient(circle at 28% 62%, rgba(56,189,248,0.48), transparent 45%), radial-gradient(circle at 72% 62%, rgba(168,85,247,0.45), transparent 45%)'
                : 'radial-gradient(ellipse at 50% 48%, rgba(254,240,138,0.46), rgba(245,158,11,0.12) 62%, transparent 82%)',
            mixBlendMode: 'screen',
          }}
        />
      )}
    </div>
  );
}

export type StreetPropKind = 'tree' | 'bistro' | 'bench' | 'planter' | 'bike';

/**
 * Realistically proportioned architectural street furniture & nature illustrations
 * generated via image-generation to match storefront art style and human scale.
 * Relative to a ~3.8m single-story storefront height (~234px desktop):
 * - Tree: ~4.3m (109% of storefront height)
 * - Bistro set w/ parasol: ~2.35m (62% of storefront height)
 * - Bicycle on rack: ~1.05m (28% of storefront height)
 * - Park bench: ~0.90m (24% of storefront height)
 * - Stone planter: ~0.82m (22% of storefront height)
 */
function StreetPropIllustration({
  kind,
  isNight,
}: {
  kind: StreetPropKind;
  isNight: boolean;
}) {
  const specs: Record<StreetPropKind, { src: string; sizeClass: string }> = {
    tree: {
      src: STREET_PROP_IMAGES.tree,
      sizeClass: 'h-[148px] sm:h-[164px] lg:h-[178px] xl:h-[188px] w-auto',
    },
    bistro: {
      src: STREET_PROP_IMAGES.bistro,
      sizeClass: 'h-[78px] sm:h-[88px] lg:h-[96px] xl:h-[102px] w-auto',
    },
    bike: {
      src: STREET_PROP_IMAGES.bike,
      sizeClass: 'h-[42px] sm:h-[46px] lg:h-[50px] xl:h-[54px] w-auto',
    },
    bench: {
      src: STREET_PROP_IMAGES.bench,
      sizeClass: 'h-[38px] sm:h-[42px] lg:h-[46px] xl:h-[48px] w-auto',
    },
    planter: {
      src: STREET_PROP_IMAGES.planter,
      sizeClass: 'h-[34px] sm:h-[38px] lg:h-[42px] xl:h-[44px] w-auto',
    },
  };

  const spec = specs[kind];

  return (
    <div
      aria-hidden="true"
      className="relative flex flex-col items-center justify-end pointer-events-none select-none shrink-0"
    >
      <img
        src={spec.src}
        alt=""
        draggable={false}
        referrerPolicy="no-referrer"
        className={`${spec.sizeClass} object-contain transition-[filter] duration-500 ${
          isNight
            ? 'brightness-[0.84] contrast-[1.06] drop-shadow-[0_4px_5px_rgba(2,6,23,0.62)]'
            : 'drop-shadow-[0_3px_3px_rgba(15,23,42,0.34)]'
        }`}
      />
    </div>
  );
}

/**
 * Generated classic cast-iron boulevard streetlamp post planted directly onto the curb sidewalk,
 * scaled proportionally to single-story storefront height with warm night light cone onto sidewalk & asphalt.
 */
function StreetLampPost({ isNight }: { isNight: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex flex-col items-center justify-end pointer-events-none select-none shrink-0"
    >
      {/* Warm night lantern halo & wide light cone falling over sidewalk & asphalt street */}
      {isNight && (
        <>
          <div
            className="absolute top-[6%] left-1/2 -translate-x-1/2 w-10 h-10 rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(254,249,195,0.92) 0%, rgba(253,224,71,0.45) 45%, rgba(245,158,11,0) 78%)',
              mixBlendMode: 'screen',
            }}
          />
          <div
            className="absolute top-[14%] left-1/2 -translate-x-1/2 w-28 sm:w-36 h-[165px] sm:h-[195px] pointer-events-none"
            style={{
              clipPath: 'polygon(44% 0%, 56% 0%, 100% 100%, 0% 100%)',
              background:
                'linear-gradient(180deg, rgba(254,240,138,0.44) 0%, rgba(251,191,36,0.18) 46%, rgba(245,158,11,0.04) 84%, rgba(245,158,11,0) 100%)',
              mixBlendMode: 'screen',
            }}
          />
        </>
      )}

      <img
        src={STREET_PROP_IMAGES.lamp}
        alt=""
        draggable={false}
        referrerPolicy="no-referrer"
        className={`h-[144px] sm:h-[160px] lg:h-[174px] xl:h-[182px] w-auto object-contain transition-[filter] duration-500 ${
          isNight
            ? 'brightness-95 drop-shadow-[0_0_8px_rgba(253,224,71,0.3)]'
            : 'drop-shadow-[0_2px_2px_rgba(15,23,42,0.28)]'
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
  isNight,
}: {
  category: BusinessCategory;
  isLit: boolean;
  isNight: boolean;
}) {
  const tone = getCategoryTone(category.id);
  const presetId = resolvePresetFromCategory(category);
  const hasCustomImage =
    category.streetImage && isSafeImageSrc(category.streetImage);
  const lamps = [22, 50, 78];

  return (
    <div
      className="relative w-full h-full shrink-0 flex flex-col justify-end"
    >
      <div className="h-[6.5%] w-full bg-[#e6e3d8] dark:bg-[#2a3140] border-t-2 border-x border-slate-700/80 dark:border-slate-500/80 rounded-t-[2px]" />

      <div className="relative h-[19%] mx-[4%] flex items-center justify-center">
        <ArchitecturalSignboard
          name={category.name}
          presetId={presetId}
          accentHex={tone.accentHex}
          isLit={isLit}
          isNight={isNight}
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
                  isLit ? 'opacity-100' : isNight ? 'opacity-80' : ''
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

/**
 * Continuous Pedestrian-Walk Street Showcase (Day & Night):
 * - Zero slide snapping: smooth drag-to-walk, hold arrows, and optional auto-stroll toggle.
 * - Cohesive generated architectural street furniture & tall streetlamps scaled realistically to storefront height.
 * - Wide limestone-slab sidewalk holding props, granite curb blocks, and dark asphalt road with white lane markings & zebra crosswalk.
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

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({ active: false, startX: 0, startScrollLeft: 0, moved: false });
  const suppressClickRef = useRef(false);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [gazeYawOffset, setGazeYawOffset] = useState(0);
  const [isScrollable, setIsScrollable] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isNight, setIsNight] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  );
  const [autoStroll, setAutoStroll] = useState(false);
  const [holdScrollDir, setHoldScrollDir] = useState<'prev' | 'next' | null>(null);
  const [walkProgress, setWalkProgress] = useState(0);
  const [isPedestrianWalking, setIsPedestrianWalking] = useState(false);
  const [walkHeading, setWalkHeading] = useState<-1 | 1>(-1);

  const autoStrollDirRef = useRef<-1 | 1>(-1);
  const virtualScrollLeftRef = useRef(0);
  const prevScrollLeftRef = useRef(0);
  const walkIdleTimerRef = useRef<number | null>(null);
  const stepAnimRafRef = useRef<number>(0);
  const holdDelayTimerRef = useRef<number | null>(null);
  const holdActivatedRef = useRef(false);

  const cancelStepAnim = useCallback(() => {
    if (stepAnimRafRef.current) {
      window.cancelAnimationFrame(stepAnimRafRef.current);
      stepAnimRafRef.current = 0;
    }
  }, []);

  const updateScrollState = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    setIsScrollable(maxScroll > 6);
    if (maxScroll > 0) {
      const ratio = Math.min(1, Math.max(0, Math.abs(el.scrollLeft) / maxScroll));
      setWalkProgress(ratio);
    } else {
      setWalkProgress(0);
    }

    const delta = el.scrollLeft - prevScrollLeftRef.current;
    prevScrollLeftRef.current = el.scrollLeft;
    if (Math.abs(delta) > 0.35) {
      setWalkHeading(delta < 0 ? -1 : 1);
      setIsPedestrianWalking(true);
      if (walkIdleTimerRef.current !== null) {
        window.clearTimeout(walkIdleTimerRef.current);
      }
      walkIdleTimerRef.current = window.setTimeout(() => {
        setIsPedestrianWalking(false);
      }, 220);
    }
  }, []);

  useEffect(() => {
    return () => {
      cancelStepAnim();
      if (walkIdleTimerRef.current !== null) {
        window.clearTimeout(walkIdleTimerRef.current);
      }
      if (holdDelayTimerRef.current !== null) {
        window.clearTimeout(holdDelayTimerRef.current);
      }
    };
  }, [cancelStepAnim]);

  const handleShopFocusOrHover = useCallback(
    (categoryId: string, element: HTMLElement | null) => {
      setHoveredId(categoryId);
      const scroller = scrollContainerRef.current;
      if (!scroller || !element) {
        setGazeYawOffset(0);
        return;
      }
      const scrollerRect = scroller.getBoundingClientRect();
      const shopRect = element.getBoundingClientRect();
      const stageCenterX = scrollerRect.left + scrollerRect.width / 2;
      const shopCenterX = shopRect.left + shopRect.width / 2;
      const norm = Math.max(-1, Math.min(1, (shopCenterX - stageCenterX) / 280));
      // Negative norm shifts gaze leftward toward shops on the left, positive toward right
      setGazeYawOffset(-norm * 0.32);
    },
    [],
  );

  useEffect(() => {
    updateScrollState();
    const el = scrollContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateScrollState);
    ro.observe(el);
    return () => ro.disconnect();
  }, [activeCategories.length, updateScrollState]);

  useEffect(() => {
    if (!autoStroll && !holdScrollDir) return;

    const initialEl = scrollContainerRef.current;
    if (initialEl) {
      virtualScrollLeftRef.current = initialEl.scrollLeft;
      const initialMax = Math.max(0, initialEl.scrollWidth - initialEl.clientWidth);
      if (initialEl.scrollLeft >= -1) {
        autoStrollDirRef.current = -1;
      } else if (initialMax > 0 && initialEl.scrollLeft <= -(initialMax - 1)) {
        autoStrollDirRef.current = 1;
      }
    }

    let rafId = 0;
    let lastTs = performance.now();

    const step = (ts: number) => {
      const el = scrollContainerRef.current;
      const dt = Math.min(48, Math.max(1, ts - lastTs));
      lastTs = ts;

      if (el && !dragStateRef.current.active) {
        const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
        // Re-sync virtual float position only if DOM scroll jumped externally (manual wheel/drag/arrow)
        if (Math.abs(virtualScrollLeftRef.current - el.scrollLeft) > 2.5) {
          virtualScrollLeftRef.current = el.scrollLeft;
        }

        if (holdScrollDir && maxScroll > 0) {
          const nextHold = Math.max(
            -maxScroll,
            Math.min(0, virtualScrollLeftRef.current + (holdScrollDir === 'next' ? -0.26 : 0.26) * dt),
          );
          virtualScrollLeftRef.current = nextHold;
          el.scrollLeft = nextHold;
        } else if (autoStroll && !hoveredId && maxScroll > 2) {
          // Ping-pong bidirectional stroll using floating-point accumulator (avoids <1px DOM truncation & start trap)
          const nextLeft = virtualScrollLeftRef.current + autoStrollDirRef.current * 0.085 * dt;
          if (autoStrollDirRef.current < 0 && nextLeft <= -maxScroll) {
            virtualScrollLeftRef.current = -maxScroll;
            el.scrollLeft = -maxScroll;
            autoStrollDirRef.current = 1;
          } else if (autoStrollDirRef.current > 0 && nextLeft >= 0) {
            virtualScrollLeftRef.current = 0;
            el.scrollLeft = 0;
            autoStrollDirRef.current = -1;
          } else {
            virtualScrollLeftRef.current = nextLeft;
            el.scrollLeft = nextLeft;
          }
        }
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [autoStroll, holdScrollDir, hoveredId]);

  const nudgeWalk = useCallback(
    (direction: 'prev' | 'next') => {
      const el = scrollContainerRef.current;
      if (!el) return;
      setAutoStroll(false);
      cancelStepAnim();

      const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      if (maxScroll <= 0) return;

      // Single short pedestrian step (~110px) strictly clamped inside [-maxScroll, 0]
      const delta = direction === 'next' ? -110 : 110;
      const startLeft = el.scrollLeft;
      const targetLeft = Math.max(-maxScroll, Math.min(0, startLeft + delta));
      if (Math.abs(targetLeft - startLeft) < 0.5) return;

      const startTs = performance.now();
      const duration = 240;

      const animateStep = (now: number) => {
        const t = Math.min(1, (now - startTs) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.scrollLeft = startLeft + (targetLeft - startLeft) * eased;
        if (t < 1) {
          stepAnimRafRef.current = window.requestAnimationFrame(animateStep);
        } else {
          stepAnimRafRef.current = 0;
        }
      };

      stepAnimRafRef.current = window.requestAnimationFrame(animateStep);
    },
    [cancelStepAnim],
  );

  const startHoldWalk = (dir: 'prev' | 'next') => {
    holdActivatedRef.current = false;
    if (holdDelayTimerRef.current !== null) {
      window.clearTimeout(holdDelayTimerRef.current);
    }
    holdDelayTimerRef.current = window.setTimeout(() => {
      holdActivatedRef.current = true;
      setAutoStroll(false);
      cancelStepAnim();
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

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const el = scrollContainerRef.current;
    if (!el) return;
    setAutoStroll(false);
    cancelStepAnim();
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
    suppressClickRef.current = false;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    const dx = e.clientX - dragStateRef.current.startX;
    if (Math.abs(dx) > 6) {
      dragStateRef.current.moved = true;
      suppressClickRef.current = true;
    }
    el.scrollLeft = dragStateRef.current.startScrollLeft - dx;
  };

  const handlePointerUpOrCancel = () => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 60);
  };

  const activeCategory = useMemo(
    () =>
      activeCategories.find((c) => c.id === hoveredId) ??
      activeCategories[0] ??
      null,
    [activeCategories, hoveredId],
  );

  if (activeCategories.length === 0) return null;

  // Seam-aligned curbside furniture sequence (4 seams between 5 built-in shops show lamp, tree, bench, bike; extra shops cycle lamp & bistro)
  const seamPropSequence: Array<{ type: 'lamp' } | { type: 'prop'; kind: StreetPropKind }> = [
    { type: 'lamp' },
    { type: 'prop', kind: 'tree' },
    { type: 'prop', kind: 'bench' },
    { type: 'prop', kind: 'bike' },
    { type: 'lamp' },
    { type: 'prop', kind: 'bistro' },
  ];

  return (
    <section
      id="kk-street-showcase"
      aria-labelledby="kk-street-heading"
      className="w-full scroll-mt-20 space-y-4 overflow-x-clip"
    >
      {/* Header row with Day/Night & Pedestrian Walk controls */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1 max-w-2xl">
          <h2
            id="kk-street-heading"
            className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 leading-tight"
          >
            هر کسب‌وکاری که بخوای، توی یه خیابون
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            آزادانه در پیاده‌رو قدم بزن، نمای واقعی هر مغازه را ببین، شب و روز خیابان را تغییر بده و وارد صنف دلخواه شو.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          {/* Day / Night toggle */}
          <div
            role="group"
            aria-label="حالت روز و شب خیابان"
            className="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-1"
          >
            <button
              type="button"
              onClick={() => setIsNight(false)}
              aria-pressed={!isNight}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                !isNight
                  ? 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>روز</span>
            </button>
            <button
              type="button"
              onClick={() => setIsNight(true)}
              aria-pressed={isNight}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                isNight
                  ? 'bg-slate-900 text-amber-200 dark:bg-blue-500/25 dark:text-blue-200'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>شب</span>
            </button>
          </div>

          {isScrollable && (
            <>
              <button
                type="button"
                onClick={() => {
                  setHoveredId(null);
                  setAutoStroll((v) => !v);
                }}
                aria-pressed={autoStroll}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  autoStroll
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-blue-500 dark:bg-blue-500 dark:text-slate-950'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-teal-600'
                }`}
              >
                {autoStroll ? <Pause className="w-3.5 h-3.5" /> : <Footprints className="w-3.5 h-3.5" />}
                <span>{autoStroll ? 'توقف قدم‌زدن' : 'قدم‌زدن خودکار'}</span>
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
                    nudgeWalk('prev');
                  }}
                  aria-label="حرکت به مغازه‌های قبلی"
                  className="w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-teal-600 dark:hover:border-blue-400 cursor-pointer transition-colors"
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
                    nudgeWalk('next');
                  }}
                  aria-label="حرکت به مغازه‌های بعدی"
                  className="w-9 h-9 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 inline-flex items-center justify-center text-slate-700 dark:text-slate-200 hover:border-teal-600 dark:hover:border-blue-400 cursor-pointer transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Sky + Living Avenue Stage (Day & Night reactive) */}
      <div
        className={`relative w-full overflow-hidden border-y transition-colors duration-500 ${
          isNight
            ? 'kk-street-night border-slate-800 bg-gradient-to-b from-[#070d1b] via-[#101c34] to-[#1a2742]'
            : 'border-slate-300/80 dark:border-slate-800 bg-gradient-to-b from-[#dceaf7] via-[#ecf3fa] to-[#e4e9ef] dark:from-[#0c1425] dark:via-[#121d33] dark:to-[#192438]'
        }`}
      >
        {/* Celestial Sky Backdrop (Soft sun glow in Day, Crescent Moon & stars in Night) */}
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

        {/* Non-snapping continuous pedestrian scroll track */}
        <div
          ref={scrollContainerRef}
          onScroll={updateScrollState}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUpOrCancel}
          onPointerCancel={handlePointerUpOrCancel}
          onMouseLeave={() => {
            setHoveredId(null);
            handlePointerUpOrCancel();
          }}
          className={`kk-street-track kk-scrollbar-none overflow-x-auto select-none pt-4 sm:pt-5 ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          {/* Full-bleed min-w-full wrapper ensures sidewalk & street span 100% across ultrawide displays */}
          <div className="min-w-full w-max relative flex flex-col">
            {/* Plane 1 & 2: Centered Storefront Terrace Block + Boulevard Perimeter Parapet */}
            <div className="relative w-full flex items-end justify-center">
              {/* Continuous low stone boulevard wall behind sidewalk flanking shops on wide screens */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[20px] sm:h-[24px] z-0 border-t border-slate-500/35 bg-[#e2dfd5] dark:bg-[#1e2636]"
              />

              <div className="mx-auto flex items-end justify-center relative z-20">
                {activeCategories.map((cat, idx) => {
                  const blueprint = BUILTIN_SHOP_BLUEPRINTS[cat.slug];
                  const isLit = hoveredId === cat.id;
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
                          className="pointer-events-none absolute bottom-0 right-1.5 sm:right-2 translate-y-[40px] sm:translate-y-[48px] lg:translate-y-[54px] z-30"
                        >
                          <StreetPropIllustration kind="planter" isNight={isNight} />
                        </div>
                      )}

                      <button
                        type="button"
                        onPointerEnter={(e) => handleShopFocusOrHover(cat.id, e.currentTarget)}
                        onPointerLeave={() => setHoveredId(null)}
                        onFocus={(e) => handleShopFocusOrHover(cat.id, e.currentTarget)}
                        onBlur={() => setHoveredId(null)}
                        onClick={(e) => {
                          if (suppressClickRef.current) {
                            e.preventDefault();
                            return;
                          }
                          onSelectCategory(cat.id);
                        }}
                        aria-label={`مشاهده ${cat.name}`}
                        style={{
                          height: 'var(--kk-shop-h)',
                          width: `calc(var(--kk-shop-h) * ${shopRatio})`,
                        }}
                        className={`kk-shop-elevation relative block shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-600 focus-visible:outline-offset-2 text-center select-none ${
                          isLit ? 'is-lit z-10' : 'z-0'
                        }`}
                      >
                      {blueprint ? (
                        <div className="relative w-full h-full">
                          <img
                            src={blueprint.src}
                            alt={`نمای مغازه ${cat.name}`}
                            draggable={false}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className={`kk-shop-art h-full w-full block object-fill pointer-events-none select-none transition-[filter] duration-300 ${
                              isNight && !isLit ? 'brightness-90 contrast-105' : ''
                            }`}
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
                              left: `${blueprint.signInsetX}%`,
                              right: `${blueprint.signInsetX}%`,
                            }}
                            className="absolute pointer-events-none"
                          >
                            <ArchitecturalSignboard
                              name={cat.name}
                              presetId={presetId}
                              accentHex={tone.accentHex}
                              isLit={isLit}
                              isNight={isNight}
                            />
                          </div>

                          {/* Warm interior pendant lamp glow beams strictly at fixture coordinates */}
                          {blueprint.lamps.map((lamp, lIdx) => (
                            <div
                              key={lIdx}
                              aria-hidden="true"
                              className={`kk-shop-lamp-glow absolute pointer-events-none ${
                                isNight && !isLit ? '!opacity-75' : ''
                              }`}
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
                              className={`kk-shop-lamp-glow absolute -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none ${
                                isNight && !isLit ? '!opacity-70' : ''
                              }`}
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
                        <DynamicCategoryShop
                          category={cat}
                          isLit={isLit}
                          isNight={isNight}
                        />
                      )}
                    </button>

                      {isLastShop && activeCategories.length > 1 && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-0 left-1.5 sm:left-2 translate-y-[40px] sm:translate-y-[48px] lg:translate-y-[54px] z-30"
                        >
                          <StreetLampPost isNight={isNight} />
                        </div>
                      )}

                      {/* Flush architectural masonry seam + 3D curbside props planted along the border between sidewalk & street */}
                      {idx < activeCategories.length - 1 && (
                        <div
                          aria-hidden="true"
                          className="relative w-[4px] sm:w-[6px] h-[142px] sm:h-[160px] lg:h-[172px] xl:h-[182px] bg-[#e2dfd5] dark:bg-slate-800 border-x border-slate-600/35 shrink-0 pointer-events-none overflow-visible"
                        >
                          <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-max translate-y-[40px] sm:translate-y-[48px] lg:translate-y-[54px] z-30">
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
              <div className="kk-cobblestone-sidewalk relative h-[46px] sm:h-[54px] lg:h-[60px] w-full border-t border-slate-500/50 dark:border-slate-700" />

              {/* Granite Curb Stones separating sidewalk from street */}
              <div
                className="relative h-2 sm:h-2.5 w-full border-y border-slate-600/75"
                style={{
                  backgroundColor: isNight ? '#334155' : '#b8c2ce',
                  backgroundImage:
                    'repeating-linear-gradient(90deg, transparent 0px, transparent 66px, rgba(15,23,42,0.35) 66px, rgba(15,23,42,0.35) 68px)',
                }}
              />

              {/* Plane 4: Full-Width Compact Dark Asphalt Roadway */}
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

        {/* Plane 4 Foreground Actor: Compact 3D Pedestrian walking inside street lane; peeks into hovered shop ONLY when not scrolling */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-[10px] sm:bottom-[12px] lg:bottom-[14px] z-40 w-[96px] h-[118px] sm:w-[108px] sm:h-[132px] lg:w-[118px] lg:h-[144px]"
        >
          <StreetPedestrian3D
            isWalking={isPedestrianWalking}
            walkHeading={walkHeading}
            isLookingAtShop={Boolean(hoveredId) && !isPedestrianWalking}
            isNight={isNight}
            gazeYawOffset={gazeYawOffset}
          />
        </div>

        {/* Minimal pedestrian walk progress bar */}
        {isScrollable && (
          <div
            aria-hidden="true"
            className="h-[3px] w-full bg-slate-900/20 dark:bg-slate-950/60"
          >
            <div
              className="h-full bg-teal-600 dark:bg-blue-400 transition-[width] duration-75"
              style={{ width: `${Math.max(18, Math.round(walkProgress * 100))}%` }}
            />
          </div>
        )}
      </div>

      {/* Quiet interactive readout bar below the street */}
      {activeCategory && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 pb-2 border-b border-slate-300/80 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm min-w-0">
              <span className="font-black text-slate-900 dark:text-slate-50">
                {activeCategory.name}
              </span>
              <span className="text-slate-400" aria-hidden="true">·</span>
              <span className="text-slate-600 dark:text-slate-300 tabular-nums">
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
