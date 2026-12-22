/**
 * Pure TypeScript ISO/IEC 18004 Byte-Mode QR Code Encoder (Versions 1..7, ECC Level M).
 * Zero external network calls; works 100% offline for instant SVG & print-ready PNG QR posters.
 */

export interface QrMatrixResult {
  version: number;
  size: number;
  modules: boolean[][];
}

interface VersionSpec {
  version: number;
  size: number;
  blocks: number;
  dataPerBlock: number;
  ecPerBlock: number;
  alignCoords: number[];
}

// ISO/IEC 18004 ECC Level M capacities (Versions 1..7 — covers up to 122 UTF-8 bytes)
const VERSION_SPECS: VersionSpec[] = [
  { version: 1, size: 21, blocks: 1, dataPerBlock: 16, ecPerBlock: 10, alignCoords: [] },
  { version: 2, size: 25, blocks: 1, dataPerBlock: 28, ecPerBlock: 16, alignCoords: [6, 18] },
  { version: 3, size: 29, blocks: 1, dataPerBlock: 44, ecPerBlock: 26, alignCoords: [6, 22] },
  { version: 4, size: 33, blocks: 2, dataPerBlock: 32, ecPerBlock: 18, alignCoords: [6, 26] },
  { version: 5, size: 37, blocks: 2, dataPerBlock: 43, ecPerBlock: 24, alignCoords: [6, 30] },
  { version: 6, size: 41, blocks: 4, dataPerBlock: 27, ecPerBlock: 16, alignCoords: [6, 34] },
  { version: 7, size: 45, blocks: 4, dataPerBlock: 31, ecPerBlock: 18, alignCoords: [6, 22, 38] },
];

// GF(256) log / antilog tables with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_EXP[i + 255] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function buildRsGeneratorPoly(degree: number): Uint8Array {
  let poly: number[] = [1];
  for (let i = 0; i < degree; i += 1) {
    const next = new Array<number>(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j += 1) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return Uint8Array.from(poly);
}

function computeRsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = buildRsGeneratorPoly(ecCount);
  const res = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i += 1) {
    const factor = data[i] ^ res[0];
    res.copyWithin(0, 1);
    res[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j += 1) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return res;
}

function computeFormatBits(maskId: number): number {
  // ECC level M = 0b00
  const data = maskId & 0x07;
  let rem = data << 10;
  for (let i = 4; i >= 0; i -= 1) {
    if ((rem >> (i + 10)) & 1) {
      rem ^= 0x537 << i;
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function getMaskBit(maskId: number, row: number, col: number): boolean {
  switch (maskId) {
    case 0:
      return (row + col) % 2 === 0;
    case 1:
      return row % 2 === 0;
    case 2:
      return col % 3 === 0;
    case 3:
      return (row + col) % 3 === 0;
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    default:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
  }
}

function computePenalty(grid: boolean[][]): number {
  const n = grid.length;
  let penalty = 0;

  // Rule 1: Runs of >= 5 same-color modules
  for (let r = 0; r < n; r += 1) {
    let runH = 1;
    let runV = 1;
    for (let c = 1; c < n; c += 1) {
      if (grid[r][c] === grid[r][c - 1]) {
        runH += 1;
        if (runH === 5) penalty += 3;
        else if (runH > 5) penalty += 1;
      } else {
        runH = 1;
      }
      if (grid[c][r] === grid[c - 1][r]) {
        runV += 1;
        if (runV === 5) penalty += 3;
        else if (runV > 5) penalty += 1;
      } else {
        runV = 1;
      }
    }
  }

  // Rule 2: 2x2 solid blocks
  for (let r = 0; r < n - 1; r += 1) {
    for (let c = 0; c < n - 1; c += 1) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }

  // Rule 3: Finder-like 1:1:3:1:1 patterns
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c <= n - 11; c += 1) {
      const matchH =
        !grid[r][c] &&
        !grid[r][c + 1] &&
        !grid[r][c + 2] &&
        !grid[r][c + 3] &&
        grid[r][c + 4] &&
        !grid[r][c + 5] &&
        grid[r][c + 6] &&
        grid[r][c + 7] &&
        grid[r][c + 8] &&
        !grid[r][c + 9] &&
        grid[r][c + 10];
      const matchHRev =
        grid[r][c] &&
        !grid[r][c + 1] &&
        grid[r][c + 2] &&
        grid[r][c + 3] &&
        grid[r][c + 4] &&
        !grid[r][c + 5] &&
        grid[r][c + 6] &&
        !grid[r][c + 7] &&
        !grid[r][c + 8] &&
        !grid[r][c + 9] &&
        !grid[r][c + 10];
      if (matchH || matchHRev) penalty += 40;
    }
  }

  // Rule 4: Dark proportion balance
  let dark = 0;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (grid[r][c]) dark += 1;
    }
  }
  const pct = (dark * 100) / (n * n);
  penalty += Math.floor(Math.abs(pct - 50) / 5) * 10;
  return penalty;
}

