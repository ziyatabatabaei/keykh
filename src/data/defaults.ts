import { WorkingDay } from '@/src/types/contracts';

export const GENERATED_IMAGES = {
  heroStudio: '/images/hero-studio.webp',
  barber: '/images/biz-barber.webp',
  beauty: '/images/biz-beauty.webp',
  gamenet: '/images/biz-gamenet.webp',
  mechanic: '/images/biz-mechanic.webp',
  cafe: '/images/biz-cafe.webp',
  clinic: '/images/biz-clinic.webp',
  sports: '/images/biz-sports.webp',
} as const;

export const STREET_IMAGES = {
  barber: '/images/street-barber.webp',
  beauty: '/images/street-beauty.webp',
  gamenet: '/images/street-gamenet.webp',
  mechanic: '/images/street-mechanic.webp',
  cafe: '/images/street-cafe.webp',
  clinic: '/images/street-clinic.webp',
  sports: '/images/street-sports.webp',
} as const;

export const STREET_ELEVATION_IMAGES = {
  barber: '/images/street-elev-barber.webp',
  beauty: '/images/street-elev-beauty.webp',
  gamenet: '/images/street-elev-gamenet.webp',
  mechanic: '/images/street-elev-mechanic.webp',
  cafe: '/images/street-elev-cafe.webp',
  clinic: '/images/street-elev-clinic.webp',
  sports: '/images/street-elev-sports.webp',
} as const;

export const STREET_PROP_IMAGES = {
  lamp: '/images/street-prop-lamp.webp',
  tree: '/images/street-prop-tree.webp',
  bench: '/images/street-prop-bench.webp',
  bike: '/images/street-prop-bike.webp',
  bistro: '/images/street-prop-bistro.webp',
  planter: '/images/street-prop-planter.webp',
} as const;

export const DEFAULT_WORKING_DAYS: WorkingDay[] = [
  { dayIndex: 0, dayName: 'شنبه', isOpen: true, startTime: '09:00', endTime: '20:00' },
  { dayIndex: 1, dayName: 'یکشنبه', isOpen: true, startTime: '09:00', endTime: '20:00' },
  { dayIndex: 2, dayName: 'دوشنبه', isOpen: true, startTime: '09:00', endTime: '20:00' },
  { dayIndex: 3, dayName: 'سه‌شنبه', isOpen: true, startTime: '09:00', endTime: '20:00' },
  { dayIndex: 4, dayName: 'چهارشنبه', isOpen: true, startTime: '09:00', endTime: '20:00' },
  { dayIndex: 5, dayName: 'پنجشنبه', isOpen: true, startTime: '10:00', endTime: '18:00' },
  { dayIndex: 6, dayName: 'جمعه', isOpen: false, startTime: '10:00', endTime: '16:00' },
];
