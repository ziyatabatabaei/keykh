import { BusinessCategory, ThemePresetId } from '@/src/types/contracts';
import { isSafeImageSrc } from '@/src/components/ui/SafeImage';

export const ALLOWED_CATEGORY_UPLOAD_MIMES = [
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

export const MAX_CATEGORY_UPLOAD_BYTES = 3 * 1024 * 1024; // 3 MB

export const STREET_IMAGE_SIZE = 520;

interface StorefrontPalette {
  skyTop: string;
  skyBottom: string;
  wall: string;
  wallShade: string;
  trim: string;
  awningA: string;
  awningB: string;
  windowGlow: string;
  windowFrame: string;
  accent: string;
}

const THEME_PALETTES: Record<ThemePresetId, StorefrontPalette[]> = {
  barber: [
    {
      skyTop: '#dbe4ea',
      skyBottom: '#eef2f4',
      wall: '#d8cbb8',
      wallShade: '#bcae98',
      trim: '#3c3631',
      awningA: '#1e3a3a',
      awningB: '#f2eadc',
      windowGlow: '#f6d294',
      windowFrame: '#292524',
      accent: '#0f766e',
    },
    {
      skyTop: '#dde5ea',
      skyBottom: '#f2efe9',
      wall: '#44505c',
      wallShade: '#313a44',
      trim: '#c8b28e',
      awningA: '#7c2d12',
      awningB: '#f5efe6',
      windowGlow: '#f5ca82',
      windowFrame: '#1e242b',
      accent: '#b45309',
    },
  ],
  beauty: [
    {
      skyTop: '#e7e2ea',
      skyBottom: '#f5f1f3',
      wall: '#efe3da',
      wallShade: '#d9c8bd',
      trim: '#6d4c41',
      awningA: '#9d4d63',
      awningB: '#fbf6f2',
      windowGlow: '#fae3c6',
      windowFrame: '#4a3531',
      accent: '#be185d',
    },
    {
      skyTop: '#e3e8eb',
      skyBottom: '#f4f0ed',
      wall: '#e6dfd3',
      wallShade: '#cec3b3',
      trim: '#4b5563',
      awningA: '#3f625c',
      awningB: '#f9f5ee',
      windowGlow: '#f8dcb2',
      windowFrame: '#2f3836',
      accent: '#0f766e',
    },
  ],
  gamenet: [
    {
      skyTop: '#cad4e0',
      skyBottom: '#e2e8f0',
      wall: '#2b3446',
      wallShade: '#1d2433',
      trim: '#64748b',
      awningA: '#1d4ed8',
      awningB: '#0f172a',
      windowGlow: '#60a5fa',
      windowFrame: '#0b1220',
      accent: '#3b82f6',
    },
    {
      skyTop: '#d3dce6',
      skyBottom: '#e9eff5',
      wall: '#373e4c',
      wallShade: '#252b36',
      trim: '#94a3b8',
      awningA: '#0f766e',
      awningB: '#1e293b',
      windowGlow: '#5eead4',
      windowFrame: '#111827',
      accent: '#14b8a6',
    },
  ],
  mechanic: [
    {
      skyTop: '#dde3e8',
      skyBottom: '#eff2f4',
      wall: '#c6bcb0',
      wallShade: '#a4998c',
      trim: '#334155',
      awningA: '#b45309',
      awningB: '#334155',
      windowGlow: '#fcd38d',
      windowFrame: '#1e293b',
      accent: '#d97706',
    },
    {
      skyTop: '#dbe2e8',
      skyBottom: '#eef1f4',
      wall: '#7b848c',
      wallShade: '#5f6870',
      trim: '#1f2937',
      awningA: '#1e3a5f',
      awningB: '#d1d5db',
      windowGlow: '#fde0a6',
      windowFrame: '#111827',
      accent: '#2563eb',
    },
  ],
  cafe: [
    {
      skyTop: '#e3e4dd',
      skyBottom: '#f2f0ea',
      wall: '#c97b58',
      wallShade: '#a76041',
      trim: '#3b2922',
      awningA: '#2f4f42',
      awningB: '#f6efe4',
      windowGlow: '#f9d494',
      windowFrame: '#291c16',
      accent: '#0f766e',
    },
    {
      skyTop: '#e1e5e8',
      skyBottom: '#f3efe9',
      wall: '#dfd5c5',
      wallShade: '#c3b6a2',
      trim: '#4a3728',
      awningA: '#78350f',
      awningB: '#faf5ec',
      windowGlow: '#fad9a0',
      windowFrame: '#2d2018',
      accent: '#b45309',
    },
  ],
  clinic: [
    {
      skyTop: '#dce7ea',
      skyBottom: '#f2f7f8',
      wall: '#ebe6dc',
      wallShade: '#d4ccc0',
      trim: '#5c4b3b',
      awningA: '#0f766e',
      awningB: '#f8fafc',
      windowGlow: '#fbe7c6',
      windowFrame: '#334155',
      accent: '#0f766e',
    },
  ],
  sports: [
    {
      skyTop: '#cfd8e3',
      skyBottom: '#e5ecf3',
      wall: '#2a3342',
      wallShade: '#1d2430',
      trim: '#7c4d32',
      awningA: '#1d4ed8',
      awningB: '#0f172a',
      windowGlow: '#fde6b3',
      windowFrame: '#111827',
      accent: '#2563eb',
    },
  ],
  neutral: [
    {
      skyTop: '#dce4ea',
      skyBottom: '#eff3f6',
      wall: '#e3ddd2',
      wallShade: '#c7bfb1',
      trim: '#334155',
      awningA: '#0f766e',
      awningB: '#f8fafc',
      windowGlow: '#fae0b0',
      windowFrame: '#1e293b',
      accent: '#0f766e',
    },
    {
      skyTop: '#dbe2eb',
      skyBottom: '#edf2f7',
      wall: '#cbd5e1',
      wallShade: '#aebbc9',
      trim: '#1e293b',
      awningA: '#1e40af',
      awningB: '#f1f5f9',
      windowGlow: '#fce3b4',
      windowFrame: '#0f172a',
      accent: '#2563eb',
    },
    {
      skyTop: '#e4e2dc',
      skyBottom: '#f4f2ed',
      wall: '#d5c1a9',
      wallShade: '#b8a187',
      trim: '#3f2e21',
      awningA: '#3f6212',
      awningB: '#faf7f0',
      windowGlow: '#f6d193',
      windowFrame: '#271e17',
      accent: '#4d7c0f',
    },
  ],
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Pure validation helper for category image uploads.
 * Blocks unsafe types (SVG, HTML, scripts) and enforces 3 MB max payload.
 */
export function validateCategoryUploadFile(file: {
  type: string;
  size: number;
}): string | null {
  const mime = file.type.trim().toLowerCase();
  if (
    !ALLOWED_CATEGORY_UPLOAD_MIMES.includes(
      mime as (typeof ALLOWED_CATEGORY_UPLOAD_MIMES)[number],
    )
  ) {
    return 'فرمت فایل مجاز نیست. لطفاً تصویر PNG، JPG یا WebP انتخاب کنید.';
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return 'فایل انتخاب‌شده خالی یا نامعتبر است.';
  }
  if (file.size > MAX_CATEGORY_UPLOAD_BYTES) {
    return 'حجم تصویر باید کمتر از ۳ مگابایت باشد.';
  }
  return null;
}

/**
 * Resolves the street showcase image URL for a category with strict priority:
 * custom category `streetImage` -> built-in seeded street facade -> safe `coverImage`.
 */
export function resolveCategoryStreetImage(
  cat: Pick<BusinessCategory, 'slug' | 'coverImage' | 'streetImage'>,
  builtInStreetImages: Record<string, string>,
): string {
  if (cat.streetImage && isSafeImageSrc(cat.streetImage)) {
    return cat.streetImage;
  }
  const seeded = builtInStreetImages[cat.slug];
  if (seeded && isSafeImageSrc(seeded)) {
    return seeded;
  }
  if (cat.coverImage && isSafeImageSrc(cat.coverImage)) {
    return cat.coverImage;
  }
  return '';
}

/**
 * Reads a validated user-uploaded image, center-crops it 1:1 to 520x520,
 * and re-encodes to compressed WebP (stripping metadata and keeping storage small).
 */
export function processCategoryUploadFile(file: File): Promise<string> {
  const validationError = validateCategoryUploadFile(file);
  if (validationError) {
    return Promise.reject(new Error(validationError));
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const size = STREET_IMAGE_SIZE;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('مرورگر امکان پردازش تصویر را ندارد.');
        }

        const minSide = Math.min(img.naturalWidth, img.naturalHeight);
        const sx = Math.max(0, (img.naturalWidth - minSide) / 2);
        const sy = Math.max(0, (img.naturalHeight - minSide) / 2);

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        let dataUrl = canvas.toDataURL('image/webp', 0.82);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        }
        resolve(dataUrl);
      } catch (err) {
        reject(
          err instanceof Error
            ? err
            : new Error('خطا در آماده‌سازی تصویر آپلودشده.'),
        );
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('فایل تصویری معتبر نیست یا قابل خواندن نبود.'));
    };

    img.src = objectUrl;
  });
}

