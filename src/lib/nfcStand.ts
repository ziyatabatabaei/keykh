import { NfcStandConfig, Tenant } from '@/src/types/contracts';
import { encodeQrMatrix } from '@/src/lib/qrCode';
import { getContrastTextForHex, resolveTenantAccentHex } from '@/src/lib/categoryDecor';
import { ThemePresetId } from '@/src/types/contracts';

export const DEFAULT_NFC_STAND_CONFIG: NfcStandConfig = {
  standTitle: 'رزرو آنلاین بدون معطلی',
  tagline: 'گوشی خود را نزدیک استند کنید یا کد را اسکن نمایید',
  ctaLabel: 'اسکن یا لمس برای رزرو',
  badgeText: 'نوبت‌دهی هوشمند ۲۴ ساعته',
  cardTheme: 'accent',
  cardStyle: 'classic',
  showLogo: true,
  cornerStyle: 'rounded',
  patternStyle: 'none',
  includeQrFallback: true,
  targetPath: '',
};

export function sanitizeNfcSubpath(raw?: string): string {
  const clean = String(raw ?? '').trim().replace(/[^a-zA-Z0-9/_-]/g, '');
  if (!clean) return '';
  return clean.startsWith('/') ? clean : `/${clean}`;
}

export function buildNfcTargetUrl(tenant: Pick<Tenant, 'slug'>, targetPath?: string): string {
  const safePath = sanitizeNfcSubpath(targetPath);
  return `https://${tenant.slug}.keykhalie.ir${safePath}`;
}

function escapeXml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHexColor(raw: unknown, fallback: string): string {
  const val = typeof raw === 'string' ? raw.trim() : '';
  return /^#[0-9a-fA-F]{6}$/.test(val) ? val : fallback;
}

