export interface MapNavigationProvider {
  id: 'neshan' | 'balad' | 'waze' | 'google';
  label: string;
  shortLabel: string;
  href: string;
}

/**
 * Generates validated external navigation URLs for Iranian and global map apps
 * (Neshan, Balad, Waze, Google Maps) from latitude/longitude coordinates.
 */
export function buildMapNavigationLinks(
  lat: number,
  lng: number,
  label?: string,
): MapNavigationProvider[] {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return [];
  const safeLat = Math.max(-90, Math.min(90, Number(lat.toFixed(6))));
  const safeLng = Math.max(-180, Math.min(180, Number(lng.toFixed(6))));
  const cleanLabel = (label ?? '').trim().slice(0, 60);
  const coordQuery = encodeURIComponent(`${safeLat},${safeLng}`);

  return [
    {
      id: 'neshan',
      label: 'مسیریابی با نشان',
      shortLabel: 'نشان',
      href: `https://neshan.org/maps/routing?destination=${safeLat},${safeLng}`,
    },
    {
      id: 'balad',
      label: 'مسیریابی با بلد',
      shortLabel: 'بلد',
      href: `https://balad.ir/route?destination=${safeLat},${safeLng}${cleanLabel ? `&name=${encodeURIComponent(cleanLabel)}` : ''}`,
    },
    {
      id: 'waze',
      label: 'مسیریابی با ویز',
      shortLabel: 'ویز',
      href: `https://waze.com/ul?ll=${safeLat},${safeLng}&navigate=yes`,
    },
    {
      id: 'google',
      label: 'مسیریابی با گوگل‌مپ',
      shortLabel: 'گوگل‌مپ',
      href: `https://www.google.com/maps/search/?api=1&query=${coordQuery}`,
    },
  ];
}