/**
 * Generates a cohesive 1:1 (520x520) architectural street storefront WebP image
 * aligned to the exact sidewalk horizon (y = 442px) used by all street facades.
 */
export function generateArchitecturalStorefrontWebP(options: {
  name: string;
  slug: string;
  themePreset: ThemePresetId;
  variantIndex?: number;
}): string {
  const size = STREET_IMAGE_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const seed = hashSeed(`${options.slug}|${options.name}`) + (options.variantIndex ?? 0);
  const palettes = THEME_PALETTES[options.themePreset] ?? THEME_PALETTES.neutral;
  const palette = palettes[seed % palettes.length];
  const archedDoor = seed % 2 === 0;
  const hasAwning = seed % 3 !== 2;

  // 1. Soft atmospheric sky wash
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 140);
  skyGrad.addColorStop(0, palette.skyTop);
  skyGrad.addColorStop(1, palette.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural cloud tint
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(92 + (seed % 70), 42, 34, 0, Math.PI * 2);
  ctx.arc(124 + (seed % 70), 46, 26, 0, Math.PI * 2);
  ctx.fill();

  // 2. Stepped building facade & cornice sitting cleanly on y=442 sidewalk
  const buildingTop = 64;
  const sidewalkY = 442;
  const facadeX = 32;
  const facadeW = size - facadeX * 2;

  // Side recessed wings for architectural depth
  ctx.fillStyle = palette.wallShade;
  ctx.fillRect(0, buildingTop + 26, facadeX, sidewalkY - buildingTop - 26);
  ctx.fillRect(size - facadeX, buildingTop + 26, facadeX, sidewalkY - buildingTop - 26);

  // Main facade body
  ctx.fillStyle = palette.wall;
  ctx.fillRect(facadeX, buildingTop, facadeW, sidewalkY - buildingTop);

  // Subtle horizontal masonry lines
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)';
  ctx.lineWidth = 1;
  for (let y = buildingTop + 34; y < sidewalkY; y += 26) {
    ctx.beginPath();
    ctx.moveTo(facadeX, y);
    ctx.lineTo(facadeX + facadeW, y);
    ctx.stroke();
  }

  // Rooftop architectural cornice molding
  ctx.fillStyle = palette.trim;
  ctx.fillRect(facadeX - 8, buildingTop - 10, facadeW + 16, 14);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(facadeX - 6, buildingTop - 10, facadeW + 12, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(facadeX - 2, buildingTop + 4, facadeW + 4, 5);

  // Upper transom windows
  const upperY = buildingTop + 24;
  const upperCount = 3;
  const upperGap = 24;
  const upperW = (facadeW - 56 - upperGap * (upperCount - 1)) / upperCount;
  for (let i = 0; i < upperCount; i += 1) {
    const wx = facadeX + 28 + i * (upperW + upperGap);
    ctx.fillStyle = palette.windowFrame;
    ctx.fillRect(wx - 4, upperY - 4, upperW + 8, 72);
    const glassGrad = ctx.createLinearGradient(wx, upperY, wx, upperY + 64);
    glassGrad.addColorStop(0, '#5a6b7c');
    glassGrad.addColorStop(1, palette.windowGlow);
    ctx.fillStyle = glassGrad;
    ctx.fillRect(wx, upperY, upperW, 64);

    // Mullion bar
    ctx.fillStyle = palette.windowFrame;
    ctx.fillRect(wx + upperW / 2 - 2, upperY, 4, 64);
    ctx.fillRect(wx, upperY + 30, upperW, 3);
  }

  // 3. Signboard fascia band (clean blank architectural plaque — zero garbled text)
  const signY = 170;
  ctx.fillStyle = palette.trim;
  ctx.fillRect(facadeX + 18, signY, facadeW - 36, 32);
  ctx.fillStyle = palette.accent;
  ctx.fillRect(facadeX + 24, signY + 5, 10, 22);
  ctx.fillRect(facadeX + facadeW - 34, signY + 5, 10, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(facadeX + 42, signY + 14, facadeW - 84, 3);

  // 4. Lower shopfront zone: Door + Display glass
  const shopTop = 216;
  const shopBottom = sidewalkY - 8;

  // Storefront frame surround
  ctx.fillStyle = palette.windowFrame;
  ctx.fillRect(facadeX + 18, shopTop, facadeW - 36, shopBottom - shopTop);

  // Door on left (or right depending on variant)
  const doorOnRight = seed % 2 === 1;
  const doorW = 104;
  const doorX = doorOnRight ? facadeX + facadeW - 28 - doorW : facadeX + 28;
  const winW = facadeW - 76 - doorW;
  const winX = doorOnRight ? facadeX + 28 : doorX + doorW + 14;

  // Display window glow
  const winY = shopTop + 14;
  const winH = shopBottom - winY - 20;
  const winGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
  winGrad.addColorStop(0, '#3a322d');
  winGrad.addColorStop(0.28, palette.windowGlow);
  winGrad.addColorStop(1, '#e79e54');
  ctx.fillStyle = winGrad;
  ctx.fillRect(winX, winY, winW, winH);

  // Subtle interior display shelves & hanging pendant lights
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.fillRect(winX + 18, winY + winH * 0.48, winW - 36, 4);
  ctx.fillRect(winX + 18, winY + winH * 0.7, winW - 36, 4);

  // Pendant lights inside display window
  for (let p = 0; p < 2; p += 1) {
    const px = winX + winW * (0.33 + p * 0.34);
    ctx.strokeStyle = 'rgba(15,23,42,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, winY);
    ctx.lineTo(px, winY + 26);
    ctx.stroke();
    ctx.fillStyle = '#fff9db';
    ctx.beginPath();
    ctx.arc(px, winY + 30, 8, Math.PI, 0);
    ctx.fill();
  }

  // Diagonal glass reflection
  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  ctx.moveTo(winX + 14, winY);
  ctx.lineTo(winX + 64, winY);
  ctx.lineTo(winX + 16, winY + winH);
  ctx.lineTo(winX, winY + winH);
  ctx.closePath();
  ctx.fill();

  // Shop entrance door (arched or rectangular)
  const doorTop = shopTop + 14;
  const doorH = shopBottom - doorTop;
  ctx.fillStyle = palette.trim;
  if (archedDoor) {
    ctx.beginPath();
    ctx.arc(doorX + doorW / 2, doorTop + doorW / 2, doorW / 2, Math.PI, 0);
    ctx.lineTo(doorX + doorW, doorTop + doorH);
    ctx.lineTo(doorX, doorTop + doorH);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillRect(doorX, doorTop, doorW, doorH);
  }

  // Door glass pane
  ctx.fillStyle = palette.windowGlow;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(doorX + 16, doorTop + 28, doorW - 32, doorH * 0.48);
  ctx.globalAlpha = 1;

  // Brass door handle
  ctx.fillStyle = '#eab308';
  ctx.fillRect(doorX + (doorOnRight ? 12 : doorW - 18), doorTop + doorH * 0.56, 5, 20);

  // 5. Striped fabric awning or sleek steel canopy above shopfront
  const awningY = shopTop - 4;
  const awningH = 44;
  const awningX = facadeX + 12;
  const awningW = facadeW - 24;

  // Soft shadow underneath awning
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fillRect(awningX + 4, awningY + awningH, awningW - 8, 10);

  if (hasAwning) {
    const stripes = 11;
    const sw = awningW / stripes;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? palette.awningA : palette.awningB;
      ctx.beginPath();
      ctx.moveTo(awningX + i * sw, awningY);
      ctx.lineTo(awningX + (i + 1) * sw, awningY);
      ctx.lineTo(awningX + (i + 1) * sw, awningY + awningH);
      ctx.arc(
        awningX + i * sw + sw / 2,
        awningY + awningH,
        sw / 2,
        0,
        Math.PI,
      );
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = palette.awningA;
    ctx.fillRect(awningX, awningY, awningW, 24);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(awningX, awningY + 24, awningW, 5);
  }

  // 6. Potted architectural planter beside entrance on sidewalk
  const potX = doorOnRight ? doorX - 28 : doorX + doorW + 10;
  const potY = sidewalkY - 30;
  ctx.fillStyle = '#785a47';
  ctx.fillRect(potX, potY, 20, 30);
  ctx.fillStyle = '#3f6212';
  ctx.beginPath();
  ctx.arc(potX + 10, potY - 8, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4d7c0f';
  ctx.beginPath();
  ctx.arc(potX + 14, potY - 14, 10, 0, Math.PI * 2);
  ctx.fill();

  // 7. Continuous stone sidewalk base aligned exactly at y=442
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, sidewalkY, size, 16);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, sidewalkY + 14, size, 4);
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, sidewalkY + 18, size, size - sidewalkY - 18);

  // Subtle architectural outline ink & warm gouache grain
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(facadeX, buildingTop, facadeW, sidewalkY - buildingTop);

  let dataUrl = canvas.toDataURL('image/webp', 0.84);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  }
  return dataUrl;
}
