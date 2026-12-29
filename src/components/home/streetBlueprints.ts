import type { BusinessCategory, ThemePresetId } from '@/src/types/contracts';
import { STREET_ELEVATION_IMAGES } from '@/src/data/defaults';

export interface LampCoord {
  x: number;
  y: number;
  spread: number;
  length: number;
}

export interface ShopBlueprint {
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

export type StreetPropKind = 'tree' | 'bistro' | 'bench' | 'planter' | 'bike';

export interface StreetMetrics {
  shopWorldW: number[];
  firstCenterAtZero: number;
  lastCenterAtEnd: number;
  forwardPhase1Dist: number;
  returnPhase1Dist: number;
  maxScroll: number;
  totalSpan: number;
}

export const STREET_ASSET_REV = '20261224a';

export function withStreetRev(src: string): string {
  return src.startsWith('/images/') ? `${src}?v=${STREET_ASSET_REV}` : src;
}

export const BUILTIN_SHOP_BLUEPRINTS: Record<string, ShopBlueprint> = {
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

export function resolvePresetFromCategory(cat: BusinessCategory): ThemePresetId {
  const valid: ThemePresetId[] = ['gamenet', 'barber', 'beauty', 'mechanic', 'cafe', 'clinic', 'sports', 'neutral'];
  return valid.includes(cat.themePreset) ? cat.themePreset : 'neutral';
}