export function encodeQrMatrix(text: string): QrMatrixResult {
  const bytes = new TextEncoder().encode(text.slice(0, 122));
  const totalPayloadNeeded = bytes.length + 2; // 4-bit mode + 8-bit length + 4-bit terminator = 16 bits

  const spec =
    VERSION_SPECS.find((v) => v.blocks * v.dataPerBlock >= totalPayloadNeeded) ??
    VERSION_SPECS[VERSION_SPECS.length - 1];

  const usableBytesLen = Math.min(bytes.length, spec.blocks * spec.dataPerBlock - 2);
  const totalDataCodewords = spec.blocks * spec.dataPerBlock;

  // Build bitstream -> byte array
  const bitBuffer: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i -= 1) {
      bitBuffer.push((val >> i) & 1);
    }
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(usableBytesLen, 8);
  for (let i = 0; i < usableBytesLen; i += 1) {
    pushBits(bytes[i], 8);
  }
  const maxBits = totalDataCodewords * 8;
  const termLen = Math.min(4, maxBits - bitBuffer.length);
  pushBits(0, termLen);
  while (bitBuffer.length % 8 !== 0) {
    bitBuffer.push(0);
  }

  const dataBytes = new Uint8Array(totalDataCodewords);
  for (let i = 0; i < bitBuffer.length / 8; i += 1) {
    let b = 0;
    for (let bit = 0; bit < 8; bit += 1) {
      b = (b << 1) | bitBuffer[i * 8 + bit];
    }
    dataBytes[i] = b;
  }
  const pads = [0xec, 0x11];
  for (let i = bitBuffer.length / 8, p = 0; i < totalDataCodewords; i += 1, p = (p + 1) % 2) {
    dataBytes[i] = pads[p];
  }

  // Split into RS blocks & interleave
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  for (let b = 0; b < spec.blocks; b += 1) {
    const start = b * spec.dataPerBlock;
    const blockData = dataBytes.slice(start, start + spec.dataPerBlock);
    dataBlocks.push(blockData);
    ecBlocks.push(computeRsRemainder(blockData, spec.ecPerBlock));
  }

  const codewords: number[] = [];
  for (let i = 0; i < spec.dataPerBlock; i += 1) {
    for (let b = 0; b < spec.blocks; b += 1) {
      codewords.push(dataBlocks[b][i]);
    }
  }
  for (let i = 0; i < spec.ecPerBlock; i += 1) {
    for (let b = 0; b < spec.blocks; b += 1) {
      codewords.push(ecBlocks[b][i]);
    }
  }

  // Initialize base grid + function mask
  const n = spec.size;
  const baseModules = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));
  const isFunction = Array.from({ length: n }, () => new Array<boolean>(n).fill(false));

  const setFn = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    baseModules[r][c] = dark;
    isFunction[r][c] = true;
  };

  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || c < 0 || r >= n || c >= n) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark =
          inOuter &&
          (dr === 0 ||
            dr === 6 ||
            dc === 0 ||
            dc === 6 ||
            (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFn(r, c, dark);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Alignment patterns
  for (const ar of spec.alignCoords) {
    for (const ac of spec.alignCoords) {
      if (isFunction[ar][ac]) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFn(ar + dr, ac + dc, dark);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i += 1) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }

  // Dark module & reserve format cells
  setFn(4 * spec.version + 9, 8, true);
  for (let i = 0; i <= 8; i += 1) {
    if (!isFunction[8][i]) isFunction[8][i] = true;
    if (!isFunction[i][8]) isFunction[i][8] = true;
  }
  for (let i = n - 8; i < n; i += 1) {
    if (!isFunction[8][i]) isFunction[8][i] = true;
    if (!isFunction[i][8]) isFunction[i][8] = true;
  }

  // Reserve version information blocks if Version >= 7
  if (spec.version >= 7) {
    // Version 7 binary = 000111 110010010100 -> 0x07C94
    let vBits = spec.version << 12;
    let rem = vBits;
    for (let i = 5; i >= 0; i -= 1) {
      if ((rem >> (i + 12)) & 1) rem ^= 0x1f25 << i;
    }
    vBits |= rem;
    for (let i = 0; i < 18; i += 1) {
      const dark = ((vBits >> i) & 1) === 1;
      const a = n - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFn(a, b, dark);
      setFn(b, a, dark);
    }
  }

  // Data bit stream
  const dataBits: boolean[] = [];
  for (const cw of codewords) {
    for (let bit = 7; bit >= 0; bit -= 1) {
      dataBits.push(((cw >> bit) & 1) === 1);
    }
  }

  // Place data codewords in snake pattern
  let bitIdx = 0;
  let upward = true;
  for (let col = n - 1; col >= 1; col -= 2) {
    if (col === 6) col -= 1;
    for (let step = 0; step < n; step += 1) {
      const row = upward ? n - 1 - step : step;
      for (let dc = 0; dc < 2; dc += 1) {
        const c = col - dc;
        if (!isFunction[row][c]) {
          baseModules[row][c] = bitIdx < dataBits.length ? dataBits[bitIdx] : false;
          bitIdx += 1;
        }
      }
    }
    upward = !upward;
  }

  // Try all 8 masks & pick lowest penalty score
  let bestModules = baseModules;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let maskId = 0; maskId < 8; maskId += 1) {
    const candidate = baseModules.map((rowArr, r) =>
      rowArr.map((val, c) => (isFunction[r][c] ? val : val !== getMaskBit(maskId, r, c))),
    );

    const fmt = computeFormatBits(maskId);
    for (let i = 0; i < 15; i += 1) {
      const dark = ((fmt >> i) & 1) === 1;
      // Strip A
      if (i < 6) candidate[8][i] = dark;
      else if (i === 6) candidate[8][7] = dark;
      else if (i === 7) candidate[8][8] = dark;
      else if (i === 8) candidate[7][8] = dark;
      else candidate[14 - i][8] = dark;

      // Strip B
      if (i < 7) candidate[n - 1 - i][8] = dark;
      else candidate[8][n - 15 + i] = dark;
    }

    const score = computePenalty(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestModules = candidate;
    }
  }

  return { version: spec.version, size: n, modules: bestModules };
}

