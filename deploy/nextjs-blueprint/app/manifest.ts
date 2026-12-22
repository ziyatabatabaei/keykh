import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'کی خالیه | رزرو آنلاین نوبت کسب‌وکارها',
    short_name: 'کی خالیه',
    description:
      'مشاهده خدمات، قیمت و ساعت‌های خالی کسب‌وکارها و رزرو آنلاین نوبت در آرایشگاه، زیبایی، گیم‌نت، کافه و تعمیرگاه.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    dir: 'rtl',
    lang: 'fa',
    theme_color: '#0f766e',
    background_color: '#ebeff6',
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
