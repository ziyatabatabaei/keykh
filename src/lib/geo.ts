/**
 * Geographic helpers for province/city selection & Haversine distance calculation.
 */

export interface CityPreset {
  name: string;
  province: string;
  lat: number;
  lng: number;
  zoom: number;
}

export const IRAN_CITY_PRESETS: CityPreset[] = [
  { name: 'تهران', province: 'تهران', lat: 35.7219, lng: 51.3347, zoom: 11 },
  { name: 'اصفهان', province: 'اصفهان', lat: 32.6546, lng: 51.668, zoom: 12 },
  { name: 'شیراز', province: 'فارس', lat: 29.5918, lng: 52.5837, zoom: 12 },
  { name: 'مشهد', province: 'خراسان رضوی', lat: 36.2605, lng: 59.6168, zoom: 12 },
  { name: 'تبریز', province: 'آذربایجان شرقی', lat: 38.0962, lng: 46.2738, zoom: 12 },
  { name: 'کرج', province: 'البرز', lat: 35.8327, lng: 50.9915, zoom: 12 },
];

export const IRAN_PROVINCES: Record<string, string[]> = {
  تهران: ['تهران', 'شهریار', 'اسلامشهر', 'پردیس'],
  اصفهان: ['اصفهان', 'کاشان', 'شاهین‌شهر', 'خمینی‌شهر'],
  فارس: ['شیراز', 'مرودشت', 'جهرم'],
  'خراسان رضوی': ['مشهد', 'نیشابور', 'سبزوار'],
  'آذربایجان شرقی': ['تبریز', 'مراغه', 'مرند'],
  البرز: ['کرج', 'فردیس', 'هشتگرد'],
};

export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface LocationFilter {
  province?: string;
  city?: string;
  address?: string;
  center?: GeoPoint;
  source?: 'map' | 'text' | 'gps';
  label?: string;
}

/** Calculates straight-line distance in kilometers between two lat/lng points. */
export function calculateDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function formatDistancePersian(km: number): string {
  const toFa = (s: string) => s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  if (km < 1) {
    const meters = Math.max(50, Math.round((km * 1000) / 50) * 50);
    return `${toFa(String(meters))} متر`;
  }
  if (km < 20) {
    return `${toFa(km.toFixed(1).replace('.', '٫'))} کیلومتر`;
  }
  return `${toFa(String(Math.round(km)))} کیلومتر`;
}
