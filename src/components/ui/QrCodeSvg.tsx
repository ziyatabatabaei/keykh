import { useMemo } from 'react';
import { encodeQrMatrix } from '@/src/lib/qrCode';

interface QrCodeSvgProps {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  quietZone?: number;
  label?: string;
  className?: string;
}

/**
 * OWASP-safe pure React SVG QR renderer using the local offline encoder
 * (pure JSX vector paths without raw HTML injection, crisp edges at every DPR).
 */
export function QrCodeSvg({
  value,
  size = 136,
  fgColor = '#0F172A',
  bgColor = '#FFFFFF',
  quietZone = 3,
  label = 'کد QR پیگیری رزرو',
  className = '',
}: QrCodeSvgProps) {
  const qr = useMemo(() => {
    try {
      const encoded = encodeQrMatrix(value || 'https://keykhalie.ir');
      const total = encoded.size + quietZone * 2;
      const cmds: string[] = [];
      for (let r = 0; r < encoded.size; r += 1) {
        for (let c = 0; c < encoded.size; c += 1) {
          if (encoded.modules[r][c]) {
            cmds.push(`M${c + quietZone},${r + quietZone}h1v1h-1z`);
          }
        }
      }
      return { total, pathData: cmds.join('') };
    } catch {
      return null;
    }
  }, [value, quietZone]);

  if (!qr) {
    return (
      <div
        role="img"
        aria-label={label}
        style={{ width: size, height: size }}
        className={`rounded-lg border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-[10px] text-slate-500 ${className}`}
      >
        QR در دسترس نیست
      </div>
    );
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${qr.total} ${qr.total}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
      className={className}
    >
      <rect width={qr.total} height={qr.total} fill={bgColor} />
      <path d={qr.pathData} fill={fgColor} />
    </svg>
  );
}
