import type { Metadata, Viewport } from 'next';
import React from 'react';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0f766e' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0f1a' },
  ],
};

export const metadata: Metadata = {
  title: 'کی خالیه | سامانه رزرو آنلاین نوبت کسب‌وکارها',
  description:
    'رزرو آنلاین نوبت در آرایشگاه‌ها، کلینیک‌ها، تعمیرگاه‌ها، گیم‌نت‌ها و کافه‌ها با صفحه اختصاصی هر کسب‌وکار.',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || 'https://keykhalie.ir',
  ),
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'کی خالیه',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'کی خالیه | سامانه رزرو آنلاین نوبت کسب‌وکارها',
    description:
      'مشاهده خدمات، ساعات خالی واقعی و ثبت آنی نوبت در کسب‌وکارهای محلی.',
    locale: 'fa_IR',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl">
      <body className="min-h-screen bg-[#F4F6F9] text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
