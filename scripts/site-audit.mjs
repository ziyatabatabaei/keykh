#!/usr/bin/env node
/**
 * KeyKhalie Whole-Site Automated Verification & Pre-Server Audit Gate
 * - Runs static security, UI/RTL zero-truncation, performance/chunk, SEO,
 *   anti-monolith, and WordPress/Next.js parity checks across the entire repo.
 * - Executes TypeScript check (`npm run lint`), unit/architecture tests (`npm test`),
 *   and production build (`npm run build`) verifying zero warnings.
 *
 * Flags:
 *   --audit-only   Skip running `lint`, `test`, and `build` (fast static scan)
 *   --strict       Treat pre-server readiness warnings (chat assets / WP visual parity) as hard errors
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const args = new Set(process.argv.slice(2));
const AUDIT_ONLY = args.has('--audit-only');
const STRICT = args.has('--strict');

const failures = [];
const warnings = [];
const passes = [];

function walkFiles(dirRel, predicate = () => true) {
  const start = path.join(ROOT, dirRel);
  if (!fs.existsSync(start)) return [];
  const results = [];
  const stack = [start];
  while (stack.length > 0) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
      const abs = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(abs);
      } else {
        const rel = path.relative(ROOT, abs).replace(/\\/g, '/');
        if (predicate(rel, abs)) results.push({ rel, abs });
      }
    }
  }
  return results.sort((a, b) => a.rel.localeCompare(b.rel));
}

function readRel(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function recordPass(msg) {
  passes.push(msg);
}

function recordFail(msg) {
  failures.push(msg);
}

function recordWarn(msg) {
  if (STRICT) failures.push(msg);
  else warnings.push(msg);
}

// ---------------------------------------------------------------------------
// 1. Security, Form Primitives & Safe Rendering Scan
// ---------------------------------------------------------------------------
const srcFiles = walkFiles('src', (rel) => /\.(ts|tsx)$/.test(rel));

for (const { rel } of srcFiles) {
  const src = readRel(rel);
  if (/<select[\s>]/.test(src)) {
    recordFail(`Native <select> tag found in ${rel} (must use SmartSelect)`);
  }
  if (/dangerouslySetInnerHTML|\.innerHTML\s*=/.test(src)) {
    recordFail(`Unsafe raw HTML injection found in ${rel}`);
  }
  if (/\bwindow\.(alert|open)\s*\(/.test(src)) {
    recordFail(`Disallowed window.alert/window.open found in ${rel}`);
  }
  if (/example\.com/i.test(src)) {
    recordFail(`Forbidden example.com reference found in ${rel}`);
  }
  if (rel.endsWith('.tsx')) {
    const phMatches = src.match(/placeholder\s*=\s*(?:"[^"]+"|'[^']+'|\{[^}]+\})/g) ?? [];
    for (const m of phMatches) {
      if (m.replace(/\s+/g, '') === 'placeholder={placeholder}') continue;
      if (
        rel === 'src/components/ui/SmartSelectField.tsx' &&
        (m.includes('انتخاب کنید') || m.includes('انتخاب موارد'))
      ) {
        continue;
      }
      recordFail(`Hardcoded placeholder attribute found in ${rel}: ${m}`);
    }
  }
}
recordPass(`Security & input primitive scan (${srcFiles.length} TS/TSX files)`);

const handoffRel = '.antigravity/HANDOFF.md';
if (!fs.existsSync(path.join(ROOT, handoffRel))) {
  recordFail('Missing .antigravity/HANDOFF.md');
} else {
  const handoffLines = readRel(handoffRel).trimEnd().split('\n').length;
  if (handoffLines > 25) {
    recordFail(`.antigravity/HANDOFF.md exceeds 25-line limit (${handoffLines} lines)`);
  }
}

// ---------------------------------------------------------------------------
// 2. RTL Zero-Truncation Guard (Pages & Home Sections)
// ---------------------------------------------------------------------------
const pageFiles = walkFiles('src/pages', (rel) => rel.endsWith('.tsx'));
for (const { rel } of pageFiles) {
  const src = readRel(rel);
  if (/\b(truncate|line-clamp-\d+)\b/.test(src)) {
    recordFail(`Disallowed truncate/line-clamp class in page ${rel}`);
  }
  if (!/\bmemo\s*\(/.test(src)) {
    recordFail(`Page component ${rel} is not wrapped in React.memo`);
  }
}

const homeSectionGuards = [
  'src/components/home/NearbyMapSection.tsx',
  'src/components/home/FeaturesTabShowcase.tsx',
  'src/components/home/ShowcaseTenantsSection.tsx',
  'src/components/home/GuidesSection.tsx',
  'src/components/home/HowItWorksStrip.tsx',
];
for (const rel of homeSectionGuards) {
  const src = readRel(rel);
  if (/\b(truncate|line-clamp-\d+)\b/.test(src)) {
    recordFail(`Disallowed truncate/line-clamp class in Home section ${rel}`);
  }
}
recordPass(`Zero-truncation & React.memo parity across ${pageFiles.length} pages and Home sections`);

// ---------------------------------------------------------------------------
// 3. Speed, Media Budgets, Chunk Isolation & SEO Files
// ---------------------------------------------------------------------------
const webpImages = walkFiles('public/images', (rel) => rel.endsWith('.webp'));
const corpusForImgCheck = [
  ...srcFiles.map(({ rel }) => readRel(rel)),
  readRel('index.html'),
  readRel('public/manifest.webmanifest'),
].join('\n');

for (const { rel, abs } of webpImages) {
  const size = fs.statSync(abs).size;
  if (size >= 120 * 1024) {
    recordFail(`Image ${rel} exceeds 120 KB budget (${Math.round(size / 1024)} KB)`);
  }
  const baseName = path.basename(rel);
  if (!corpusForImgCheck.includes(`images/${baseName}`)) {
    recordFail(`Orphan image in public/images/: ${rel} is not referenced in codebase`);
  }
}
recordPass(`WebP image budget (<120 KB) & reference integrity (${webpImages.length} images)`);

for (const entryRel of ['src/App.tsx', 'src/lib/apiClient.ts', 'src/lib/wpRepository.ts']) {
  const src = readRel(entryRel);
  if (/from\s+['"](@\/src\/|\.\.\/)data\/seed['"]/.test(src)) {
    recordFail(`Static seed.ts import detected in production entry module ${entryRel}`);
  }
}
for (const { rel } of srcFiles) {
  const src = readRel(rel);
  if (/^import\s+.*from\s+['"]gsap['"]/m.test(src)) {
    recordFail(`Static gsap import detected in ${rel} (must use dynamic import('gsap'))`);
  }
}
recordPass('Entry bundle isolation (no static seed.ts or gsap imports)');

for (const seoFile of ['public/robots.txt', 'public/sitemap.xml', 'public/llms.txt', 'public/manifest.webmanifest']) {
  if (!fs.existsSync(path.join(ROOT, seoFile))) {
    recordFail(`Missing required SEO/PWA asset: ${seoFile}`);
  }
}
const indexHtml = readRel('index.html');
for (const marker of ['<title>', 'name="description"', 'property="og:title"', 'rel="canonical"', 'application/ld+json']) {
  if (!indexHtml.includes(marker)) {
    recordFail(`index.html missing required SEO tag: ${marker}`);
  }
}
recordPass('Technical SEO & PWA manifest files present');

// ---------------------------------------------------------------------------
// 4. Anti-Monolith & Domain-Folder Guardrails (Permanent Architecture Locks)
// ---------------------------------------------------------------------------
const rootComponents = fs
  .readdirSync(path.join(ROOT, 'src/components'), { withFileTypes: true })
  .filter((entry) => entry.isFile() && /\.(ts|tsx)$/.test(entry.name))
  .map((entry) => entry.name);
if (rootComponents.length > 0) {
  recordFail(
    `Flat file(s) forbidden directly in src/components/: ${rootComponents.join(', ')}. Place inside a domain subfolder.`,
  );
} else {
  recordPass('Domain-folder layout (0 flat files in src/components/)');
}

const lineCeilings = [
  { rel: 'src/pages/TenantProfileView.tsx', maxLines: 2200 },
  { rel: 'src/App.tsx', maxLines: 2150 },
  { rel: 'src/pages/ManagerPanelView.tsx', maxLines: 1550 },
  { rel: 'src/pages/AdminPanelView.tsx', maxLines: 1750 },
  { rel: 'src/pages/CustomerPanelView.tsx', maxLines: 1450 },
  { rel: 'wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php', maxLines: 2420 },
];
for (const { rel, maxLines } of lineCeilings) {
  const lines = readRel(rel).split('\n').length;
  if (lines > maxLines) {
    recordFail(
      `Anti-monolith limit exceeded in ${rel}: ${lines} lines > ${maxLines} max. Extract new features into modular files.`,
    );
  }
}

const GLOBAL_MODULE_MAX_LINES = 900;
const frozenModuleCeilings = new Map([
  ['src/components/home/BusinessStreetShowcase.tsx', 1560],
  ['src/components/home/StreetPedestrian3D.tsx', 1510],
  ['src/components/admin/AdminMenusAndRoadmapEditor.tsx', 1230],
  ['src/components/branch/BranchesAndNfcTab.tsx', 1150],
  ['src/components/booking/TenantBookingSidebarPanel.tsx', 1020],
  ['src/hooks/usePlatformGrowthActions.ts', 950],
  ['src/components/auth/AuthModal.tsx', 940],
  ['src/components/home/FeaturesTabShowcase.tsx', 925],
  ['src/components/admin/AdminVisualSectionsEditor.tsx', 920],
]);
const scopedModules = [
  ...walkFiles('src/components', (rel) => /\.(ts|tsx)$/.test(rel)),
  ...walkFiles('src/hooks', (rel) => /\.(ts|tsx)$/.test(rel)),
];
for (const { rel } of scopedModules) {
  const lines = readRel(rel).split('\n').length;
  const maxLines = frozenModuleCeilings.get(rel) ?? GLOBAL_MODULE_MAX_LINES;
  if (lines > maxLines) {
    recordFail(
      `Module line limit exceeded in ${rel}: ${lines} lines > ${maxLines} max. Split into smaller focused modules.`,
    );
  }
}
recordPass(`Anti-monolith ceilings (5 orchestrators + ${scopedModules.length} components/hooks <= 900 default)`);

// ---------------------------------------------------------------------------
// 5. Pre-Server Readiness Checks (Build Hygiene & WP Visual Schema Parity)
// ---------------------------------------------------------------------------
const chatAttachments = walkFiles('public/assets/aistudio');
if (chatAttachments.length > 0) {
  let totalBytes = 0;
  for (const { abs } of chatAttachments) totalBytes += fs.statSync(abs).size;
  const mb = (totalBytes / (1024 * 1024)).toFixed(2);
  recordFail(
    `Build bloat: ${chatAttachments.length} unreferenced chat attachments (${mb} MB) in public/assets/aistudio/ get copied to dist/`,
  );
} else {
  recordPass('Build output clean (zero chat attachments in public/assets/aistudio/)');
}

const wpRepoSrc = readRel('src/lib/wpRepository.ts');
const wpSyncPhp = readRel('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
const wpRestPhp = readRel('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');

const visualKeys = ['featureTabs', 'bookingBoard', 'heroScenarios', 'mediaSlots'];
const missingInRepo = visualKeys.filter((k) => !wpRepoSrc.includes(k));
const missingInWp = visualKeys.filter((k) => !wpSyncPhp.includes(k));
if (missingInRepo.length > 0 || missingInWp.length > 0 || !wpRestPhp.includes('apply_site_config_merge')) {
  recordFail(
    `WordPress SiteConfig parity drift (wpRepository missing: ${missingInRepo.join(', ') || 'none'}; class-kk-wp-sync.php missing: ${missingInWp.join(', ') || 'none'})`,
  );
} else {
  recordPass('WordPress & frontend SiteConfig visual keys synced and sanitized');
}

// ---------------------------------------------------------------------------
// 6. Execute Lint (`tsc --noEmit`), Tests (`npm test`) & Zero-Warning Build
// ---------------------------------------------------------------------------
if (!AUDIT_ONLY) {
  try {
    execSync('npm run lint', { cwd: ROOT, stdio: 'pipe' });
    recordPass('TypeScript check (`tsc --noEmit`: 0 errors)');
  } catch (err) {
    const out = `${err.stdout?.toString() || ''}\n${err.stderr?.toString() || ''}`.trim();
    recordFail(`TypeScript check failed:\n${out}`);
  }

  const formatCompactTestError = (raw) => {
    const lines = String(raw || '').split('\n');
    const filtered = lines.filter(
      (line) => !/^\s*ok\s+\d+\s+-/.test(line) && !/^\s*#\s+Subtest:/.test(line) && line.trim() !== '...',
    );
    const compact = filtered.slice(0, 28).join('\n').trim();
    return filtered.length > 28 ? `${compact}\n... (${filtered.length - 28} more lines truncated)` : compact;
  };

  try {
    const testOut = execSync('npm test', { cwd: ROOT, stdio: 'pipe' }).toString();
    const matchPass = testOut.match(/# pass (\d+)/);
    const matchFail = testOut.match(/# fail (\d+)/);
    const failCount = matchFail ? Number(matchFail[1]) : 0;
    if (failCount > 0) {
      recordFail(`Unit/architecture tests had ${failCount} failure(s):\n${formatCompactTestError(testOut)}`);
    } else {
      recordPass(`Test suite (${matchPass ? matchPass[1] : 'all'} tests passed, 0 failed)`);
    }
  } catch (err) {
    const out = `${err.stdout?.toString() || ''}\n${err.stderr?.toString() || ''}`.trim();
    recordFail(`Test suite failed:\n${formatCompactTestError(out)}`);
  }

  try {
    const buildOut = execSync('npm run build', { cwd: ROOT, stdio: 'pipe' }).toString();
    if (/\(!\)|Some chunks are larger than/i.test(buildOut)) {
      recordFail(`Vite build emitted chunk/bundler warnings:\n${buildOut}`);
    } else {
      recordPass('Production build (`vite build`: 0 errors, 0 warnings)');
    }
  } catch (err) {
    const out = `${err.stdout?.toString() || ''}\n${err.stderr?.toString() || ''}`.trim();
    recordFail(`Production build failed:\n${out}`);
  }
}

// ---------------------------------------------------------------------------
// Summary Report
// ---------------------------------------------------------------------------
console.log('\n=== KeyKhalie Site Verification & Readiness Report ===');
for (const p of passes) console.log(`[PASS] ${p}`);
for (const w of warnings) console.log(`[WARN] ${w}`);
for (const f of failures) console.error(`[FAIL] ${f}`);

console.log(
  `\nSummary: ${passes.length} passed, ${warnings.length} warning(s), ${failures.length} failure(s).`,
);

if (failures.length > 0) {
  process.exit(1);
}
