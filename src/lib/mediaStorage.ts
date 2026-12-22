import { MediaAsset } from '@/src/types/contracts';
import {
  processCategoryUploadFile,
  validateCategoryUploadFile,
} from './categoryImage';
import { isWordPressApiEnabled, resolveApiDriverConfig } from './apiClient';
import { generateSecureId } from './crypto';

export type MediaAssetKind = MediaAsset['purpose'];

export interface UploadedMediaResult {
  url: string;
  asset: MediaAsset;
  storageDriver: 'wordpress-media' | 'preview-webp';
}

/**
 * Resizes and compresses an uploaded image to lightweight WebP on the client,
 * stripping EXIF metadata and lowering mobile page weight across both preview and live modes.
 */
async function compressImageToWebPFile(
  file: File,
  maxDimension: number,
  quality = 0.82,
): Promise<{ file: File; dataUrl: string; sizeBytes: number; mimeType: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('فایل تصویری معتبر نیست یا قابل خواندن نبود.'));
      el.src = objectUrl;
    });

    const natW = img.naturalWidth || 1;
    const natH = img.naturalHeight || 1;
    const scale = Math.min(1, maxDimension / Math.max(natW, natH));
    const outW = Math.max(1, Math.round(natW * scale));
    const outH = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('مرورگر امکان پردازش تصویر را ندارد.');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, outW, outH);

    let mimeType = 'image/webp';
    let dataUrl = canvas.toDataURL('image/webp', quality);
    if (!dataUrl.startsWith('data:image/webp')) {
      mimeType = 'image/jpeg';
      dataUrl = canvas.toDataURL('image/jpeg', Math.min(0.86, quality + 0.04));
    }

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, mimeType, quality),
    );
    const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'upload';
    const optimizedFile = blob
      ? new File([blob], `${baseName}.${ext}`, { type: mimeType })
      : file;

    return {
      file: optimizedFile,
      dataUrl,
      sizeBytes: optimizedFile.size,
      mimeType: optimizedFile.type || mimeType,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Validates, auto-compresses to WebP, and uploads an image file through the active media pipeline:
 * - Production (`wordpress-bff`): sends optimized multipart FormData to `/media/upload`
 *   (WordPress Media Library / object storage), returning an HTTP URL without storing Base64 in DB.
 * - Standalone Preview (`preview-sandbox`): crops/compresses to lightweight WebP on client.
 */
export async function uploadMediaFile(
  file: File,
  options: {
    tenantId?: string;
    ownerUserId?: string;
    kind: MediaAssetKind;
    altText?: string;
  },
): Promise<UploadedMediaResult> {
  const validationError = validateCategoryUploadFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const nowIso = new Date().toISOString();
  const ownerUserId = options.ownerUserId || 'current-user';
  const maxDimension =
    options.kind === 'logo' ? 520 : options.kind === 'category' ? 520 : 1280;

  if (isWordPressApiEnabled()) {
    const config = resolveApiDriverConfig();
    let uploadCandidate: File = file;
    try {
      const optimized = await compressImageToWebPFile(file, maxDimension, 0.82);
      uploadCandidate = optimized.file;
    } catch {
      // Fall back to original validated file if canvas encoding fails
      uploadCandidate = file;
    }

    const formData = new FormData();
    formData.append('file', uploadCandidate);
    formData.append('kind', options.kind);
    if (options.tenantId) {
      formData.append('tenantId', options.tenantId);
    }
    if (options.altText) {
      formData.append('altText', options.altText);
    }

    const res = await fetch(`${config.basePath}/media/upload`, {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      throw new Error(body.error || body.message || 'آپلود تصویر به سرور ناموفق بود.');
    }

    const data = (await res.json()) as {
      id?: string | number;
      url?: string;
      mimeType?: string;
      sizeBytes?: number;
    };

    if (!data.url) {
      throw new Error('سرور آدرس تصویر آپلودشده را برنگرداند.');
    }

    const asset: MediaAsset = {
      id: String(data.id ?? generateSecureId('media')),
      tenantId: options.tenantId,
      ownerUserId,
      purpose: options.kind,
      url: data.url,
      mimeType: data.mimeType || uploadCandidate.type,
      sizeBytes: data.sizeBytes || uploadCandidate.size,
      storageDriver: 'wp-media',
      createdAt: nowIso,
    };

    return {
      url: data.url,
      asset,
      storageDriver: 'wordpress-media',
    };
  }

  // Standalone browser preview mode: resize/crop & compress to lightweight WebP
  const compressed =
    options.kind === 'category'
      ? {
          dataUrl: await processCategoryUploadFile(file),
          sizeBytes: file.size,
          mimeType: 'image/webp',
        }
      : await compressImageToWebPFile(file, maxDimension, 0.8);

  const asset: MediaAsset = {
    id: generateSecureId('media'),
    tenantId: options.tenantId,
    ownerUserId,
    purpose: options.kind,
    url: compressed.dataUrl,
    mimeType: compressed.mimeType,
    sizeBytes: compressed.sizeBytes,
    storageDriver: 'preview-local',
    createdAt: nowIso,
  };

  return {
    url: compressed.dataUrl,
    asset,
    storageDriver: 'preview-webp',
  };
}