export function buildNfcStandSvgMarkup(params: {
  tenant: Tenant;
  config: NfcStandConfig;
  fallbackPreset?: ThemePresetId;
}): string {
  const { tenant, config, fallbackPreset } = params;
  const baseAccentHex = resolveTenantAccentHex(
    tenant.accentOverride,
    tenant.themePresetOverride,
    fallbackPreset,
  );
  const resolvedAccentHex = sanitizeHexColor(config.customAccentHex, baseAccentHex);
  const url = buildNfcTargetUrl(tenant, config.targetPath);
  const isCustom = config.cardTheme === 'custom';
  const isDark = config.cardTheme === 'dark';
  const isAccent = config.cardTheme === 'accent';
  const bg = isCustom
    ? sanitizeHexColor(config.customBgHex, '#0F172A')
    : isAccent
      ? resolvedAccentHex
      : isDark
        ? '#0F172A'
        : '#FFFFFF';
  const fg = isCustom
    ? getContrastTextForHex(bg)
    : isAccent
      ? getContrastTextForHex(resolvedAccentHex)
      : isDark
        ? '#F8FAFC'
        : '#0F172A';
  const muted = isAccent || isCustom ? fg : isDark ? '#94A3B8' : '#475569';
  const border =
    isAccent || isCustom
      ? 'rgba(255,255,255,0.28)'
      : isDark
        ? 'rgba(148,163,184,0.28)'
        : 'rgba(15,23,42,0.14)';

  const outerRx = config.cornerStyle === 'sharp' ? '8' : '28';
  const innerRx = config.cornerStyle === 'sharp' ? '4' : '22';
  const cardStyle = config.cardStyle ?? 'classic';
  const showLogo = config.showLogo !== false;
  const patternStyle = config.patternStyle ?? 'none';
  const badgeText = (config.badgeText ?? '').trim();

  const patternColor =
    isAccent || isCustom
      ? 'rgba(255,255,255,0.1)'
      : isDark
        ? 'rgba(148,163,184,0.11)'
        : 'rgba(15,118,110,0.08)';
  const patternDefs =
    patternStyle === 'dots'
      ? `<defs><pattern id="kk-nfc-pat" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.4" fill="${patternColor}"/></pattern></defs>`
      : patternStyle === 'grid'
        ? `<defs><pattern id="kk-nfc-pat" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="${patternColor}" stroke-width="1"/></pattern></defs>`
        : patternStyle === 'waves'
          ? `<defs><pattern id="kk-nfc-pat" width="44" height="22" patternUnits="userSpaceOnUse"><path d="M0 11 Q11 2 22 11 T44 11" fill="none" stroke="${patternColor}" stroke-width="1.4"/></pattern></defs>`
          : '';

  const qr = encodeQrMatrix(url);
  const qrSize = 148;
  const cell = qrSize / qr.size;
  const qrX = (420 - qrSize) / 2;
  const qrY = 282;
  let qrPaths = '';
  if (config.includeQrFallback) {
    for (let r = 0; r < qr.size; r += 1) {
      for (let c = 0; c < qr.size; c += 1) {
        if (qr.modules[r][c]) {
          qrPaths += `<rect x="${(qrX + c * cell).toFixed(2)}" y="${(qrY + r * cell).toFixed(2)}" width="${cell.toFixed(2)}" height="${cell.toFixed(2)}" fill="#0F172A"/>`;
        }
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 560" width="420" height="560" direction="rtl">
  ${patternDefs}
  <rect x="0" y="0" width="420" height="560" rx="${outerRx}" fill="${bg}"/>
  ${patternDefs ? `<rect x="0" y="0" width="420" height="560" rx="${outerRx}" fill="url(#kk-nfc-pat)"/>` : ''}
  ${
    cardStyle === 'framed'
      ? `<rect x="14" y="14" width="392" height="532" rx="${innerRx}" fill="none" stroke="${resolvedAccentHex}" stroke-width="3"/><rect x="22" y="22" width="376" height="516" rx="${innerRx}" fill="none" stroke="${border}" stroke-width="1"/>`
      : cardStyle === 'minimal'
        ? `<line x1="60" y1="24" x2="360" y2="24" stroke="${resolvedAccentHex}" stroke-width="3" stroke-linecap="round"/>`
        : `<rect x="14" y="14" width="392" height="532" rx="${innerRx}" fill="none" stroke="${border}" stroke-width="2"/>`
  }
  ${
    badgeText
      ? `<text x="210" y="50" text-anchor="middle" font-family="Vazirmatn, Tahoma, sans-serif" font-size="11" font-weight="700" fill="${muted}" opacity="0.9">${escapeXml(badgeText)}</text>`
      : ''
  }
  ${
    showLogo
      ? `<g transform="translate(210, 86)">
          <circle cx="0" cy="0" r="24" fill="${isAccent || isCustom ? 'rgba(255,255,255,0.16)' : resolvedAccentHex}" stroke="${border}" stroke-width="1.5"/>
          <text x="0" y="7" text-anchor="middle" font-family="Vazirmatn, Tahoma, sans-serif" font-size="18" font-weight="900" fill="${isAccent || isCustom ? fg : getContrastTextForHex(resolvedAccentHex)}">${escapeXml(tenant.logoText || tenant.name.slice(0, 2))}</text>
        </g>`
      : `<g transform="translate(210, 86)" fill="none" stroke="${fg}" stroke-width="4" stroke-linecap="round">
          <path d="M-24 -18 A26 26 0 0 1 -24 18"/>
          <path d="M-12 -10 A14 14 0 0 1 -12 10"/>
          <circle cx="2" cy="0" r="4" fill="${fg}" stroke="none"/>
          <path d="M14 -10 A14 14 0 0 0 14 10"/>
          <path d="M26 -18 A26 26 0 0 0 26 18"/>
        </g>`
  }
  <text x="210" y="142" text-anchor="middle" font-family="Vazirmatn, Tahoma, sans-serif" font-size="23" font-weight="900" fill="${fg}">${escapeXml(tenant.name)}</text>
  <text x="210" y="178" text-anchor="middle" font-family="Vazirmatn, Tahoma, sans-serif" font-size="15.5" font-weight="700" fill="${fg}">${escapeXml(config.standTitle)}</text>
  <text x="210" y="206" text-anchor="middle" font-family="Vazirmatn, Tahoma, sans-serif" font-size="11.5" fill="${muted}" opacity="0.88">${escapeXml(config.tagline)}</text>
  <rect x="108" y="226" width="204" height="30" rx="${config.cornerStyle === 'sharp' ? '6' : '12'}" fill="${isAccent || isCustom ? 'rgba(255,255,255,0.18)' : resolvedAccentHex}" stroke="${border}"/>
  <text x="210" y="246" text-anchor="middle" font-family="Vazirmatn, Tahoma, sans-serif" font-size="11" font-weight="700" fill="${isAccent || isCustom ? fg : getContrastTextForHex(resolvedAccentHex)}">${escapeXml(config.ctaLabel)}</text>
  ${
    config.includeQrFallback
      ? `<rect x="${qrX - 14}" y="${qrY - 14}" width="${qrSize + 28}" height="${qrSize + 28}" rx="${config.cornerStyle === 'sharp' ? '6' : '16'}" fill="#FFFFFF"/>${qrPaths}`
      : `<text x="210" y="348" text-anchor="middle" font-family="Vazirmatn, Tahoma, sans-serif" font-size="14" font-weight="700" fill="${fg}" opacity="0.85">پشتیبانی از لمس NFC</text>`
  }
  <text x="210" y="488" text-anchor="middle" font-family="monospace" font-size="12" font-weight="700" fill="${fg}" direction="ltr">${escapeXml(url.replace(/^https?:\/\//, ''))}</text>
  <text x="210" y="518" text-anchor="middle" font-family="Vazirmatn, Tahoma, sans-serif" font-size="11" fill="${muted}" opacity="0.75">قدرت‌گرفته از پلتفرم رزرو آنلاین کی خالیه</text>
</svg>`;
}

export function downloadNfcStandSvg(params: {
  tenant: Tenant;
  config: NfcStandConfig;
  fallbackPreset?: ThemePresetId;
}): void {
  const svg = buildNfcStandSvgMarkup(params);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nfc-stand-${params.tenant.slug}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadNfcStandPng(params: {
  tenant: Tenant;
  config: NfcStandConfig;
  fallbackPreset?: ThemePresetId;
}): void {
  const svg = buildNfcStandSvgMarkup(params);
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 840;
    canvas.height = 1120;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `nfc-stand-${params.tenant.slug}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    URL.revokeObjectURL(svgUrl);
  };
  img.onerror = () => {
    URL.revokeObjectURL(svgUrl);
    downloadNfcStandSvg(params);
  };
  img.src = svgUrl;
}