export function buildQrSvgMarkup(
  text: string,
  options?: { fgColor?: string; bgColor?: string; quietZone?: number },
): string {
  const { size, modules } = encodeQrMatrix(text);
  const qz = options?.quietZone ?? 4;
  const total = size + qz * 2;
  const fg = options?.fgColor ?? '#0F172A';
  const bg = options?.bgColor ?? '#FFFFFF';

  const rects: string[] = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      if (modules[r][c]) {
        rects.push(`M${c + qz},${r + qz}h1v1h-1z`);
      }
    }
  }

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">`,
    `<rect width="${total}" height="${total}" fill="${bg}"/>`,
    `<path d="${rects.join('')}" fill="${fg}"/>`,
    `</svg>`,
  ].join('');
}

export function downloadQrSvgFile(url: string, filenameSlug: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const svg = buildQrSvgMarkup(url);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = `keykhalie-qr-${filenameSlug || 'page'}.svg`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
}

/**
 * Renders a crisp high-resolution print-ready PNG counter poster onto an offscreen canvas
 * and downloads it directly without touching outer DOM HTML strings.
 */
export function downloadQrPosterPng(opts: {
  url: string;
  businessName: string;
  categoryName?: string;
  subdomainLabel: string;
  slug: string;
  accentHex?: string;
}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 1240;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const accent = opts.accentHex || '#0F766E';
  // Clean off-white card canvas
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer frame
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(44, 44, canvas.width - 88, canvas.height - 88, 36);
  ctx.fill();
  ctx.stroke();

  // Accent header strip
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.roundRect(44, 44, canvas.width - 88, 220, [36, 36, 0, 0]);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 44px Vazirmatn, sans-serif';
  ctx.fillText(opts.businessName.slice(0, 32), canvas.width / 2, 145);

  ctx.font = '600 24px Vazirmatn, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(opts.categoryName || 'نوبت‌دهی آنلاین بدون معطلی', canvas.width / 2, 204);

  // QR matrix centered on crisp white square
  const qr = encodeQrMatrix(opts.url);
  const qrBoxSize = 540;
  const quiet = 3;
  const cell = qrBoxSize / (qr.size + quiet * 2);
  const qrX = (canvas.width - qrBoxSize) / 2;
  const qrY = 335;

  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(qrX - 24, qrY - 24, qrBoxSize + 48, qrBoxSize + 48, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  for (let r = 0; r < qr.size; r += 1) {
    for (let c = 0; c < qr.size; c += 1) {
      if (qr.modules[r][c]) {
        ctx.fillRect(
          Math.floor(qrX + (c + quiet) * cell),
          Math.floor(qrY + (r + quiet) * cell),
          Math.ceil(cell),
          Math.ceil(cell),
        );
      }
    }
  }

  // Call to action
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 32px Vazirmatn, sans-serif';
  ctx.fillText('دوربین گوشی را بگیرید و آنلاین نوبت بگیرید', canvas.width / 2, 985);

  ctx.fillStyle = accent;
  ctx.font = '700 28px monospace';
  ctx.fillText(opts.subdomainLabel, canvas.width / 2, 1055);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 22px Vazirmatn, sans-serif';
  ctx.fillText('قدرت‌گرفته از کی خالیه · keykhalie.ir', canvas.width / 2, 1135);

  canvas.toBlob((blob) => {
    if (!blob) return;
    const pngUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `keykhalie-poster-${opts.slug || 'qr'}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(pngUrl), 1500);
  }, 'image/png');
}
