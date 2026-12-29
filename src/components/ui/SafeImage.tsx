import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  grayscaleHover?: boolean;
  fallbackLabel?: string;
  priority?: boolean;
}

/**
 * Validates image URLs strictly to block dangerous schemes (e.g. javascript:, data:text/html, svg+xml).
 */
export function isSafeImageSrc(src: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  if (/^https:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const pathLower = parsed.pathname.toLowerCase();
      if (
        pathLower.endsWith('.svg') ||
        pathLower.endsWith('.svgz') ||
        pathLower.endsWith('.html') ||
        pathLower.endsWith('.htm')
      ) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) {
    return trimmed.length <= 2 * 1024 * 1024;
  }
  return false;
}

export function SafeImage({
  src,
  alt,
  className = '',
  grayscaleHover = false,
  fallbackLabel,
  priority = false,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !isSafeImageSrc(src)) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-900 dark:to-slate-800 text-slate-500 dark:text-slate-400 p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageOff className="w-6 h-6 opacity-60" strokeWidth={1.5} />
        {fallbackLabel && <span className="text-xs font-medium">{fallbackLabel}</span>}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${grayscaleHover ? 'kk-card-img' : ''} ${className}`}
    />
  );
}
