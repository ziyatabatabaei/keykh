import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSecureCode,
  hashPassword,
  isPasswordHashed,
  verifyPassword,
} from '../src/lib/crypto';
import {
  formatPersianPrice,
  generateAvailableSlots,
  generateTrackingCode,
  getIranDayIndex,
  isTimeRangeOverlapping,
  minutesToTime,
  timeToMinutes,
  toPersianDigits,
} from '../src/lib/booking';
import { getPlanUsage, hasFeature } from '../src/lib/access';
import {
  computeTenantAdminInsights,
  estimateMediaBytes,
  formatStorageBytes,
} from '../src/lib/adminTenantInsights';
import { isSafeImageSrc } from '../src/components/ui/SafeImage';
import { createSeedDatabase } from '../src/data/seed';


function readOrchestratorWithExtracted(rel: string, fsMod: typeof import('node:fs'), pathMod: typeof import('node:path')): string {
  const rd = (p: string) => fsMod.readFileSync(pathMod.resolve(process.cwd(), p), 'utf8');
  if (rel === 'src/App.tsx') {
    return [
      rd('src/App.tsx'),
      rd('src/hooks/useAppointmentActions.ts'),
      rd('src/hooks/useCommunityActions.ts'),
      rd('src/hooks/useAppAccountActions.ts'),
    ].join('\n');
  }
  if (rel === 'src/pages/ManagerPanelView.tsx') {
    return [
      rd('src/pages/ManagerPanelView.tsx'),
      rd('src/components/manager/ManagerOverviewTab.tsx'),
      rd('src/components/manager/ManagerAppointmentsTab.tsx'),
      rd('src/components/manager/managerNavConfig.tsx'),
    ].join('\n');
  }
  if (rel === 'src/pages/CustomerPanelView.tsx') {
    return [
      rd('src/pages/CustomerPanelView.tsx'),
      rd('src/components/customer/CustomerApptDetailModal.tsx'),
    ].join('\n');
  }
  if (rel === 'src/pages/TenantProfileView.tsx') {
    return [
      rd('src/pages/TenantProfileView.tsx'),
      rd('src/components/tenant/TenantHeroSection.tsx'),
      rd('src/components/booking/TenantBookingWizardSection.tsx'),
      rd('src/components/tenant/TenantServicesAndSpaceSection.tsx'),
    ].join('\n');
  }
  if (rel === 'src/components/admin/AdminCmsTab.tsx') {
    return [
      rd('src/components/admin/AdminCmsTab.tsx'),
      rd('src/components/admin/AdminCmsHeaderFooterSection.tsx'),
      rd('src/components/admin/AdminCmsPagesTextsSection.tsx'),
      rd('src/components/admin/AdminCmsArticlesReviewsSection.tsx'),
      rd('src/components/admin/AdminCmsCustomInboxSection.tsx'),
    ].join('\n');
  }
  if (rel === 'src/components/manager/SpaceAndStationManager.tsx') {
    return [
      rd('src/components/manager/SpaceAndStationManager.tsx'),
      rd('src/components/manager/SpaceItemEditorForm.tsx'),
      rd('src/components/manager/SpaceCafeBuilderSection.tsx'),
      rd('src/components/manager/SpaceGameNetBuilderSection.tsx'),
      rd('src/components/manager/SpaceVerticalResourceSection.tsx'),
    ].join('\n');
  }
  if (rel === 'src/components/home/BusinessStreetShowcase.tsx') {
    return [
      rd('src/components/home/BusinessStreetShowcase.tsx'),
      rd('src/components/home/streetBlueprints.ts'),
      rd('src/components/home/StreetSceneElements.tsx'),
    ].join('\n');
  }
  if (rel === 'src/hooks/useBranchActions.ts') {
    return [
      rd('src/hooks/useBranchActions.ts'),
      rd('src/hooks/branchActionHelpers.ts'),
      rd('src/hooks/useBranchStructureActions.ts'),
      rd('src/hooks/useBranchMemberSyncActions.ts'),
    ].join('\n');
  }
  if (rel === 'src/components/auth/AuthModal.tsx') {
    return [
      rd('src/components/auth/AuthModal.tsx'),
      rd('src/components/auth/authShared.ts'),
      rd('src/components/auth/AuthLoginSection.tsx'),
      rd('src/components/auth/AuthRegisterSection.tsx'),
      rd('src/components/auth/AuthClaimAdminSection.tsx'),
    ].join('\n');
  }
  return rd(rel);
}

test('PBKDF2 password hashing uses unique salt and verifies accurately', async () => {
  const hashA = await hashPassword('KeyKhalie#2026');
  const hashB = await hashPassword('KeyKhalie#2026');

  assert.equal(isPasswordHashed(hashA), true);
  assert.equal(isPasswordHashed(hashB), true);
  assert.notEqual(hashA, hashB, 'Same password must produce distinct salted hashes');
  assert.equal(await verifyPassword('KeyKhalie#2026', hashA), true);
  assert.equal(await verifyPassword('wrong-password', hashA), false);
  assert.equal(await verifyPassword('KeyKhalie#2026', 'plain-text'), false);
});

test('Seed users never store plain-text passwords and reject default demo password', async () => {
  const db = createSeedDatabase();
  for (const user of db.users) {
    assert.equal(isPasswordHashed(user.passwordHash), true, `${user.id} must be hashed`);
    assert.equal('password' in user, false, `${user.id} must not contain plain password`);
    assert.equal(await verifyPassword('demo', user.passwordHash), false);
    assert.equal(await verifyPassword('invalid-pass', user.passwordHash), false);
  }
});

test('CSPRNG tracking code and secure code helpers generate valid tokens', () => {
  const code = generateTrackingCode();
  assert.match(code, /^KK-[A-HJ-NP-Z2-9]{5}$/);

  const custom = generateSecureCode('0123456789ABCDEF', 16);
  assert.match(custom, /^[0-9A-F]{16}$/);
});

test('Image URL validator blocks dangerous schemes', () => {
  assert.equal(isSafeImageSrc('/assets/cover.jpg'), true);
  assert.equal(isSafeImageSrc('https://keykhalie.ir/photo.webp'), true);
  assert.equal(isSafeImageSrc('data:image/png;base64,iVBORw0KGgo='), true);

  assert.equal(isSafeImageSrc('javascript:alert(1)'), false);
  assert.equal(isSafeImageSrc('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeImageSrc('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeImageSrc('http://insecure.example/a.jpg'), false);
});

test('Persian digits, prices, and time math work correctly', () => {
  assert.equal(toPersianDigits('2026-12-21'), '۲۰۲۶-۱۲-۲۱');
  assert.equal(formatPersianPrice(0), 'رایگان');
  assert.equal(formatPersianPrice(390000), '۳۹۰٬۰۰۰ تومان'.replace('٬', ','));
  assert.equal(timeToMinutes('14:30'), 870);
  assert.equal(minutesToTime(870), '14:30');
  assert.equal(isTimeRangeOverlapping(600, 660, 630, 690), true);
  assert.equal(isTimeRangeOverlapping(600, 660, 660, 720), false);
});

test('Booking slot generator prevents overlapping reservations', () => {
  const db = createSeedDatabase();
  const barber = db.tenants.find((t) => t.id === 't-barber');
  assert.ok(barber);

  // Pick a future Saturday (always open in seed for barber)
  const testDate = '2027-01-02';
  assert.equal(getIranDayIndex(testDate), 0);

  const slots = generateAvailableSlots({
    tenant: barber,
    date: testDate,
    durationMinutes: 60,
    appointments: [
      {
        id: 'test-appt',
        trackingCode: 'KK-TEST1',
        tenantId: barber.id,
        serviceId: 's-b-1',
        serviceName: 'اصلاح',
        customerId: 'u-customer-1',
        customerName: 'تست',
        customerPhone: '09123456789',
        date: testDate,
        startTime: '11:00',
        endTime: '12:00',
        durationMinutes: 60,
        price: 450000,
        status: 'confirmed',
        paymentStatus: 'paid',
        createdAt: new Date().toISOString(),
      },
    ],
  });

  const eleven = slots.find((s) => s.startTime === '11:00');
  const tenThirty = slots.find((s) => s.startTime === '10:30');
  const twelve = slots.find((s) => s.startTime === '12:00');

  assert.equal(eleven?.available, false);
  assert.equal(tenThirty?.available, false);
  assert.equal(twelve?.available, true);
});

test('Plan feature gating, global kill switch, and quotas work properly', () => {
  const db = createSeedDatabase();
  const mechanic = db.tenants.find((t) => t.id === 't-mechanic'); // free plan
  const barber = db.tenants.find((t) => t.id === 't-barber'); // pro plan
  assert.ok(mechanic && barber);

  assert.equal(hasFeature(db, mechanic, 'online_payment'), false);
  assert.equal(hasFeature(db, barber, 'online_payment'), true);

  // Disable globally — must lock even for Pro plan
  const killedDb = {
    ...db,
    featureCatalog: db.featureCatalog.map((f) =>
      f.key === 'online_payment' ? { ...f, globallyEnabled: false } : f,
    ),
  };
  assert.equal(hasFeature(killedDb, barber, 'online_payment'), false);

  const mechanicUsage = getPlanUsage(db, mechanic);
  assert.equal(mechanicUsage.canAddService, false, 'Free mechanic starts at 3/3 services');
});

test('Geo distance math and seed tenant coordinates are valid', async () => {
  const { calculateDistanceKm, formatDistancePersian } = await import('../src/lib/geo');
  const db = createSeedDatabase();
  for (const tenant of db.tenants) {
    assert.ok(tenant.province, `${tenant.id} should define province`);
    assert.equal(typeof tenant.lat, 'number', `${tenant.id} should define lat`);
    assert.equal(typeof tenant.lng, 'number', `${tenant.id} should define lng`);
  }

  const dist = calculateDistanceKm(
    { lat: 35.7646, lng: 51.4158 }, // Jordan
    { lat: 35.7811, lng: 51.3752 }, // Saadat Abad
  );
  assert.ok(dist > 3 && dist < 6, `Expected ~4.1km distance, got ${dist}`);
  assert.equal(formatDistancePersian(0.42), '۴۰۰ متر');
  assert.equal(formatDistancePersian(4.1), '۴٫۱ کیلومتر');
});

test('Modular landingContent catalog supports analytics tab, split FAQs, and support channels', async () => {
  const {
    FAQ_ENTRIES,
    PLATFORM_FEATURE_TABS,
    STREET_SHOWCASE_CONFIG,
    SUPPORT_CHANNELS,
  } = await import('../src/data/landingContent');

  assert.ok(
    PLATFORM_FEATURE_TABS.some((tab) => tab.sceneId === 'analytics' && tab.enabled),
    'Analytics & accounting tab must be active',
  );
  assert.ok(
    FAQ_ENTRIES.some((faq) => faq.audience === 'customer' && faq.enabled),
    'Must include customer FAQs',
  );
  assert.ok(
    FAQ_ENTRIES.some((faq) => faq.audience === 'business' && faq.enabled),
    'Must include business FAQs',
  );
  assert.ok(
    SUPPORT_CHANNELS.some((channel) => channel.enabled),
    'Must include at least one active support channel',
  );
  assert.ok(STREET_SHOWCASE_CONFIG.triggerButtonLabel.length > 0);
  assert.ok(STREET_SHOWCASE_CONFIG.expandedTitle.length > 0);
});

test('All active seed and street images are optimized WebP assets in public/images/', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { GENERATED_IMAGES, STREET_IMAGES } = await import('../src/data/seed');

  const urls = [...Object.values(GENERATED_IMAGES), ...Object.values(STREET_IMAGES)];
  for (const url of urls) {
    assert.match(url, /^\/images\/[a-z0-9-]+\.webp$/, `Expected WebP public path: ${url}`);
    const fullPath = path.resolve(process.cwd(), 'public', url.slice(1));
    assert.equal(fs.existsSync(fullPath), true, `Missing asset file: ${fullPath}`);
    const bytes = fs.statSync(fullPath).size;
    assert.ok(bytes > 5_000 && bytes < 120_000, `Unexpected size for ${url}: ${bytes}B`);
  }
});

test('Category street image resolver and upload file validator enforce priority and security', async () => {
  const { resolveCategoryStreetImage, validateCategoryUploadFile } = await import(
    '../src/lib/categoryImage'
  );
  const { STREET_IMAGES } = await import('../src/data/seed');

  // Strict MIME & file size checks (block SVG/HTML/oversize)
  assert.equal(validateCategoryUploadFile({ type: 'image/webp', size: 120_000 }), null);
  assert.equal(validateCategoryUploadFile({ type: 'image/png', size: 400_000 }), null);
  assert.ok(validateCategoryUploadFile({ type: 'image/svg+xml', size: 2_000 }));
  assert.ok(validateCategoryUploadFile({ type: 'text/html', size: 1_000 }));
  assert.ok(validateCategoryUploadFile({ type: 'image/jpeg', size: 4 * 1024 * 1024 }));
  assert.ok(validateCategoryUploadFile({ type: 'image/png', size: 0 }));

  // Image resolution priority: custom streetImage > built-in STREET_IMAGES > coverImage
  assert.equal(
    resolveCategoryStreetImage(
      { slug: 'barber', coverImage: '/images/biz-barber.webp' },
      STREET_IMAGES,
    ),
    '/images/street-barber.webp',
  );
  assert.equal(
    resolveCategoryStreetImage(
      {
        slug: 'barber',
        coverImage: '/images/biz-barber.webp',
        streetImage: 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4',
      },
      STREET_IMAGES,
    ),
    'data:image/webp;base64,UklGRh4AAABXRUJQVlA4',
  );
  assert.equal(
    resolveCategoryStreetImage(
      {
        slug: 'dental',
        coverImage: '/images/biz-cafe.webp',
        streetImage: 'javascript:alert(1)',
      },
      STREET_IMAGES,
    ),
    '/images/biz-cafe.webp',
  );
});

test('Reviews, live queue count, specialist picker, and new landing sections work properly', async () => {
  const {
    getQueueAheadCount,
    getTenantRatingSummary,
    getTenantSpecialists,
    validateReviewInput,
  } = await import('../src/lib/reviews');
  const { GUIDE_ARTICLES, HOW_IT_WORKS_STEPS } = await import('../src/data/landingContent');
  const db = createSeedDatabase();

  // Review validation bounds
  assert.equal(validateReviewInput(5, 'خدمات عالی و سریع بود'), null);
  assert.ok(validateReviewInput(0, 'خوب بود'));
  assert.ok(validateReviewInput(6, 'خوب بود'));
  assert.ok(validateReviewInput(4, 'کم'));

  // Seed rating summary for barber
  const barberRating = getTenantRatingSummary(db.reviews, 't-barber');
  assert.equal(barberRating.count, 1);
  assert.equal(barberRating.average, 5);

  // Queue count strictly counts earlier active bookings on same tenant & date
  const sampleAppointments = [
    {
      id: 'q1',
      trackingCode: 'KK-Q1111',
      tenantId: 't-barber',
      serviceId: 's1',
      serviceName: 'اصلاح',
      customerId: 'u1',
      customerName: 'علی',
      customerPhone: '09120000001',
      date: '2027-01-02',
      startTime: '10:00',
      endTime: '10:30',
      durationMinutes: 30,
      price: 200000,
      status: 'confirmed' as const,
      paymentStatus: 'paid' as const,
      createdAt: '',
    },
    {
      id: 'q2',
      trackingCode: 'KK-Q2222',
      tenantId: 't-barber',
      serviceId: 's1',
      serviceName: 'اصلاح',
      customerId: 'u2',
      customerName: 'رضا',
      customerPhone: '09120000002',
      date: '2027-01-02',
      startTime: '11:00',
      endTime: '11:30',
      durationMinutes: 30,
      price: 200000,
      status: 'confirmed' as const,
      paymentStatus: 'paid' as const,
      createdAt: '',
    },
    {
      id: 'q3',
      trackingCode: 'KK-Q3333',
      tenantId: 't-barber',
      serviceId: 's1',
      serviceName: 'اصلاح',
      customerId: 'u3',
      customerName: 'امیر',
      customerPhone: '09120000003',
      date: '2027-01-02',
      startTime: '09:00',
      endTime: '09:30',
      durationMinutes: 30,
      price: 200000,
      status: 'cancelled' as const,
      paymentStatus: 'not_required' as const,
      createdAt: '',
    },
  ];
  assert.equal(getQueueAheadCount(sampleAppointments, sampleAppointments[0]), 0);
  assert.equal(getQueueAheadCount(sampleAppointments, sampleAppointments[1]), 1);
  assert.equal(getQueueAheadCount(sampleAppointments, sampleAppointments[2]), null);

  // Specialist list fallback & modular catalogs
  const barber = db.tenants.find((t) => t.id === 't-barber');
  const barberCat = db.categories.find((c) => c.id === 'cat-barber');
  assert.ok(barber && getTenantSpecialists(barber, barberCat).length >= 2);
  assert.equal(HOW_IT_WORKS_STEPS.filter((s) => s.enabled).length, 4);
  assert.ok(GUIDE_ARTICLES.filter((a) => a.enabled).length >= 3);
});

test('Manager support ticket validation, code generator, and modular footer config work cleanly', async () => {
  const {
    generateTicketCode,
    validateTicketInput,
    validateTicketReply,
  } = await import('../src/lib/tickets');
  const { FOOTER_CONTENT, SUPPORT_CHANNELS } = await import('../src/data/landingContent');
  const db = createSeedDatabase();

  const code = generateTicketCode();
  assert.match(code, /^TK-[A-HJ-NP-Z2-9]{5}$/);
  assert.equal(validateTicketInput('مشکل تنظیم تقویم', 'ساعت‌های پنجشنبه در صفحه عمومی نمایش داده نمی‌شود.'), null);
  assert.ok(validateTicketInput('کم', 'متن تست معتبر با طول کافی'));
  assert.ok(validateTicketInput('عنوان معتبر تیکت', 'کوتاه'));
  assert.equal(validateTicketReply('ممنون از پیگیری سریع شما'), null);
  assert.ok(validateTicketReply('نه'));

  assert.ok(Array.isArray(db.tickets) && db.tickets.length >= 2);
  assert.ok(SUPPORT_CHANNELS.some((c) => c.type === 'ticket' && c.enabled));
  assert.ok(FOOTER_CONTENT.aboutDescription.length > 20);
  assert.ok(FOOTER_CONTENT.customerServices.filter((s) => s.enabled).length >= 3);
  assert.ok(FOOTER_CONTENT.managerServices.filter((s) => s.enabled).length >= 3);
});

test('Per-tenant featureOverrides and limitOverrides customize access without breaking global kill switch', () => {
  const db = createSeedDatabase();
  const mechanic = db.tenants.find((t) => t.id === 't-mechanic'); // free plan
  assert.ok(mechanic);

  // Free plan lacks online_payment by default
  assert.equal(hasFeature(db, mechanic, 'online_payment'), false);

  // Admin grants online_payment and raises service cap specifically for this tenant
  const customizedDb = {
    ...db,
    tenants: db.tenants.map((t) =>
      t.id === mechanic.id
        ? {
            ...t,
            featureOverrides: { online_payment: true },
            limitOverrides: { maxServices: 10 },
          }
        : t,
    ),
  };
  const updatedMechanic = customizedDb.tenants.find((t) => t.id === mechanic.id)!;
  assert.equal(hasFeature(customizedDb, updatedMechanic, 'online_payment'), true);
  assert.equal(getPlanUsage(customizedDb, updatedMechanic).canAddService, true);
  assert.equal(getPlanUsage(customizedDb, updatedMechanic).limits.maxServices, 10);

  // Global kill switch must still disable even if tenant has an override
  const killedDb = {
    ...customizedDb,
    featureCatalog: customizedDb.featureCatalog.map((f) =>
      f.key === 'online_payment' ? { ...f, globallyEnabled: false } : f,
    ),
  };
  assert.equal(hasFeature(killedDb, updatedMechanic, 'online_payment'), false);
});

test('SEO post-name subdirectory routing helpers, navMenu migration, and CMS defaults behave properly', async () => {
  const {
    buildPermalinkPath,
    parsePathnameToRoute,
    resolveSeoMetadata,
    sanitizeUrlSlug,
  } = await import('../src/lib/routing');
  const { createDefaultSiteConfig, DEFAULT_ARTICLE_IMAGE } = await import(
    '../src/data/landingContent'
  );
  const { DEFAULT_NAV_MENU } = await import('../src/data/seed');
  const { migrateNavMenu } = await import('../src/lib/repository');
  const db = createSeedDatabase();

  assert.equal(sanitizeUrlSlug('Privacy Policy!! 2026'), 'privacy-policy-2026');
  assert.deepEqual(parsePathnameToRoute('/about'), { view: 'about' });
  assert.deepEqual(parsePathnameToRoute('/contact'), { view: 'contact' });
  assert.deepEqual(parsePathnameToRoute('/businesses/barber'), {
    view: 'businesses',
    categorySlug: 'barber',
  });
  assert.deepEqual(parsePathnameToRoute('/business/negar/'), {
    view: 'tenant',
    tenantSlug: 'negar',
  });
  assert.deepEqual(parsePathnameToRoute('/page/collaboration-guide'), {
    view: 'custom-page',
    customPageSlug: 'collaboration-guide',
  });

  assert.equal(buildPermalinkPath({ view: 'about' }), '/about');
  assert.equal(
    buildPermalinkPath({ view: 'businesses', categorySlug: 'cafe' }),
    '/businesses/cafe',
  );
  assert.equal(
    buildPermalinkPath({ view: 'tenant', tenantSlug: 'barber' }),
    '/business/barber',
  );
  assert.equal(
    buildPermalinkPath({ view: 'custom-page', customPageSlug: 'collaboration-guide' }),
    '/page/collaboration-guide',
  );

  const tenantSeo = resolveSeoMetadata(db, { view: 'tenant', tenantSlug: 'barber' });
  assert.ok(tenantSeo.title.includes('آرایشگاه'));

  // Header menu migration removes nav-how and ensures about & contact
  const legacyMenu = [
    ...DEFAULT_NAV_MENU.filter((m) => m.id !== 'nav-about' && m.id !== 'nav-contact'),
    {
      id: 'nav-how',
      label: 'راهنما',
      actionType: 'scroll_how' as const,
      target: 'kk-how-it-works',
      isVisible: true,
      children: [],
    },
  ];
  const migrated = migrateNavMenu(legacyMenu);
  assert.equal(migrated.changed, true);
  assert.equal(migrated.items.some((m) => m.id === 'nav-how'), false);
  assert.equal(migrated.items.some((m) => m.id === 'nav-about'), true);
  assert.equal(migrated.items.some((m) => m.id === 'nav-contact'), true);

  const cfg = createDefaultSiteConfig();
  assert.ok(cfg.customPages.length >= 1);
  assert.equal(DEFAULT_ARTICLE_IMAGE, '/images/hero-studio.webp');
  assert.ok(cfg.articles.some((a) => !a.featuredImage));
});

test('Headless WordPress REST adapter safely maps posts/pages and blocks XSS', async () => {
  const {
    mapWpPageToCustomPage,
    mapWpPostToArticle,
    mergeWpBootstrapWithFallback,
    resolveArticleThumbnail,
    stripHtmlToPlainParagraphs,
    validateWpBaseUrl,
  } = await import('../src/lib/wpRepository');
  const { DEFAULT_ARTICLE_IMAGE } = await import('../src/data/landingContent');

  // Strict WordPress base URL validation
  assert.equal(validateWpBaseUrl('https://kk.keykhalie.ir/'), 'https://kk.keykhalie.ir');
  assert.equal(validateWpBaseUrl('http://localhost:8080/'), 'http://localhost:8080');
  assert.equal(validateWpBaseUrl('http://kk.keykhalie.ir'), '');
  assert.equal(validateWpBaseUrl('javascript:alert(1)'), '');

  // Safe plain-text paragraph conversion strips script/tags cleanly
  const paragraphs = stripHtmlToPlainParagraphs(
    '<p>پاراگراف اول &amp; شفاف</p><script>alert(1)</script><p>پاراگراف دوم</p>',
  );
  assert.deepEqual(paragraphs, ['پاراگراف اول & شفاف', 'پاراگراف دوم']);

  // WP Post with valid HTTPS featured image keeps it; missing/unsafe image uses DEFAULT_ARTICLE_IMAGE
  const articleWithImg = mapWpPostToArticle({
    id: 101,
    title: { rendered: 'راهنمای رزرو سریع' },
    content: { rendered: '<p>متن کامل مقاله</p>' },
    featured_image_url: 'https://kk.keykhalie.ir/wp-content/uploads/2026/guide.webp',
    category: 'رشد کسب‌وکار',
    readTime: '۴ دقیقه',
  });
  assert.equal(
    resolveArticleThumbnail(articleWithImg),
    'https://kk.keykhalie.ir/wp-content/uploads/2026/guide.webp',
  );

  const articleWithoutImg = mapWpPostToArticle({
    id: 102,
    title: 'مقاله بدون تصویر شاخص',
    content: '<p>توضیحات مقاله</p>',
    featured_image_url: 'javascript:alert(1)',
  });
  assert.equal(articleWithoutImg.featuredImage, undefined);
  assert.equal(resolveArticleThumbnail(articleWithoutImg), DEFAULT_ARTICLE_IMAGE);

  // WP Page maps cleanly to /page/:slug
  const wpPage = mapWpPageToCustomPage({
    id: 55,
    slug: 'terms-of-use',
    title: { rendered: 'قوانین استفاده از سامانه' },
    content: { rendered: '<p>بند اول</p><p>بند دوم</p>' },
    showInHeader: true,
  });
  assert.equal(wpPage.slug, 'terms-of-use');
  assert.equal(wpPage.sections.length, 2);
  assert.equal(wpPage.showInHeader, true);

  // Partial WordPress bootstrap merges onto explicit sandbox fallback without losing core catalogs
  const merged = mergeWpBootstrapWithFallback(
    {
      version: 1,
      siteConfig: {
        header: {
          brandFirst: 'کی',
          brandSecond: 'خالیه',
          primaryCtaLabel: 'دیدن سالن‌ها',
          loginCtaLabel: 'ورود کاربر',
        },
      },
    },
    { fallbackDb: createSeedDatabase() },
  );
  assert.equal(merged.siteConfig?.header.primaryCtaLabel, 'دیدن سالن‌ها');
  assert.ok(merged.categories.length >= 5);
  assert.ok(merged.plans.length >= 3);
});

test('WordPress plugin files, deployment configs, and Antigravity runbook exist with security guards', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const requiredFiles = [
    'wordpress-plugin/keykhalie-core/keykhalie-core.php',
    'wordpress-plugin/keykhalie-core/includes/class-kk-migrations.php',
    'wordpress-plugin/keykhalie-core/includes/class-kk-auth.php',
    'wordpress-plugin/keykhalie-core/includes/class-kk-booking-engine.php',
    'wordpress-plugin/keykhalie-core/includes/class-kk-security.php',
    'wordpress-plugin/keykhalie-core/includes/class-kk-cpts.php',
    'wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php',
    'wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php',
    'wordpress-plugin/keykhalie-core/includes/class-kk-admin-page.php',
    'deploy/nginx/keykhalie.conf',
    'deploy/pm2/ecosystem.config.cjs',
    'deploy/scripts/server-bootstrap.sh',
    'deploy/scripts/deploy-update.sh',
    'deploy/scripts/backup-restore.sh',
    'deploy/nextjs-blueprint/lib/session.ts',
    'deploy/nextjs-blueprint/middleware.ts',
    'deploy/nextjs-blueprint/next.config.ts',
    'deploy/nextjs-blueprint/app/layout.tsx',
    'deploy/nextjs-blueprint/app/page.tsx',
    'deploy/nextjs-blueprint/app/business/[slug]/page.tsx',
    'deploy/nextjs-blueprint/app/api/kk/[...path]/route.ts',
    'deploy/nextjs-blueprint/app/api/auth/login/route.ts',
    'deploy/nextjs-blueprint/app/api/auth/register/route.ts',
    'deploy/nextjs-blueprint/app/api/auth/logout/route.ts',
    'deploy/nextjs-blueprint/app/api/auth/me/route.ts',
    '.antigravity/skills/vps-deploy-and-sync/SKILL.md',
    'DEPLOY_WITH_ANTIGRAVITY.md',
    'README.md',
    'ARCHITECTURE.md',
    'ARCHITECTURE_DECISIONS.md',
    'DATABASE.md',
    'API.md',
    'DEPLOYMENT.md',
    'PROJECT_STATUS.md',
    'CHANGELOG.md',
  ];

  for (const rel of requiredFiles) {
    const abs = path.resolve(process.cwd(), rel);
    assert.equal(fs.existsSync(abs), true, `Missing required server/plugin/doc file: ${rel}`);
    if (rel.endsWith('.php')) {
      const content = fs.readFileSync(abs, 'utf8');
      assert.ok(content.includes("defined( 'ABSPATH' )"), `${rel} must guard ABSPATH`);
    }
  }

  const nginxConf = fs.readFileSync(
    path.resolve(process.cwd(), 'deploy/nginx/keykhalie.conf'),
    'utf8',
  );
  assert.ok(nginxConf.includes('*.keykhalie.ir'));
  assert.ok(nginxConf.includes('kk.keykhalie.ir'));

  const restPhp = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php'),
    'utf8',
  );
  assert.ok(restPhp.includes("NAMESPACE = 'kk/v1'"));
  assert.ok(restPhp.includes('permission_callback'));

  const secPhp = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress-plugin/keykhalie-core/includes/class-kk-security.php'),
    'utf8',
  );
  assert.ok(secPhp.includes('hash_equals'));
  assert.ok(!secPhp.includes('Access-Control-Allow-Origin: *'));

  const bookingEnginePhp = fs.readFileSync(
    path.resolve(
      process.cwd(),
      'wordpress-plugin/keykhalie-core/includes/class-kk-booking-engine.php',
    ),
    'utf8',
  );
  assert.ok(bookingEnginePhp.includes('START TRANSACTION'));
  assert.ok(bookingEnginePhp.includes('FOR UPDATE'));
});

test('Resource-based booking engine handles multi-resource concurrency, capacity > 1, breaks, buffer, holidays, and reschedule', async () => {
  const { resolveResourceForBooking } = await import('../src/lib/booking');
  const db = createSeedDatabase();
  const barber = db.tenants.find((t) => t.id === 't-barber')!;
  const testDate = '2027-01-02'; // Saturday

  // Barber has 2 active resources in seed (Radin capacity=1, Armin capacity=1)
  const barberWithBuffer = {
    ...barber,
    bufferMinutes: 15,
    workingDays: barber.workingDays.map((d) =>
      d.dayIndex === 0 ? { ...d, breakStart: '13:00', breakEnd: '14:00' } : d,
    ),
  };

  const singleBookingOnRadin = [
    {
      id: 'appt-r1',
      trackingCode: 'KK-R1111',
      tenantId: barber.id,
      serviceId: 's-b-1',
      serviceName: 'اصلاح',
      customerId: 'u-customer-1',
      customerName: 'سارا',
      customerPhone: '09123456789',
      date: testDate,
      startTime: '11:00',
      endTime: '11:45',
      durationMinutes: 45,
      price: 350000,
      resourceId: 'res-b-1',
      resourceName: 'رادین',
      status: 'confirmed' as const,
      paymentStatus: 'paid' as const,
      createdAt: '',
    },
  ];

  // With both resources available: 11:00 is STILL free via Armin (remainingCapacity >= 1)
  const allResSlots = generateAvailableSlots({
    tenant: barberWithBuffer,
    date: testDate,
    durationMinutes: 45,
    appointments: singleBookingOnRadin,
    resources: db.resources,
  });
  const elevenAll = allResSlots.find((s) => s.startTime === '11:00');
  assert.equal(elevenAll?.available, true);
  assert.equal(elevenAll?.remainingCapacity, 1);

  // Specifically targeting Radin: 11:00 AND 11:30 (due to 15m buffer until 12:00) must be blocked!
  const radinOnlySlots = generateAvailableSlots({
    tenant: barberWithBuffer,
    date: testDate,
    durationMinutes: 45,
    appointments: singleBookingOnRadin,
    resources: db.resources,
    resourceId: 'res-b-1',
  });
  assert.equal(radinOnlySlots.find((s) => s.startTime === '11:00')?.available, false);
  assert.equal(radinOnlySlots.find((s) => s.startTime === '11:30')?.available, false);
  assert.equal(radinOnlySlots.find((s) => s.startTime === '12:00')?.available, true);

  // Break window 13:00-14:00 blocks 13:00
  const breakSlot = radinOnlySlots.find((s) => s.startTime === '13:00');
  assert.equal(breakSlot?.available, false);
  assert.equal(breakSlot?.reason, 'زمان استراحت');

  // Reschedule exclusion allows moving within the same appointment's existing slot
  const selfReschedule = resolveResourceForBooking({
    tenant: barberWithBuffer,
    date: testDate,
    startTime: '11:00',
    durationMinutes: 45,
    appointments: singleBookingOnRadin,
    resources: db.resources,
    preferredResourceId: 'res-b-1',
    excludeAppointmentId: 'appt-r1',
  });
  assert.equal(selfReschedule.ok, true);
  assert.equal(selfReschedule.resource?.id, 'res-b-1');

  // Multi-capacity resource (capacity = 2) allows 2 simultaneous bookings at 15:00
  const multiCapRes = [
    {
      id: 'res-group',
      tenantId: barber.id,
      name: 'سالن گروهی',
      kind: 'system' as const,
      capacity: 2,
      isActive: true,
    },
  ];
  const capSlots = generateAvailableSlots({
    tenant: barber,
    date: testDate,
    durationMinutes: 45,
    appointments: [{ ...singleBookingOnRadin[0], resourceId: 'res-group' }],
    resources: multiCapRes,
    resourceId: 'res-group',
  });
  assert.equal(capSlots.find((s) => s.startTime === '11:00')?.available, true);
  assert.equal(capSlots.find((s) => s.startTime === '11:00')?.remainingCapacity, 1);

  // Holiday date blocks entire day
  const holidaySlots = generateAvailableSlots({
    tenant: { ...barber, holidayDates: [testDate] },
    date: testDate,
    durationMinutes: 45,
    appointments: [],
    resources: db.resources,
  });
  assert.equal(holidaySlots.length, 0);
});

test('Wildcard subdomain resolver, apiClient preview fallback, and WordPress-TS schema parity hold 100%', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { resolveTenantSlugFromHostname } = await import('../src/lib/routing');
  const { apiClient } = await import('../src/lib/apiClient');
  const db = createSeedDatabase();

  assert.equal(resolveTenantSlugFromHostname('barber.keykhalie.ir'), 'barber');
  assert.equal(resolveTenantSlugFromHostname('kk.keykhalie.ir'), null);
  assert.equal(resolveTenantSlugFromHostname('www.keykhalie.ir'), null);
  assert.equal(resolveTenantSlugFromHostname('keykhalie.ir'), null);
  assert.equal(resolveTenantSlugFromHostname('localhost:3000'), null);

  assert.equal(apiClient.getConfig().mode, 'preview-sandbox');
  const bootstrap = await apiClient.fetchBootstrap();
  assert.equal(bootstrap.source, 'preview-sandbox');
  assert.ok(bootstrap.db.tenants.length >= 4);

  // Parse PHP wp-sync catalog to verify 100% parity with seed.ts feature keys & plan IDs
  const wpSyncPhp = fs.readFileSync(
    path.resolve(process.cwd(), 'wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php'),
    'utf8',
  );

  for (const feat of db.featureCatalog) {
    assert.ok(
      wpSyncPhp.includes(`'${feat.key}'`),
      `PHP class-kk-wp-sync.php missing feature key '${feat.key}'`,
    );
  }
  for (const plan of db.plans) {
    const planRegex = new RegExp(`'id'\\s*=>\\s*'${plan.id}'`);
    assert.ok(
      planRegex.test(wpSyncPhp),
      `PHP class-kk-wp-sync.php missing canonical plan ID '${plan.id}'`,
    );
  }
});

test('Portability, security hardening, and deployment config parity checks pass', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) Plugin header version matches KK_CORE_VERSION
  const pluginMain = read('wordpress-plugin/keykhalie-core/keykhalie-core.php');
  const headerVer = pluginMain.match(/\*\s*Version:\s*([0-9.]+)/)?.[1];
  const constVer = pluginMain.match(/define\(\s*'KK_CORE_VERSION'\s*,\s*'([0-9.]+)'/)?.[1];
  assert.ok(headerVer && constVer && headerVer === constVer, `Plugin version mismatch: header=${headerVer} const=${constVer}`);

  // 2) Booking engine $wpdb->insert columns match format specifier count
  const bookingPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-booking-engine.php');
  const insertBlock = bookingPhp.match(
    /\$wpdb->insert\(\s*\$tbl_bookings,\s*array\(([\s\S]*?)\),\s*array\(([\s\S]*?)\)\s*\);/,
  );
  assert.ok(insertBlock, 'Could not locate $wpdb->insert($tbl_bookings, ...)');
  const columnCount = (insertBlock[1].match(/'[a-z_]+'\s*=>/g) || []).length;
  const formatCount = (insertBlock[2].match(/'%[dsf]'/g) || []).length;
  assert.equal(columnCount, 20);
  assert.equal(formatCount, columnCount, `Booking insert format count (${formatCount}) != column count (${columnCount})`);

  // 3) Security image check inspects parsed URL path extension instead of bypassable substring check
  const securityPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-security.php');
  assert.ok(securityPhp.includes('PHP_URL_PATH'), 'is_safe_image_src must inspect URL path');
  assert.ok(!securityPhp.includes("stripos( $trimmed, '.webp' )"), 'Must not allow .svg?x=.webp bypass');

  // 4) DEPLOYMENT.md aligns with real PHP/Next.js constant and method names
  const deployDoc = read('DEPLOYMENT.md');
  assert.ok(deployDoc.includes('KK_FRONTEND_URL'));
  assert.ok(deployDoc.includes('KK_Migrations::migrate()'));
  assert.ok(deployDoc.includes('NEXT_PUBLIC_SITE_URL'));
  assert.ok(!deployDoc.includes('KK_FRONTEND_ALLOWED_ORIGINS'));
  assert.ok(!deployDoc.includes('KK_Migrations::install()'));

  // 5) Nginx main server block allows media uploads (> 1MB default)
  const nginxConf = read('deploy/nginx/keykhalie.conf');
  const mainServer = nginxConf.split('# Headless WordPress Backend')[0] || '';
  assert.ok(/client_max_body_size\s+\d+M;/.test(mainServer), 'Main Next.js Nginx block must set client_max_body_size');

  // 6) Next.js session helper does not allow random fallback secret in production
  const sessionTs = read('deploy/nextjs-blueprint/lib/session.ts');
  assert.ok(sessionTs.includes("process.env.NODE_ENV === 'production'"));
  assert.ok(sessionTs.includes('AUTH_COOKIE_SECRET'));

  // 7) apiClient does not fall back to loadDatabase() inside wordpress-bff mode
  const apiClientSrc = read('src/lib/apiClient.ts');
  const fetchBootstrapBody = apiClientSrc.match(/async fetchBootstrap\([\s\S]*?\n  \},/)?.[0] || '';
  const loadDbMatches = fetchBootstrapBody.match(/loadDatabase\(\)/g) || [];
  assert.equal(loadDbMatches.length, 1, 'fetchBootstrap must only call loadDatabase() in preview-sandbox branch');

  // 8) Next.js blueprint layout prefers canonical NEXT_PUBLIC_SITE_URL
  const layoutTsx = read('deploy/nextjs-blueprint/app/layout.tsx');
  assert.ok(layoutTsx.includes('NEXT_PUBLIC_SITE_URL'));
});

test('PWA manifest, icons, service worker, local fonts, and mobile UX parity hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const exists = (rel: string) => fs.existsSync(path.resolve(process.cwd(), rel));
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) Manifest completeness and separate icon purposes
  assert.ok(exists('public/manifest.webmanifest'));
  const manifest = JSON.parse(read('public/manifest.webmanifest')) as {
    id: string;
    short_name: string;
    display: string;
    start_url: string;
    scope: string;
    icons: { src: string; sizes: string; purpose: string }[];
  };
  assert.equal(manifest.id, '/');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.display, 'standalone');
  assert.ok(manifest.short_name.length <= 12);
  assert.ok(manifest.icons.some((i) => i.sizes === '192x192' && i.purpose === 'any'));
  assert.ok(manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'any'));
  assert.ok(manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'));

  // 2) Icon files & service worker exist
  for (const rel of [
    'public/icon.svg',
    'public/pwa-192x192.png',
    'public/pwa-512x512.png',
    'public/pwa-maskable-512x512.png',
    'public/apple-touch-icon.png',
    'public/sw.js',
    'deploy/nextjs-blueprint/app/manifest.ts',
  ]) {
    assert.ok(exists(rel), `Missing required PWA asset: ${rel}`);
  }

  // 3) Self-hosted Vazirmatn WOFF2 weights exist & index.html drops Google Fonts CDN
  for (const weight of ['400', '500', '600', '700', '800', '900']) {
    assert.ok(exists(`public/fonts/Vazirmatn-${weight}.woff2`), `Missing font weight ${weight}`);
  }
  const indexHtml = read('index.html');
  assert.ok(indexHtml.includes('viewport-fit=cover'));
  assert.ok(indexHtml.includes('apple-touch-icon.png'));
  assert.ok(indexHtml.includes('/manifest.webmanifest'));
  assert.ok(!indexHtml.includes('fonts.googleapis.com'));

  // 4) Service worker skips private API endpoints
  const swJs = read('public/sw.js');
  assert.ok(swJs.includes("'/api/'"));
  assert.ok(swJs.includes("'/wp-json/'"));

  // 5) Next.js blueprint layout exports viewportFit cover & apple icon
  const nextLayout = read('deploy/nextjs-blueprint/app/layout.tsx');
  assert.ok(nextLayout.includes("viewportFit: 'cover'"));
  assert.ok(nextLayout.includes('/apple-touch-icon.png'));

  // 6) Default theme is strictly light unless explicitly saved by user
  const themesTs = read('src/lib/themes.ts');
  assert.ok(!themesTs.includes('prefers-color-scheme: dark'));
  assert.ok(themesTs.includes("return 'light'"));

  // 7) Numeric class uses self-hosted Vazirmatn (no unhosted IBM Plex Mono fallback)
  const indexCss = read('src/index.css');
  assert.ok(!indexCss.includes('IBM Plex Mono'));
  assert.ok(indexCss.includes('font-family: inherit'));

  // 8) HowItWorksStrip uses GSAP ScrollTrigger curved-SVG roadmap + scribble checkmark intro + subtle per-step tints & vertical FloatingQuickAction rail
  const roadmapTsx = read('src/components/home/HowItWorksStrip.tsx');
  assert.ok(roadmapTsx.includes('ScrollTrigger'));
  assert.ok(roadmapTsx.includes('strokeDashoffset'));
  assert.ok(roadmapTsx.includes('strokeDasharray'));
  assert.ok(roadmapTsx.includes('kk-roadmap-scribble'));
  assert.ok(roadmapTsx.includes('STEP_ACCENTS'));
  assert.ok(roadmapTsx.includes('DEFAULT_ROADMAP_CONFIG'));
  const mobileBarTsx = read('src/components/layout/MobileBottomTabBar.tsx');
  assert.ok(mobileBarTsx.includes('fixed inset-x-0 bottom-0'));
  assert.ok(mobileBarTsx.includes('DEFAULT_MOBILE_NAV'));
  const floatingTsx = read('src/components/layout/FloatingQuickAction.tsx');
  assert.ok(floatingTsx.includes('w-11 h-11 rounded-full'));
  assert.ok(floatingTsx.includes('rounded-full'));

  // 9) Admin-editable UI rule parity across React Admin, HomeView, App.tsx, and WordPress plugin
  assert.ok(exists('src/components/admin/AdminMenusAndRoadmapEditor.tsx'));
  const adminTsx = read('src/pages/AdminPanelView.tsx');
  assert.ok(adminTsx.includes('onUpdateNavItem'));
  assert.ok(adminTsx.includes('AdminMenusAndRoadmapEditor'));
  assert.ok(read('src/pages/HomeView.tsx').includes('roadmap={db.siteConfig?.roadmap}'));
  assert.ok(read('src/App.tsx').includes('items={db.siteConfig?.mobileNav}'));
  const wpSyncPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
  assert.ok(wpSyncPhp.includes("'mobileNav'"));
  assert.ok(wpSyncPhp.includes("'roadmap'"));
  assert.ok(wpSyncPhp.includes("'outcomeCtaLabel'"));
  const wpRestPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  assert.ok(wpRestPhp.includes("'mobileNav'"));
  assert.ok(wpRestPhp.includes("'roadmap'"));
  const landingTs = read('src/data/landingContent.ts');
  assert.ok(landingTs.includes('export const DEFAULT_MOBILE_NAV'));
  assert.ok(landingTs.includes('export const DEFAULT_ROADMAP_CONFIG'));
  assert.ok(landingTs.includes('outcomeCtaLabel'));
});

test('Menu custom icons, rounded odd-centered bottom bar, smooth scroll, branding hex & category ambience hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const exists = (rel: string) => fs.existsSync(path.resolve(process.cwd(), rel));
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const {
    CATEGORY_DECOR_MAP,
    getContrastTextForHex,
    isValidHexColor,
  } = await import('../src/lib/categoryDecor');

  // 1) Hex validator & contrast calculator
  assert.equal(isValidHexColor('#0F766E'), true);
  assert.equal(isValidHexColor('#2563eb'), true);
  assert.equal(isValidHexColor('#fff'), false);
  assert.equal(isValidHexColor('javascript:alert(1)'), false);
  assert.equal(getContrastTextForHex('#0F172A'), '#FFFFFF');
  assert.equal(getContrastTextForHex('#F8FAFC'), '#0F172A');

  // 2) Category ambient metadata covers all business presets
  for (const key of ['gamenet', 'barber', 'beauty', 'mechanic', 'cafe', 'neutral'] as const) {
    assert.equal(CATEGORY_DECOR_MAP[key].ambientGlyphs.length, 3);
    assert.ok(CATEGORY_DECOR_MAP[key].actionGlyph.length > 0);
  }

  // 3) Global smooth scrolling & GPU ambient keyframes with reduced-motion safety
  const indexCss = read('src/index.css');
  assert.ok(indexCss.includes('prefers-reduced-motion: no-preference'));
  assert.ok(indexCss.includes('scroll-behavior: smooth'));
  assert.ok(indexCss.includes('kk-ambient-drift'));

  // 4) Floating Quick Action overlay backdrop
  const floatingTsx = read('src/components/layout/FloatingQuickAction.tsx');
  assert.ok(floatingTsx.includes('bg-slate-950/45') || floatingTsx.includes('backdrop-blur'));
  assert.ok(floatingTsx.includes('mobileLabelClass') || floatingTsx.includes('z-[40]'));

  // 5) Rounded floating bottom bar with odd-count middle elevation & customIconUrl support
  const mobileBarTsx = read('src/components/layout/MobileBottomTabBar.tsx');
  assert.ok(mobileBarTsx.includes('rounded-[1.5rem]') || mobileBarTsx.includes('rounded-[1.75rem]') || mobileBarTsx.includes('rounded-[1.85rem]'));
  assert.ok(mobileBarTsx.includes('visibleItems.length % 2 === 1'));
  assert.ok(mobileBarTsx.includes('customIconUrl'));

  // 6) Tenant storefront applies ambient backdrop, category icons, custom hex, PWA button & floating sticky quick-book
  assert.ok(exists('src/components/home/CategoryAmbientDecor.tsx'));
  const tenantTsx = read('src/pages/TenantProfileView.tsx');
  assert.ok(tenantTsx.includes('CategoryAmbientBackdrop'));
  assert.ok(tenantTsx.includes('CategoryActionIcon'));
  assert.ok(tenantTsx.includes('PWAInstallButton'));
  assert.ok(tenantTsx.includes('accentOverride'));

  // 7) Admin & Manager panels expose icon pickers, custom hex picker & clickable overview cards
  const adminTsx = read('src/pages/AdminPanelView.tsx');
  assert.ok(adminTsx.includes('newMenuCustomIconUrl'));
  assert.ok(adminTsx.includes('renderMenuGlyph'));
  const managerTsx =
    read('src/pages/ManagerPanelView.tsx') + '\n' + read('src/components/manager/ManagerProfileTab.tsx');
  assert.ok(managerTsx.includes('accentOverride'));
});

test('Security hardening, header back navigation, footer clearance, smooth roadmap & newest storefronts hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const {
    isBlockedDefaultIdentifier,
    isWeakOrDefaultPassword,
    sanitizeSafeHref,
    stripDangerousKeys,
  } = await import('../src/lib/security');

  // 1) Safe href allowlist blocks dangerous schemes and protocol-relative URLs
  assert.equal(sanitizeSafeHref('/businesses'), '/businesses');
  assert.equal(sanitizeSafeHref('#faq'), '#faq');
  assert.equal(sanitizeSafeHref('https://keykhalie.ir'), 'https://keykhalie.ir');
  assert.equal(sanitizeSafeHref('mailto:info@keykhalie.ir'), 'mailto:info@keykhalie.ir');
  assert.equal(sanitizeSafeHref('tel:+982112345678'), 'tel:+982112345678');
  assert.equal(sanitizeSafeHref('javascript:alert(1)'), '#');
  assert.equal(sanitizeSafeHref('data:text/html,<script>1</script>'), '#');
  assert.equal(sanitizeSafeHref('//evil.example/path'), '#');

  // 2) Hardened image validator rejects protocol-relative & .svg/.html HTTPS URLs
  assert.equal(isSafeImageSrc('//evil.example/image.png'), false);
  assert.equal(isSafeImageSrc('https://example.com/vector.svg'), false);
  assert.equal(isSafeImageSrc('https://example.com/page.html'), false);

  // 3) Default credentials blocked
  assert.equal(isBlockedDefaultIdentifier('admin'), true);
  assert.equal(isBlockedDefaultIdentifier('demo'), true);
  assert.equal(isBlockedDefaultIdentifier('09123456789'), false);
  assert.equal(isWeakOrDefaultPassword('demo'), true);
  assert.equal(isWeakOrDefaultPassword('123456'), true);
  assert.equal(isWeakOrDefaultPassword('K#9mP2xQ!'), false);

  // 4) Dangerous prototype keys stripped on JSON load
  const parsed = stripDangerousKeys(JSON.parse('{"ok":true,"__proto__":{"polluted":true},"nested":{"constructor":"bad","safe":1}}')) as Record<string, unknown>;
  assert.equal(parsed.ok, true);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.nested as object, 'constructor'), false);
  assert.equal((parsed.nested as Record<string, unknown>).safe, 1);

  // 5) Passwordless quick-login buttons removed from AuthModal
  const authModal = read('src/components/auth/AuthModal.tsx');
  assert.ok(!authModal.includes('quickAccounts'));
  assert.ok(authModal.includes('isBlockedDefaultIdentifier'));

  // 6) Footer mobile bottom clearance, Navbar contextual back button, smooth roadmap, newest storefronts, service icons
  const footerTsx = read('src/components/layout/Footer.tsx');
  assert.ok(footerTsx.includes('env(safe-area-inset-bottom)'));
  const navbarTsx = read('src/components/layout/Navbar.tsx');
  assert.ok(navbarTsx.includes('canGoBack'));
  const roadmapTsx = read('src/components/home/HowItWorksStrip.tsx');
  assert.ok(roadmapTsx.includes('scrub: 0.65'));
  assert.ok(roadmapTsx.includes("willChange: 'stroke-dashoffset'"));
  const showcaseTsx = read('src/components/home/ShowcaseTenantsSection.tsx');
  assert.ok(!showcaseTsx.includes('SHOWCASE_TENANT_SLUGS'));
  assert.ok(showcaseTsx.includes('createdAt'));
  const tenantTsx = read('src/pages/TenantProfileView.tsx');
  assert.ok(
    (tenantTsx.match(/CategoryActionIcon/g) || []).length >= 5,
    'TenantProfileView should render category icons in hero, service rows, and CTAs',
  );

  // 7) PHP login rate limiting present
  const authPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-auth.php');
  assert.ok(authPhp.includes('429'));
});

test('Continuous transparent street, interior hover lamps, preview switcher, mobile center icon & live board hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);
  const { STREET_ELEVATION_IMAGES } = await import('../src/data/seed');

  // 1) All 5 transparent aligned elevation WebPs exist & are compact (< 120KB)
  for (const url of Object.values(STREET_ELEVATION_IMAGES)) {
    assert.match(url, /^\/images\/street-elev-[a-z]+\.webp$/);
    const abs = path.resolve(process.cwd(), 'public', url.slice(1));
    assert.equal(fs.existsSync(abs), true, `Missing elevation asset: ${abs}`);
    const bytes = fs.statSync(abs).size;
    assert.ok(bytes > 5_000 && bytes < 120_000, `Unexpected size for ${url}: ${bytes}B`);
  }

  // 2) BusinessStreetShowcase uses continuous scroll, dynamic Persian signboards, lamp cones & DynamicCategoryShop fallback
  const streetTsx = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(streetTsx.includes('STREET_ELEVATION_IMAGES'));
  assert.ok(streetTsx.includes('kk-shop-lamp-glow'));
  assert.ok(streetTsx.includes('kk-shop-sign-text'));
  assert.ok(streetTsx.includes('DynamicCategoryShop'));

  // 3) MobileBottomTabBar center elevated badge is compact with vertical gap separating icon & text
  const mobileBar = read('src/components/layout/MobileBottomTabBar.tsx');
  assert.ok(mobileBar.includes('w-10 h-10') || mobileBar.includes('w-11 h-11') || mobileBar.includes('w-12 h-12'));
  assert.ok(mobileBar.includes('gap-1'));
  assert.ok(!mobileBar.includes('w-[54px] h-[54px]'));

  // 4) AuthModal preview switcher is strictly gated by !isWordPressApiEnabled()
  const authModal = read('src/components/auth/AuthModal.tsx');
  assert.ok(authModal.includes('isPreviewSandbox = !isWordPressApiEnabled()'));
  assert.ok(authModal.includes('previewAccounts'));

  // 5) AnimatedBookingBoard renders inside HomeView
  assert.equal(fs.existsSync(path.resolve(process.cwd(), 'src/components/home/AnimatedBookingBoard.tsx')), true);
  assert.ok(read('src/pages/HomeView.tsx').includes('AnimatedBookingBoard'));
});

test('Architectural signboards, cobblestone street props, original booking flow, per-tenant PWA & 2-col mobile panels hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const exists = (rel: string) => fs.existsSync(path.resolve(process.cwd(), rel));
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const { buildTenantManifest, formatShortAppName } = await import('../src/lib/tenantPwa');
  const db = createSeedDatabase();
  const barber = db.tenants.find((t) => t.slug === 'barber')!;

  // 1) Per-tenant independent PWA manifest builder (main domain & subdomain modes)
  assert.equal(formatShortAppName('کی خالیه'), 'کی خالیه');
  assert.ok(formatShortAppName('استودیو تخصصی پیرایش و استایل مو رادین').length <= 12);

  const subManifest = buildTenantManifest({
    tenant: { ...barber, accentOverride: '#2563EB' },
    categoryName: 'آرایشگاه مردانه',
    origin: 'https://barber.keykhalie.ir',
    isDedicatedSubdomain: true,
  });
  assert.equal(subManifest.start_url, '/');
  assert.equal(subManifest.id, '/');
  assert.equal(subManifest.theme_color, '#2563EB');
  assert.ok(subManifest.name.includes(barber.name));
  assert.ok(subManifest.icons.some((i) => i.src === 'https://barber.keykhalie.ir/pwa-512x512.png'));

  const pathManifest = buildTenantManifest({
    tenant: barber,
    origin: 'https://keykhalie.ir',
    isDedicatedSubdomain: false,
  });
  assert.equal(pathManifest.start_url, '/business/barber');
  assert.equal(pathManifest.scope, '/business/barber');

  // 2) Next.js SSR parity for dynamic tenant manifest + subdomain rewrite
  assert.equal(exists('deploy/nextjs-blueprint/app/api/manifest/[slug]/route.ts'), true);
  assert.ok(read('deploy/nextjs-blueprint/middleware.ts').includes('/api/manifest/'));
  assert.ok(read('deploy/nextjs-blueprint/app/business/[slug]/page.tsx').includes('/api/manifest/'));

  // 3) TenantProfileView wires per-tenant PWA, install button & non-cluttering category animations
  const tenantTsx = read('src/pages/TenantProfileView.tsx');
  assert.ok(tenantTsx.includes('applyTenantPwaHead'));
  assert.ok(tenantTsx.includes('CategoryBoxCornerDecor'));
  assert.ok(tenantTsx.includes('CategoryActionIcon'));
  assert.ok(tenantTsx.includes('kk-box-glow'));

  // 4) Street showcase renders architectural signboards, sidewalk props & realistic asphalt street
  const streetTsx = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(streetTsx.includes('ArchitecturalSignboard'));
  assert.ok(streetTsx.includes('StreetPropIllustration'));
  assert.ok(streetTsx.includes('kk-cobblestone-sidewalk'));
  assert.ok(streetTsx.includes('kk-asphalt-road'));
  const indexCss = read('src/index.css');
  assert.ok(indexCss.includes('.kk-cobblestone-sidewalk'));
  assert.ok(indexCss.includes('.kk-asphalt-road'));
  assert.ok(indexCss.includes('.kk-corner-float'));

  // 5) Original KeyKhalie AnimatedBookingBoard & compact graphical FeaturesTabShowcase
  const boardTsx = read('src/components/home/AnimatedBookingBoard.tsx');
  assert.ok(boardTsx.includes('kk-check-path'));
  assert.ok(!boardTsx.includes('تابلوی زنده نوبت‌ها'));
  const tabsTsx = read('src/components/home/FeaturesTabShowcase.tsx');
  assert.ok(tabsTsx.includes('kk-radar-ring'));
  assert.ok(tabsTsx.includes('renderStageById(activeTab.sceneId, activeTab.imageUrl)'));

  // 6) Mobile 2-column grids present across Manager, Admin & Customer panels
  assert.ok(read('src/pages/ManagerPanelView.tsx').includes('grid-cols-2 lg:grid-cols-4'));
  assert.ok(read('src/pages/AdminPanelView.tsx').includes('grid-cols-2 lg:grid-cols-4'));
  const custTsx = read('src/pages/CustomerPanelView.tsx');
  assert.ok(custTsx.includes('grid-cols-2 sm:grid-cols-4'));
  assert.ok(custTsx.includes('grid-cols-2 gap-2.5 md:hidden'));
});

test('Offline QR poster, ICS calendar export, plan feature parity & living day/night pedestrian street hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const { encodeQrMatrix, buildQrSvgMarkup } = await import('../src/lib/qrCode');
  const { buildAppointmentIcs, sanitizeIcsText } = await import('../src/lib/calendarExport');

  // 1) Pure TS QR code encoder builds valid matrix & crisp inline SVG
  const qr = encodeQrMatrix('https://barber.keykhalie.ir');
  assert.ok(qr.version >= 2 && qr.size >= 25);
  assert.equal(qr.modules.length, qr.size);
  assert.equal(qr.modules[0][0], true); // Top-left finder outer corner
  assert.equal(qr.modules[0][qr.size - 1], true); // Top-right finder outer corner
  const svg = buildQrSvgMarkup('https://barber.keykhalie.ir');
  assert.ok(svg.includes('<svg') && svg.includes('shape-rendering="crispEdges"'));

  // 2) Offline RFC 5545 .ics calendar generator sanitizes delimiters & builds VEVENT + VALARM
  assert.equal(sanitizeIcsText('Line1\r\nLine2;a,b\\c'), 'Line1 Line2\\;a\\,b\\\\c');
  const db = createSeedDatabase();
  const barber = db.tenants.find((t) => t.slug === 'barber')!;
  const appt = db.appointments[0];
  const ics = buildAppointmentIcs({ appointment: appt, tenant: barber });
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('BEGIN:VEVENT'));
  assert.ok(ics.includes('TRIGGER:-PT60M'));
  assert.ok(ics.includes(appt.trackingCode));

  // 3) Both qr_poster & offline_calendar exist in seed & WordPress plugin with free=false, pro=true, growth=true
  for (const key of ['qr_poster', 'offline_calendar'] as const) {
    assert.ok(db.featureCatalog.some((f) => f.key === key && f.globallyEnabled));
    assert.equal(db.plans.find((p) => p.id === 'free')?.features[key], false);
    assert.equal(db.plans.find((p) => p.id === 'pro')?.features[key], true);
    assert.equal(db.plans.find((p) => p.id === 'growth')?.features[key], true);
  }
  const wpSyncPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
  assert.ok(wpSyncPhp.includes("'qr_poster'"));
  assert.ok(wpSyncPhp.includes("'offline_calendar'"));

  // 4) QR & offline calendar UI wired across Plans, Manager, TenantProfile & Customer panels
  assert.ok(read('src/pages/ManagerPanelView.tsx').includes('TenantQrPosterCard'));
  assert.ok(read('src/pages/ManagerPanelView.tsx').includes('downloadAppointmentIcs'));
  assert.ok(read('src/pages/TenantProfileView.tsx').includes('qrPosterEnabled'));
  assert.ok(
    read('src/pages/TenantProfileView.tsx').includes('downloadAppointmentIcs') ||
      read('src/components/booking/ReceiptFlipPass.tsx').includes('downloadAppointmentIcs'),
  );
  assert.ok(read('src/pages/CustomerPanelView.tsx').includes('downloadAppointmentIcs'));
  assert.ok(read('src/pages/PlansView.tsx').includes('offline_calendar'));

  // 5) Street showcase removes slide snapping, moves generated architectural streetlamps & props onto sidewalk, and adds Day/Night mode
  const { STREET_PROP_IMAGES } = await import('../src/data/seed');
  for (const url of Object.values(STREET_PROP_IMAGES)) {
    assert.match(url, /^\/images\/street-prop-[a-z]+\.webp$/);
    const abs = path.resolve(process.cwd(), 'public', url.slice(1));
    assert.equal(fs.existsSync(abs), true, `Missing street prop asset: ${abs}`);
    const bytes = fs.statSync(abs).size;
    assert.ok(bytes > 5_000 && bytes < 120_000, `Unexpected size for ${url}: ${bytes}B`);
  }
  const streetTsx = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(!streetTsx.includes('snap-x'));
  assert.ok(!streetTsx.includes('snap-center'));
  assert.ok(streetTsx.includes('STREET_PROP_IMAGES'));
  assert.ok(streetTsx.includes('StreetLampPost'));
  assert.ok(streetTsx.includes('ShopLivingDetails'));
  assert.ok(streetTsx.includes('kk-street-night'));
  assert.ok(streetTsx.includes('kk-asphalt-road'));
  assert.ok(streetTsx.includes('StreetPedestrian3D'));
  assert.ok(streetTsx.includes('autoStrollDirRef'));
  assert.ok(streetTsx.includes('virtualScrollLeftRef'));
  assert.ok(streetTsx.includes('autoStrollDirRef.current < 0 && nextLeft <= -m.maxScroll'));
  assert.ok(streetTsx.includes('autoStrollDirRef.current > 0 && nextLeft >= 0'));
  assert.ok(streetTsx.includes('isLookingAtShop={Boolean(litShopId) && !isPedestrianWalking}'));
  assert.ok(streetTsx.includes('seamPropSequence'));
  assert.ok(streetTsx.includes('kind="planter"'));
  assert.ok(streetTsx.includes("kind: 'bike'"));
  assert.ok(streetTsx.includes("kind: 'bench'"));
  assert.ok(streetTsx.includes("kind: 'tree'"));
  assert.ok(streetTsx.includes("kind: 'bistro'"));
  assert.ok(streetTsx.includes('translate-y-[38px] sm:translate-y-[44px] lg:translate-y-[50px] z-30'));
  assert.ok(streetTsx.includes('min-w-full w-max'));
  assert.ok(!streetTsx.includes('scrollBy'));
  assert.ok(streetTsx.includes('startHoldWalk'));

  // 6) Three.js 3D Pedestrian component adheres to RoomEnvironment, 2-segment kinematics, damping & clean disposal
  const ped3dTsx = read('src/components/home/StreetPedestrian3D.tsx');
  assert.ok(ped3dTsx.includes('RoomEnvironment'));
  assert.ok(ped3dTsx.includes('MeshPhysicalMaterial'));
  assert.ok(ped3dTsx.includes('applyGaitToLeg'));
  assert.ok(ped3dTsx.includes('const activelyWalking = s.isWalking'));
  assert.ok(ped3dTsx.includes('THREE.MathUtils.damp'));
  assert.ok(ped3dTsx.includes('afterDraw'));
  assert.ok(ped3dTsx.includes('renderer.dispose()'));

  // 7) PWAInstallButton renders popup into document.body via createPortal; Navbar shows alwaysVisible site-wide install button; App handles subdomain popstate
  const pwaBtnTsx = read('src/components/layout/PWAInstallButton.tsx');
  assert.ok(pwaBtnTsx.includes('createPortal'));
  assert.ok(pwaBtnTsx.includes('document.body'));
  const navTsx = read('src/components/layout/Navbar.tsx');
  assert.ok(navTsx.includes('<PWAInstallButton variant="compact" alwaysVisible iconOnlyOnMobile />'));
  assert.ok(navTsx.includes('<PWAInstallButton variant="full" alwaysVisible'));
  const appTsx = read('src/App.tsx');
  assert.ok(appTsx.includes('onPopState'));
  assert.ok(
    appTsx.includes('resolveTenantSlugFromHostname(window.location.hostname)') ||
      (appTsx.includes('resolveUrlToRoute(') && appTsx.includes('window.location.hostname')),
  );

  // 8) Cross-browser mobile street spacing, 1:1 pixel SVG roadmap & IntersectionObserver WebGL throttling
  const indexCss = read('src/index.css');
  assert.ok(indexCss.includes('--kk-shop-h: 150px'));
  assert.ok(streetTsx.includes('--kk-shop-h'));
  const roadmapTsx = read('src/components/home/HowItWorksStrip.tsx');
  assert.ok(roadmapTsx.includes('ScrollTrigger.refresh()'));
  assert.ok(!roadmapTsx.includes('vectorEffect="non-scaling-stroke"'));
  assert.ok(ped3dTsx.includes('IntersectionObserver'));

  // 9) Per-business PWA isolation (no platform prompt hijack, real /kk-manifest HTTP route, Next.js scope parity, keyed views & logout cleanup)
  const { getAppScopeKey, getTenantManifestPath } = await import('../src/lib/tenantPwa');
  assert.equal(getAppScopeKey(), 'platform');
  assert.equal(getAppScopeKey('barber'), 'tenant:barber');
  assert.equal(getTenantManifestPath('barber'), '/kk-manifest/barber.webmanifest');

  const tenantPwaTs = read('src/lib/tenantPwa.ts');
  assert.ok(!tenantPwaTs.includes('data:application/manifest+json'));
  assert.ok(tenantPwaTs.includes('cacheTenantManifestResponse'));

  const usePwaTs = read('src/hooks/usePWAInstall.ts');
  assert.ok(usePwaTs.includes('promptScopeKey'));
  assert.ok(usePwaTs.includes('storeState.promptScopeKey !== normalizedScope'));

  const swJs = read('public/sw.js');
  assert.ok(swJs.includes('TENANT_MANIFEST_CACHE'));
  assert.ok(swJs.includes('/kk-manifest/'));

  const nextManifestRoute = read('deploy/nextjs-blueprint/app/api/manifest/[slug]/route.ts');
  assert.ok(nextManifestRoute.includes('scope: startUrl'));

  const tenantTsx = read('src/pages/TenantProfileView.tsx');
  assert.ok(navTsx.includes("activeView !== 'tenant'"));
  assert.ok(tenantTsx.includes('tenantSlug={tenant.slug}'));
  assert.ok(appTsx.includes('key={activeTenantSlug}'));
  assert.ok(appTsx.includes("key={currentUser?.id ?? 'guest'}"));
  assert.ok(appTsx.includes('clearCachedCustomerAppointments()'));
});

test('Comprehensive security hardening across WordPress, Next.js BFF, Nginx, and AuthModal holds', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1) WordPress server-side booking engine rejects invalid serviceId and never trusts client paymentVerified
  const bookingPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-booking-engine.php');
  assert.ok(bookingPhp.includes('kk_service_not_found'));
  const restPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  assert.ok(restPhp.includes("\$body['paymentVerified'] = false;"));
  assert.ok(restPhp.includes("KK_Security::check_rate_limit( 'create_appointment'"));
  assert.ok(restPhp.includes("KK_Security::check_rate_limit( 'contact_msg'"));

  // 2) WordPress security & auth forward verified client IP from BFF
  const secPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-security.php');
  assert.ok(secPhp.includes('get_client_ip'));
  assert.ok(secPhp.includes('X-KK-Client-IP'));
  const authPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-auth.php');
  assert.ok(authPhp.includes('KK_Security::get_client_ip( $request )'));
  assert.ok(authPhp.includes("KK_Security::check_rate_limit( 'register'"));

  // 3) Next.js BFF enforces strict CSRF, query allowlist, upload size cap, and rate limiting
  const reqSecTs = read('deploy/nextjs-blueprint/lib/requestSecurity.ts');
  assert.ok(reqSecTs.includes('sec-fetch-site'));
  assert.ok(reqSecTs.includes('checkRateLimit'));
  const proxyTs = read('deploy/nextjs-blueprint/app/api/kk/[...path]/route.ts');
  assert.ok(proxyTs.includes('ALLOWED_QUERY_PARAMS'));
  assert.ok(proxyTs.includes('MAX_UPLOAD_BYTES'));
  assert.ok(proxyTs.includes('X-KK-Client-IP'));
  assert.ok(read('deploy/nextjs-blueprint/app/api/auth/login/route.ts').includes('checkRateLimit'));
  assert.ok(read('deploy/nextjs-blueprint/app/api/auth/register/route.ts').includes('checkRateLimit'));

  // 4) Nginx enforces CSP, Permissions-Policy, HSTS preload, and server_tokens off
  const nginxConf = read('deploy/nginx/keykhalie.conf');
  assert.ok(nginxConf.includes('Content-Security-Policy'));
  assert.ok(nginxConf.includes('Permissions-Policy'));
  assert.ok(nginxConf.includes('server_tokens off;'));

  // 5) AuthModal simulated Google login is strictly restricted to preview sandbox mode
  const authModal = read('src/components/auth/AuthModal.tsx');
  assert.ok(authModal.includes('if (!isPreviewSandbox)'));
  assert.ok(authModal.includes('{isPreviewSandbox && ('));
});

test('Phase 1 UX fixes: working hours save UX, unified tenant theme accents, ConfirmDialog, graphical booking cards & collapsible FAQ hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1) Shared ConfirmDialog wired across Manager, Customer & Admin panels
  const confirmTsx = read('src/components/ui/ConfirmDialog.tsx');
  assert.ok(confirmTsx.includes('role="alertdialog"'));
  assert.ok(confirmTsx.includes('MotionPortalModal') || confirmTsx.includes('createPortal'));
  assert.ok(read('src/pages/ManagerPanelView.tsx').includes('<ConfirmDialog'));
  assert.ok(read('src/pages/CustomerPanelView.tsx').includes('<ConfirmDialog'));
  assert.ok(read('src/pages/AdminPanelView.tsx').includes('<ConfirmDialog'));

  // 2) Working hours editor supports draft save, copy-to-all & dark-mode color-scheme
  const mgrTsx = read('src/pages/ManagerPanelView.tsx') + '\n' + read('src/components/manager/ManagerHoursTab.tsx');
  assert.ok(mgrTsx.includes('hoursDraft'));
  assert.ok(mgrTsx.includes('onUpdateWorkingDays'));
  assert.ok(mgrTsx.includes('[color-scheme:dark]'));
  assert.ok(read('src/App.tsx').includes('ساعات کاری و تنظیمات تقویم با موفقیت ذخیره شد.'));

  // 3) Tenant theme color helper applied to QR poster and profile contact/directions/QR actions
  const { resolveTenantAccentHex, hexToRgba } = await import('../src/lib/categoryDecor');
  assert.equal(resolveTenantAccentHex('#123456', 'barber', 'neutral'), '#123456');
  assert.equal(hexToRgba('#0F766E', 0.2), 'rgba(15, 118, 110, 0.2)');
  assert.ok(read('src/components/tenant/TenantQrPosterCard.tsx').includes('fallbackPreset'));
  assert.ok(read('src/pages/TenantProfileView.tsx').includes('resolveTenantAccentHex'));

  // 4) Customer panel graphical cards & pencil edit popup modal
  const custTsx = readOrchestratorWithExtracted('src/pages/CustomerPanelView.tsx', fs, path);
  assert.ok(custTsx.includes('TenantThumb'));
  assert.ok(custTsx.includes('openEditModal'));
  assert.ok(custTsx.includes('role="dialog"'));
  assert.ok(custTsx.includes('tel:'));

  // 5) FAQ section starts collapsed and compact
  const faqTsx = read('src/components/home/FaqSection.tsx');
  assert.ok(faqTsx.includes('const [isSectionExpanded, setIsSectionExpanded] = useState<boolean>(false)'));
  assert.ok(faqTsx.includes('مشاهده سوالات'));
});

test('Phase 2 UX & parity: drag-and-drop profile layout builder, social header, multi-step registration wizard & reduced nested boxes hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1) normalizeProfileSectionOrder strips invalid/duplicate keys and appends missing defaults
  const { normalizeProfileSectionOrder, DEFAULT_PROFILE_SECTION_ORDER } = await import('../src/lib/profileLayout');
  assert.deepEqual(
    normalizeProfileSectionOrder(['reviews', 'invalid', 'hours', 'reviews']),
    ['reviews', 'hours', 'services', 'gallery']
  );
  assert.deepEqual(normalizeProfileSectionOrder(undefined), DEFAULT_PROFILE_SECTION_ORDER);

  // 2) Rule #7 parity across TS contracts, repositories, WordPress plugin & Next.js blueprint
  assert.ok(read('src/types/contracts.ts').includes('profileSectionOrder?: ProfileSectionKey[]'));
  assert.ok(read('src/lib/wpRepository.ts').includes('normalizeProfileSectionOrder'));
  assert.ok(read('src/lib/apiClient.ts').includes('normalizeProfileSectionOrder'));
  const wpSync = read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
  assert.ok(wpSync.includes('sanitize_profile_section_order'));
  assert.ok(wpSync.includes('_kk_profile_section_order'));
  assert.ok(wpSync.includes('profileSectionOrder'));
  const wpRest = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  assert.ok(wpRest.includes('profileSectionOrder'));
  assert.ok(wpRest.includes('sanitize_profile_section_order'));
  assert.ok(read('deploy/nextjs-blueprint/app/business/[slug]/page.tsx').includes('profileSectionOrder?: string[]'));

  // 3) Graphical drag-and-drop builder wired in ManagerPanel & rendered dynamically in TenantProfileView
  const builderTsx = read('src/components/manager/ProfileLayoutBuilder.tsx');
  assert.ok(builderTsx.includes('draggable'));
  assert.ok(builderTsx.includes('ArrowUp'));
  assert.ok(builderTsx.includes('ArrowDown'));
  assert.ok(read('src/components/manager/ManagerProfileTab.tsx').includes('<ProfileLayoutBuilder'));
  const profileTsx = read('src/pages/TenantProfileView.tsx');
  assert.ok(profileTsx.includes('normalizeProfileSectionOrder'));

  // 4) Social-media-style header with overlapping rounded logo in TenantProfileView (compact -mt-8 mobile, -mt-12 desktop)
  assert.ok(profileTsx.includes('-mt-8') && profileTsx.includes('-mt-12'));
  assert.ok(profileTsx.includes('ring-4'));

  // 5) Shared animated success screen wired into multi-step AuthModal & RegisterBusinessView with skipRedirect
  const successTsx = read('src/components/auth/RegistrationSuccessScreen.tsx');
  assert.ok(successTsx.includes('kk-check-path'));
  assert.ok(read('src/components/auth/AuthModal.tsx').includes('<RegistrationSuccessScreen'));
  assert.ok(read('src/pages/RegisterBusinessView.tsx').includes('<RegistrationSuccessScreen'));
  assert.ok(read('src/App.tsx').includes('skipRedirect') || read('src/lib/registrationHelper.ts').includes('skipRedirect'));

  // 6) Footer list rows no longer use nested kk-box-sub wrappers
  assert.ok(!read('src/components/layout/Footer.tsx').includes('kk-box-sub'));
});

test('Phase 2.5 UX polish: unboxed headings, reduced box-in-box nesting, mobile profile spacing & floating service picker hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) Floating mobile booking CTA pill in TenantProfileView triggers smooth jump to booking section
  const profileTsx = read('src/pages/TenantProfileView.tsx');
  assert.ok(profileTsx.includes('handleQuickBookClick'));
  assert.ok(profileTsx.includes('kk-quick-book-pop'));

  // 2) PWAInstallButton uses consistent non-truncating single-line business install label
  const pwaTsx = read('src/components/layout/PWAInstallButton.tsx');
  assert.ok(pwaTsx.includes('نصب اپ این کسب‌وکار'));
  assert.ok(pwaTsx.includes('whitespace-nowrap shrink-0'));

  // 3) Unboxed headings & flattened nesting across key public components
  assert.ok(read('src/components/home/FeaturesTabShowcase.tsx').includes('kk-surface rounded-2xl overflow-hidden grid'));
  assert.ok(!read('src/components/home/FeaturesTabShowcase.tsx').includes('kk-box-sub'));
  assert.ok(!read('src/components/home/ShowcaseTenantsSection.tsx').includes('kk-surface'));
  assert.ok(!read('src/components/home/ShowcaseTenantsSection.tsx').includes('kk-box-sub'));
  assert.ok(!read('src/components/layout/Footer.tsx').includes('kk-card-interactive'));
  assert.ok(!read('src/pages/BusinessesDirectoryView.tsx').includes('kk-box-sub'));
  assert.ok(!read('src/pages/PlansView.tsx').includes('kk-box-sub'));
  assert.ok(!read('src/pages/ContactView.tsx').includes('kk-box-sub'));
  assert.ok(!read('src/pages/HomeView.tsx').includes('kk-box-sub'));
});

test('Phase 3: street auto-theme sync, clean 3D prop grounding, scroll-synced auto-lighting, and Navbar/panel unboxing hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1) Navbar dropdowns, account menu, and mobile drawer have zero nested kk-box-sub boxes
  const navTsx = read('src/components/layout/Navbar.tsx');
  assert.ok(!navTsx.includes('kk-box-sub'));

  // 2) BusinessStreetShowcase removes manual day/night toggle and syncs automatically with html.dark via MutationObserver
  const streetTsx = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(!streetTsx.includes('حالت روز و شب خیابان'));
  assert.ok(streetTsx.includes('MutationObserver'));
  assert.ok(streetTsx.includes("attributeFilter: ['class']"));

  // 3) Two-phase pedestrian walk lights ONLY the shop behind the pedestrian (no hover lighting, no blank end void)
  assert.ok(streetTsx.includes('shopButtonRefs'));
  assert.ok(streetTsx.includes('computeClosestShopToPedestrian'));
  assert.ok(streetTsx.includes('activeScrollShopId'));
  assert.ok(streetTsx.includes('const litShopId = activeScrollShopId ?? activeCategories[0]?.id ?? null;'));
  assert.ok(!streetTsx.includes('hoveredId'));
  assert.ok(!streetTsx.includes('onPointerEnter'));
  assert.ok(!streetTsx.includes('paddingInline'));
  assert.ok(!streetTsx.includes('!opacity-75'));
  assert.ok(!streetTsx.includes('!opacity-70'));

  // 4) Clean 3D prop grounding: pedestal-free 3D tree scaled proportionally via --kk-shop-h and grounded in cast-iron collar
  assert.ok(!streetTsx.includes("clipPath: 'inset(0 0 21.5% 0)'"));
  assert.ok(streetTsx.includes('heightRatio: 0.86'));
  assert.ok(streetTsx.includes('kk-street-night'));

  // 5) CSS includes GPU-only 3D elevation depth cue, no hover lamp lighting, and balanced desktop shop heights
  const css = read('src/index.css');
  assert.ok(css.includes('perspective(1100px)'));
  assert.ok(!css.includes('.kk-shop-elevation:hover .kk-shop-lamp-glow'));
  assert.ok(css.includes('--kk-shop-h: 214px'));
  assert.ok(css.includes('--kk-shop-h: 224px'));
});

test('Phase 3.1: unified split map/features containers, auto-rotation fix, minimal QR/PWA profile actions, floating two-row bar & anti-box rule', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1) Permanent no-duplicate-boxes rule recorded in both RULES.md and AGENTS.md
  assert.ok(read('.antigravity/RULES.md').includes('عدم تکرر باکس و باکس‌های تو در تو'));
  assert.ok(read('AGENTS.md').includes('no-duplicate-boxes'));

  // 2) PWAInstallButton supports minimal borderless appearance and TenantProfileView uses it with QR hairline divider
  assert.ok(read('src/components/layout/PWAInstallButton.tsx').includes("appearance?: 'bordered' | 'minimal'"));
  const profileTsx = read('src/pages/TenantProfileView.tsx');
  assert.ok(profileTsx.includes('appearance="minimal"'));
  assert.ok(profileTsx.includes('kk-float-arrow'));

  // 3) NearbyMapSection unifies map + list inside one outer kk-surface box with hairline-divided rows (no floating kk-card-interactive)
  const mapTsx = read('src/components/home/NearbyMapSection.tsx');
  assert.ok(mapTsx.includes('kk-surface rounded-2xl overflow-hidden grid'));
  assert.ok(!mapTsx.includes('kk-card-interactive'));

  // 4) FeaturesTabShowcase wraps tabs + preview in one unified kk-surface box, never pauses on hover, and locks fixed height (zero jump)
  const featTsx = read('src/components/home/FeaturesTabShowcase.tsx');
  assert.ok(featTsx.includes('kk-surface rounded-2xl overflow-hidden grid'));
  assert.ok(featTsx.includes('window.setInterval'));
  assert.ok(featTsx.includes("animationDuration: '4200ms'"));
  assert.ok(!featTsx.includes('isPaused'));
  assert.ok(!featTsx.includes('onMouseEnter'));
  assert.ok(featTsx.includes('h-[438px] sm:h-[448px] lg:h-[456px] overflow-hidden'));
});

test('Phase 3.3: strict tenant accent color, safe hero background palette, tenant-scoped floating contact, Instagram link, 2-col compact services & orphan-wrap fixes', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const {
    getContrastRatio,
    getSafeHeroPalette,
    normalizeInstagramHandle,
  } = await import('../src/lib/categoryDecor');

  // 1) Safe Instagram handle normalization rejects URL noise and XSS characters
  assert.equal(normalizeInstagramHandle('@Salon_Ziba'), 'Salon_Ziba');
  assert.equal(normalizeInstagramHandle('https://www.instagram.com/key.khalie/?hl=fa'), 'key.khalie');
  assert.equal(normalizeInstagramHandle('javascript:alert(1)'), 'javascriptalert1');

  // 2) Safe hero background palette auto-flips button fill to crisp contrast when accent clashes with bg
  const pinkOnPink = getSafeHeroPalette('#BE185D', '#BE185D');
  assert.equal(pinkOnPink.isDarkBg, true);
  assert.equal(pinkOnPink.headingColor, '#FFFFFF');
  assert.equal(pinkOnPink.primaryBtn.backgroundColor, '#FFFFFF');
  assert.ok(getContrastRatio(pinkOnPink.primaryBtn.backgroundColor, '#BE185D') >= 4.5);

  const darkOnDark = getSafeHeroPalette('#0F172A', '#0F172A');
  assert.equal(darkOnDark.primaryBtn.backgroundColor, '#FFFFFF');
  assert.ok(getContrastRatio(darkOnDark.primaryBtn.backgroundColor, '#0F172A') >= 4.5);

  const lightPastel = getSafeHeroPalette('#FDF2F8', '#BE185D');
  assert.equal(lightPastel.isDarkBg, false);
  assert.equal(lightPastel.headingColor, '#0F172A');
  assert.equal(lightPastel.primaryBtn.backgroundColor, '#BE185D');

  // 3) Rule #7 parity for heroBgColor across TS contracts, repos, WordPress plugin & Next.js blueprint
  assert.ok(read('src/types/contracts.ts').includes('heroBgColor?: string;'));
  assert.ok(read('src/lib/wpRepository.ts').includes('heroBgColor'));
  assert.ok(read('src/lib/apiClient.ts').includes('heroBgColor'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php').includes('_kk_hero_bg_color'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php').includes('_kk_hero_bg_color'));
  assert.ok(read('deploy/nextjs-blueprint/app/business/[slug]/page.tsx').includes('heroBgColor?: string;'));

  // 4) Strict resolvedAccentHex usage, clickable Instagram, 2-col desktop / compact mobile services in TenantProfileView
  const profileTsx = read('src/pages/TenantProfileView.tsx');
  assert.ok(profileTsx.includes('--kk-tenant-accent'));
  assert.ok(profileTsx.includes('getSafeHeroPalette'));
  assert.ok(profileTsx.includes('https://instagram.com/${instagramHandle}'));
  assert.ok(profileTsx.includes('grid grid-cols-1 sm:grid-cols-2'));
  assert.ok(profileTsx.includes('showAllServicesMobile'));
  assert.ok(!profileTsx.includes('border-teal-700 bg-teal-700 text-white'));

  // 5) Tenant-scoped FloatingQuickAction and tenant-colored MobileBottomTabBar wired from App.tsx
  const appTsx = read('src/App.tsx');
  assert.ok(appTsx.includes('tenantContact={activeTenantContact}'));
  assert.ok(appTsx.includes('accentHex={activeTenantAccentHex}'));
  assert.ok(read('src/components/layout/FloatingQuickAction.tsx').includes('tenantContact'));
  assert.ok(read('src/components/layout/MobileBottomTabBar.tsx').includes('accentHex'));

  // 6) ManagerPanelView includes hero background color editor with Persian helper caption
  const mgrTsx = read('src/pages/ManagerPanelView.tsx') + '\n' + read('src/components/manager/ManagerProfileTab.tsx');
  assert.ok(mgrTsx.includes('HERO_BG_SWATCHES'));
  assert.ok(mgrTsx.includes('رنگ پس‌زمینه کارت معرفی بالای صفحه (هیرو)'));

  // 7) Global orphan-wrapping polish across CSS, HowItWorksStrip, HomeView & Navbar
  assert.ok(read('src/index.css').includes('text-wrap: pretty;'));
  assert.ok(read('src/components/home/HowItWorksStrip.tsx').includes('w-full') || read('src/components/home/HowItWorksStrip.tsx').includes('max-w-md'));
  assert.ok(read('src/pages/HomeView.tsx').includes('text-pretty'));
  assert.ok(read('src/components/layout/Navbar.tsx').includes('w-[560px]'));
});

test('Phase 3.4 & 3.5: contact manager tab, widened headings, locked Option 2 street, dual-layer shadows, detailed 3D character & symmetric return', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1) Widened headings & subtitles prevent orphan word line wraps
  assert.ok(read('src/components/home/NearbyMapSection.tsx').includes('max-w-4xl'));
  assert.ok(read('src/components/home/HowItWorksStrip.tsx').includes('max-w-3xl text-balance'));
  assert.ok(read('src/pages/BusinessesDirectoryView.tsx').includes('flex-1 min-w-0') || read('src/pages/BusinessesDirectoryView.tsx').includes('max-w-3xl text-pretty'));
  assert.ok(read('src/pages/PlansView.tsx').includes('flex-1 min-w-0') || read('src/pages/PlansView.tsx').includes('max-w-3xl'));
  assert.ok(read('src/pages/ContactView.tsx').includes('flex-1 min-w-0') || read('src/pages/ContactView.tsx').includes('max-w-3xl'));

  // 2) Dedicated Manager Panel contact tab (`راه‌های ارتباطی`) with phone, Instagram, and customChannels
  const mgrTsx =
    read('src/pages/ManagerPanelView.tsx') +
    '\n' +
    read('src/components/manager/ManagerContactTab.tsx') +
    '\n' +
    read('src/components/manager/ManagerProfileTab.tsx');
  assert.ok(mgrTsx.includes("| 'contact'"));
  assert.ok(mgrTsx.includes("label: 'راه‌های ارتباطی'"));
  assert.ok(mgrTsx.includes("tab === 'contact' && currentDraft"));
  assert.ok(mgrTsx.includes('مدیریت راه‌های ارتباطی کسب‌وکار'));
  assert.ok(mgrTsx.includes('آیدی یا لینک اینستاگرام'));
  assert.ok(mgrTsx.includes('مدیریت شماره و راه‌های ارتباطی'));

  // 3) Upgraded 3D street props exist under 120KB
  for (const name of ['street-prop-bench.webp', 'street-prop-bike.webp', 'street-prop-tree.webp', 'street-prop-lamp.webp']) {
    const stat = fs.statSync(path.resolve(process.cwd(), 'public/images', name));
    assert.ok(stat.size > 2000 && stat.size < 120 * 1024, `${name} should be between 2KB and 120KB`);
  }

  // 4) Locked Option 2 street stage, dual-layer shadows, zero-jump elevation, symmetric return & hover directional controls
  const streetTsx = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(streetTsx.includes('kk-street-stage-two-half'));
  assert.ok(!streetTsx.includes('گزینه ۱: یک‌ونیم مغازه'));
  assert.ok(streetTsx.includes('PropGroundShadow'));
  assert.ok(streetTsx.includes('solveScrollPos'));
  assert.ok(streetTsx.includes('returnPhase1Dist'));
  assert.ok(streetTsx.includes('stepSingleShop'));
  assert.ok(streetTsx.includes('triggerAutoStrollInDir'));
  assert.ok(streetTsx.includes('قدم زدن خودکار'));
  assert.ok(streetTsx.includes('قدم تا مغازه بعدی'));
  assert.ok(streetTsx.includes('قدم تا مغازه قبلی'));
  assert.ok(streetTsx.includes('turnPauseUntilRef'));
  assert.ok(streetTsx.includes('IntersectionObserver'));
  assert.ok(streetTsx.includes('kk-swipe-guide-hand'));

  const css = read('src/index.css');
  assert.ok(css.includes('.kk-street-stage-two-half'));
  assert.ok(!css.includes('scale(1.018)'));
  assert.ok(css.includes('@keyframes kk-swipe-guide-hand'));

  // 5) High-detail 3D pedestrian with LatheGeometry garments, woven painterly textures, ink contour outlines, speed-synced walk gait, dual foot contact shadows, blink/front-turnaround logic & cursor hover prompt
  assert.ok(streetTsx.includes('singleStepTargetRef'));
  assert.ok(streetTsx.includes('walkSpeedPx={walkSpeedPx}'));
  assert.ok(streetTsx.includes('0.092 * dt'));
  assert.ok(streetTsx.includes('0.158 * dt'));
  assert.ok(streetTsx.includes('برای دیدن کسب‌وکار کلیک کنید'));
  assert.ok(streetTsx.includes('cursorHintRef'));
  const pedTsx = read('src/components/home/StreetPedestrian3D.tsx');
  assert.ok(pedTsx.includes('THREE.LatheGeometry'));
  assert.ok(pedTsx.includes('createWovenTexture'));
  assert.ok(pedTsx.includes('createSculptedHeadGeometry'));
  assert.ok(pedTsx.includes('applyArchitecturalInkShader'));
  assert.ok(pedTsx.includes('matInkOutline'));
  assert.ok(pedTsx.includes('walkSpeedPx'));
  assert.ok(pedTsx.includes('leftFootShadow'));
  assert.ok(pedTsx.includes('rightFootShadow'));
  assert.ok(pedTsx.includes('webglcontextlost'));
  assert.ok(pedTsx.includes('headTurnLead'));

  // 6) FeaturesTabShowcase non-desktop smooth tab scroll & icon -> orderLabel -> title layout order
  const featTsx = read('src/components/home/FeaturesTabShowcase.tsx');
  assert.ok(featTsx.includes('tabListRef'));
  assert.ok(featTsx.includes('listEl.scrollTo'));
  const iconIdx = featTsx.indexOf('<TabIcon');
  const orderIdx = featTsx.indexOf('{tab.orderLabel}');
  const titleIdx = featTsx.indexOf('{tab.title}');
  assert.ok(iconIdx > 0 && orderIdx > iconIdx && titleIdx > orderIdx, 'Tab order number must appear after icon and before title');

  // 7) Bespoke architectural storefront WebPs (< 120KB) with asymmetric signboard coordinates & Pixar matte 3D pedestrian cohesion
  for (const name of [
    'street-elev-barber.webp',
    'street-elev-beauty.webp',
    'street-elev-gamenet.webp',
    'street-elev-mechanic.webp',
    'street-elev-cafe.webp',
  ]) {
    const stat = fs.statSync(path.resolve(process.cwd(), 'public/images', name));
    assert.ok(stat.size > 15_000 && stat.size < 120 * 1024, `${name} should be between 15KB and 120KB`);
  }
  assert.ok(streetTsx.includes('signLeft: number'));
  assert.ok(streetTsx.includes('signRight: number'));
  assert.ok(streetTsx.includes("aspect: '998 / 500'"));
  assert.ok(streetTsx.includes("containerType: 'size'"));
  assert.ok(streetTsx.includes('kk-channelium-text'));
  assert.ok(!streetTsx.includes('kk-shop-sign-text text-'));
  assert.ok(css.includes('.kk-channelium-text'));
  assert.ok(css.includes('paint-order: stroke fill'));
  assert.ok(css.includes('--kk-shop-h: 188px'));
  assert.ok(pedTsx.includes('kk-pixar-wrap-'));
  assert.ok(pedTsx.includes('scene.environmentIntensity = 0.72'));
  assert.ok(streetTsx.includes('bottom-[14px] sm:bottom-[18px] lg:bottom-[22px]'));
  assert.ok(streetTsx.includes('heightRatio: 0.195'));
  assert.ok(streetTsx.includes('heightRatio: 0.23'));
  assert.ok(streetTsx.includes('STREET_ASSET_REV'));
  const swContent = read('public/sw.js');
  assert.ok(swContent.includes("CACHE_VERSION = 'keykhalie-v6'"));
  assert.ok(!swContent.includes("CACHE_VERSION = 'keykhalie-v5'"));

  // 8) Rule #7 WordPress/Next.js/TS parity + OWASP URL guard for customChannels
  const { sanitizeCustomChannels } = await import('../src/lib/wpRepository');
  const sanitizedChannels = sanitizeCustomChannels([
    { id: 'c1', platform: 'whatsapp', label: 'واتساپ رزرو', url: 'https://wa.me/989120000000' },
    { id: 'c2', platform: 'eitaa', label: 'XSS Test', url: 'javascript:alert(1)' },
  ]);
  assert.equal(sanitizedChannels.length, 1);
  assert.equal(sanitizedChannels[0].platform, 'whatsapp');
  assert.ok(read('src/lib/apiClient.ts').includes('sanitizeCustomChannels'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php').includes('_kk_custom_channels'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php').includes('sanitize_custom_channels'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php').includes('_kk_custom_channels'));
  assert.ok(read('deploy/nextjs-blueprint/app/business/[slug]/page.tsx').includes('customChannels?:'));
});

test('Phase 3.11: site-wide technical, structural, text, link/button, image SEO & permanent SEO rule hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1) Crawling assets: robots.txt & sitemap.xml block private panels/APIs and expose core public routes
  const robotsTxt = read('public/robots.txt');
  assert.ok(robotsTxt.includes('Allow: /'));
  assert.ok(robotsTxt.includes('Disallow: /panel/'));
  assert.ok(robotsTxt.includes('Disallow: /api/'));
  assert.ok(robotsTxt.includes('Sitemap: https://keykhalie.ir/sitemap.xml'));

  const sitemapXml = read('public/sitemap.xml');
  assert.ok(sitemapXml.includes('<urlset'));
  assert.ok(sitemapXml.includes('<loc>https://keykhalie.ir/</loc>'));
  assert.ok(sitemapXml.includes('<loc>https://keykhalie.ir/businesses</loc>'));
  assert.ok(sitemapXml.includes('<loc>https://keykhalie.ir/businesses/barber</loc>'));

  // 2) index.html includes canonical, og:image, twitter:image, concise title & JSON-LD container
  const indexHtml = read('index.html');
  assert.ok(indexHtml.includes('<link rel="canonical" href="https://keykhalie.ir/"'));
  assert.ok(indexHtml.includes('property="og:image"'));
  assert.ok(indexHtml.includes('name="twitter:image"'));
  assert.ok(indexHtml.includes('id="kk-dynamic-jsonld"'));
  assert.ok(indexHtml.includes('کی خالیه | رزرو آنلاین نوبت آرایشگاه، کافه و خدمات'));

  // 3) Dynamic route metadata sets noindex on panels/unpublished pages and builds Schema.org graphs
  const { resolveSeoMetadata, buildStructuredJsonLd } = await import('../src/lib/routing');
  const db = createSeedDatabase();

  const homeSeo = resolveSeoMetadata(db, { view: 'home' });
  assert.equal(homeSeo.robots, 'index, follow');
  assert.equal(homeSeo.canonicalPath, '/');
  assert.ok(homeSeo.title.length >= 25 && homeSeo.title.length <= 65);
  assert.ok(homeSeo.description.length >= 90 && homeSeo.description.length <= 165);

  const panelSeo = resolveSeoMetadata(db, { view: 'admin' });
  assert.equal(panelSeo.robots, 'noindex, nofollow');

  const barberSeo = resolveSeoMetadata(db, { view: 'tenant', tenantSlug: 'barber' });
  assert.equal(barberSeo.robots, 'index, follow');
  assert.equal(barberSeo.ogType, 'profile');
  assert.equal(barberSeo.canonicalPath, '/business/barber');

  const baseSiteConfig = db.siteConfig!;
  const dbWithDraft = {
    ...db,
    siteConfig: {
      ...baseSiteConfig,
      customPages: [
        ...baseSiteConfig.customPages,
        {
          id: 'cp-draft',
          slug: 'draft-seo-test',
          title: 'پیش‌نویس',
          subtitle: 'توضیح آزمایشی',
          metaDescription: 'توضیح سئو آزمایشی پیش‌نویس',
          body: 'متن پیش‌نویس',
          showInHeader: false,
          showInFooter: false,
          isPublished: false,
          sections: [],
          updatedAt: new Date().toISOString(),
        },
      ],
    },
  };
  assert.equal(
    resolveSeoMetadata(dbWithDraft, { view: 'custom-page', customPageSlug: 'draft-seo-test' }).robots,
    'noindex, nofollow',
  );

  const homeLd = buildStructuredJsonLd(db, { view: 'home' }) as { '@graph'?: Array<{ '@type': string }> };
  const graphTypes = (homeLd['@graph'] ?? []).map((n) => n['@type']);
  assert.ok(graphTypes.includes('WebApplication'));
  assert.ok(graphTypes.includes('Organization'));
  assert.ok(graphTypes.includes('FAQPage'));

  const tenantLd = buildStructuredJsonLd(db, { view: 'tenant', tenantSlug: 'barber' }) as Record<string, unknown>;
  assert.equal(tenantLd['@type'], 'LocalBusiness');
  assert.ok(Boolean(tenantLd.hasOfferCatalog));

  const dirLd = buildStructuredJsonLd(db, { view: 'businesses' }) as Record<string, unknown>;
  assert.equal(dirLd['@type'], 'CollectionPage');

  // 4) Structural heading hierarchy & accessibility polish across Footer, Navbar, Registration, Showcase, Directory & Profile
  const footerTsx = read('src/components/layout/Footer.tsx');
  assert.ok(footerTsx.includes('<h2'));
  assert.ok(!footerTsx.includes('<h3'));
  assert.ok(read('src/components/layout/Navbar.tsx').includes('aria-label="کی خالیه — بازگشت به صفحه اصلی"'));
  assert.ok(!read('src/components/auth/RegistrationSuccessScreen.tsx').includes('<h3'));
  assert.ok(!read('src/components/layout/PWAInstallButton.tsx').includes('<h3'));
  assert.ok(read('src/components/home/ShowcaseTenantsSection.tsx').includes('aria-label={`مشاهده صفحه اختصاصی'));
  assert.ok(read('src/pages/BusinessesDirectoryView.tsx').includes('aria-label={`مشاهده خدمات و رزرو نوبت در'));
  assert.ok(read('src/pages/TenantProfileView.tsx').includes('priority'));
  assert.ok(read('src/pages/AboutView.tsx').includes('نمای کسب‌وکار ${tenant.name} در ${tenant.city}'));

  // 5) Safe runtime injection in App.tsx & SSR Next.js SEO parity without dangerouslySetInnerHTML
  const appTsx = read('src/App.tsx');
  assert.ok(appTsx.includes('buildStructuredJsonLd'));
  assert.ok(appTsx.includes('kk-dynamic-jsonld'));
  assert.ok(!appTsx.includes('dangerouslySetInnerHTML'));
  const nextPage = read('deploy/nextjs-blueprint/app/page.tsx');
  const nextSlug = read('deploy/nextjs-blueprint/app/business/[slug]/page.tsx');
  assert.ok(nextPage.includes('application/ld+json'));
  assert.ok(!nextPage.includes('dangerouslySetInnerHTML'));
  assert.ok(nextSlug.includes('LocalBusiness'));
  assert.ok(!nextSlug.includes('dangerouslySetInnerHTML'));
  assert.ok(read('deploy/nextjs-blueprint/app/layout.tsx').includes('robots:'));

  // 6) Permanent SEO rule strengthened across RULES.md, AGENTS.md, and .antigravity/skills/seo/SKILL.md
  assert.ok(read('.antigravity/RULES.md').includes('رعایت دائمی بهترین ساختار سئو در متن، دکمه، تصویر و کد'));
  assert.ok(read('AGENTS.md').includes('robots.txt'));
  assert.ok(read('.antigravity/skills/seo/SKILL.md').includes('robots.txt'));
});

test('Terminology, Articles archive/detail, Jalali calendar, dateOverrides, Cafe floor plan & WP parity hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const { getCategoryTerms, isCafeCategory } = await import('../src/lib/terminology');
  const {
    estimateReadMinutes,
    formatReadTime,
    getAllArticleCategories,
    getRelatedArticles,
    resolveArticleSlug,
  } = await import('../src/lib/articles');
  const { buildJalaliMonthGrid } = await import('../src/lib/jalaliCalendar');
  const { generateAvailableSlots } = await import('../src/lib/booking');
  const { buildPermalinkPath, parsePathnameToRoute } = await import('../src/lib/routing');
  const { createSeedDatabase } = await import('../src/data/seed');

  const db = createSeedDatabase();

  // 1) Category-aware terminology
  const cafeCat = db.categories.find((c) => c.slug === 'cafe');
  const barberCat = db.categories.find((c) => c.slug === 'barber');
  assert.ok(isCafeCategory(cafeCat));
  assert.equal(getCategoryTerms(cafeCat).noun, 'رزرو');
  assert.equal(getCategoryTerms(cafeCat).isCafeOrRestaurant, true);
  assert.equal(getCategoryTerms(barberCat).noun, 'نوبت');

  // 2) Articles helpers & routing
  const articles = db.siteConfig?.articles ?? [];
  assert.ok(articles.length >= 2);
  const firstSlug = resolveArticleSlug(articles[0]);
  assert.ok(firstSlug.length > 0);
  assert.ok(estimateReadMinutes(articles[0]) >= 1);
  assert.ok(formatReadTime(articles[0]).includes('دقیقه'));
  assert.ok(getAllArticleCategories(articles).length >= 1);
  assert.ok(Array.isArray(getRelatedArticles(articles, articles[0])));
  assert.equal(parsePathnameToRoute('/articles').view, 'articles');
  assert.equal(parsePathnameToRoute('/article/test-slug').view, 'article');
  assert.equal(parsePathnameToRoute('/article/test-slug').articleSlug, 'test-slug');
  assert.equal(buildPermalinkPath({ view: 'articles' }), '/articles');
  assert.equal(buildPermalinkPath({ view: 'article', articleSlug: 'test-slug' }), '/article/test-slug');

  // 3) Jalali calendar month grid
  const grid = buildJalaliMonthGrid(new Date('2026-03-25T12:00:00Z'), 0);
  assert.ok(grid.cells.length >= 28 && grid.cells.length <= 42);
  assert.equal(grid.cells.length % 7, 0);
  assert.ok(grid.monthLabel.length > 2);

  // 4) Flexible dateOverrides in booking engine
  const cafeTenant = db.tenants.find((t) => t.id === 't-cafe');
  assert.ok(cafeTenant);
  const closedDaySlots = generateAvailableSlots({
    tenant: {
      ...cafeTenant,
      dateOverrides: { '2099-05-01': { isOpen: false, note: 'تعطیل خاص' } },
    },
    date: '2099-05-01',
    durationMinutes: 60,
    appointments: [],
  });
  assert.equal(closedDaySlots.length, 0);

  const customHourSlots = generateAvailableSlots({
    tenant: {
      ...cafeTenant,
      slotIntervalMinutes: 60,
      dateOverrides: { '2099-05-02': { isOpen: true, startTime: '14:00', endTime: '16:00' } },
    },
    date: '2099-05-02',
    durationMinutes: 60,
    appointments: [],
  });
  assert.equal(customHourSlots.length, 2);
  assert.equal(customHourSlots[0].startTime, '14:00');

  // 5) Cafe indoor/outdoor seeded tables
  const cafeTables = (db.resources ?? []).filter((r) => r.tenantId === 't-cafe');
  assert.ok(cafeTables.some((r) => r.zone === 'indoor'));
  assert.ok(cafeTables.some((r) => r.zone === 'outdoor'));

  // 6) UI & WordPress parity assertions
  const profileSrc = read('src/pages/TenantProfileView.tsx') + '\n' + read('src/components/tenant/TenantReviewsSection.tsx');
  assert.ok(profileSrc.includes('<div className="sm:hidden">'));
  assert.ok(profileSrc.includes('compactLabelText="اپ"'));
  assert.ok(profileSrc.includes('CafeFloorPlanPicker'));
  assert.ok(profileSrc.includes('PersianCalendarPicker'));
  assert.ok(profileSrc.includes('handleDirectReviewSubmit'));

  const pwaSrc = read('src/components/layout/PWAInstallButton.tsx');
  assert.ok(pwaSrc.includes('compactLabelText'));

  const managerSrc = read('src/pages/ManagerPanelView.tsx');
  assert.ok(managerSrc.includes('Time24Select'));
  assert.ok(!managerSrc.includes('type="time"'));
  assert.ok(managerSrc.includes('onReplaceZoneTables'));
  assert.ok(managerSrc.includes('SpaceAndStationManager'));
  assert.ok(read('src/components/manager/SpaceAndStationManager.tsx').includes('اعمال چیدمان این فضا'));

  const floorSrc = read('src/components/booking/CafeFloorPlanPicker.tsx');
  assert.ok(floorSrc.includes('floor-zone-${zone}'));
  assert.ok(floorSrc.includes('distributeChairs'));
  assert.ok(floorSrc.includes('فضای بسته (سالن داخلی)'));
  assert.ok(floorSrc.includes('فضای باز (تراس / حیاط)'));

  const wpSyncPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
  assert.ok(wpSyncPhp.includes('OPT_ARTICLE_COMMENTS'));
  assert.ok(wpSyncPhp.includes('_kk_duration_note'));
  assert.ok(wpSyncPhp.includes("'bookingNoun'"));
  assert.ok(wpSyncPhp.includes('kk_resource_seating_meta'));

  const wpRestPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  assert.ok(wpRestPhp.includes('/article-comments'));
  assert.ok(wpRestPhp.includes('_kk_date_overrides'));
  assert.ok(wpRestPhp.includes('_kk_seating_config'));
  assert.ok(wpRestPhp.includes('kk_resource_seating_meta'));
});

test('Phase 4: mobile horizontal articles, global search popup, grouped manager tabs, cafe & gamenet pricing planners', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const readFileSyncOnly = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);
  const { computeResourcePricing, isGameNetCategory } = await import('../src/lib/terminology');

  // 1) computeResourcePricing calculates per_table and per_person totals with discounts accurately
  const perPerson = computeResourcePricing({
    price: 100000,
    pricingBasis: 'per_person',
    discountPercent: 10,
    seats: 4,
  });
  assert.equal(perPerson.discountedUnitPrice, 90000);
  assert.equal(perPerson.baseTotal, 400000);
  assert.equal(perPerson.finalTotal, 360000);
  assert.equal(perPerson.hasDiscount, true);

  const perTable = computeResourcePricing({
    price: 350000,
    pricingBasis: 'per_table',
    discountPercent: 0,
    seats: 6,
  });
  assert.equal(perTable.finalTotal, 350000);
  assert.equal(perTable.hasDiscount, false);

  // 2) isGameNetCategory detects gamenet categories
  assert.equal(isGameNetCategory({ themePreset: 'gamenet', slug: 'arena', name: 'گیم سنتر' }), true);
  assert.equal(isGameNetCategory({ themePreset: 'cafe', slug: 'cafe', name: 'کافه' }), false);

  // 3) Seed database includes cafe_seating_planner & gamenet_station_planner feature flags
  const db = createSeedDatabase();
  assert.ok(db.featureCatalog.some((f) => f.key === 'cafe_seating_planner'));
  assert.ok(db.featureCatalog.some((f) => f.key === 'gamenet_station_planner'));

  // 4) Articles mobile horizontal layout
  const articlesSrc = read('src/pages/ArticlesView.tsx');
  assert.ok(articlesSrc.includes('flex-row'));

  // 5) GlobalSearchModal wired in Navbar, MobileBottomTabBar, and App.tsx
  assert.ok(read('src/components/layout/GlobalSearchModal.tsx').includes('onSelectTenant'));
  assert.ok(read('src/components/layout/Navbar.tsx').includes('onOpenSearch'));
  assert.ok(read('src/components/layout/MobileBottomTabBar.tsx').includes('onOpenSearch'));
  assert.ok(read('src/App.tsx').includes('GlobalSearchModal'));
  assert.ok(read('src/data/landingContent.ts').includes("actionType: 'search'"));

  // 6) ManagerPanelView grouped tabs + SpaceAndStationManager + Cafe/GameNet profile views
  const managerSrc = read('src/pages/ManagerPanelView.tsx');
  assert.ok(managerSrc.includes('عملیات روزانه'));
  assert.ok(managerSrc.includes('چیدمان و خدمات'));
  assert.ok(managerSrc.includes("activeTab === 'spaces'"));
  assert.ok(managerSrc.includes('mergedSpacesAndServices'));

  const profileSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(profileSrc.includes('showCafeZones'));
  assert.ok(profileSrc.includes('showGameNetStations'));
  assert.ok(profileSrc.includes('انتخاب فضا و میز'));
  assert.ok(profileSrc.includes('showGameNetStations'));
  const wizardSrc = readFileSyncOnly('src/components/booking/TenantBookingWizardSection.tsx');
  const floorPickerIdx = wizardSrc.indexOf('<CafeFloorPlanPicker');
  const bookingAsideIdx = wizardSrc.indexOf('id="kk-booking-panel"');
  assert.ok(floorPickerIdx > 0 && bookingAsideIdx > 0 && floorPickerIdx < bookingAsideIdx);
});

test('Stage 1: percentage deposit, free cancellation window, no-show penalty & status wiring', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const {
    computeDepositBreakdown,
    evaluateCancellationPolicy,
    formatPolicyShortSummary,
    normalizeFreeCancelHours,
    normalizePolicyPercent,
  } = await import('../src/lib/bookingPolicy');
  const { getAppointmentStatusMeta } = await import('../src/lib/statusLabels');

  // 1) Normalizers clamp out-of-range inputs safely
  assert.equal(normalizePolicyPercent(-10), 0);
  assert.equal(normalizePolicyPercent(135), 100);
  assert.equal(normalizePolicyPercent(29.6), 30);
  assert.equal(normalizeFreeCancelHours(-5), 0);
  assert.equal(normalizeFreeCancelHours(250), 168);

  // 2) Deposit breakdown handles 0%, 30%, 100%, and zero price
  const noDep = computeDepositBreakdown(500000, 0);
  assert.equal(noDep.hasDeposit, false);
  assert.equal(noDep.depositAmount, 0);
  assert.equal(noDep.remainingAmount, 500000);

  const partial = computeDepositBreakdown(680000, 30);
  assert.equal(partial.hasDeposit, true);
  assert.equal(partial.isFullPrepayment, false);
  assert.equal(partial.depositAmount, 204000);
  assert.equal(partial.remainingAmount, 476000);

  const full = computeDepositBreakdown(400000, 100);
  assert.equal(full.hasDeposit, true);
  assert.equal(full.isFullPrepayment, true);
  assert.equal(full.depositAmount, 400000);
  assert.equal(full.remainingAmount, 0);

  const zeroPrice = computeDepositBreakdown(0, 50);
  assert.equal(zeroPrice.hasDeposit, false);
  assert.equal(zeroPrice.depositAmount, 0);

  // 3) Cancellation policy evaluation (free window vs late cancel penalty & refund)
  const freeEval = evaluateCancellationPolicy({
    date: '2026-12-25',
    startTime: '18:00',
    freeCancelHours: 12,
    noShowPenaltyPercent: 50,
    paidAmount: 200000,
    price: 600000,
    now: new Date(2026, 11, 24, 18, 0, 0),
  });
  assert.equal(freeEval.canCancelFree, true);
  assert.equal(freeEval.isLateCancel, false);
  assert.equal(freeEval.penaltyAmount, 0);
  assert.equal(freeEval.refundAmount, 200000);

  const lateEval = evaluateCancellationPolicy({
    date: '2026-12-25',
    startTime: '18:00',
    freeCancelHours: 12,
    noShowPenaltyPercent: 50,
    paidAmount: 200000,
    price: 600000,
    now: new Date(2026, 11, 25, 14, 0, 0),
  });
  assert.equal(lateEval.canCancelFree, false);
  assert.equal(lateEval.isLateCancel, true);
  assert.equal(lateEval.penaltyAmount, 100000);
  assert.equal(lateEval.refundAmount, 100000);

  // 4) Policy summary text & no_show status label
  assert.equal(formatPolicyShortSummary({}), null);
  const summary = formatPolicyShortSummary({
    depositPercent: 30,
    freeCancelHours: 12,
    noShowPenaltyPercent: 50,
  });
  assert.ok(summary && summary.includes('بیعانه') && summary.includes('لغو رایگان') && summary.includes('عدم حضور'));
  assert.ok(formatPolicyShortSummary({ depositPercent: 100 })?.includes('پیش‌پرداخت کامل'));

  const noShowMeta = getAppointmentStatusMeta('no_show');
  assert.ok(noShowMeta.label.includes('عدم حضور'));

  // 5) Seed data includes sample Stage 1 policy fields
  const db = createSeedDatabase();
  assert.ok(db.resources?.some((r) => r.id === 'res-c-4' && r.depositPercent === 30));
  assert.ok(db.services.some((s) => s.id === 's-be-2' && s.depositPercent === 30));

  // 6) UI & WordPress sync wiring assertions
  assert.ok(read('src/components/manager/SpaceAndStationManager.tsx').includes('depositPercent'));
  const managerSrc =
    read('src/pages/ManagerPanelView.tsx') +
    '\n' +
    read('src/components/manager/ManagerServicesTab.tsx') +
    '\n' +
    read('src/components/manager/ManagerApptDetailModal.tsx');
  assert.ok(managerSrc.includes('renderServicePolicyFields'));
  assert.ok(managerSrc.includes("value: 'no_show'"));
  const profileSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(profileSrc.includes('computeDepositBreakdown'));
  assert.ok(profileSrc.includes('پرداخت بیعانه'));
  assert.ok(read('src/pages/CustomerPanelView.tsx').includes('evaluateCancellationPolicy'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php').includes('_kk_deposit_percent'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php').includes('_kk_no_show_penalty_percent'));
});

test('Stage 2: specialized resource/space configuration for non-cafe/gamenet verticals, service linking & WP serviceIds sync', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const { detectResourceVertical, getVerticalResourceConfig, getCategoryTerms } = await import('../src/lib/terminology');

  // 1) Vertical detection covers all 7 verticals in Persian and English
  assert.equal(detectResourceVertical({ slug: 'cafe', name: 'کافه و رستوران', themePreset: 'cafe' }), 'cafe');
  assert.equal(detectResourceVertical({ slug: 'gamenet', name: 'گیم‌نت', themePreset: 'gamenet' }), 'gamenet');
  assert.equal(detectResourceVertical({ slug: 'barber', name: 'آرایشگاه مردانه', themePreset: 'barber' }), 'barber_beauty');
  assert.equal(detectResourceVertical({ slug: 'beauty-salon', name: 'سالن زیبایی', themePreset: 'beauty' }), 'barber_beauty');
  assert.equal(detectResourceVertical({ slug: 'mechanic', name: 'مکانیکی و تعمیرگاه', themePreset: 'mechanic' }), 'mechanic');
  assert.equal(detectResourceVertical({ slug: 'dental-clinic', name: 'کلینیک دندانپزشکی', themePreset: 'neutral' }), 'clinic');
  assert.equal(detectResourceVertical({ slug: 'coworking', name: 'فضای کار اشتراکی', themePreset: 'neutral' }), 'sports_coworking');
  assert.equal(detectResourceVertical({ slug: 'padel-club', name: 'باشگاه پدل', themePreset: 'neutral' }), 'sports_coworking');
  assert.equal(detectResourceVertical({ slug: 'other', name: 'سایر کسب‌وکارها', themePreset: 'neutral' }), 'general');

  // 2) getCategoryTerms exposes matching vertical & tailored configs include Persian labels, presets & amenities
  const barberTerms = getCategoryTerms({
    slug: 'barber',
    name: 'آرایشگاه مردانه',
    themePreset: 'barber',
    serviceLabel: 'خدمات',
    bookingVerb: 'رزرو نوبت',
  });
  assert.equal(barberTerms.vertical, 'barber_beauty');
  for (const v of ['barber_beauty', 'mechanic', 'clinic', 'sports_coworking', 'general'] as const) {
    const cfg = getVerticalResourceConfig(v);
    assert.ok(cfg.tabLabel.length > 0);
    assert.ok(cfg.kindOptions.length >= 1);
    assert.ok(cfg.amenityPresets.length >= 3);
    if (v !== 'general') {
      assert.ok(cfg.quickPresets.length >= 1);
    }
  }
  assert.equal(getVerticalResourceConfig('sports_coworking').supportsDedicatedPricing, true);

  // 3) Seed barber, beauty, and mechanic resources carry specialty, tableCode, serviceIds & amenities
  const db = createSeedDatabase();
  for (const id of ['res-b-1', 'res-b-2', 'res-be-1', 'res-be-2', 'res-m-1', 'res-m-2']) {
    const res = db.resources?.find((r) => r.id === id);
    assert.ok(res, `Missing seeded resource ${id}`);
    assert.ok(res!.specialty && res!.specialty.length > 0, `Missing specialty on ${id}`);
    assert.ok(res!.tableCode && res!.tableCode.length > 0, `Missing tableCode on ${id}`);
    assert.ok(Array.isArray(res!.serviceIds) && res!.serviceIds.length > 0, `Missing serviceIds on ${id}`);
    assert.ok(Array.isArray(res!.amenities) && res!.amenities.length > 0, `Missing amenities on ${id}`);
  }

  // 4) UI & WordPress REST/Sync wiring for vertical config & serviceIds
  const mgrSpaceSrc = read('src/components/manager/SpaceAndStationManager.tsx');
  assert.ok(mgrSpaceSrc.includes('getVerticalResourceConfig'));
  assert.ok(mgrSpaceSrc.includes('serviceIds'));
  assert.ok(mgrSpaceSrc.includes('specialty'));
  assert.ok(read('src/pages/ManagerPanelView.tsx').includes('services={tenantServices}'));
  const profileSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(profileSrc.includes('serviceFilteredResources'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php').includes("'serviceIds'"));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php').includes("'serviceIds'"));
});

test('Stage 3: Manager CRM profiles, customer segmentation, private notes/tags, CSV formula safety & protected WP endpoints', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const {
    normalizeCustomerPhone,
    buildCustomerSummaries,
    filterAndSortCustomers,
    sanitizeCrmRecord,
    buildCrmCsv,
    getCrmNotePlaceholder,
  } = await import('../src/lib/customerCrm');

  // 1) Phone normalization handles Persian digits, +98 and 0098 prefixes
  assert.equal(normalizeCustomerPhone('۰۹۱۲-۳۴۵-۶۷۸۹'), '09123456789');
  assert.equal(normalizeCustomerPhone('+98 912 345 6789'), '09123456789');
  assert.equal(normalizeCustomerPhone('00989123456789'), '09123456789');

  // 2) Sanitization strips invalid tags and control characters, clamps notes
  const clean = sanitizeCrmRecord({
    tenantId: 't-barber',
    phone: '۰۹۱۲۳۴۵۶۷۸۹',
    name: '  سارا  \u0007',
    tags: ['vip', 'invalid_tag' as unknown as 'vip', 'vip'],
    notes: 'x'.repeat(1200),
    birthDate: '۱۳۷۵/۰۴/۱۸',
    updatedAt: '2026-12-24T00:00:00.000Z',
  });
  assert.equal(clean.phone, '09123456789');
  assert.equal(clean.name, 'سارا');
  assert.deepEqual(clean.tags, ['vip']);
  assert.equal(clean.notes?.length, 800);

  // 3) Customer aggregation computes VIP, risk, totalSpent, noShowVisits, reviews & CRM overrides
  const db = createSeedDatabase();
  const summaries = buildCustomerSummaries({
    tenantId: 't-barber',
    appointments: db.appointments,
    reviews: db.reviews,
    crmRecords: db.customerCrm,
    todayIso: '2026-12-24',
  });
  const sara = summaries.find((c) => c.phone === '09123456789');
  const milad = summaries.find((c) => c.phone === '09129991122');
  assert.ok(sara, 'Missing aggregated customer Sara in t-barber');
  assert.equal(sara!.totalVisits >= 3, true);
  assert.equal(sara!.completedVisits >= 2, true);
  assert.equal(sara!.autoSegment, 'vip');
  assert.ok(sara!.tags.includes('vip') && sara!.tags.includes('sensitive'));
  assert.ok(sara!.notes.length > 0);
  assert.ok(milad, 'Missing aggregated no-show customer Milad in t-barber');
  assert.equal(milad!.noShowVisits, 1);
  assert.equal(milad!.autoSegment, 'risk');

  // 4) Filtering, sorting & vertical note helper
  const riskOnly = filterAndSortCustomers(summaries, { filter: 'risk' });
  assert.ok(riskOnly.some((c) => c.phone === '09129991122'));
  const bySearch = filterAndSortCustomers(summaries, { query: 'امیر' });
  assert.ok(bySearch.some((c) => c.phone === '09123456789'));
  assert.ok(getCrmNotePlaceholder('mechanic').placeholder.includes('دنا'));

  // 5) CSV export includes BOM and neutralizes formula injection
  const csv = buildCrmCsv([
    {
      ...sara!,
      notes: '=SUM(A1:A2)',
    },
  ]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"\'=SUM(A1:A2)"'));

  // 6) Security parity: CRM is NEVER returned inside public serialize_tenant(), only behind RBAC routes
  const restPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  assert.ok(restPhp.includes("/crm"));
  assert.ok(restPhp.includes('handle_get_tenant_crm'));
  assert.ok(restPhp.includes('handle_save_tenant_crm'));
  assert.ok(restPhp.includes('_kk_customer_crm'));
  assert.ok(!read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php').includes('_kk_customer_crm'));

  // 7) UI wiring across ManagerPanelView, CustomerCrmTab, apiClient & App
  assert.ok(read('src/components/manager/CustomerCrmTab.tsx').includes('role="dialog"'));
  assert.ok(read('src/pages/ManagerPanelView.tsx').includes('<CustomerCrmTab'));
  assert.ok(read('src/pages/ManagerPanelView.tsx').includes('پرونده مشتری'));
  assert.ok(read('src/lib/apiClient.ts').includes('saveTenantCustomerCrm'));
  assert.ok(read('src/App.tsx').includes('handleSaveCustomerCrm'));
});

test('Stages 4-7: Revenue analytics, SMS/loyalty automation, discount/packages/gift cards, NFC stand & protected WP growth suite', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const { computeTenantAnalytics, buildAnalyticsCsv } = await import('../src/lib/analyticsEngine');
  const {
    createDefaultSmsRules,
    renderSmsTemplate,
    estimateSmsSegments,
    computeLoyaltyPoints,
    validateDiscountCode,
    validateGiftCard,
    computePackageSavings,
    generateGiftCardCode,
  } = await import('../src/lib/marketingAndOffers');
  const { buildNfcTargetUrl, buildNfcStandSvgMarkup, DEFAULT_NFC_STAND_CONFIG } = await import('../src/lib/nfcStand');

  const db = createSeedDatabase();
  const barber = db.tenants.find((t) => t.id === 't-barber')!;

  // Stage 4: Revenue & profit analytics + CSV formula neutralization
  const analytics = computeTenantAnalytics({
    tenantId: 't-barber',
    appointments: db.appointments,
    resources: db.resources,
    finance: { fixedMonthlyCost: 500000, variableCostPercent: 10, staffCommissionPercent: 20 },
    range: 'all',
    todayIso: '2026-12-24',
  });
  assert.ok(analytics.grossRevenue > 0);
  assert.equal(analytics.noShowBookings, 1);
  assert.ok(analytics.lostNoShowRevenue > 0);
  assert.ok(analytics.byService.length > 0);
  assert.equal(analytics.hourlyLoad.length, 14);
  const csv = buildAnalyticsCsv(analytics, '=BAD');
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"\'=BAD"'));

  // Stage 5: SMS templates, UCS-2 segment estimator & loyalty points
  const rules = createDefaultSmsRules();
  assert.equal(rules.length, 5);
  const rendered = renderSmsTemplate('{name} در {business}', { name: 'سارا', business: 'رادین' });
  assert.equal(rendered, 'سارا در رادین');
  assert.equal(estimateSmsSegments('سلام').isUnicode, true);
  assert.equal(estimateSmsSegments('سلام').segments, 1);
  assert.equal(estimateSmsSegments('ا'.repeat(140)).segments, 3);
  const lp = computeLoyaltyPoints(1_200_000, {
    enabled: true,
    pointsPer10kToman: 1,
    rewardThresholdPoints: 100,
    rewardDiscountPercent: 20,
    rewardTitle: 'جایزه',
  });
  assert.equal(lp.points, 120);
  assert.equal(lp.isRewardUnlocked, true);

  // Stage 6: Discount codes, gift cards & package savings
  const dcOk = validateDiscountCode({
    rawCode: 'keykhalie15',
    orderAmount: 500000,
    tenantId: 't-barber',
    codes: db.discountCodes ?? [],
    todayIso: '2026-12-24',
  });
  assert.equal(dcOk.ok, true);
  assert.equal(dcOk.discountAmount, 75000);
  assert.equal(dcOk.finalPrice, 425000);

  const dcBad = validateDiscountCode({
    rawCode: 'KEYKHALIE15',
    orderAmount: 100000,
    tenantId: 't-barber',
    codes: db.discountCodes ?? [],
    todayIso: '2026-12-24',
  });
  assert.equal(dcBad.ok, false);

  const gfOk = validateGiftCard({
    rawCode: 'GFT-RADIN1',
    orderAmount: 350000,
    tenantId: 't-barber',
    giftCards: db.giftCards ?? [],
    todayIso: '2026-12-24',
  });
  assert.equal(gfOk.ok, true);
  assert.equal(gfOk.discountAmount, 350000);
  assert.equal(gfOk.finalPrice, 0);
  assert.match(generateGiftCardCode('VIP'), /^VIP-[A-Z0-9]{6}$/);
  assert.equal(computePackageSavings(1800000, 1500000).savingsPercent, 17);

  // Stage 7: NFC stand URL sanitization & printable SVG generator
  assert.equal(buildNfcTargetUrl(barber, 'book<script>'), `https://${barber.slug}.keykhalie.ir/bookscript`);
  const svg = buildNfcStandSvgMarkup({ tenant: barber, config: DEFAULT_NFC_STAND_CONFIG });
  assert.ok(svg.includes('<svg') && svg.includes(barber.name) && svg.includes(`${barber.slug}.keykhalie.ir`));

  // Wiring & WordPress private growth endpoint parity (never leaked publicly)
  const mgrSrc = read('src/pages/ManagerPanelView.tsx');
  assert.ok(mgrSrc.includes('<AnalyticsReportTab'));
  assert.ok(mgrSrc.includes('<SmsMarketingTab'));
  assert.ok(mgrSrc.includes('<OffersAndGiftCardsTab'));
  assert.ok(mgrSrc.includes('<BranchesAndNfcTab'));
  assert.ok(read('src/pages/TenantProfileView.tsx').includes('handleApplyPromo'));
  const restPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  assert.ok(restPhp.includes('/growth'));
  assert.ok(restPhp.includes('handle_get_tenant_growth'));
  assert.ok(restPhp.includes('handle_save_tenant_growth'));
  assert.ok(!read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php').includes('_kk_tenant_growth'));
});

test('Clinic and Sports categories, test profiles, street showcase blueprints, lightweight WebPs & WP parity', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);
  const { detectResourceVertical, getCategoryTerms } = await import('../src/lib/terminology');
  const { CATEGORY_THEMES } = await import('../src/lib/themes');
  const { CATEGORY_DECOR_MAP } = await import('../src/lib/categoryDecor');

  const db = createSeedDatabase();
  const catClinic = db.categories.find((c) => c.id === 'cat-clinic');
  const catSports = db.categories.find((c) => c.id === 'cat-sports');
  assert.ok(catClinic && catSports, 'Both cat-clinic and cat-sports must exist');
  assert.equal(catClinic!.themePreset, 'clinic');
  assert.equal(catSports!.themePreset, 'sports');
  assert.ok(CATEGORY_THEMES.clinic && CATEGORY_THEMES.sports);
  assert.ok(CATEGORY_DECOR_MAP.clinic && CATEGORY_DECOR_MAP.sports);

  // Vertical detection & terminology
  assert.equal(detectResourceVertical(catClinic), 'clinic');
  assert.equal(detectResourceVertical(catSports), 'sports_coworking');
  assert.ok(getCategoryTerms(catClinic).resourcePickerLabel.includes('پزشک'));
  assert.ok(getCategoryTerms(catSports).resourcePickerLabel.includes('زمین'));

  // Test profiles wired end-to-end
  const tClinic = db.tenants.find((t) => t.id === 't-clinic');
  const tSports = db.tenants.find((t) => t.id === 't-sports');
  assert.ok(tClinic && tSports, 'Demo profiles t-clinic and t-sports must exist');
  assert.ok(db.users.some((u) => u.id === 'u-mgr-clinic' && u.tenantId === 't-clinic'));
  assert.ok(db.users.some((u) => u.id === 'u-mgr-sports' && u.tenantId === 't-sports'));
  assert.ok((db.memberships ?? []).some((m) => m.tenantId === 't-clinic'));
  assert.ok((db.memberships ?? []).some((m) => m.tenantId === 't-sports'));
  assert.ok(db.services.filter((s) => s.tenantId === 't-clinic').length >= 3);
  assert.ok(db.services.filter((s) => s.tenantId === 't-sports').length >= 3);
  assert.ok((db.resources ?? []).filter((r) => r.tenantId === 't-clinic').length >= 3);
  assert.ok((db.resources ?? []).filter((r) => r.tenantId === 't-sports').length >= 3);
  assert.ok(db.gallery.some((g) => g.tenantId === 't-clinic'));
  assert.ok(db.gallery.some((g) => g.tenantId === 't-sports'));
  assert.ok(db.appointments.some((a) => a.tenantId === 't-clinic'));
  assert.ok(db.appointments.some((a) => a.tenantId === 't-sports'));
  assert.ok((db.reviews ?? []).some((r) => r.tenantId === 't-clinic'));
  assert.ok((db.reviews ?? []).some((r) => r.tenantId === 't-sports'));

  // Street showcase & lightweight WebP assets (<120KB each)
  const streetSrc = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(streetSrc.includes('STREET_ELEVATION_IMAGES.clinic'));
  assert.ok(streetSrc.includes('STREET_ELEVATION_IMAGES.sports'));
  for (const file of [
    'public/images/biz-clinic.webp',
    'public/images/biz-sports.webp',
    'public/images/street-clinic.webp',
    'public/images/street-sports.webp',
    'public/images/street-elev-clinic.webp',
    'public/images/street-elev-sports.webp',
  ]) {
    const stat = fs.statSync(path.resolve(process.cwd(), file));
    assert.ok(stat.size > 0 && stat.size < 120 * 1024, `${file} must be non-empty and <120KB`);
  }

  // WP sync & additive repository migration
  const wpSync = read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
  assert.ok(wpSync.includes('cat-clinic') && wpSync.includes('cat-sports'));
  const repoSrc = read('src/lib/repository.ts');
  assert.ok(repoSrc.includes("seedAppt.tenantId === 't-clinic'"));
});

test('Phase 5: visual overhaul, separated portfolio/gallery, extended profiles, role-adaptive mobile bar, manual manager booking & admin plan CRUD', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const profileSrc =
    read('src/pages/TenantProfileView.tsx') +
    '\n' +
    read('src/components/tenant/TenantPortfolioGallerySection.tsx');
  assert.ok(!profileSrc.includes('نمایش میزها به صورت:'));
  assert.ok(profileSrc.includes('نمونه‌کارهای تخصصی'));
  assert.ok(profileSrc.includes('گالری فضای مجموعه'));
  assert.ok(profileSrc.includes('onToggleFavoriteTenant'));
  assert.ok(profileSrc.includes('kk-ribbon-sheen'));
  assert.ok(profileSrc.includes('rounded-full'));

  const customerSrc =
    read('src/pages/CustomerPanelView.tsx') +
    '\n' +
    read('src/components/customer/CustomerProfileTab.tsx') +
    '\n' +
    read('src/components/customer/CustomerFavoritesTab.tsx');
  assert.ok(customerSrc.includes('کسب‌وکارهای سریع و محبوب من'));
  assert.ok(customerSrc.includes('onToggleFavoriteTenant'));
  assert.ok(customerSrc.includes('avatarImage'));
  assert.ok(customerSrc.includes('birthDate'));

  const managerSrc =
    read('src/pages/ManagerPanelView.tsx') +
    '\n' +
    read('src/components/manager/ManagerAccountTab.tsx') +
    '\n' +
    read('src/components/manager/ManagerGalleryTab.tsx');
  assert.ok(managerSrc.includes('مدیریت سریع امروز'));
  assert.ok(managerSrc.includes('onCreateManualAppointment'));
  assert.ok(managerSrc.includes('manualBookingOpen'));
  assert.ok(managerSrc.includes('پروفایل شخصی مدیر مجموعه'));
  assert.ok(managerSrc.includes("galType === 'portfolio'"));
  assert.ok(managerSrc.includes('inline-block whitespace-nowrap'));

  const mobileBarSrc = read('src/components/layout/MobileBottomTabBar.tsx');
  assert.ok(mobileBarSrc.includes('currentUser?.role'));
  assert.ok(mobileBarSrc.includes('برنامه امروز'));
  assert.ok(mobileBarSrc.includes('نوبت‌های من'));

  const adminSrc = read('src/pages/AdminPanelView.tsx') + '\n' + read('src/components/admin/AdminCmsTab.tsx');
  assert.ok(adminSrc.includes('onCreatePlan'));
  assert.ok(adminSrc.includes('onDeletePlan'));
  assert.ok(adminSrc.includes('+ افزودن پلن جدید'));
  assert.ok(adminSrc.includes('customHighlightBullets'));
  assert.ok(adminSrc.includes('brandTagline'));
  assert.ok(adminSrc.includes('panelCtaLabel'));

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('handleToggleFavoriteTenant'));
  assert.ok(appSrc.includes('handleUpdateUserProfile'));
  assert.ok(appSrc.includes('handleCreatePlan'));
  assert.ok(appSrc.includes('handleDeletePlan'));
});

test('Phase 6: cache backfill migration, slim plans matrix, circular avatars, mobile tenant bar & NFC stand pattern/PNG export', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const db = createSeedDatabase();
  assert.ok(db.users.every((u) => Boolean(u.avatarImage)));
  assert.ok((db.reviews ?? []).filter((r) => r.tenantId === 't-beauty').length >= 4);
  assert.ok((db.reviews ?? []).filter((r) => r.tenantId === 't-cafe').length >= 4);

  const repoSrc = read('src/lib/repository.ts');
  assert.ok(repoSrc.includes('needsAvatar'));
  assert.ok(repoSrc.includes('customHighlightBullets'));

  const plansSrc = read('src/pages/PlansView.tsx');
  assert.ok(plansSrc.includes('expandedFeatureKey'));

  const searchSrc = read('src/components/layout/GlobalSearchModal.tsx');
  assert.ok(searchSrc.includes('w-14 h-14 rounded-full'));

  const liveSceneSrc = read('src/components/home/LiveBookingScene.tsx');
  assert.ok(liveSceneSrc.includes('w-11 h-11 rounded-full'));

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('<MobileBottomTabBar'));

  const nfcTabSrc = read('src/components/manager/NfcStandDesignerCard.tsx');
  assert.ok(nfcTabSrc.includes('nfc-cta'));
  assert.ok(nfcTabSrc.includes('patternStyle'));
  assert.ok(nfcTabSrc.includes('downloadNfcStandPng'));

  const { buildNfcStandSvgMarkup, DEFAULT_NFC_STAND_CONFIG } = await import('../src/lib/nfcStand');
  const cafe = db.tenants.find((t) => t.id === 't-cafe')!;
  const svgDots = buildNfcStandSvgMarkup({
    tenant: cafe,
    config: { ...DEFAULT_NFC_STAND_CONFIG, patternStyle: 'dots' },
  });
  assert.ok(svgDots.includes('kk-nfc-pat'));
});

test('Phase 7: MobilePanelNav, editable header CTA targets, admin user editor, compact booking panel, mobile plans switcher & 2D vertical schematics', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const adminSrc =
    read('src/pages/AdminPanelView.tsx') +
    '\n' +
    read('src/components/admin/AdminCmsTab.tsx') +
    '\n' +
    read('src/components/admin/AdminUsersTab.tsx');
  assert.ok(adminSrc.includes('MobilePanelNav'));
  assert.ok(adminSrc.includes('primaryCtaAction'));
  assert.ok(adminSrc.includes('primaryCtaTarget'));
  assert.ok(adminSrc.includes('secondaryCtaAction'));
  assert.ok(adminSrc.includes('secondaryCtaTarget'));
  assert.ok(adminSrc.includes('onAdminUpdateUser'));
  assert.ok(adminSrc.includes('ویرایش کامل حساب کاربر'));

  const navbarSrc = read('src/components/layout/Navbar.tsx');
  assert.ok(navbarSrc.includes('runHeaderCta'));

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('handleAdminUpdateUser'));

  const authSrc = read('src/components/auth/AuthModal.tsx');
  assert.ok(authSrc.includes('candidate.isDisabled'));

  const profileSrc =
    read('src/pages/TenantProfileView.tsx') +
    '\n' +
    read('src/components/booking/TenantBookingSidebarPanel.tsx');
  assert.ok(profileSrc.includes('kk-scrollbar-none'));
  assert.ok(profileSrc.includes('promoExpanded'));

  const plansSrc = read('src/pages/PlansView.tsx');
  assert.ok(plansSrc.includes('mobileCompareMode'));

  const vertical2dSrc = read('src/components/booking/Vertical2DSelector.tsx');
  assert.ok(vertical2dSrc.includes('barber_beauty'));
  assert.ok(vertical2dSrc.includes('clinic'));
});

test('Phase 8: always-visible mobile bottom bar, mobile header overflow fix, back button rule, Bottom Sheet panel nav, integrated 2D services, special-offer plan & About trust/awards', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('overflow-x-clip'));
  assert.ok(appSrc.includes("canGoBack={activeView !== 'home'}"));
  assert.ok(appSrc.includes('<MobileBottomTabBar'));

  const floatSrc = read('src/components/layout/FloatingQuickAction.tsx');
  assert.ok(
    floatSrc.includes('bottom-[calc(8.45rem+env(safe-area-inset-bottom))]') ||
      floatSrc.includes('bottom-[calc(10.1rem+env(safe-area-inset-bottom))]'),
  );

  const navSrc = read('src/components/layout/Navbar.tsx');
  assert.ok(navSrc.includes('overflow-x-clip'));
  assert.ok(navSrc.includes('iconOnlyOnMobile'));

  const pwaSrc = read('src/components/layout/PWAInstallButton.tsx');
  assert.ok(pwaSrc.includes('iconOnlyOnMobile'));

  const mobilePanelNavSrc = read('src/components/layout/MobilePanelNav.tsx');
  assert.ok(mobilePanelNavSrc.includes('MotionPortalModal') || mobilePanelNavSrc.includes('createPortal'));
  assert.ok(mobilePanelNavSrc.includes('role="dialog"'));
  assert.ok(mobilePanelNavSrc.includes('تغییر بخش'));

  const managerSrc = read('src/pages/ManagerPanelView.tsx');
  assert.ok(managerSrc.includes('<MobilePanelNav'));

  const vertical2dSrc = read('src/components/booking/Vertical2DSelector.tsx');
  assert.ok(vertical2dSrc.includes('hideHeading'));
  assert.ok(vertical2dSrc.includes('embedded'));

  const profileSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(profileSrc.includes('hasIntegrated2D'));

  const plansSrc = read('src/pages/PlansView.tsx');
  assert.ok(plansSrc.includes('انتخاب اول کسب‌وکارها') || plansSrc.includes('isSpecial'));

  const aboutSrc = read('src/pages/AboutView.tsx');
  assert.ok(aboutSrc.includes('activeMobileFeatureId'));
  assert.ok(aboutSrc.includes('جوایز، استانداردها و نمادهای اعتماد'));
});

test('Phase 9: desktop header fit, role-adaptive mobile bar with in-panel jumps, custom resource fields without منبع, readable tables & About expansion', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const navSrc = read('src/components/layout/Navbar.tsx');
  assert.ok(navSrc.includes('max-w-[1440px]'));
  assert.ok(navSrc.includes('min-[1400px]:inline-flex'));

  const pwaSrc = read('src/components/layout/PWAInstallButton.tsx');
  assert.ok(pwaSrc.includes('sr-only'));

  const mobileBarSrc = read('src/components/layout/MobileBottomTabBar.tsx');
  const landingContentSrc = read('src/data/landingContent.ts');
  assert.ok(mobileBarSrc.includes('onOpenManagerQuickToday'));
  assert.ok(mobileBarSrc.includes('DEFAULT_MOBILE_NAV_BY_ROLE'));
  assert.ok(landingContentSrc.includes('مدیریت امروز'));
  assert.ok(landingContentSrc.includes('محبوب‌ها'));

  const managerSrc = read('src/pages/ManagerPanelView.tsx');
  assert.ok(managerSrc.includes('id="kk-manager-today"'));
  assert.ok(managerSrc.includes('min-w-[880px]'));
  assert.ok(managerSrc.includes('min-w-[220px]'));
  assert.ok(!managerSrc.includes('منبع:'));

  const customerSrc = read('src/pages/CustomerPanelView.tsx');
  assert.ok(customerSrc.includes('requestedSection'));
  assert.ok(customerSrc.includes('id="kk-customer-appointments"'));

  const spaceSrc = read('src/components/manager/SpaceAndStationManager.tsx');
  assert.ok(spaceSrc.includes('customKindLabel'));
  assert.ok(spaceSrc.includes('onCreateOption'));
  assert.ok(spaceSrc.includes('onQuickAddService'));
  assert.ok(!spaceSrc.includes('نوع منبع'));

  const aboutSrc = read('src/pages/AboutView.tsx');
  assert.ok(aboutSrc.includes('تیم و داستان شکل‌گیری'));
  assert.ok(aboutSrc.includes('شهرهای فعال'));
  assert.ok(aboutSrc.includes('شفافیت امنیتی و حریم خصوصی'));
  assert.ok(aboutSrc.includes('دعوت به همکاری'));
});

test('Phase 10: guest nav label migration, manager مدیریت امروز quick jump, mobile bookings cards without horizontal scroll & SEO-rich About page', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const landingSrc = read('src/data/landingContent.ts');
  assert.ok(landingSrc.includes("id: 'mnav-map',\n    label: 'نقشه'"));

  const repoSrc = read('src/lib/repository.ts');
  assert.ok(repoSrc.includes("item.label.trim() === 'نقشه اطراف'"));
  assert.ok(repoSrc.includes("return { ...item, label: 'ورود' }"));

  const mobileBarSrc = read('src/components/layout/MobileBottomTabBar.tsx');
  assert.ok(landingSrc.includes('مدیریت امروز'));
  assert.ok(mobileBarSrc.includes("return 'نقشه'"));

  const managerSrc = read('src/pages/ManagerPanelView.tsx');
  assert.ok(managerSrc.includes('id="kk-manager-quick-today"'));
  assert.ok(managerSrc.includes('md:hidden divide-y'));
  assert.ok(managerSrc.includes('hidden md:block overflow-x-auto'));
  assert.ok(managerSrc.includes('href={`tel:${appt.customerPhone}`}'));

  const aboutSrc = read('src/pages/AboutView.tsx');
  assert.ok(aboutSrc.includes('<BreadcrumbTrail'));
  assert.ok(read('src/components/layout/BreadcrumbTrail.tsx').includes('aria-label="مسیر صفحه"'));
  assert.ok(aboutSrc.includes('/images/hero-studio.webp'));
  assert.ok(aboutSrc.includes('پرسش‌های متداول درباره کی خالیه'));
  assert.ok(aboutSrc.includes('<details'));

  const { buildStructuredJsonLd } = await import('../src/lib/routing');
  const db = createSeedDatabase();
  const schema = buildStructuredJsonLd(
    db,
    { view: 'about' },
    'https://keykhalie.ir',
  ) as { '@graph'?: Array<{ '@type'?: string }> };
  const types = (schema['@graph'] ?? []).map((item) => item['@type']);
  assert.ok(types.includes('BreadcrumbList'));
  assert.ok(types.includes('AboutPage'));
  assert.ok(types.includes('Organization'));
  assert.ok(types.includes('FAQPage'));
});

test('Phase 11: unread manager/customer alerts, direct booking messaging, compact mobile rows, timeframe/date/sort/pagination & GPU motion system', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const contractsSrc = read('src/types/contracts.ts');
  assert.ok(contractsSrc.includes("recipientRole?: 'manager' | 'customer'"));
  assert.ok(contractsSrc.includes('isRead?: boolean'));
  assert.ok(contractsSrc.includes("'new_booking'"));
  assert.ok(contractsSrc.includes("'manager_message'"));

  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('.kk-page-enter'));
  assert.ok(cssSrc.includes('.kk-tab-panel-enter'));
  assert.ok(cssSrc.includes('.kk-modal-pop'));
  assert.ok(cssSrc.includes('.kk-badge-pop'));

  const mobileBarSrc = read('src/components/layout/MobileBottomTabBar.tsx');
  assert.ok(mobileBarSrc.includes('badgeCount?: number'));
  assert.ok(mobileBarSrc.includes('kk-badge-pop'));

  const navbarSrc = read('src/components/layout/Navbar.tsx');
  assert.ok(navbarSrc.includes('unreadAlertsCount?: number'));

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('handleSendAppointmentMessage'));
  assert.ok(appSrc.includes('handleMarkNotificationsRead'));
  assert.ok(appSrc.includes('kk-page-enter'));

  const managerSrc = read('src/pages/ManagerPanelView.tsx') + '\n' + read('src/components/manager/ManagerApptDetailModal.tsx');
  assert.ok(managerSrc.includes('managerUnreadAlerts'));
  assert.ok(managerSrc.includes('نمایش موارد جدید'));
  assert.ok(managerSrc.includes('APPT_PAGE_SIZE = 10'));
  assert.ok(managerSrc.includes('apptTimeframe'));
  assert.ok(managerSrc.includes('apptDateFilter'));
  assert.ok(managerSrc.includes('apptSort'));
  assert.ok(managerSrc.includes('selectedApptModal'));
  assert.ok(managerSrc.includes('ارسال پیام به مشتری'));
  assert.ok(managerSrc.includes('kk-tab-panel-enter'));
  assert.ok(managerSrc.includes('kk-modal-pop'));

  const customerSrc = read('src/pages/CustomerPanelView.tsx');
  assert.ok(customerSrc.includes('customerUnreadAlerts'));
  assert.ok(customerSrc.includes('پیام‌ها و تغییرات این رزرو'));
  assert.ok(customerSrc.includes('onMarkNotificationsRead'));
  assert.ok(customerSrc.includes('kk-modal-pop'));

  const wpRestSrc = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  assert.ok(wpRestSrc.includes('/appointments/(?P<id>[a-zA-Z0-9-]+)/messages'));
  assert.ok(wpRestSrc.includes('/notifications/read'));
  assert.ok(wpRestSrc.includes('customer_message'));
});

test('Phase 12: two-way customer messaging, BookingAlertsDrawer & direct jump to exact booking modal without extra floating buttons', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const contractsSrc = read('src/types/contracts.ts');
  assert.ok(contractsSrc.includes("'customer_message'"));

  const drawerSrc = read('src/components/booking/BookingAlertsDrawer.tsx');
  assert.ok(drawerSrc.includes('مرکز اعلان‌ها و رویدادها'));
  assert.ok(drawerSrc.includes('onSelectAlert'));

  const navbarSrc = read('src/components/layout/Navbar.tsx');
  assert.ok(navbarSrc.includes('onOpenAlertsDrawer'));
  assert.ok(navbarSrc.includes('مشاهده اعلان‌ها و پیام‌های رزرو'));

  const mobileBarSrc = read('src/components/layout/MobileBottomTabBar.tsx');
  assert.ok(mobileBarSrc.includes('onOpenAlertsDrawer'));
  assert.ok(mobileBarSrc.includes('openAlertsOnCenterTap'));

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('BookingAlertsDrawer'));
  assert.ok(appSrc.includes('snoozedAlertSig'));
  assert.ok(appSrc.includes("type: 'customer_message'"));
  assert.ok(appSrc.includes('appointmentId: alert.appointmentId'));

  const customerSrc = read('src/pages/CustomerPanelView.tsx');
  assert.ok(customerSrc.includes('پیام‌دار / جدید'));
  assert.ok(customerSrc.includes('custMessageDraft'));
  assert.ok(customerSrc.includes('ارسال پیام به مدیر'));

  const managerSrc = read('src/pages/ManagerPanelView.tsx') + '\n' + read('src/components/manager/ManagerApptDetailModal.tsx');
  assert.ok(managerSrc.includes('جدید / پیام‌دار'));
  assert.ok(managerSrc.includes('پیام مشتری'));
  assert.ok(managerSrc.includes('requestedTab.appointmentId'));
});

test('Phase 13: sticky panel nav, editable home layout, multi-gallery albums, share modal, weekly hours graphic, global palette & all-role mobile nav', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const landing = await import('../src/data/landingContent');
  const themes = await import('../src/lib/themes');
  const db = createSeedDatabase();

  // Multi-gallery albums plan gate
  const multiAlbumFeat = db.featureCatalog.find((f) => f.key === 'multi_gallery_albums');
  assert.ok(multiAlbumFeat, 'multi_gallery_albums must exist in featureCatalog');
  const freePlan = db.plans.find((p) => p.id === 'free');
  const proPlan = db.plans.find((p) => p.id === 'pro');
  const growthPlan = db.plans.find((p) => p.id === 'growth');
  assert.equal(freePlan?.features.multi_gallery_albums, false);
  assert.equal(proPlan?.features.multi_gallery_albums, true);
  assert.equal(growthPlan?.features.multi_gallery_albums, true);
  assert.ok((db.galleryAlbums?.length ?? 0) >= 2, 'seed must include demo galleryAlbums');

  // Homepage layout defaults
  assert.ok(landing.DEFAULT_HOME_LAYOUT.length >= 8);
  assert.ok(landing.DEFAULT_HOME_LAYOUT.some((s) => s.id === 'hero'));
  assert.ok(landing.DEFAULT_HOME_LAYOUT.some((s) => s.id === 'map_directory'));

  // All-role mobile bottom tab bar defaults
  for (const role of ['guest', 'customer', 'manager', 'admin'] as const) {
    assert.ok(
      landing.DEFAULT_MOBILE_NAV_BY_ROLE[role].length >= 3,
      `mobile nav for role ${role} must have items`,
    );
  }

  // Theme palette presets & contrast helpers
  assert.ok(landing.THEME_PALETTE_PRESETS.length >= 5);
  assert.equal(themes.mixHex('#000000', '#ffffff', 0.5), '#808080');
  assert.ok(themes.getContrastRatio('#0f172a', '#ffffff') >= 12);
  assert.ok(themes.getContrastRatio('#ffffff', '#ffffff') < 2);

  // Component & WP contract parity checks
  assert.ok(read('src/components/layout/MobilePanelNav.tsx').includes('sticky'));
  assert.ok(read('src/components/tenant/GalleryAlbumSlider.tsx').includes('Lightbox') || read('src/components/tenant/GalleryAlbumSlider.tsx').includes('lightbox'));
  assert.ok(read('src/components/manager/WeeklyHoursGraphic.tsx').includes('nowPct'));
  assert.ok(read('src/components/tenant/TenantShareModal.tsx').includes('encodeQrMatrix'));
  assert.ok(read('src/components/admin/AdminLayoutAndThemeEditor.tsx').includes('THEME_PALETTE_PRESETS'));
  assert.ok(read('src/components/admin/AdminMenusAndRoadmapEditor.tsx').includes('mobileNavByRole'));
  assert.ok(read('src/components/layout/MobileBottomTabBar.tsx').includes('mobileNavByRole'));
  assert.ok(read('src/pages/HomeView.tsx').includes('orderedLayout'));
  assert.ok(read('src/pages/PlansView.tsx').includes('md:hidden'));
  assert.ok(read('src/pages/AboutView.tsx').includes('SmoothAutoScroller'));
  assert.ok(read('src/App.tsx').includes("activeView !== 'tenant'"));
  assert.ok(read('src/lib/wpRepository.ts').includes('galleryAlbums'));
  assert.ok(read('src/lib/apiClient.ts').includes('albumId'));

  const wpRest = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  assert.ok(wpRest.includes('mobileNavByRole'));
  assert.ok(wpRest.includes('homeLayout'));
  assert.ok(wpRest.includes('themePalette'));
  const wpSync = read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
  assert.ok(wpSync.includes('mobileNavByRole'));
  assert.ok(wpSync.includes('homeLayout'));
  assert.ok(wpSync.includes('themePalette'));
});

test('Phase 14: compact mobile tenant hero, graphic animated plans with quota rings, About features showcase & seamless auto-scroller speed boost', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1) GPU-only plan/ring/ribbon keyframes with reduced-motion fallback
  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('kk-plan-card-enter'));
  assert.ok(cssSrc.includes('kk-ring-arc'));
  assert.ok(cssSrc.includes('kk-ribbon-sheen'));

  // 2) Compact native-app-like mobile tenant hero with expandable details
  const tenantSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(tenantSrc.includes('showFullMobileHeroInfo'));
  assert.ok(tenantSrc.includes('h-32'));

  // 3) Graphic animated Plans cards with QuotaRing gauges & RTL sliding switcher pill
  const plansSrc = read('src/pages/PlansView.tsx');
  assert.ok(plansSrc.includes('QuotaRing'));
  assert.ok(plansSrc.includes('kk-ribbon-sheen'));
  assert.ok(plansSrc.includes('translateX'));

  // 4) Redesigned About features showcase (mobile accordion + desktop split)
  const aboutSrc = read('src/pages/AboutView.tsx');
  assert.ok(aboutSrc.includes('renderFeatureGlyph'));
  assert.ok(aboutSrc.includes('aria-expanded'));

  // 5) Seamless infinite GPU-composited SmoothAutoScroller marquee
  const scrollerSrc = read('src/components/ui/SmoothAutoScroller.tsx');
  assert.ok(scrollerSrc.includes('kk-marquee-track'));
  assert.ok(scrollerSrc.includes('trackHalfRef'));
});

test('Phase 15: finalized stationary-height 4-step mobile booking stepper, persistent hero Instagram pill & natural space labels', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const labSrc = read('src/components/booking/MobileBookingLab.tsx');
  assert.ok(labSrc.includes("export type BookingStepKey = 'service' | 'space' | 'date' | 'time'"));
  assert.ok(labSrc.includes('h-[296px]'));
  assert.ok(labSrc.includes('overscroll-auto'));
  assert.ok(labSrc.includes('canScrollDown'));
  assert.ok(labSrc.includes('موارد بیشتر'));
  assert.ok(labSrc.includes('renderDateStep'));
  assert.ok(labSrc.includes('renderTimeStep'));
  assert.ok(labSrc.includes('renderFinalFooterAction'));
  assert.ok(labSrc.includes('renderPaymentOrConfirmed'));
  assert.ok(!labSrc.includes('onPicked'));

  const tenantSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(tenantSrc.includes('MobileBookingLab'));
  assert.ok(tenantSrc.includes('createPortal'));
  assert.ok(tenantSrc.includes('handleQuickBookClick'));
  assert.ok(tenantSrc.includes('spaceSelectionLabel'));
  assert.ok(tenantSrc.includes('mobileExtrasExpanded'));
  assert.ok(!tenantSrc.includes('چیدمان ۲‌بعدی'));

  const selectorSrc = read('src/components/booking/Vertical2DSelector.tsx');
  assert.ok(!selectorSrc.includes('چیدمان'));
});

test('Phase 16: dynamic sticky quick-book bar visibility, gap-free floating support button, strict stepper checkmarks & compact mobile directory', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const tenantSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(tenantSrc.includes('IntersectionObserver'));
  assert.ok(tenantSrc.includes('isBookingLabInView'));
  assert.ok(tenantSrc.includes('showMobileStickyQuickBook'));
  assert.ok(tenantSrc.includes('onMobileStickyBookingVisibleChange'));

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('tenantStickyQuickBookVisible'));

  const floatingSrc = read('src/components/layout/FloatingQuickAction.tsx');
  assert.ok(floatingSrc.includes('8.45rem') || floatingSrc.includes('10.1rem'));
  assert.ok(floatingSrc.includes('5.65rem') || floatingSrc.includes('6.15rem'));

  const labSrc = read('src/components/booking/MobileBookingLab.tsx');
  assert.ok(labSrc.includes('const isCompleted = idx < currentIdx;'));

  const dirSrc = read('src/pages/BusinessesDirectoryView.tsx');
  assert.ok(dirSrc.includes('mobileFiltersOpen'));
  assert.ok(dirSrc.includes('activeExtraFilterCount'));
  assert.ok(dirSrc.includes('grid-cols-2 md:grid-cols-2 lg:grid-cols-3'));
});

test('Phase 17: portal sticky quick-book bar out of transformed page wrapper, site-wide cache hardening & zero-horizontal-scroll mobile category picker', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) CSS entrance animations must not trap position:fixed children with lingering transform
  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('animation: kk-page-in 320ms cubic-bezier(0.22, 1, 0.36, 1) backwards;'));
  assert.ok(cssSrc.includes('animation: kk-tab-panel-in 240ms cubic-bezier(0.22, 1, 0.36, 1) backwards;'));

  // 2) Mobile sticky quick-book CTA is portaled into document.body with tenant CSS vars
  const tenantSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(tenantSrc.includes('z-[35] px-4 flex justify-center pointer-events-none'));
  assert.ok(
    tenantSrc.includes("bottom: 'calc(4.8rem + env(safe-area-inset-bottom))', ...tenantCssVars") ||
      tenantSrc.includes("bottom: 'calc(6.7rem + env(safe-area-inset-bottom))', ...tenantCssVars"),
  );
  assert.ok(
    tenantSrc.includes('}, [isMobileViewport, tenantSlug, services.length, mobileBookingAnchorNode]);'),
  );

  // 3) Cache hardening across sw.js, main.tsx & index.html
  const swSrc = read('public/sw.js');
  assert.ok(swSrc.includes("CACHE_VERSION = 'keykhalie-v6'"));
  assert.ok(swSrc.includes('KK_SKIP_WAITING'));
  assert.ok(swSrc.includes("fetch(request, { cache: 'no-cache' })"));

  const mainSrc = read('src/main.tsx');
  assert.ok(mainSrc.includes("updateViaCache: 'none'"));
  assert.ok(mainSrc.includes('KK_SKIP_WAITING'));
  assert.ok(mainSrc.includes("window.caches"));

  const htmlSrc = read('index.html');
  assert.ok(htmlSrc.includes('http-equiv="Cache-Control"'));

  // 4) Compact zero-horizontal-scroll mobile category picker
  const dirSrc = read('src/pages/BusinessesDirectoryView.tsx');
  assert.ok(dirSrc.includes('mobileCategoryOpen'));
  assert.ok(dirSrc.includes('categoryCounts'));
  assert.ok(!dirSrc.includes('overflow-x-auto snap-x'));
});

test('Phase 18: sleek animated floating quick-book pill visible only outside both Hero and Booking sections', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('kk-quick-book-pop'));
  assert.ok(cssSrc.includes('kk-float-arrow'));

  const tenantSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(tenantSrc.includes('id="kk-tenant-hero"'));
  assert.ok(tenantSrc.includes('isHeroInView'));
  assert.ok(tenantSrc.includes('!isHeroInView'));
  assert.ok(tenantSrc.includes('!isBookingLabInView'));
  assert.ok(tenantSrc.includes('kk-quick-book-pop'));
  assert.ok(tenantSrc.includes('kk-float-arrow'));
  assert.ok(tenantSrc.includes('kk-ribbon-sheen'));

  const floatingSrc = read('src/components/layout/FloatingQuickAction.tsx');
  assert.ok(floatingSrc.includes('8.45rem') || floatingSrc.includes('10.1rem'));
});

test('Phase 19: pure GPU CSS marquee without speed/pause chrome, seamless scroll chaining & ultra-compact h-[296px] mobile booking stepper', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('@keyframes kk-marquee-glide'));
  assert.ok(cssSrc.includes('.kk-marquee-track'));
  assert.ok(cssSrc.includes('.kk-marquee-mask'));

  const scrollerSrc = read('src/components/ui/SmoothAutoScroller.tsx');
  assert.ok(!scrollerSrc.includes('SPEED_MULTIPLIERS'));
  assert.ok(!scrollerSrc.includes('Pause'));
  assert.ok(!scrollerSrc.includes('el.scrollLeft'));
  assert.ok(!scrollerSrc.includes('requestAnimationFrame'));
  assert.ok(scrollerSrc.includes('kk-marquee-track'));

  const labSrc = read('src/components/booking/MobileBookingLab.tsx');
  assert.ok(labSrc.includes('h-[296px]'));
  assert.ok(labSrc.includes('overscroll-auto'));
  assert.ok(!labSrc.includes('overscroll-contain'));
});

test('Phase 20: rounded-3xl gallery slider with GPU directional slide animations, live touch drag & minimal fullscreen lightbox', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const cssSrc = read('src/index.css');
  for (const token of [
    '.kk-gallery-slide-next',
    '.kk-gallery-slide-prev',
    '.kk-gallery-exit-next',
    '.kk-gallery-exit-prev',
    '.kk-gallery-fade-zoom',
    '.kk-gallery-caption-in',
    '.kk-lightbox-backdrop',
    '.kk-lightbox-stage',
  ]) {
    const matches = cssSrc.split(token).length - 1;
    assert.ok(matches >= 2, `${token} must be defined and listed in prefers-reduced-motion`);
  }

  const gallerySrc = read('src/components/tenant/GalleryAlbumSlider.tsx');
  assert.ok(gallerySrc.includes('kk-surface rounded-3xl overflow-hidden'));
  assert.ok(gallerySrc.includes('kk-gallery-slide-next'));
  assert.ok(gallerySrc.includes('kk-gallery-slide-prev'));
  assert.ok(gallerySrc.includes('kk-lightbox-backdrop'));
  assert.ok(gallerySrc.includes('kk-lightbox-stage'));
  assert.ok(gallerySrc.includes('onTouchMove'));
  assert.ok(gallerySrc.includes('dragOffsetX'));
  assert.ok(gallerySrc.includes('isZoomed'));
  assert.ok(gallerySrc.includes('lightboxThumbRailRef'));
  assert.ok(gallerySrc.includes('document.body.style.overflow'));
  assert.ok(!gallerySrc.includes('scrollIntoView'));
});

test('Phase 21: Liquid Glass exclusive mobile dock, global instant scroll-to-top, compact manager quick-today/KPI/hours, edit jump, MobileBookingLab balance & smooth modals', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const cssSrc = read('src/index.css');
  for (const token of [
    '.kk-liquid-glass-dock',
    '.kk-liquid-pill',
    '.kk-sheet-slide-up',
  ]) {
    assert.ok(cssSrc.includes(token), `missing ${token} in src/index.css`);
  }

  const barSrc = read('src/components/layout/MobileBottomTabBar.tsx');
  assert.ok(barSrc.includes('kk-liquid-glass-dock'));
  assert.ok(barSrc.includes('kk-liquid-pill'));
  assert.ok(barSrc.includes('activeTabIndex'));
  assert.ok(barSrc.includes('activePanelTab'));
  assert.ok(!barSrc.includes('isItemActive'));

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('lastRouteKeyRef'));
  assert.ok(appSrc.includes('activePanelTab='));
  assert.ok(appSrc.includes('onActiveTabChange={setActiveManagerTab}'));
  assert.ok(appSrc.includes('onActiveTabChange={setActiveAdminTab}'));

  const labSrc = read('src/components/booking/MobileBookingLab.tsx');
  assert.ok(labSrc.includes('h-[296px]'));
  assert.ok(!labSrc.includes('max-w-[116px]'));
  assert.ok(labSrc.includes('break-words'));

  const mgrSrc =
    read('src/pages/ManagerPanelView.tsx') +
    '\n' +
    read('src/components/manager/ManagerManualBookingModal.tsx') +
    '\n' +
    read('src/components/manager/ManagerServicesTab.tsx') +
    '\n' +
    read('src/components/manager/ManagerHoursTab.tsx');
  assert.ok(mgrSrc.includes('startEditService'));
  assert.ok(mgrSrc.includes('serviceFormRef'));
  assert.ok(mgrSrc.includes('grid grid-cols-1 sm:grid-cols-3 gap-2.5'));
  assert.ok(!mgrSrc.includes('+ ثبت نوبت دستی برای مشتری'));
  assert.ok(mgrSrc.includes('kk-sheet-slide-up'));
  assert.ok(mgrSrc.includes('lastJumpNonceRef'));

  for (const modalFile of [
    'src/components/layout/GlobalSearchModal.tsx',
    'src/components/layout/MobilePanelNav.tsx',
    'src/components/manager/CustomerCrmTab.tsx',
    'src/components/auth/AuthModal.tsx',
    'src/components/layout/LocationSearchModal.tsx',
    'src/components/tenant/TenantShareModal.tsx',
    'src/components/home/GuidesSection.tsx',
    'src/components/home/NearbyMapSection.tsx',
    'src/components/booking/CafeFloorPlanPicker.tsx',
    'src/components/layout/PWAInstallButton.tsx',
  ]) {
    assert.ok(read(modalFile).includes('kk-modal-backdrop'), `${modalFile} missing backdrop fade`);
  }
});

test('Phase 22: RTL-safe prose justification and space-efficient non-wrapping box headers', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('.kk-prose-justify'), 'missing .kk-prose-justify utility');
  assert.ok(cssSrc.includes('text-align: justify;'), 'missing text-align: justify');
  assert.ok(cssSrc.includes('text-justify: inter-word;'), 'missing text-justify: inter-word');
  assert.ok(cssSrc.includes('text-align-last: start;'), 'missing text-align-last: start');

  const faqSrc = read('src/components/home/FaqSection.tsx');
  assert.ok(!faqSrc.includes('pb-4 pt-0.5 text-xs sm:text-sm leading-7 text-slate-700 dark:text-slate-200 max-w-3xl'));
  assert.ok(faqSrc.includes('kk-prose-justify'));

  const mgrSrc =
    read('src/pages/ManagerPanelView.tsx') + '\n' + read('src/components/manager/ManagerHoursTab.tsx');
  assert.ok(mgrSrc.includes('flex-1 min-w-0 leading-6'));
  assert.ok(mgrSrc.includes('رفتن به {spacesTabLabel} ←'));

  const spaceSrc = read('src/components/manager/SpaceAndStationManager.tsx');
  assert.ok(spaceSrc.includes('kk-prose-justify'));
  assert.ok(spaceSrc.includes('self-start sm:self-center shrink-0 whitespace-nowrap'));

  const gallerySrc = read('src/components/tenant/GalleryAlbumSlider.tsx');
  assert.ok(!gallerySrc.includes('line-clamp-2 max-w-xl'));

  for (const proseFile of [
    'src/pages/AboutView.tsx',
    'src/pages/ArticleDetailView.tsx',
    'src/pages/ArticlesView.tsx',
    'src/components/home/GuidesSection.tsx',
    'src/pages/TenantProfileView.tsx',
    'src/pages/ContactView.tsx',
    'src/pages/CustomPageView.tsx',
    'src/pages/HomeView.tsx',
    'src/components/home/HowItWorksStrip.tsx',
    'src/components/layout/Footer.tsx',
  ]) {
    assert.ok(read(proseFile).includes('kk-prose-justify'), `${proseFile} missing kk-prose-justify`);
  }
});

test('Phase 23: unified Liquid Glass mobile dock animation across all roles including circular center orb', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const cssSrc = read('src/index.css');
  for (const token of [
    '.kk-liquid-dock-sheen',
    '.kk-liquid-pill-body',
    '.kk-liquid-pill-stretch',
    '.kk-liquid-orb',
    '.kk-liquid-orb-active',
    '.kk-liquid-orb-halo',
    '.kk-liquid-ripple',
    '.kk-liquid-icon-pop',
  ]) {
    assert.ok(cssSrc.includes(token), `missing ${token} in src/index.css`);
  }

  const barSrc = read('src/components/layout/MobileBottomTabBar.tsx');
  assert.ok(!barSrc.includes('activeTabIndex !== middleIndex'), 'liquid pill must not vanish on center circular orb');
  assert.ok(barSrc.includes('kk-liquid-dock-sheen'));
  assert.ok(barSrc.includes('kk-liquid-pill-body'));
  assert.ok(barSrc.includes('kk-liquid-orb-active'));
  assert.ok(barSrc.includes('kk-liquid-orb-halo'));
  assert.ok(barSrc.includes('kk-liquid-ripple'));
  assert.ok(barSrc.includes('kk-liquid-icon-pop'));
  assert.ok(barSrc.includes('isSearchOpen'));
  assert.ok(barSrc.includes('isAuthOpen'));
  assert.ok(barSrc.includes('isAlertsOpen'));
  assert.ok(barSrc.includes("it.actionType === 'view' && it.target === 'customer'"));

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('isSearchOpen={searchModalOpen}'));
  assert.ok(appSrc.includes('isAuthOpen={authModal.isOpen}'));
  assert.ok(appSrc.includes('isAlertsOpen={alertsDrawerOpen}'));
});

test('Phase 24: dynamic sticky-chrome scroll offsets, edit jumps, dock quick-book clearance, personal profile tabs, clickable today rows, compact modals, and FeaturesTabShowcase overlap fix', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const scrollHelper = read('src/lib/scroll.ts');
  assert.ok(scrollHelper.includes('scrollElementBelowStickyChrome'));
  assert.ok(scrollHelper.includes('data-sticky-panel-nav="true"'));

  const mobilePanelNav = read('src/components/layout/MobilePanelNav.tsx');
  assert.ok(mobilePanelNav.includes('data-sticky-panel-nav="true"'));

  const spaceMgr = read('src/components/manager/SpaceAndStationManager.tsx');
  assert.ok(spaceMgr.includes('scrollElementBelowStickyChrome'));
  assert.ok(spaceMgr.includes('editorFormRef'));
  assert.ok(spaceMgr.includes('scroll-mt-36 lg:scroll-mt-24'));

  const mgrSrc =
    read('src/pages/ManagerPanelView.tsx') + '\n' + read('src/components/manager/ManagerApptDetailModal.tsx');
  const mgrGallerySrc = read('src/components/manager/ManagerGalleryTab.tsx');
  assert.ok(mgrSrc.includes('scrollElementBelowStickyChrome'));
  assert.ok(mgrSrc.includes("| 'account'"));
  assert.ok(mgrSrc.includes("activeTab === 'account' && tab === 'account'") && mgrSrc.includes('onUpdateUserProfile={onUpdateUserProfile}'));
  assert.ok(mgrGallerySrc.includes('albumFormRef'));
  assert.ok(mgrSrc.includes('onClick={() => openApptDetailModal(appt)}'));
  assert.ok(mgrSrc.includes('onClick={(e) => e.stopPropagation()}'));
  assert.ok(mgrSrc.includes('max-h-[82dvh] flex flex-col overflow-hidden'));

  const custSrc = read('src/pages/CustomerPanelView.tsx');
  assert.ok(custSrc.includes("activeTab, setActiveTab] = useState<'appointments' | 'wallet' | 'passport' | 'favorites' | 'profile'>"));
  assert.ok(custSrc.includes("activeTab === 'profile'"));
  assert.ok(custSrc.includes('data-sticky-panel-nav="true"'));
  assert.ok(custSrc.includes('max-h-[82dvh] flex flex-col overflow-hidden'));

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes("'account',"));
  assert.ok(appSrc.includes("section: 'appointments' | 'wallet' | 'passport' | 'favorites' | 'profile';"));

  const tenantSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(tenantSrc.includes("bottom: 'calc(6.7rem + env(safe-area-inset-bottom))'"));
  assert.ok(tenantSrc.includes('آماده مرحله بعد'));

  const featSrc = read('src/components/home/FeaturesTabShowcase.tsx');
  assert.ok(featSrc.includes('h-[438px] sm:h-[448px] lg:h-[456px] overflow-hidden'));
  assert.ok(featSrc.includes('flex-1 min-h-0 overflow-hidden flex items-center justify-center'));
  assert.ok(featSrc.includes('shrink-0 pt-2.5 border-t'));
});

test('T-02 Sandbox Isolation Layer: production mode never falls back to seed, loadDatabase, or resetDatabase', async () => {
  const {
    createEmptyProductionDatabase,
    isPreviewSandboxMode,
    isProductionMode,
    resolveAppRuntimeMode,
  } = await import('../src/lib/runtimeMode');
  const { resolveApiDriverConfig, isWordPressApiEnabled } = await import('../src/lib/apiClient');
  const { mergeWpBootstrapWithFallback } = await import('../src/lib/wpRepository');
  const { loadDatabase, resetDatabase } = await import('../src/lib/repository');

  // 1) Explicit production overrides never degrade to preview-sandbox even without WP URL / BFF flag
  assert.equal(
    resolveAppRuntimeMode({
      configuredRuntimeMode: 'production',
      wpBaseUrl: '',
      useNextBff: false,
    }),
    'production',
  );
  assert.equal(
    resolveAppRuntimeMode({
      configuredRuntimeMode: 'preview-sandbox',
      wpBaseUrl: 'https://kk.keykhalie.ir',
      nodeEnv: 'production',
    }),
    'production',
  );

  // 2) Empty production baseline stays completely free of seed users/tenants/appointments
  const emptyDb = createEmptyProductionDatabase();
  assert.equal(emptyDb.users.length, 0);
  assert.equal(emptyDb.tenants.length, 0);
  assert.equal(emptyDb.appointments.length, 0);
  assert.equal(emptyDb.services.length, 0);

  // 3) mergeWpBootstrapWithFallback with allowSeedFallback: false keeps empty arrays instead of injecting seed fixtures
  const wpStrictDb = mergeWpBootstrapWithFallback(
    {
      version: 1,
      tenants: [],
      services: [],
      reviews: [],
    },
    { allowSeedFallback: false },
  );
  assert.equal(wpStrictDb.users.length, 0);
  assert.equal(wpStrictDb.tenants.length, 0);
  assert.equal(wpStrictDb.services.length, 0);
  assert.equal((wpStrictDb.reviews ?? []).length, 0);

  // 4) Live env toggle verifies resolveApiDriverConfig, loadDatabase, and resetDatabase fail closed in production
  const prevRuntimeMode = process.env.NEXT_PUBLIC_RUNTIME_MODE;
  try {
    process.env.NEXT_PUBLIC_RUNTIME_MODE = 'production';
    assert.equal(isProductionMode(), true);
    assert.equal(isPreviewSandboxMode(), false);
    assert.equal(isWordPressApiEnabled(), true);
    assert.equal(resolveApiDriverConfig().mode, 'wordpress-bff');
    assert.equal(loadDatabase().tenants.length, 0);
    assert.throws(() => resetDatabase(), /production/);
  } finally {
    if (prevRuntimeMode === undefined) {
      delete process.env.NEXT_PUBLIC_RUNTIME_MODE;
    } else {
      process.env.NEXT_PUBLIC_RUNTIME_MODE = prevRuntimeMode;
    }
  }
});

function installNodeDomShim() {
  const prev = {
    window: (globalThis as Record<string, unknown>).window,
    document: (globalThis as Record<string, unknown>).document,
    HTMLElement: (globalThis as Record<string, unknown>).HTMLElement,
    HTMLIFrameElement: (globalThis as Record<string, unknown>).HTMLIFrameElement,
    SVGElement: (globalThis as Record<string, unknown>).SVGElement,
    Element: (globalThis as Record<string, unknown>).Element,
    Node: (globalThis as Record<string, unknown>).Node,
    Event: (globalThis as Record<string, unknown>).Event,
    CustomEvent: (globalThis as Record<string, unknown>).CustomEvent,
    IS_REACT_ACT_ENVIRONMENT: (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT,
  };

  class FakeEvent {
    type: string;
    bubbles: boolean;
    cancelable: boolean;
    defaultPrevented = false;
    target: unknown = null;
    currentTarget: unknown = null;
    _stop = false;
    constructor(type: string, opts?: { bubbles?: boolean; cancelable?: boolean }) {
      this.type = type;
      this.bubbles = Boolean(opts?.bubbles);
      this.cancelable = Boolean(opts?.cancelable);
    }
    preventDefault() {
      this.defaultPrevented = true;
    }
    stopPropagation() {
      this._stop = true;
    }
  }

  class FakeCustomEvent extends FakeEvent {
    detail: unknown;
    constructor(type: string, opts?: { bubbles?: boolean; cancelable?: boolean; detail?: unknown }) {
      super(type, opts);
      this.detail = opts?.detail;
    }
  }

  let doc: FakeNode & Record<string, unknown>;
  class FakeNode {
    nodeType: number;
    childNodes: FakeNode[] = [];
    parentNode: FakeNode | null = null;
    ownerDocument: unknown;
    nodeValue = '';
    _listeners: Record<string, Array<(ev: FakeEvent) => void>> = {};
    constructor(nodeType: number) {
      this.nodeType = nodeType;
      this.ownerDocument = doc;
    }
    appendChild(child: FakeNode) {
      if (child.nodeType === 11) {
        while (child.childNodes.length) {
          this.appendChild(child.removeChild(child.childNodes[0]));
        }
        return child;
      }
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this;
      this.childNodes.push(child);
      return child;
    }
    removeChild(child: FakeNode) {
      this.childNodes = this.childNodes.filter((n) => n !== child);
      child.parentNode = null;
      return child;
    }
    insertBefore(newNode: FakeNode, refNode: FakeNode | null) {
      if (newNode.nodeType === 11) {
        const snapshot = [...newNode.childNodes];
        for (const item of snapshot) {
          newNode.removeChild(item);
          this.insertBefore(item, refNode);
        }
        return newNode;
      }
      if (newNode.parentNode) newNode.parentNode.removeChild(newNode);
      const idx = refNode ? this.childNodes.indexOf(refNode) : -1;
      newNode.parentNode = this;
      if (idx < 0) this.childNodes.push(newNode);
      else this.childNodes.splice(idx, 0, newNode);
      return newNode;
    }
    get firstChild() {
      return this.childNodes[0] ?? null;
    }
    get lastChild() {
      return this.childNodes[this.childNodes.length - 1] ?? null;
    }
    get nextSibling(): FakeNode | null {
      if (!this.parentNode) return null;
      const arr = this.parentNode.childNodes;
      return arr[arr.indexOf(this) + 1] ?? null;
    }
    addEventListener(type: string, fn: (ev: FakeEvent) => void) {
      (this._listeners[type] ??= []).push(fn);
    }
    removeEventListener(type: string, fn: (ev: FakeEvent) => void) {
      this._listeners[type] = (this._listeners[type] ?? []).filter((f) => f !== fn);
    }
    dispatchEvent(ev: FakeEvent) {
      ev.target = ev.target ?? this;
      let cur: FakeNode | null = this;
      while (cur && !ev._stop) {
        ev.currentTarget = cur;
        for (const fn of [...(cur._listeners[ev.type] ?? [])]) {
          fn.call(cur, ev);
        }
        cur = ev.bubbles ? cur.parentNode : null;
      }
      return !ev.defaultPrevented;
    }
    contains(node: FakeNode | null) {
      let cur = node;
      while (cur) {
        if (cur === this) return true;
        cur = cur.parentNode;
      }
      return false;
    }
    get textContent(): string {
      if (this.nodeType === 3) return this.nodeValue;
      return this.childNodes.map((c) => c.textContent).join('');
    }
    set textContent(val: string) {
      if (!val) {
        this.childNodes = [];
        return;
      }
      const txt = new FakeNode(3);
      txt.nodeValue = String(val);
      txt.parentNode = this;
      this.childNodes = [txt];
    }
  }

  class FakeElement extends FakeNode {
    tagName: string;
    nodeName: string;
    namespaceURI: string;
    style: Record<string, unknown> = {
      setProperty(k: string, v: string) {
        (this as Record<string, unknown>)[k] = v;
      },
      removeProperty(k: string) {
        delete (this as Record<string, unknown>)[k];
      },
      getPropertyValue(k: string) {
        const val = (this as Record<string, unknown>)[k];
        return typeof val === 'string' ? val : '';
      },
    };
    attributes: Record<string, string> = {};
    value = '';
    checked = false;
    disabled = false;
    constructor(tag: string, ns = 'http://www.w3.org/1999/xhtml') {
      super(1);
      this.tagName = tag.toUpperCase();
      this.nodeName = this.tagName;
      this.namespaceURI = ns;
    }
    setAttribute(k: string, v: string) {
      this.attributes[k] = String(v);
    }
    removeAttribute(k: string) {
      delete this.attributes[k];
    }
    getAttribute(k: string) {
      return this.attributes[k] ?? null;
    }
    hasAttribute(k: string) {
      return k in this.attributes;
    }
    get children() {
      return this.childNodes.filter((c) => c.nodeType === 1) as FakeElement[];
    }
    querySelectorAll(tag: string): FakeElement[] {
      const target = tag.toLowerCase();
      const matches: FakeElement[] = [];
      const walk = (n: FakeNode) => {
        if (n instanceof FakeElement && n.tagName.toLowerCase() === target) {
          matches.push(n);
        }
        for (const c of n.childNodes) walk(c);
      };
      walk(this);
      return matches;
    }
    click() {
      this.dispatchEvent(new FakeEvent('click', { bubbles: true, cancelable: true }));
    }
  }

  class FakeIFrameElement extends FakeElement {}
  class FakeSVGElement extends FakeElement {}

  const docNode = new FakeNode(9) as FakeNode & Record<string, unknown>;
  doc = Object.assign(docNode, {
    nodeName: '#document',
    defaultView: globalThis,
    createElement: (t: string) => new FakeElement(t),
    createElementNS: (ns: string, t: string) =>
      ns.includes('svg') ? new FakeSVGElement(t, ns) : new FakeElement(t, ns),
    createTextNode: (v: string) => {
      const n = new FakeNode(3);
      n.nodeValue = String(v);
      return n;
    },
    createComment: (v: string) => {
      const n = new FakeNode(8);
      n.nodeValue = String(v);
      return n;
    },
    createDocumentFragment: () => new FakeNode(11),
    body: null as unknown as FakeElement,
    activeElement: null,
  });
  const body = new FakeElement('body');
  body.parentNode = docNode;
  doc.body = body;

  const g = globalThis as Record<string, unknown>;
  g.window = globalThis;
  g.document = doc;
  g.HTMLElement = FakeElement;
  g.HTMLIFrameElement = FakeIFrameElement;
  g.SVGElement = FakeSVGElement;
  g.Element = FakeElement;
  g.Node = FakeNode;
  g.Event = FakeEvent;
  g.CustomEvent = FakeCustomEvent;
  g.IS_REACT_ACT_ENVIRONMENT = true;

  return {
    doc,
    body,
    restore() {
      for (const [key, val] of Object.entries(prev)) {
        if (val === undefined) {
          delete g[key];
        } else {
          g[key] = val;
        }
      }
    },
  };
}

test('T-03 ErrorBoundary: inline boundary isolates crashes from sibling sections, logs to central logger, and remounts child on retry', async () => {
  const React = await import('react');
  const { act, useEffect } = React;
  const { createRoot } = await import('react-dom/client');
  const { ErrorBoundary } = await import('../src/components/ui/ErrorBoundary');
  const { clearAppLogs, getRecentAppLogs } = await import('../src/lib/logger');

  clearAppLogs();
  const dom = installNodeDomShim();
  const rootEl = (dom.doc.createElement as (t: string) => { textContent: string; querySelectorAll: (s: string) => Array<{ textContent: string; click: () => void }> })('div');
  dom.body.appendChild(rootEl as never);
  const root = createRoot(rootEl as unknown as Element);

  // Silence expected React/logger console noise inside this crash test only via try/finally restoration
  const realConsoleError = console.error;
  console.error = () => undefined;

  try {
    let shouldCrash = true;
    let mountCount = 0;
    let unmountCount = 0;
    let onRetryCalls = 0;

    function FlakyWidget() {
      useEffect(() => {
        mountCount += 1;
        return () => {
          unmountCount += 1;
        };
      }, []);

      if (shouldCrash) {
        throw new Error('Simulated Widget Failure');
      }
      return React.createElement('div', null, 'بخش با موفقیت بازیابی شد');
    }

    await act(async () => {
      root.render(
        React.createElement(
          'div',
          null,
          React.createElement(
            ErrorBoundary,
            {
              variant: 'inline',
              boundaryName: 'MapWidget',
              onRetry: () => {
                onRetryCalls += 1;
              },
              children: React.createElement(FlakyWidget),
            },
          ),
          React.createElement('section', null, 'بخش مستقل سایت کاملاً سالم است'),
        ),
      );
    });

    // Independent sibling continues rendering normally while inline fallback renders in place of crashed widget
    assert.equal(rootEl.textContent.includes('بخش مستقل سایت کاملاً سالم است'), true);
    assert.equal(rootEl.textContent.includes('این بخش با خطای موقت مواجه شد'), true);
    assert.equal(rootEl.textContent.includes('تلاش مجدد'), true);
    assert.equal(rootEl.textContent.includes('بارگذاری مجدد صفحه'), false);

    // Central logger received original error with boundaryName
    const logs = getRecentAppLogs();
    const boundaryLog = logs.find((entry) => entry.context === 'MapWidget');
    assert.ok(boundaryLog, 'Central logger must capture caught ErrorBoundary failure');
    assert.equal(boundaryLog.message, 'Simulated Widget Failure');

    // Recover and click inline retry button -> verifies remount & recovery
    shouldCrash = false;
    const retryBtn = rootEl
      .querySelectorAll('button')
      .find((b) => b.textContent.includes('تلاش مجدد'));
    assert.ok(retryBtn, 'Inline fallback must render retry button');

    await act(async () => {
      retryBtn.click();
    });

    assert.equal(onRetryCalls, 1);
    assert.equal(mountCount, 1, 'FlakyWidget mounts freshly after successful recovery');
    assert.equal(unmountCount, 0);
    assert.equal(rootEl.textContent.includes('بخش با موفقیت بازیابی شد'), true);
    assert.equal(rootEl.textContent.includes('بخش مستقل سایت کاملاً سالم است'), true);

    // Verify full unmount + remount cycle when a healthy component throws later (e.g. click/state update) and recovers
    let crashNow = false;
    let healthyMountCycles = 0;
    let healthyUnmountCycles = 0;
    function RemountProbe() {
      useEffect(() => {
        healthyMountCycles += 1;
        return () => {
          healthyUnmountCycles += 1;
        };
      }, []);
      if (crashNow) throw new Error('Late Crash');
      return React.createElement('span', null, 'probe-ok');
    }

    await act(async () => {
      root.render(
        React.createElement(ErrorBoundary, {
          variant: 'inline',
          boundaryName: 'RemountProbe',
          children: React.createElement(RemountProbe),
        }),
      );
    });
    assert.equal(healthyMountCycles, 1);

    crashNow = true;
    await act(async () => {
      root.render(
        React.createElement(ErrorBoundary, {
          variant: 'inline',
          boundaryName: 'RemountProbe',
          children: React.createElement(RemountProbe),
        }),
      );
    });
    assert.equal(healthyUnmountCycles, 1);
    assert.equal(rootEl.textContent.includes('تلاش مجدد'), true);

    crashNow = false;
    const probeRetryBtn = rootEl
      .querySelectorAll('button')
      .find((b) => b.textContent.includes('تلاش مجدد'))!;
    await act(async () => {
      probeRetryBtn.click();
    });
    assert.equal(healthyMountCycles, 2, 'Retry must increment key and genuinely remount child');
    assert.equal(rootEl.textContent.includes('probe-ok'), true);

    // Fullscreen variant renders fullscreen alert with reload copy
    await act(async () => {
      root.render(
        React.createElement(ErrorBoundary, {
          variant: 'fullscreen',
          boundaryName: 'RootTest',
          title: 'خطای سراسری تست',
          children: React.createElement(() => {
            throw new Error('Fatal Root Crash');
          }),
        }),
      );
    });
    assert.equal(rootEl.textContent.includes('خطای سراسری تست'), true);
    assert.equal(rootEl.textContent.includes('بارگذاری مجدد صفحه'), true);
  } finally {
    console.error = realConsoleError;
    await act(async () => {
      root.unmount();
    });
    dom.restore();
    clearAppLogs();
  }
});

test('T-03 Maps Resilience & NearbyMapSection: removes global console.error monkey-patch, detects quota errors cleanly, and supports local retry', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const mainTsx = fs.readFileSync(path.resolve(process.cwd(), 'src/main.tsx'), 'utf8');

  // 1) No global console.error monkey-patch in src/main.tsx
  assert.equal(/console\.error\s*=/.test(mainTsx), false);
  assert.equal(mainTsx.includes('registerGoogleMapsResilienceHandlers'), true);

  const {
    GMP_QUOTA_EXCEEDED_EVENT,
    isGoogleMapsQuotaError,
    registerGoogleMapsResilienceHandlers,
    reportGoogleMapsError,
  } = await import('../src/lib/mapsResilience');
  const { clearAppLogs, getRecentAppLogs } = await import('../src/lib/logger');

  clearAppLogs();
  const realConsoleError = console.error;
  console.error = () => undefined;

  try {
    // Prepare mock Window event bus
    const listeners: Record<string, Array<(ev: unknown) => void>> = {};
    const dispatched: string[] = [];
    const mockWin = {
      addEventListener(type: string, fn: (ev: unknown) => void) {
        (listeners[type] ??= []).push(fn);
      },
      removeEventListener(type: string, fn: (ev: unknown) => void) {
        listeners[type] = (listeners[type] ?? []).filter((f) => f !== fn);
      },
      dispatchEvent(ev: { type: string }) {
        dispatched.push(ev.type);
        for (const fn of listeners[ev.type] ?? []) fn(ev);
        return true;
      },
    } as unknown as Window & { gm_authFailure?: () => void };

    const consoleBefore = console.error;
    const unregister = registerGoogleMapsResilienceHandlers(mockWin);
    assert.equal(console.error, consoleBefore, 'registerGoogleMapsResilienceHandlers must not monkey-patch console.error');

    // Temporarily bind window to mockWin to verify dispatchQuotaExceededEvent routing
    const g = globalThis as Record<string, unknown>;
    const prevWin = g.window;
    g.window = mockWin;
    try {
      // gm_authFailure triggers quota event
      assert.equal(typeof mockWin.gm_authFailure, 'function');
      mockWin.gm_authFailure?.();
      assert.equal(dispatched.filter((t) => t === GMP_QUOTA_EXCEEDED_EVENT).length, 1);

      // window 'error' with OverQuotaMapError triggers quota event
      for (const fn of listeners.error ?? []) {
        fn({ error: new Error('Google Maps JavaScript API error: OverQuotaMapError') });
      }
      assert.equal(dispatched.filter((t) => t === GMP_QUOTA_EXCEEDED_EVENT).length, 2);

      // unhandledrejection with QuotaExceededError triggers quota event
      for (const fn of listeners.unhandledrejection ?? []) {
        fn({ reason: 'QuotaExceededError: Daily limit exceeded' });
      }
      assert.equal(dispatched.filter((t) => t === GMP_QUOTA_EXCEEDED_EVENT).length, 3);

      // Non-quota error logs without triggering quota exceeded banner
      const netRes = reportGoogleMapsError('NearbyMapSection', new Error('NetworkTimeout'));
      assert.equal(netRes.isQuota, false);
      assert.equal(dispatched.filter((t) => t === GMP_QUOTA_EXCEEDED_EVENT).length, 3);

      assert.equal(isGoogleMapsQuotaError('OverQuotaMapError'), true);
      assert.equal(isGoogleMapsQuotaError(new Error('Normal error')), false);
      assert.ok(getRecentAppLogs().some((e) => e.context.startsWith('GoogleMaps:')));
    } finally {
      unregister();
      if (prevWin === undefined) delete g.window;
      else g.window = prevWin;
    }

    // 2) Render NearbyMapSection in fallback quota-exceeded mode with a configured key and verify local retry button works
    const React = await import('react');
    const { act } = React;
    const { createRoot } = await import('react-dom/client');
    const { NearbyMapSection } = await import('../src/components/home/NearbyMapSection');
    const db = createSeedDatabase();

    const prevMapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY = 'fake-test-maps-key';
    const dom = installNodeDomShim();
    const rootEl = (dom.doc.createElement as (t: string) => { textContent: string; querySelectorAll: (s: string) => Array<{ textContent: string; click: () => void }> })('div');
    dom.body.appendChild(rootEl as never);
    const root = createRoot(rootEl as unknown as Element);

    try {
      let mapRetryCount = 0;
      await act(async () => {
        root.render(
          React.createElement(NearbyMapSection, {
            db,
            quotaExceeded: true,
            onOpenTenant: () => undefined,
            onOpenLocationModal: () => undefined,
            onClearLocationFilter: () => undefined,
            onRetryMap: () => {
              mapRetryCount += 1;
            },
          }),
        );
      });

      assert.equal(rootEl.textContent.includes('سهمیه نقشه گوگل تکمیل شده است'), true);
      const retryMapBtn = rootEl
        .querySelectorAll('button')
        .find((b) => b.textContent.includes('تلاش مجدد نقشه'));
      assert.ok(retryMapBtn, 'Fallback map must expose local retry button when quota/error triggered');

      await act(async () => {
        retryMapBtn.click();
      });
      assert.equal(mapRetryCount, 1);
    } finally {
      await act(async () => {
        root.unmount();
      });
      dom.restore();
      if (prevMapsKey === undefined) delete process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
      else process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY = prevMapsKey;
    }
  } finally {
    console.error = realConsoleError;
    clearAppLogs();
  }
});

test('T-04A Routing & 404: detects unknown, incomplete, extra-segment, and subdomain 404 routes cleanly alongside creative 404 view & Next.js parity', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const { parsePathnameToRoute, resolveUrlToRoute, buildPermalinkPath } = await import('../src/lib/routing');

  // 1) Valid routes preserved
  assert.equal(parsePathnameToRoute('/').view, 'home');
  assert.deepEqual(parsePathnameToRoute('/businesses'), { view: 'businesses' });
  assert.deepEqual(parsePathnameToRoute('/businesses/barber'), { view: 'businesses', categorySlug: 'barber' });
  assert.deepEqual(parsePathnameToRoute('/business/barber'), { view: 'tenant', tenantSlug: 'barber' });
  assert.deepEqual(parsePathnameToRoute('/business/missing-slug'), { view: 'tenant', tenantSlug: 'missing-slug' });
  assert.equal(parsePathnameToRoute('/plans').view, 'plans');
  assert.equal(parsePathnameToRoute('/register-business').view, 'register-business');
  assert.equal(parsePathnameToRoute('/about').view, 'about');
  assert.equal(parsePathnameToRoute('/contact').view, 'contact');
  assert.deepEqual(parsePathnameToRoute('/page/my-guide'), { view: 'custom-page', customPageSlug: 'my-guide' });
  assert.deepEqual(parsePathnameToRoute('/articles'), { view: 'articles' });
  assert.deepEqual(parsePathnameToRoute('/article/my-post'), { view: 'article', articleSlug: 'my-post' });
  assert.equal(parsePathnameToRoute('/panel/customer').view, 'customer');
  assert.equal(parsePathnameToRoute('/panel/manager').view, 'manager');
  assert.equal(parsePathnameToRoute('/panel/admin').view, 'admin');

  // 2) Unknown, incomplete, and extra-segment routes resolve strictly to 'not-found' (never Home)
  for (const badPath of [
    '/unknown',
    '/panel',
    '/panel/',
    '/panel/bad',
    '/panel/admin/extra',
    '/about/extra',
    '/contact/extra',
    '/plans/extra',
    '/register-business/extra',
    '/business/',
    '/business/barber/extra',
    '/businesses/barber/extra',
    '/page/',
    '/page/slug/extra',
    '/article/',
    '/article/slug/extra',
    '/articles/cat/extra',
  ]) {
    const res = parsePathnameToRoute(badPath);
    assert.equal(res.view, 'not-found', `Expected not-found for ${badPath}, got ${res.view}`);
  }
  assert.equal(buildPermalinkPath({ view: 'not-found', requestedPath: '/unknown' }), '/unknown');

  // 3) Subdomain priority: root resolves to tenant, invalid subpath resolves to not-found
  assert.deepEqual(resolveUrlToRoute('/', 'barber.keykhalie.ir'), {
    view: 'tenant',
    tenantSlug: 'barber',
  });
  assert.equal(resolveUrlToRoute('/unknown', 'barber.keykhalie.ir').view, 'not-found');
  assert.deepEqual(resolveUrlToRoute('/about', 'barber.keykhalie.ir'), { view: 'about' });

  // 4) Render Vite NotFoundView with React 19 DOM and test primary + conditional back actions
  const React = await import('react');
  const { act } = React;
  const { createRoot } = await import('react-dom/client');
  const { NotFoundView } = await import('../src/pages/NotFoundView');
  const dom = installNodeDomShim();
  const rootEl = (dom.doc.createElement as (t: string) => { textContent: string; querySelectorAll: (s: string) => Array<{ textContent: string; click: () => void }> })('div');
  dom.body.appendChild(rootEl as never);
  const root = createRoot(rootEl as unknown as Element);

  try {
    let homeClicks = 0;
    let backClicks = 0;
    let dirClicks = 0;
    await act(async () => {
      root.render(
        React.createElement(NotFoundView, {
          requestedPath: '/missing-route',
          canGoBack: true,
          onGoHome: () => { homeClicks += 1; },
          onGoBack: () => { backClicks += 1; },
          onOpenBusinesses: () => { dirClicks += 1; },
        }),
      );
    });
    assert.equal(rootEl.textContent.includes('این ساعت و این صفحه پیدا نشد!'), true);
    assert.equal(rootEl.textContent.includes('/missing-route'), true);
    const buttons = rootEl.querySelectorAll('button');
    const homeBtn = buttons.find((b) => b.textContent.includes('بازگشت به صفحه اصلی'));
    const backBtn = buttons.find((b) => b.textContent.includes('بازگشت به صفحه قبل'));
    const dirBtn = buttons.find((b) => b.textContent.includes('مشاهده کسب‌وکارها'));
    assert.ok(homeBtn && backBtn && dirBtn);
    await act(async () => {
      homeBtn.click();
      backBtn.click();
      dirBtn.click();
    });
    assert.equal(homeClicks, 1);
    assert.equal(backClicks, 1);
    assert.equal(dirClicks, 1);
  } finally {
    await act(async () => {
      root.unmount();
    });
    dom.restore();
  }

  // 5) Next.js blueprint 404 parity
  const nextNotFound = read('deploy/nextjs-blueprint/app/not-found.tsx');
  assert.ok(nextNotFound.includes('۴۰۴'));
  assert.ok(!nextNotFound.includes('dangerouslySetInnerHTML'));
  const nextSlugPage = read('deploy/nextjs-blueprint/app/business/[slug]/page.tsx');
  assert.ok(nextSlugPage.includes("from 'next/navigation'"));
  assert.ok(nextSlugPage.includes('notFound()'));
});

test('T-04B SEO & Canonical: enforces noindex on missing entities/404, aligns subdomain canonicals, prevents Home JSON-LD leakage, and preserves search/hash on initial replaceState', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const {
    resolveSeoMetadata,
    resolveCanonicalOrigin,
    resolveCanonicalUrl,
    buildStructuredJsonLd,
  } = await import('../src/lib/routing');
  const db = createSeedDatabase();

  // 1) Missing entities and not-found MUST receive noindex, nofollow + omitCanonical (never fall back to Home SEO)
  const missingStates = [
    { view: 'not-found' as const, requestedPath: '/unknown' },
    { view: 'tenant' as const, tenantSlug: 'non-existent-tenant' },
    { view: 'businesses' as const, categorySlug: 'non-existent-cat' },
    { view: 'custom-page' as const, customPageSlug: 'non-existent-page' },
    { view: 'article' as const, articleSlug: 'non-existent-article' },
    { view: 'articles' as const, articleCategorySlug: 'دسته-ناموجود' },
  ];

  for (const state of missingStates) {
    const seo = resolveSeoMetadata(db, state);
    assert.equal(seo.robots, 'noindex, nofollow', `Expected noindex for ${JSON.stringify(state)}`);
    assert.equal(seo.omitCanonical, true, `Expected omitCanonical for ${JSON.stringify(state)}`);
    assert.equal(resolveCanonicalUrl(seo, { origin: 'https://keykhalie.ir', hostname: 'keykhalie.ir' }), null);
    const ld = buildStructuredJsonLd(db, state, 'https://keykhalie.ir') as Record<string, unknown>;
    assert.equal(ld['@type'], 'WebPage', `Missing/404 route must emit minimal WebPage JSON-LD, not Home WebApplication`);
  }

  // 2) Valid entities retain index, follow and consistent canonical across root domain & tenant subdomain
  const tenantSeo = resolveSeoMetadata(db, { view: 'tenant', tenantSlug: 'barber' });
  assert.equal(tenantSeo.robots, 'index, follow');
  assert.equal(tenantSeo.omitCanonical, false);
  assert.equal(
    resolveCanonicalOrigin('https://barber.keykhalie.ir', 'barber.keykhalie.ir'),
    'https://keykhalie.ir',
  );
  assert.equal(
    resolveCanonicalUrl(tenantSeo, { origin: 'https://barber.keykhalie.ir', hostname: 'barber.keykhalie.ir' }),
    'https://keykhalie.ir/business/barber',
  );
  assert.equal(
    resolveCanonicalUrl(tenantSeo, { origin: 'https://keykhalie.ir', hostname: 'keykhalie.ir' }),
    'https://keykhalie.ir/business/barber',
  );

  // 3) App.tsx preserves query & hash on initial replaceState and useDocumentSeoSync removes stale canonical on 404
  const appTsx = read('src/App.tsx') + '\n' + read('src/hooks/useDocumentSeoSync.ts');
  assert.ok(appTsx.includes('window.location.search}${window.location.hash}'));
  assert.ok(appTsx.includes('existingCanonical.remove()'));

  // 4) Next.js Blueprint parity checks
  const nextRootPage = read('deploy/nextjs-blueprint/app/page.tsx');
  assert.ok(nextRootPage.includes("canonical: '/'"));
  const nextNotFound = read('deploy/nextjs-blueprint/app/not-found.tsx');
  assert.ok(nextNotFound.includes('index: false'));
  const nextSlugPage = read('deploy/nextjs-blueprint/app/business/[slug]/page.tsx');
  assert.ok(nextSlugPage.includes('tenant.isActive !== false'));
});

test('T-04C Service Worker & Cache: enforces scoped cache cleanup, RSC/private-route bypass, non-clobbered root shell, LRU cap, guaranteed offline fallback, and safe reload guard', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const vm = await import('node:vm');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const swCode = read('public/sw.js');

  // Lightweight faithful CacheStorage + ServiceWorkerGlobalScope harness
  class MockCache {
    entries = new Map<string, Response>();
    private normalizeKey(req: string | Request): string {
      if (typeof req === 'string') {
        return req.startsWith('http') ? new URL(req).pathname + new URL(req).search : req;
      }
      const u = new URL(req.url);
      return u.pathname + u.search;
    }
    async put(req: string | Request, res: Response) {
      this.entries.set(this.normalizeKey(req), res);
    }
    async match(req: string | Request) {
      return this.entries.get(this.normalizeKey(req));
    }
    async delete(req: string | Request) {
      return this.entries.delete(this.normalizeKey(req));
    }
    async keys() {
      return Array.from(this.entries.keys());
    }
    async add(url: string) {
      const resp = await fetchImpl(new Request(`https://keykhalie.ir${url}`));
      if (resp.ok) {
        await this.put(url, resp);
      }
    }
    async addAll(urls: string[]) {
      for (const u of urls) await this.add(u);
    }
  }

  const store = new Map<string, MockCache>();
  const cachesMock = {
    async open(name: string) {
      let cache = store.get(name);
      if (!cache) {
        cache = new MockCache();
        store.set(name, cache);
      }
      return cache;
    },
    async keys() {
      return Array.from(store.keys());
    },
    async delete(name: string) {
      return store.delete(name);
    },
    async match(req: string | Request) {
      for (const cache of store.values()) {
        const hit = await cache.match(req);
        if (hit) return hit;
      }
      return undefined;
    },
  };

  let fetchImpl: (req: Request, init?: RequestInit) => Promise<Response> = async (req) => {
    const u = new URL(req.url);
    return new Response(`<html><body>${u.pathname}</body></html>`, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  };

  const listeners = new Map<string, Array<(ev: unknown) => void>>();
  let skipWaitingCalled = false;
  let claimCalled = false;

  const swScope: Record<string, unknown> = {
    location: { origin: 'https://keykhalie.ir' },
    caches: cachesMock,
    fetch: (req: Request, init?: RequestInit) => fetchImpl(req, init),
    URL,
    Request,
    Response,
    Headers,
    Set,
    Map,
    Promise,
    skipWaiting: async () => {
      skipWaitingCalled = true;
    },
    clients: {
      claim: async () => {
        claimCalled = true;
      },
    },
    addEventListener: (type: string, fn: (ev: unknown) => void) => {
      const list = listeners.get(type) ?? [];
      list.push(fn);
      listeners.set(type, list);
    },
  };
  swScope.self = swScope;

  vm.runInNewContext(swCode, swScope);

  const dispatchWaitUntil = async (type: string, extra: Record<string, unknown> = {}) => {
    const waits: Promise<unknown>[] = [];
    for (const fn of listeners.get(type) ?? []) {
      fn({
        ...extra,
        waitUntil: (p: Promise<unknown>) => waits.push(Promise.resolve(p)),
      });
    }
    await Promise.all(waits);
  };

  const dispatchFetch = (
    urlPath: string,
    opts: { method?: string; mode?: string; headers?: Record<string, string> } = {},
  ): Promise<Response> | null => {
    let responded: Promise<Response> | null = null;
    const req = new Request(`https://keykhalie.ir${urlPath}`, {
      method: opts.method ?? 'GET',
      headers: opts.headers,
    }) as Request & { mode?: string };
    Object.defineProperty(req, 'mode', { value: opts.mode ?? 'cors', configurable: true });
    for (const fn of listeners.get('fetch') ?? []) {
      fn({
        request: req,
        respondWith: (p: Promise<Response> | Response) => {
          responded = Promise.resolve(p);
        },
      });
    }
    return responded;
  };

  // 1) Pre-seed legacy + oversized manifest caches, run install + activate
  const legacyCache = await cachesMock.open('keykhalie-v6-shell');
  await legacyCache.put('/', new Response('legacy'));
  const oldV5Cache = await cachesMock.open('keykhalie-v5-runtime');
  await oldV5Cache.put('/old.js', new Response('old'));
  const manifestCache = await cachesMock.open('keykhalie-tenant-manifests-v1');
  for (let i = 0; i < 35; i += 1) {
    await manifestCache.put(`/kk-manifest/b-${i}.webmanifest`, new Response('{}'));
  }

  await dispatchWaitUntil('install');
  assert.ok(store.has('keykhalie-v6-r2-shell'));
  assert.equal(skipWaitingCalled, false, 'install must not force skipWaiting immediately');

  await dispatchWaitUntil('activate');
  assert.equal(claimCalled, true);
  assert.equal(store.has('keykhalie-v6-shell'), false);
  assert.equal(store.has('keykhalie-v5-runtime'), false);
  assert.equal(store.has('keykhalie-v6-r2-shell'), true);
  assert.equal((await manifestCache.keys()).length, 30, 'tenant manifest cache must trim to max 30');

  // 2) Bypass checks: API, WP REST, Next.js RSC query/headers, _next/data, Authorization
  assert.equal(dispatchFetch('/api/v1/slots'), null);
  assert.equal(dispatchFetch('/wp-json/kk/v1/bootstrap'), null);
  assert.equal(dispatchFetch('/about?_rsc=123ab'), null);
  assert.equal(dispatchFetch('/_next/data/build-1/index.json'), null);
  assert.equal(dispatchFetch('/about', { headers: { rsc: '1' } }), null);
  assert.equal(dispatchFetch('/about', { headers: { 'next-router-prefetch': '1' } }), null);
  assert.equal(dispatchFetch('/about', { headers: { authorization: 'Bearer abc' } }), null);

  // 3) Online navigation to /about MUST NOT clobber '/' in APP_SHELL_CACHE
  fetchImpl = async (req) => {
    const p = new URL(req.url).pathname;
    return new Response(`<html><body>PAGE:${p}</body></html>`, {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  };
  const homeNavResp = await dispatchFetch('/', { mode: 'navigate' })!;
  assert.equal(await homeNavResp.text(), '<html><body>PAGE:/</body></html>');

  const aboutNavResp = await dispatchFetch('/about', { mode: 'navigate' })!;
  assert.equal(await aboutNavResp.text(), '<html><body>PAGE:/about</body></html>');
  await new Promise((r) => setTimeout(r, 15));

  const shellCache = await cachesMock.open('keykhalie-v6-r2-shell');
  const cachedRootAfterAbout = await shellCache.match('/');
  assert.ok(cachedRootAfterAbout);
  assert.equal(await cachedRootAfterAbout.clone().text(), '<html><body>PAGE:/</body></html>');

  // 4) Private /panel/user navigation MUST NEVER be stored in shell or runtime cache
  let lastFetchCacheMode: RequestCache | undefined;
  fetchImpl = async (_req, init) => {
    lastFetchCacheMode = init?.cache;
    return new Response('<html><body>PRIVATE PANEL</body></html>', {
      status: 200,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  };
  const panelResp = await dispatchFetch('/panel/user', { mode: 'navigate' })!;
  assert.equal(lastFetchCacheMode, 'no-store');
  assert.equal(await panelResp.text(), '<html><body>PRIVATE PANEL</body></html>');
  await new Promise((r) => setTimeout(r, 15));
  const runtimeCache = await cachesMock.open('keykhalie-v6-r2-runtime');
  assert.equal(await runtimeCache.match('/panel/user'), undefined);

  // 5) Offline navigation: returns cached shell if '/' exists, OR guaranteed 503 HTML fallback when ALL caches empty
  fetchImpl = async () => {
    throw new Error('offline');
  };
  const offlineFallbackWithShell = await dispatchFetch('/uncached-route', { mode: 'navigate' })!;
  assert.equal(offlineFallbackWithShell.status, 200);
  assert.equal(await offlineFallbackWithShell.clone().text(), '<html><body>PAGE:/</body></html>');

  await shellCache.delete('/');
  const offlineEmptyCacheResp = await dispatchFetch('/uncached-route', { mode: 'navigate' })!;
  assert.ok(offlineEmptyCacheResp instanceof Response);
  assert.equal(offlineEmptyCacheResp.status, 503);
  assert.ok((await offlineEmptyCacheResp.text()).includes('اتصال اینترنت برقرار نیست'));

  // 6) Runtime cache LRU cap enforcement (MAX_RUNTIME_CACHE_ENTRIES = 80)
  fetchImpl = async (req) =>
    new Response(`console.log("${new URL(req.url).pathname}")`, {
      status: 200,
      headers: { 'Content-Type': 'application/javascript' },
    });
  for (let i = 0; i < 85; i += 1) {
    const resp = await dispatchFetch(`/assets/chunk-${i}.js`)!;
    assert.equal(resp.status, 200);
  }
  await new Promise((r) => setTimeout(r, 25));
  assert.ok((await runtimeCache.keys()).length <= 80, 'runtime cache must enforce 80-entry cap');

  // 7) Safe Service Worker reload guard (src/lib/swLifecycle.ts + src/main.tsx)
  const { shouldDeferSwReload } = await import('../src/lib/swLifecycle');
  assert.equal(shouldDeferSwReload({ pathname: '/' }), false);
  assert.equal(shouldDeferSwReload({ pathname: '/businesses' }), false);
  assert.equal(shouldDeferSwReload({ pathname: '/panel/admin' }), true);
  assert.equal(shouldDeferSwReload({ pathname: '/register-business' }), true);
  assert.equal(shouldDeferSwReload({ pathname: '/', activeTagName: 'INPUT' }), true);
  assert.equal(shouldDeferSwReload({ pathname: '/', activeTagName: 'TEXTAREA' }), true);
  assert.equal(shouldDeferSwReload({ pathname: '/', activeIsContentEditable: true }), true);
  assert.equal(shouldDeferSwReload({ pathname: '/', hasOpenModal: true }), true);

  const mainTsx = read('src/main.tsx');
  assert.ok(mainTsx.includes('shouldDeferSwReload'));
  assert.ok(mainTsx.includes('kk:sw-update-pending'));
});

test('T-04D GSAP & Animations: wraps tweens in gsap.context with revert cleanup, scopes HowItWorksStrip ResizeObserver, and gates BusinessStreetShowcase rAF on visibility/idle/reduced-motion', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) Static contract checks ensuring scoped GSAP cleanup and no global document.body ResizeObserver
  const featuresSrc = read('src/components/home/FeaturesTabShowcase.tsx');
  assert.equal((featuresSrc.match(/gsap\.context\(/g) ?? []).length, 2);
  assert.equal((featuresSrc.match(/ctx\.revert\(\)/g) ?? []).length, 2);

  const howSrc = read('src/components/home/HowItWorksStrip.tsx');
  assert.ok(!howSrc.includes('observe(document.body)'), 'HowItWorksStrip must not observe global document.body');
  assert.ok(howSrc.includes('scopedRo.observe(sectionEl)'));
  assert.ok(howSrc.includes('scopedRo.observe(track)'));

  const streetSrc = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(streetSrc.includes('needsAnimationFrame'));
  assert.ok(streetSrc.includes('isStreetVisibleRef'));
  assert.ok(streetSrc.includes('prefersReducedRef'));

  // 2) Real React 19 mount/unmount & rapid tab switching on FeaturesTabShowcase & HowItWorksStrip under reduced motion
  const React = await import('react');
  const { act } = React;
  const { createRoot } = await import('react-dom/client');
  const { FeaturesTabShowcase } = await import('../src/components/home/FeaturesTabShowcase');
  const { HowItWorksStrip } = await import('../src/components/home/HowItWorksStrip');

  const dom = installNodeDomShim();
  const winObj = globalThis.window as unknown as {
    matchMedia?: unknown;
    setInterval: typeof setInterval;
    clearInterval: typeof clearInterval;
  };
  const origMatchMedia = winObj.matchMedia;
  winObj.matchMedia = () => ({
    matches: true,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });

  const rootEl = (dom.doc.createElement as (t: string) => HTMLElement)('div');
  dom.body.appendChild(rootEl as never);
  const root = createRoot(rootEl as unknown as Element);

  let intervalCount = 0;
  let clearIntervalCount = 0;
  const origSetInterval = winObj.setInterval;
  const origClearInterval = winObj.clearInterval;
  winObj.setInterval = ((fn: TimerHandler, ms?: number) => {
    intervalCount += 1;
    return origSetInterval(fn, ms);
  }) as typeof setInterval;
  winObj.clearInterval = ((id: number) => {
    clearIntervalCount += 1;
    return origClearInterval(id);
  }) as typeof clearInterval;

  try {
    await act(async () => {
      root.render(React.createElement(FeaturesTabShowcase));
    });
    // Under prefers-reduced-motion: reduce, auto-carousel interval must NOT run
    assert.equal(intervalCount, 0, 'FeaturesTabShowcase must not start auto-cycle timer under reduced motion');
    assert.equal(clearIntervalCount, 0);

    // Rapid unmount & remount must never throw or leak intervals
    await act(async () => {
      root.render(React.createElement(HowItWorksStrip));
    });
    assert.ok(rootEl.textContent?.includes('در ۴ قدم ساده'));

    await act(async () => {
      root.unmount();
    });
  } finally {
    winObj.setInterval = origSetInterval;
    winObj.clearInterval = origClearInterval;
    winObj.matchMedia = origMatchMedia;
    dom.restore();
  }
});

test('T-04E Three.js & WebGL: disposes RoomEnvironment and materials, supports reduced-motion static pose, handles context loss/restore, caps mobile DPR/shadows, and falls back gracefully without WebGL', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const pedSrc = read('src/components/home/StreetPedestrian3D.tsx');
  assert.ok(pedSrc.includes('roomEnv.dispose()'), 'RoomEnvironment must be disposed immediately after PMREM bake');
  assert.ok(pedSrc.includes('matInkOutline.dispose()'), 'matInkOutline must be disposed on unmount');
  assert.ok(pedSrc.includes('webglcontextlost'), 'Must handle webglcontextlost');
  assert.ok(pedSrc.includes('webglcontextrestored'), 'Must handle webglcontextrestored');
  assert.ok(pedSrc.includes('renderStaticPose'), 'Must render single static pose for prefers-reduced-motion');
  assert.ok(pedSrc.includes("reducedMq?.addEventListener?.('change', onReducedMotionChange)"));
  assert.ok(pedSrc.includes("window.innerWidth < 768 ? 1.5 : 2"), 'Mobile DPR must be capped cleanly');
  assert.ok(pedSrc.includes("window.innerWidth < 768 ? 256 : 512"), 'Mobile shadow map size must be scaled down');

  const streetSrc = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(streetSrc.includes('boundaryName="StreetPedestrian3D"'));

  // Real React 19 mount test in Node DOM without WebGL: must not throw and must switch to null fallback cleanly
  const React = await import('react');
  const { act } = React;
  const { createRoot } = await import('react-dom/client');
  const { StreetPedestrian3D } = await import('../src/components/home/StreetPedestrian3D');

  const dom = installNodeDomShim();
  const rootEl = (dom.doc.createElement as (t: string) => HTMLElement)('div');
  dom.body.appendChild(rootEl as never);
  const root = createRoot(rootEl as unknown as Element);

  try {
    await act(async () => {
      root.render(
        React.createElement(StreetPedestrian3D, {
          isWalking: false,
          walkHeading: -1,
          isLookingAtShop: false,
          isNight: false,
        }),
      );
    });
    // In Node without WebGL2 context, catch sets webglUnavailable -> renders null cleanly
    assert.equal(rootEl.children.length, 0);
  } finally {
    await act(async () => {
      root.unmount();
    });
    dom.restore();
  }
});

test('Package 1 UI/UX: Web Audio always-on sound engine safety, Navbar clean header without mute toggle, View Transition theme wave, and HomeView blur-beam-spotlight', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) SSR no-op safety in pure Node (without window)
  const {
    isSoundEnabled,
    setSoundEnabled,
    toggleSoundEnabled,
    subscribeSoundPreference,
    playUiSound,
  } = await import('../src/lib/soundEffects');
  assert.doesNotThrow(() => playUiSound('tap'));
  assert.doesNotThrow(() => playUiSound('success'));

  // 2) Always-on audio engine under DOM shim (never mutes)
  const dom = installNodeDomShim();
  try {
    const events: boolean[] = [];
    const unsub = subscribeSoundPreference((v) => events.push(v));
    setSoundEnabled(false);
    assert.equal(isSoundEnabled(), true);
    assert.equal(toggleSoundEnabled(), true);
    setSoundEnabled(true);
    assert.equal(isSoundEnabled(), true);
    assert.deepEqual(events, [true, true]);
    unsub();
  } finally {
    dom.restore();
  }

  // 3) UI & CSS contract wiring checks
  const navbarSrc = read('src/components/layout/Navbar.tsx');
  assert.ok(!navbarSrc.includes('toggleSoundEnabled'));
  assert.ok(!navbarSrc.includes('قطع افکت‌های صدایی'));

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('startViewTransition'));
  assert.ok(appSrc.includes('playUiSound'));

  const homeSrc = read('src/pages/HomeView.tsx');
  assert.ok(homeSrc.includes('kk-hero-blur-line'));
  assert.ok(homeSrc.includes('kk-btn-beam'));
  assert.ok(homeSrc.includes('kk-spotlight-card'));

  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('::view-transition-new(root)'));
  assert.ok(cssSrc.includes('.kk-hero-blur-line'));
  assert.ok(cssSrc.includes('.kk-spotlight-card'));
});

test('Package 2 UI/UX: Iran phone formatting/operator detection, segmented OtpInput, AuthModal split showcase, directional wizard & sandbox OTP gating', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1) Pure functional checks for phoneFormat helpers
  const {
    normalizeDigitsToEnglish,
    extractNormalizedIranPhoneInput,
    isValidIranMobile,
    formatIranMobileDisplay,
    detectIranOperator,
  } = await import('../src/lib/phoneFormat');

  assert.equal(normalizeDigitsToEnglish('۰۹۱۲۳۴۵۶۷۸۹'), '09123456789');
  assert.equal(normalizeDigitsToEnglish('٠٩٣٥١١١٢٢٣٣'), '09351112233');
  assert.equal(extractNormalizedIranPhoneInput('+98 912 345 6789'), '09123456789');
  assert.equal(extractNormalizedIranPhoneInput('00989351112233'), '09351112233');
  assert.equal(extractNormalizedIranPhoneInput('User.Name@Example.com'), 'User.Name@Example.com');
  assert.equal(isValidIranMobile('۰۹۱۲۳۴۵۶۷۸۹'), true);
  assert.equal(isValidIranMobile('0912345'), false);
  assert.equal(formatIranMobileDisplay('09123456789'), '0912 345 6789');
  assert.equal(formatIranMobileDisplay('09123456789', true), '0912 ••• 6789');
  assert.equal(detectIranOperator('۰۹۱۲۳۴۵۶۷۸۹')?.name, 'همراه اول');
  assert.equal(detectIranOperator('09351112233')?.name, 'ایرانسل');
  assert.equal(detectIranOperator('09211112233')?.name, 'رایتل');
  assert.equal(detectIranOperator('09981112233')?.name, 'شاتل موبایل');
  assert.equal(detectIranOperator('091'), null);

  // 2) Render check for OtpInput under Node DOM shim
  const dom = installNodeDomShim();
  const React = await import('react');
  const { act } = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { OtpInput } = await import('../src/components/ui/OtpInput');

  const rootEl = (dom.doc.createElement as (t: string) => HTMLElement)('div');
  dom.body.appendChild(rootEl as never);
  const root = createRoot(rootEl as unknown as Element);

  try {
    await act(async () => {
      root.render(
        React.createElement(OtpInput, {
          value: '12345',
          onChange: () => {},
          status: 'idle',
          resendSeconds: 60,
          onResend: () => {},
        }),
      );
    });
    const inputs = rootEl.querySelectorAll('input');
    const svgs = rootEl.querySelectorAll('svg');
    assert.equal(inputs.length, 5);
    assert.deepEqual(
      Array.from(inputs).map((inp) => inp.value),
      ['۱', '۲', '۳', '۴', '۵'],
    );
    assert.equal(inputs[0]?.getAttribute('aria-label'), 'رقم ۱ کد تایید');
    assert.ok((rootEl.textContent ?? '').includes('ارسال مجدد کد تا'));
    assert.ok(svgs.length >= 1);
  } finally {
    await act(async () => {
      root.unmount();
    });
    dom.restore();
  }

  // 3) AuthModal, OtpInput & CSS motion contracts
  const otpSrc = read('src/components/ui/OtpInput.tsx');
  assert.ok(otpSrc.includes("autoComplete={idx === 0 ? 'one-time-code' : 'off'}"));
  assert.ok(otpSrc.includes('kk-otp-digit-pop'));
  assert.ok(otpSrc.includes('kk-shake'));
  assert.ok(otpSrc.includes("playUiSound('key'"));

  const authSrc = read('src/components/auth/AuthModal.tsx');
  assert.ok(!authSrc.includes('quickAccounts'));
  assert.ok(authSrc.includes('isPreviewSandbox = !isWordPressApiEnabled()'));
  assert.ok(authSrc.includes('kk-modal-beam'));
  assert.ok(authSrc.includes('authStep3dVariants'));
  assert.ok(authSrc.includes('AnimatePresence'));
  assert.ok(authSrc.includes('<OtpInput'));
  assert.ok(authSrc.includes('<RegistrationSuccessScreen'));
  assert.ok(authSrc.includes('detectIranOperator'));
  assert.ok(authSrc.includes('evaluatePasswordStrength'));
  assert.ok(authSrc.includes("playUiSound('error')"));
  assert.ok(authSrc.includes("playUiSound('success')"));

  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('.kk-modal-beam'));
  assert.ok(cssSrc.includes('.kk-step-forward'));
  assert.ok(cssSrc.includes('.kk-otp-digit-pop'));
  assert.ok(cssSrc.includes('.kk-shake'));
});

test('Package 3 UI/UX: StatefulButton phase rendering, Command Palette GlobalSearchModal, RTL MobileBookingLab step slides & booking/contact CTA wiring', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) StatefulButton DOM phase rendering (idle -> loading -> success -> error)
  const dom = installNodeDomShim();
  const React = await import('react');
  const { act } = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { StatefulButton } = await import('../src/components/ui/StatefulButton');

  const rootEl = (dom.doc.createElement as (t: string) => HTMLElement)('div');
  dom.body.appendChild(rootEl as never);
  const root = createRoot(rootEl as unknown as Element);

  try {
    await act(async () => {
      root.render(
        React.createElement(StatefulButton, { status: 'idle', children: 'تایید رزرو' }),
      );
    });
    assert.ok((rootEl.textContent ?? '').includes('تایید رزرو'));

    await act(async () => {
      root.render(
        React.createElement(StatefulButton, {
          status: 'loading',
          loadingLabel: 'در حال ارسال...',
          children: 'تایید رزرو',
        }),
      );
    });
    const loadingBtn = rootEl.querySelectorAll('button')[0];
    assert.equal(loadingBtn?.getAttribute('aria-busy'), 'true');
    assert.ok((rootEl.textContent ?? '').includes('در حال ارسال...'));

    await act(async () => {
      root.render(
        React.createElement(StatefulButton, {
          status: 'success',
          successLabel: 'ثبت شد',
          children: 'تایید رزرو',
        }),
      );
    });
    assert.ok((rootEl.textContent ?? '').includes('ثبت شد'));

    await act(async () => {
      root.render(
        React.createElement(StatefulButton, {
          status: 'error',
          errorLabel: 'خطا در ثبت',
          children: 'تایید رزرو',
        }),
      );
    });
    assert.ok((rootEl.textContent ?? '').includes('خطا در ثبت'));
  } finally {
    await act(async () => {
      root.unmount();
    });
    dom.restore();
  }

  // 2) Command Palette GlobalSearchModal contracts
  const searchSrc = read('src/components/layout/GlobalSearchModal.tsx');
  assert.ok(searchSrc.includes('ArrowDown'));
  assert.ok(searchSrc.includes('ArrowUp'));
  assert.ok(searchSrc.includes("e.key === 'Enter'"));
  assert.ok(searchSrc.includes("e.key === 'Escape'"));
  assert.ok(searchSrc.includes('role="listbox"'));
  assert.ok(searchSrc.includes('role="option"'));
  assert.ok(searchSrc.includes('kk-modal-beam'));
  assert.ok(searchSrc.includes("playUiSound('key'"));

  // 3) MobileBookingLab RTL directional 3D slides & audio feedback
  const labSrc = read('src/components/booking/MobileBookingLab.tsx');
  assert.ok(labSrc.includes('h-[296px]'));
  assert.ok(labSrc.includes('bookingStepVariants'));
  assert.ok(labSrc.includes('AnimatePresence'));
  assert.ok(labSrc.includes("playUiSound('progress'"));
  assert.ok(labSrc.includes("playUiSound('success')"));

  // 4) ContactView & TenantProfileView StatefulButton wiring + Ctrl+K audio in App/Navbar
  const contactSrc = read('src/pages/ContactView.tsx');
  assert.ok(contactSrc.includes('<StatefulButton'));
  const tenantSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(tenantSrc.includes('<StatefulButton'));
  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes("playUiSound(prev ? 'close' : 'open')"));
  const navSrc = read('src/components/layout/Navbar.tsx');
  assert.ok(navSrc.includes("playUiSound('open')"));
});

test('Phase 1 Motion & Spatial Audio: LazyMotion/MotionPortalModal exits, always-on spatial AudioDirector, and portal sound wiring', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) AudioDirector extended sound palette & safety
  const { installAudioAutoUnlock, playUiSound } = await import('../src/lib/soundEffects');
  assert.equal(typeof installAudioAutoUnlock, 'function');
  const effects = [
    'tap',
    'switch',
    'open',
    'close',
    'drawer-open',
    'drawer-close',
    'accordion',
    'key',
    'lock-in',
    'scribble-tick',
    'pentatonic',
    'lamp',
    'footstep',
    'progress',
    'tick-roll',
    'success',
    'error',
  ] as const;
  for (const fx of effects) {
    assert.doesNotThrow(() =>
      playUiSound(fx, { stepIndex: 2, pan: -0.4, progressRatio: 0.65, force: true }),
    );
  }

  // 2) Motion tokens & MotionPrimitives contracts
  const tokens = await import('../src/lib/motionTokens');
  assert.ok(Array.isArray(tokens.KK_EASE_OUT) && tokens.KK_EASE_OUT.length === 4);
  assert.equal(tokens.KK_SPRING_MODAL.type, 'spring');

  const motionPrimitivesSrc = read('src/components/ui/MotionPrimitives.tsx');
  assert.ok(motionPrimitivesSrc.includes('LazyMotion'));
  assert.ok(motionPrimitivesSrc.includes('domAnimation'));
  assert.ok(motionPrimitivesSrc.includes('MotionConfig reducedMotion="user"'));
  assert.ok(motionPrimitivesSrc.includes('AnimatePresence'));
  assert.ok(motionPrimitivesSrc.includes('data-motion-portal="true"'));

  const soundSrc = read('src/lib/soundEffects.ts');
  assert.ok(soundSrc.includes('createStereoPanner'));
  assert.ok(soundSrc.includes('MAX_ACTIVE_VOICES'));
  assert.ok(soundSrc.includes('installAudioAutoUnlock'));

  // 3) Root wiring, lazy modal retention, and portal upgrades
  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('<MotionRoot>'));
  assert.ok(appSrc.includes('installAudioAutoUnlock'));
  assert.ok(appSrc.includes('everLocationOpen'));
  assert.ok(appSrc.includes('everSearchOpen'));

  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('.kk-modal-backdrop:not([data-motion-portal="true"])'));

  for (const file of [
    'src/components/ui/ConfirmDialog.tsx',
    'src/components/booking/BookingAlertsDrawer.tsx',
    'src/components/tenant/TenantShareModal.tsx',
    'src/components/layout/GlobalSearchModal.tsx',
    'src/components/layout/LocationSearchModal.tsx',
    'src/components/manager/CustomerCrmTab.tsx',
    'src/components/auth/AuthModal.tsx',
    'src/components/booking/CafeFloorPlanPicker.tsx',
    'src/components/layout/MobilePanelNav.tsx',
  ]) {
    assert.ok(
      read(file).includes('MotionPortalModal'),
      `${file} should wrap overlay in MotionPortalModal for real enter/exit animations`,
    );
  }

  assert.ok(read('src/components/ui/ToastHost.tsx').includes('AnimatePresence'));
  assert.ok(read('src/components/home/FaqSection.tsx').includes("playUiSound('accordion')"));
  assert.ok(read('src/components/layout/FloatingQuickAction.tsx').includes("playUiSound(v ? 'drawer-close' : 'drawer-open'"));
  assert.ok(read('src/components/layout/Navbar.tsx').includes("playUiSound('drawer-open')"));

  // 4) Runtime render sanity for MotionRoot + ToastHost in Node DOM shim
  const dom = installNodeDomShim();
  const React = await import('react');
  const { act } = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { MotionRoot } = await import('../src/components/ui/MotionPrimitives');
  const { ToastHost } = await import('../src/components/ui/ToastHost');

  const rootEl = (dom.doc.createElement as (t: string) => HTMLElement)('div');
  dom.body.appendChild(rootEl as never);
  const root = createRoot(rootEl as unknown as Element);
  try {
    await act(async () => {
      root.render(
        React.createElement(
          MotionRoot,
          null,
          React.createElement(ToastHost, {
            toasts: [{ id: 't1', text: 'تایید شد', type: 'success' }],
            onDismiss: () => {},
          }),
        ),
      );
    });
    assert.ok((rootEl.textContent ?? '').includes('تایید شد'));
  } finally {
    await act(async () => {
      root.unmount();
    });
    dom.restore();
  }
});

test('Phase 2 Motion & Audio: RhythmicPhoneInput, morphing layoutId tabs, 3D AnimatePresence steps, and PerforatedTicketCard burst', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1) Component contract wiring checks
  const authSrc = read('src/components/auth/AuthModal.tsx');
  assert.ok(authSrc.includes('<RhythmicPhoneInput'));
  assert.ok(authSrc.includes('layoutId="kk-auth-mode-pill"'));
  assert.ok(authSrc.includes('layoutId="kk-auth-method-pill"'));
  assert.ok(authSrc.includes('perspective: 960'));
  assert.ok(authSrc.includes('rotateY'));

  const labSrc = read('src/components/booking/MobileBookingLab.tsx');
  assert.ok(labSrc.includes('perspective: 920'));
  assert.ok(labSrc.includes('rotateY'));
  assert.ok(labSrc.includes("playUiSound('progress'"));

  const profileSrc =
    read('src/pages/TenantProfileView.tsx') +
    '\n' +
    read('src/components/booking/TenantReceiptModal.tsx');
  assert.ok(profileSrc.includes('<ReceiptFlipPass') || profileSrc.includes('<PerforatedTicketCard'));
  assert.ok(read('src/components/booking/ReceiptFlipPass.tsx').includes('<ConfirmationBurstEmblem'));
  assert.ok(profileSrc.includes('<MotionPortalModal'));

  const regSuccessSrc = read('src/components/auth/RegistrationSuccessScreen.tsx');
  assert.ok(regSuccessSrc.includes('kk-check-path'));
  assert.ok(regSuccessSrc.includes("playUiSound('lock-in'"));

  // 2) Runtime render checks for RhythmicPhoneInput + PerforatedTicketCard under MotionRoot
  const dom = installNodeDomShim();
  const React = await import('react');
  const { act } = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { MotionRoot } = await import('../src/components/ui/MotionPrimitives');
  const { RhythmicPhoneInput } = await import('../src/components/auth/RhythmicPhoneInput');
  const {
    ConfirmationBurstEmblem,
    PerforatedTicketCard,
  } = await import('../src/components/booking/ConfirmationBurstTicket');

  const rootEl = (dom.doc.createElement as (t: string) => HTMLElement)('div');
  dom.body.appendChild(rootEl as never);
  const root = createRoot(rootEl as unknown as Element);

  try {
    await act(async () => {
      root.render(
        React.createElement(
          MotionRoot,
          null,
          React.createElement(RhythmicPhoneInput, {
            label: 'شماره موبایل',
            value: '09123456789',
            onChange: () => {},
          }),
        ),
      );
    });
    assert.ok((rootEl.textContent ?? '').includes('همراه اول'));
    assert.ok((rootEl.textContent ?? '').includes('تکمیل شد'));

    // Email mode with allowEmail never renders the mobile digit matrix
    const emailEl = (dom.doc.createElement as (t: string) => HTMLElement)('div');
    dom.body.appendChild(emailEl as never);
    const emailRoot = createRoot(emailEl as unknown as Element);
    try {
      await act(async () => {
        emailRoot.render(
          React.createElement(
            MotionRoot,
            null,
            React.createElement(RhythmicPhoneInput, {
              label: 'شماره موبایل یا ایمیل',
              value: 'ali@example.com',
              allowEmail: true,
              onChange: () => {},
            }),
          ),
        );
      });
      assert.ok(!(emailEl.textContent ?? '').includes('تکمیل شد'));
      assert.ok(!(emailEl.textContent ?? '').includes('همراه اول'));
    } finally {
      await act(async () => {
        emailRoot.unmount();
      });
    }

    await act(async () => {
      root.render(
        React.createElement(
          MotionRoot,
          null,
          React.createElement(PerforatedTicketCard, {
            header: React.createElement(ConfirmationBurstEmblem, { size: 'md' }),
            body: React.createElement('div', null, 'بلیت رزرو تایید شد'),
          }),
        ),
      );
    });
    assert.ok((rootEl.textContent ?? '').includes('بلیت رزرو تایید شد'));
  } finally {
    await act(async () => {
      root.unmount();
    });
    dom.restore();
  }
});

test('Phase 3 Motion & Audio: ScrollJourneyBeam, HomeView per-section ScrollChoreography, HowItWorksStrip scribble/pentatonic cues, and BusinessStreetShowcase gated lamp/footsteps', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) MotionPrimitives ScrollJourneyBeam + ScrollChoreography contracts
  const motionSrc = read('src/components/ui/MotionPrimitives.tsx');
  assert.ok(motionSrc.includes('ScrollJourneyBeam'));
  assert.ok(motionSrc.includes('useScroll()'));
  assert.ok(motionSrc.includes('useSpring(scrollYProgress'));
  assert.ok(motionSrc.includes('ScrollChoreography'));
  assert.ok(motionSrc.includes("transformOrigin: 'right center'"));

  const navbarSrc = read('src/components/layout/Navbar.tsx');
  assert.ok(navbarSrc.includes('<ScrollJourneyBeam'));

  // 2) HomeView keeps hero immediate (LCP) and wraps below-the-fold sections cleanly
  const homeSrc = read('src/pages/HomeView.tsx');
  assert.ok(homeSrc.includes('variant="map-emerge"'));
  assert.ok(homeSrc.includes('variant="board-glide"'));
  assert.ok(homeSrc.includes('variant="spotlight-rise"'));
  assert.ok(homeSrc.includes('variant="showcase-stage"'));
  assert.ok(homeSrc.includes('variant="faq-unfold"'));
  assert.ok(homeSrc.includes('variant="cta-lift"'));
  assert.ok(!homeSrc.includes('kk-box-sub'));

  // 3) HowItWorksStrip plays scribble-tick & pentatonic strictly on deliberate step clicks while preserving T-04D contracts
  const howSrc = read('src/components/home/HowItWorksStrip.tsx');
  assert.ok(howSrc.includes('audioArmedRef'));
  assert.ok(howSrc.includes("idx === 0 ? 'scribble-tick' : 'pentatonic'"));
  assert.ok(!howSrc.includes('observe(document.body)'));

  // 4) BusinessStreetShowcase keeps passive scroll quiet and plays lamp relay on explicit shop click
  const streetSrc = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(streetSrc.includes("playUiSound('lamp'"));
  assert.ok(streetSrc.includes('isStreetVisibleRef.current'));
  assert.ok(streetSrc.includes('prefersReducedRef.current'));
  assert.ok(streetSrc.includes('document.hidden'));

  // 5) Runtime render checks under MotionRoot with ScrollJourneyBeam & ScrollChoreography
  const React = await import('react');
  const { act } = React;
  const { createRoot } = await import('react-dom/client');
  const {
    MotionRoot,
    ScrollJourneyBeam,
    ScrollChoreography,
  } = await import('../src/components/ui/MotionPrimitives');
  const { HowItWorksStrip } = await import('../src/components/home/HowItWorksStrip');
  const { BusinessStreetShowcase } = await import('../src/components/home/BusinessStreetShowcase');
  const { createSeedDatabase } = await import('../src/data/seed');

  const dom = installNodeDomShim();
  const winObj = globalThis.window as unknown as {
    matchMedia?: unknown;
    addEventListener?: unknown;
    removeEventListener?: unknown;
  };
  const docObj = dom.doc as unknown as {
    addEventListener?: unknown;
    removeEventListener?: unknown;
  };
  const origMatchMedia = winObj.matchMedia;
  const origWinAdd = winObj.addEventListener;
  const origWinRem = winObj.removeEventListener;
  const origDocAdd = docObj.addEventListener;
  const origDocRem = docObj.removeEventListener;
  winObj.matchMedia = () => ({
    matches: true,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  winObj.addEventListener = () => undefined;
  winObj.removeEventListener = () => undefined;
  docObj.addEventListener = () => undefined;
  docObj.removeEventListener = () => undefined;

  const rootEl = (dom.doc.createElement as (t: string) => HTMLElement)('div');
  dom.body.appendChild(rootEl as never);
  const root = createRoot(rootEl as unknown as Element);

  try {
    await act(async () => {
      root.render(
        React.createElement(
          MotionRoot,
          null,
          React.createElement(ScrollJourneyBeam, null),
          React.createElement(ScrollChoreography, {
            variant: 'map-emerge',
            revealSound: 'open',
            children: React.createElement('div', null, 'بخش تست اسکرول'),
          }),
          React.createElement(HowItWorksStrip, null),
          React.createElement(BusinessStreetShowcase, {
            categories: createSeedDatabase().categories.slice(0, 3),
            businessCountByCategory: {},
            onSelectCategory: () => {},
          }),
        ),
      );
    });
    const divs = (rootEl as unknown as {
      querySelectorAll: (s: string) => Array<{ getAttribute: (k: string) => string | null }>;
    }).querySelectorAll('div');
    assert.ok(divs.some((el) => el.getAttribute('data-scroll-journey-beam') === 'true'));
    assert.ok(divs.some((el) => el.getAttribute('data-scroll-choreography') === 'map-emerge'));
    assert.ok((rootEl.textContent ?? '').includes('در ۴ قدم ساده'));
    assert.ok((rootEl.textContent ?? '').includes('بخش تست اسکرول'));
    assert.ok((rootEl.textContent ?? '').includes('هر کسب‌وکاری که بخوای'));
  } finally {
    await act(async () => {
      root.unmount();
    });
    winObj.matchMedia = origMatchMedia;
    winObj.addEventListener = origWinAdd;
    winObj.removeEventListener = origWinRem;
    docObj.addEventListener = origDocAdd;
    docObj.removeEventListener = origDocRem;
    dom.restore();
  }
});

test('Phase 4 Data Motion & Tactile Polish: RollingNumberTicker, AnimatedProgressBar, desktop 3D tilt & magnetic CTA', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1) DataMotionPrimitives contracts: GPU scaleX/scaleY, reduced-motion guard, tick-roll & pitch-scaled progress cues
  const dataMotionSrc = read('src/components/ui/DataMotionPrimitives.tsx');
  assert.ok(dataMotionSrc.includes('export function RollingNumberTicker'));
  assert.ok(dataMotionSrc.includes('export function AnimatedProgressBar'));
  assert.ok(dataMotionSrc.includes('prefersReducedMotion'));
  assert.ok(dataMotionSrc.includes("playUiSound('tick-roll'"));
  assert.ok(dataMotionSrc.includes("playUiSound('progress'"));
  assert.ok(dataMotionSrc.includes('scaleX'));
  assert.ok(dataMotionSrc.includes('scaleY'));

  // 2) MotionPrimitives exports desktop-only tilt & magnetic hooks gated on (hover: hover) and (pointer: fine)
  const motionSrc = read('src/components/ui/MotionPrimitives.tsx');
  assert.ok(motionSrc.includes('export function useDesktopTilt'));
  assert.ok(motionSrc.includes('export function useMagneticPull'));
  assert.ok(motionSrc.includes('(hover: hover) and (pointer: fine)'));

  // 3) index.css defines tilt/magnetic desktop rules and reduced-motion resets
  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('.kk-tilt-card'));
  assert.ok(cssSrc.includes('.kk-magnetic-cta'));
  assert.ok(cssSrc.includes('prefers-reduced-motion: reduce'));

  // 4) Analytics, Manager, Admin, Plans, Showcase & Home wiring + AGENTS.md zero-nested-box check
  const analyticsSrc = read('src/components/manager/AnalyticsReportTab.tsx');
  assert.ok(analyticsSrc.includes('RollingNumberTicker'));
  assert.ok(analyticsSrc.includes('AnimatedProgressBar'));
  assert.ok(analyticsSrc.includes("playUiSound('switch'"));
  assert.ok(analyticsSrc.includes("playUiSound('success'"));

  const managerSrc = read('src/pages/ManagerPanelView.tsx');
  assert.ok(managerSrc.includes('RollingNumberTicker'));
  assert.ok(managerSrc.includes('AnimatedProgressBar'));

  const adminSrc = read('src/pages/AdminPanelView.tsx');
  assert.ok(adminSrc.includes('RollingNumberTicker'));
  assert.ok(adminSrc.includes('AnimatedProgressBar'));

  const plansSrc = read('src/pages/PlansView.tsx');
  assert.ok(plansSrc.includes('RollingNumberTicker'));
  assert.ok(plansSrc.includes('useDesktopTilt'));
  assert.ok(plansSrc.includes('kk-tilt-card'));

  const showcaseSrc = read('src/components/home/ShowcaseTenantsSection.tsx');
  assert.ok(showcaseSrc.includes('useDesktopTilt'));
  assert.ok(showcaseSrc.includes('kk-tilt-card'));
  const hookIdx = showcaseSrc.indexOf('useDesktopTilt(');
  const earlyReturnIdx = showcaseSrc.indexOf('if (featured.length === 0) return null;');
  assert.ok(hookIdx > -1 && earlyReturnIdx > -1 && hookIdx < earlyReturnIdx, 'useDesktopTilt must precede early return');

  const homeSrc = read('src/pages/HomeView.tsx');
  assert.ok(homeSrc.includes('useMagneticPull'));
  assert.ok(homeSrc.includes('kk-magnetic-cta'));
  assert.ok(homeSrc.includes('useDesktopTilt'));
  assert.ok(homeSrc.includes('kk-tilt-card'));
  assert.ok(!homeSrc.includes('kk-box-sub'));

  // 5) Runtime render check under MotionRoot + Node DOM shim
  const React = await import('react');
  const { act } = React;
  const { createRoot } = await import('react-dom/client');
  const { MotionRoot } = await import('../src/components/ui/MotionPrimitives');
  const { RollingNumberTicker, AnimatedProgressBar } = await import('../src/components/ui/DataMotionPrimitives');
  const { toPersianDigits } = await import('../src/lib/booking');

  const dom = installNodeDomShim();
  const winObj = globalThis.window as unknown as {
    matchMedia?: unknown;
    addEventListener?: unknown;
    removeEventListener?: unknown;
  };
  const origMatchMedia = winObj.matchMedia;
  const origWinAdd = winObj.addEventListener;
  const origWinRem = winObj.removeEventListener;
  winObj.matchMedia = () => ({
    matches: true,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  winObj.addEventListener = () => undefined;
  winObj.removeEventListener = () => undefined;

  const rootEl = (dom.doc.createElement as (t: string) => HTMLElement)('div');
  dom.body.appendChild(rootEl as never);
  const root = createRoot(rootEl as unknown as Element);

  try {
    await act(async () => {
      root.render(
        React.createElement(
          MotionRoot,
          null,
          React.createElement(RollingNumberTicker, {
            value: 1450000,
            formatter: (v) => `${toPersianDigits(Math.round(v).toLocaleString('en-US'))} تومان`,
            playAudio: true,
          }),
          React.createElement(AnimatedProgressBar, {
            percent: 72,
            orientation: 'horizontal',
            playSoundOnUpdate: true,
            title: 'میزان تکمیل',
          }),
          React.createElement(AnimatedProgressBar, {
            percent: 55,
            orientation: 'vertical',
            title: 'بار ساعتی',
          }),
        ),
      );
    });
    assert.ok((rootEl.textContent ?? '').includes('۱,۴۵۰,۰۰۰ تومان'));
    const divs = (rootEl as unknown as {
      querySelectorAll: (s: string) => Array<{ getAttribute: (k: string) => string | null }>;
    }).querySelectorAll('div');
    assert.ok(divs.some((el) => el.getAttribute('title') === 'میزان تکمیل'));
    assert.ok(divs.some((el) => el.getAttribute('title') === 'بار ساعتی'));
  } finally {
    await act(async () => {
      root.unmount();
    });
    winObj.matchMedia = origMatchMedia;
    winObj.addEventListener = origWinAdd;
    winObj.removeEventListener = origWinRem;
    dom.restore();
  }
});

test('Bugfix regression: dark-mode tenant contrast lifting, mobile AuthModal sheet & no-reset fix, unlayered 16px mobile inputs & calm intentional audio', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
  const {
    ensureReadableAccentOnDark,
    getContrastRatio,
    getSafeHeroPalette,
  } = await import('../src/lib/categoryDecor');

  // 1) Dark-mode tenant accent lifting ensures WCAG AA (>= 5.2) even for barber #0F172A & mechanic #334155
  for (const hex of ['#0F172A', '#334155', '#BE185D', '#047857', '#0F766E', '#1D4ED8', '#2563EB']) {
    const lifted = ensureReadableAccentOnDark(hex, '#0F172A', 5.2);
    assert.ok(
      getContrastRatio(lifted, '#0F172A') >= 5.2,
      `Expected lifted dark accent for ${hex} (${lifted}) to reach >= 5.2 contrast on #0F172A`,
    );
  }
  const barberDarkHero = getSafeHeroPalette(undefined, '#0F172A', true);
  assert.ok(getContrastRatio(barberDarkHero.iconColor, '#0F172A') >= 5.2);
  assert.ok(getContrastRatio(barberDarkHero.primaryBtn.color, barberDarkHero.primaryBtn.backgroundColor) >= 4.5);

  const tenantSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(tenantSrc.includes('useIsDarkTheme()'));
  assert.ok(tenantSrc.includes('ensureReadableAccentOnDark(rawAccentHex)'));
  assert.ok(tenantSrc.includes('getSafeHeroPalette(tenant.heroBgColor, rawAccentHex, isDarkMode)'));

  // 2) AuthModal: centered compact popup on mobile (max-h-[86dvh], variant="modal"), rotating Light/Dark chromatic border frame, pinned header, and NO onClose in reset effect deps (prevents register->login snap)
  const authSrc = read('src/components/auth/AuthModal.tsx');
  assert.ok(authSrc.includes('wasOpenRef.current'));
  assert.ok(authSrc.includes('onCloseRef.current'));
  assert.ok(!authSrc.includes('}, [isOpen, initialMode, onClose]);'));
  assert.ok(authSrc.includes('variant="modal"'));
  assert.ok(authSrc.includes('kk-auth-aura-frame'));
  assert.ok(authSrc.includes('kk-auth-aura-inner'));
  assert.ok(authSrc.includes('max-h-[86dvh]'));
  assert.ok(authSrc.includes('overscroll-contain'));

  // 3) Unlayered mobile input font-size: 16px !important prevents iOS Safari auto-zoom & rotating border beam defined for Light/Dark
  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('font-size: 16px !important;'));
  assert.ok(cssSrc.includes('(hover: none) and (pointer: coarse)'));
  assert.ok(cssSrc.includes('.kk-auth-aura-frame'));
  assert.ok(cssSrc.includes('kk-auth-aura-spin'));
  assert.ok(cssSrc.includes('html.dark .kk-auth-aura-frame::before'));

  // 4) Calm intentional audio: no passive revealSound on HomeView sections & playSoundOnHover defaults false
  const homeSrc = read('src/pages/HomeView.tsx');
  assert.ok(!homeSrc.includes('revealSound='));
  const dataMotionSrc = read('src/components/ui/DataMotionPrimitives.tsx');
  assert.ok(dataMotionSrc.includes('playSoundOnHover = false'));
  assert.ok(dataMotionSrc.includes('!isInitialZeroStart'));
  const plansSrc = read('src/pages/PlansView.tsx');
  assert.ok(!plansSrc.includes("playUiSound('progress'"));
});

test('Stage 1 Booking & Ticket: gateway-return safe receipt parsing, 3D flip thermal pass, liquid copy, slide-to-confirm, horizon scrubber & calendar heat-dots', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
  const {
    parsePaymentCallbackParams,
    resolveReceiptStateFromCallback,
    formatCountdownMmSs,
  } = await import('../src/lib/paymentReceipt');

  // 1) Gateway callback parsing handles Iranian Status/Authority/RefID safely
  const okCb = parsePaymentCallbackParams('?Status=OK&Authority=A000000012345&code=KK-99123&RefID=778899');
  assert.equal(okCb.detected, true);
  assert.equal(okCb.hint, 'verified_hint');
  assert.equal(okCb.trackingCode, 'KK-99123');
  assert.equal(okCb.refId, '778899');

  // Critical security law: live backend MUST NOT trust URL params alone as paid
  assert.equal(
    resolveReceiptStateFromCallback(okCb, { isLiveBackend: true, serverVerified: false }),
    'gateway_verifying',
  );
  assert.equal(
    resolveReceiptStateFromCallback(okCb, { isLiveBackend: true, serverVerified: true }),
    'gateway_verified',
  );
  assert.equal(
    resolveReceiptStateFromCallback(okCb, { isLiveBackend: false, serverVerified: false }),
    'sandbox_paid',
  );

  const failCb = parsePaymentCallbackParams('?Status=NOK&Authority=A000000099999');
  assert.equal(failCb.hint, 'failed');
  assert.equal(resolveReceiptStateFromCallback(failCb, { isLiveBackend: true }), 'gateway_failed');
  assert.equal(formatCountdownMmSs(125000), '۰۲:۰۵');

  // 2) Pure React SVG QR (zero dangerouslySetInnerHTML)
  const qrSrc = read('src/components/ui/QrCodeSvg.tsx');
  assert.ok(!qrSrc.includes('dangerouslySetInnerHTML'));
  assert.ok(qrSrc.includes('encodeQrMatrix'));

  // 3) Stage 1 components wired into TenantProfileView, PersianCalendarPicker & CSS
  const receiptSrc = read('src/components/booking/ReceiptFlipPass.tsx');
  assert.ok(receiptSrc.includes('kk-pass-flip-inner'));
  assert.ok(receiptSrc.includes('kk-receipt-serrated'));
  assert.ok(receiptSrc.includes('<LiquidCopyButton'));
  assert.ok(receiptSrc.includes('<QrCodeSvg'));
  assert.ok(read('src/components/ui/SlideToConfirm.tsx').includes('role="slider"'));
  assert.ok(read('src/components/booking/LiveHorizonScrubber.tsx').includes('role="tablist"'));
  assert.ok(read('src/components/booking/PersianCalendarPicker.tsx').includes('dayAvailability'));

  const tenantSrc =
    read('src/pages/TenantProfileView.tsx') +
    '\n' +
    read('src/components/booking/TenantBookingSidebarPanel.tsx') +
    '\n' +
    read('src/components/booking/TenantReceiptModal.tsx') +
    '\n' +
    read('src/components/booking/TenantPaymentGatewayBox.tsx');
  assert.ok(tenantSrc.includes('<ReceiptFlipPass'));
  assert.ok(tenantSrc.includes('<LiveHorizonScrubber'));
  assert.ok(tenantSrc.includes('<SlideToConfirm'));
  assert.ok(tenantSrc.includes('kk-hold-halo-bar'));
  assert.ok(tenantSrc.includes('parsePaymentCallbackParams'));
  assert.ok(tenantSrc.includes('dayAvailability={calendarDayAvailability}'));
  assert.ok(tenantSrc.includes("gatewayCallbackActive && (receiptState === 'gateway_verifying' || receiptState === 'gateway_failed')"));
});

test('80. Stage 2 Auth, Trust & Tactile Actions: Lock morph, Gravity Drop, Hold to Delete, Share Bloom', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);
  const lockSrc = read('src/components/auth/LockProgressEmblem.tsx');
  assert.ok(lockSrc.includes('export function LockProgressEmblem'));
  assert.ok(lockSrc.includes('export function ButtonProgressRing'));
  assert.ok(lockSrc.includes('strokeDashoffset'));
  assert.ok(lockSrc.includes('prefersReducedMotion'));

  const dropSrc = read('src/components/ui/GravityDropError.tsx');
  assert.ok(dropSrc.includes('export function GravityDropError'));
  assert.ok(dropSrc.includes('prefersReducedMotion'));
  assert.ok(dropSrc.includes("variant === 'otp'"));
  assert.ok(dropSrc.includes('maskCount'));
  assert.ok(!dropSrc.includes('dangerouslySetInnerHTML'));

  const otpSrc = read('src/components/ui/OtpInput.tsx');
  assert.ok(otpSrc.includes('inputRefs.current[0]?.focus()'));

  const holdSrc = read('src/components/ui/HoldToDeleteButton.tsx');
  assert.ok(holdSrc.includes('export function HoldToDeleteButton'));
  assert.ok(holdSrc.includes('onPointerDown'));
  assert.ok(holdSrc.includes('touch-none'));
  assert.ok(holdSrc.includes('scaleX('));
  assert.ok(holdSrc.includes("playUiSound('delete'"));

  const bloomSrc = read('src/components/ui/ShareBloomButton.tsx');
  assert.ok(bloomSrc.includes('export function ShareBloomButton'));
  assert.ok(bloomSrc.includes('wa.me'));
  assert.ok(bloomSrc.includes('t.me/share/url'));
  assert.ok(bloomSrc.includes("url.startsWith('https://')"));
  assert.ok(!bloomSrc.includes('feColorMatrix'));
  assert.ok(!bloomSrc.includes('feGaussianBlur'));

  const authSrc = read('src/components/auth/AuthModal.tsx');
  assert.ok(authSrc.includes('<LockProgressEmblem'));
  assert.ok(authSrc.includes('<ButtonProgressRing'));
  assert.ok(authSrc.includes('triggerSeq={pwErrorSeq}'));
  assert.ok(authSrc.includes('maskCount={droppedPwCount}'));
  assert.ok(authSrc.includes('items={droppedOtpDigits}'));
  assert.ok(authSrc.includes("setOtpCode('')"));
  assert.ok(authSrc.includes("setPassword('')"));
  assert.ok(authSrc.includes('wasOpenRef'));
  assert.ok(authSrc.includes('onCloseRef'));

  const confirmSrc = read('src/components/ui/ConfirmDialog.tsx');
  assert.ok(confirmSrc.includes('<HoldToDeleteButton'));
  assert.ok(confirmSrc.includes('isDanger && dialog.holdToConfirm !== false'));

  const tenantSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(tenantSrc.includes('<ShareBloomButton'));
  assert.ok(tenantSrc.includes('variant="overlay"'));
  assert.ok(tenantSrc.includes('variant="inline"'));
  assert.ok(tenantSrc.includes('triggerSeq={promoErrorSeq}'));
  assert.ok(tenantSrc.includes('items={droppedPromoChars}'));
  assert.ok(tenantSrc.includes("setPromoInput('')"));
  assert.ok(tenantSrc.includes('setPromoErrorSeq((s) => s + 1)'));
});

test('81. Stage 3 Manager Speed, Wallet & Discovery: Ink Stamp, Swipe rows, Wallet Deck, Radar, Live Search, Stepper & Theme Switch', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  assert.ok(read('src/components/ui/InkStampBadge.tsx').includes('export function InkStampBadge'));
  assert.ok(read('src/components/ui/SwipeActionRow.tsx').includes('touch-pan-y'));
  assert.ok(read('src/components/customer/StackedWalletDeck.tsx').includes('if (count < 2) return null;'));
  assert.ok(read('src/components/ui/LiveSearchOrb.tsx').includes('نتیجه'));
  assert.ok(read('src/components/ui/ElasticThemeSwitch.tsx').includes('AnimatePresence'));
  assert.ok(read('src/components/ui/TactileStepper.tsx').includes('export function TactileStepper'));

  assert.ok(read('src/index.css').includes('kk-radar-pulse'));
  assert.ok(read('src/components/home/NearbyMapSection.tsx').includes('kk-radar-pulse'));
  assert.ok(read('src/pages/ManagerPanelView.tsx').includes('<InkStampBadge'));
  assert.ok(read('src/pages/ManagerPanelView.tsx').includes('<SwipeActionRow'));
  assert.ok(read('src/pages/CustomerPanelView.tsx').includes('<StackedWalletDeck'));
  assert.ok(read('src/pages/BusinessesDirectoryView.tsx').includes('<LiveSearchOrb'));
  assert.ok(read('src/components/layout/Navbar.tsx').includes('<ElasticThemeSwitch'));
  assert.ok(read('src/components/booking/CafeFloorPlanPicker.tsx').includes('<TactileStepper'));
});

test('82. UX polish: inline mobile cafe floor plan, centered 3D-flip receipt popup modal & active booking prompt', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const floorSrc = read('src/components/booking/CafeFloorPlanPicker.tsx');
  assert.ok(!floorSrc.includes("'hidden md:block space-y-4'"));
  assert.ok(!floorSrc.includes("'hidden lg:block kk-surface rounded-2xl p-5 sm:p-6 space-y-4'"));
  assert.ok(floorSrc.includes('بزرگ‌نمایی'));

  const tenantSrc =
    read('src/pages/TenantProfileView.tsx') +
    '\n' +
    read('src/components/booking/TenantBookingSidebarPanel.tsx') +
    '\n' +
    read('src/components/booking/TenantReceiptModal.tsx');
  assert.ok(tenantSrc.includes('isOpen={isReceiptPopupOpen}'));
  assert.ok(tenantSrc.includes('activeTenantBookings'));
  assert.ok(tenantSrc.includes('شما در این مجموعه یک رزرو فعال دارید'));
  assert.ok(tenantSrc.includes('تغییر یا مشاهده نوبت'));
  assert.ok(tenantSrc.includes('رزرو جدید'));
  assert.ok(tenantSrc.includes('if (showActiveGateMob)'));
  assert.ok(tenantSrc.includes('{showActiveGateDesktop ? ('));
  assert.ok(tenantSrc.includes('recentConfirmedBooking'));
  assert.ok(tenantSrc.includes('recentGatewayConfirmedMeta'));
  assert.ok(tenantSrc.includes('setDismissedActiveNotice(false)'));
  assert.ok(tenantSrc.includes('overscroll-contain'));
  assert.ok(read('src/App.tsx').includes('onOpenCustomerPanel={openCustomerAppointmentDeepLink}'));

  const deckSrc = read('src/components/customer/StackedWalletDeck.tsx');
  assert.ok(deckSrc.includes('onPointerMove'));
  assert.ok(deckSrc.includes('touch-pan-y'));
  assert.ok(deckSrc.includes('برای جابه‌جایی کارت‌ها'));

  const receiptSrc = read('src/components/booking/ReceiptFlipPass.tsx');
  assert.ok(receiptSrc.includes('برای دیدن پشت کارت (کد QR و آدرس) اینجا بزنید'));
  assert.ok(receiptSrc.includes('onOpenCustomerPanel'));
  assert.ok(receiptSrc.includes('grid-cols-2'));

  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('.kk-receipt-aura-frame'));
  assert.ok(cssSrc.includes('.kk-receipt-aura-frame.is-verifying'));
  assert.ok(cssSrc.includes('.kk-receipt-aura-frame.is-failed'));
  assert.ok(cssSrc.includes('.kk-receipt-sheen'));
  assert.ok(cssSrc.includes('kk-scroll-locked'));
  assert.ok(tenantSrc.includes('kk-receipt-aura-frame'));
  assert.ok(tenantSrc.includes('kk-receipt-sheen'));

  const motionSrc = read('src/components/ui/MotionPrimitives.tsx');
  assert.ok(motionSrc.includes('kk-scroll-locked'));
  assert.ok(motionSrc.includes('acquirePortalScrollLock'));
  assert.ok(motionSrc.includes('overscroll-contain'));
});

test('83. Action-specific Web Audio effects, paired navigator.vibrate haptics & unified animated popup aura/inner motion', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const soundSrc = read('src/lib/soundEffects.ts');
  for (const fx of [
    'delete',
    'edit',
    'navigate',
    'hold-tick',
    'hold-cancel',
    'wallet-scroll',
    'slide-tick',
    'copy',
    'share',
    'flip',
    'wrong-code',
    'code-valid',
    'booking-confirm',
    'notification',
  ]) {
    assert.ok(soundSrc.includes(`'${fx}'`), `Missing sound effect: ${fx}`);
  }
  assert.ok(soundSrc.includes('export function triggerHaptic'));
  assert.ok(soundSrc.includes('navigator.vibrate'));
  assert.ok(soundSrc.includes('HAPTIC_PATTERNS'));

  // Controls wired to distinct semantic sounds
  assert.ok(read('src/components/ui/HoldToDeleteButton.tsx').includes("'hold-tick'"));
  assert.ok(read('src/components/ui/HoldToDeleteButton.tsx').includes("'hold-cancel'"));
  assert.ok(read('src/components/ui/HoldToDeleteButton.tsx').includes("'delete'"));
  assert.ok(read('src/components/customer/StackedWalletDeck.tsx').includes("'wallet-scroll'"));
  assert.ok(read('src/components/ui/SlideToConfirm.tsx').includes("'slide-tick'"));
  assert.ok(read('src/components/ui/SlideToConfirm.tsx').includes("'booking-confirm'"));
  assert.ok(read('src/components/ui/LiquidCopyButton.tsx').includes("'copy'"));
  assert.ok(read('src/components/ui/ShareBloomButton.tsx').includes("'share'"));
  assert.ok(read('src/components/booking/ReceiptFlipPass.tsx').includes("'flip'"));
  assert.ok(read('src/components/ui/TactileStepper.tsx').includes("'slide-tick'"));
  assert.ok(read('src/components/ui/SwipeActionRow.tsx').includes("'delete'"));
  assert.ok(read('src/components/auth/AuthModal.tsx').includes("'wrong-code'"));
  assert.ok(read('src/components/auth/AuthModal.tsx').includes("'code-valid'"));
  assert.ok(read('src/pages/TenantProfileView.tsx').includes("'wrong-code'"));
  assert.ok(read('src/pages/TenantProfileView.tsx').includes("'code-valid'"));
  assert.ok(read('src/pages/TenantProfileView.tsx').includes("'booking-confirm'"));
  assert.ok(read('src/components/ui/ToastHost.tsx').includes("'notification'"));
  assert.ok(read('src/components/booking/BookingAlertsDrawer.tsx').includes('openSound="notification"'));
  assert.ok(read('src/components/layout/MobileBottomTabBar.tsx').includes("'navigate'"));
  assert.ok(read('src/components/layout/MobilePanelNav.tsx').includes("'navigate'"));

  // Unified animated perimeter aura & inner stagger motion on CSS + all popups
  const css = read('src/index.css');
  assert.ok(css.includes('.kk-popup-aura-ring'));
  assert.ok(css.includes(".kk-popup-aura-ring[data-tone='danger']"));
  assert.ok(css.includes(".kk-popup-aura-ring[data-tone='success']"));
  assert.ok(css.includes('.kk-popup-halo'));
  assert.ok(css.includes('.kk-popup-inner-stagger'));
  assert.ok(css.includes('.kk-popup-aura-ring::before'));

  const motionSrc = read('src/components/ui/MotionPrimitives.tsx');
  assert.ok(motionSrc.includes('kk-popup-aura-ring'));
  assert.ok(motionSrc.includes('kk-popup-halo'));
  assert.ok(motionSrc.includes('kk-popup-inner-stagger'));
  assert.ok(motionSrc.includes("tone = 'default'"));
  assert.ok(read('src/components/ui/ConfirmDialog.tsx').includes("tone={isDanger ? 'danger' : 'default'}"));
  assert.ok(read('src/components/home/GuidesSection.tsx').includes('kk-popup-aura-ring'));
  assert.ok(read('src/components/home/NearbyMapSection.tsx').includes('kk-popup-aura-ring'));
  assert.ok(read('src/components/layout/PWAInstallButton.tsx').includes('kk-popup-aura-ring'));
  assert.ok((read('src/pages/AdminPanelView.tsx') + '\n' + read('src/components/admin/AdminUsersTab.tsx')).includes('kk-popup-aura-ring'));
  assert.ok((read('src/pages/ManagerPanelView.tsx') + '\n' + read('src/components/manager/ManagerApptDetailModal.tsx')).includes('kk-popup-aura-ring'));
  assert.ok((read('src/pages/CustomerPanelView.tsx') + '\n' + read('src/components/customer/CustomerApptDetailModal.tsx')).includes('kk-popup-aura-ring'));
});

test('Phase 26: real hardware haptics without sawtooth buzz, exact perimeter aura alignment, layout-matching skeletons, light/dark contrast fixes & bundle/filter speed optimizations', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1. No harsh sawtooth buzzing waveforms remain in soundEffects.ts
  const soundSrc = read('src/lib/soundEffects.ts');
  assert.ok(!soundSrc.includes("type: 'sawtooth'"), 'Remove sawtooth speaker buzz oscillators');
  assert.ok(soundSrc.includes('delete: [45, 50, 72]'));
  assert.ok(soundSrc.includes("'wrong-code': [42, 46, 42, 46, 68]"));
  assert.ok(read('src/components/ui/HoldToDeleteButton.tsx').includes('triggerHaptic('));
  assert.ok(read('src/components/ui/SlideToConfirm.tsx').includes('triggerHaptic('));
  assert.ok(read('src/components/customer/StackedWalletDeck.tsx').includes('triggerHaptic('));

  // 2. Exact perimeter aura hugging (border-width: 0 on .kk-popup-halo + GPU containment)
  const css = read('src/index.css');
  assert.ok(css.includes('border-width: 0 !important;'));
  assert.ok(css.includes('contain: layout paint;'));
  assert.ok(css.includes('mask-clip: content-box, border-box;'));
  assert.ok(css.includes('.kk-skeleton'));
  assert.ok(css.includes('kk-skeleton-sweep'));

  // 3. Layout-matching skeleton shimmer replaces plain "در حال بارگذاری..." text
  const appSrc = read('src/App.tsx');
  const homeSrc = read('src/pages/HomeView.tsx');
  assert.ok(!appSrc.includes('در حال بارگذاری بخش...'));
  assert.ok(!homeSrc.includes('در حال بارگذاری نقشه و کسب‌وکارهای اطراف...'));
  assert.ok(appSrc.includes('<PageSkeleton'));
  assert.ok(homeSrc.includes('<PageSkeleton variant="map" />'));
  assert.ok(read('src/components/ui/PageSkeleton.tsx').includes('kk-skeleton'));
  assert.ok(appSrc.includes('requestIdleCallback'));

  // 4. Contrast & directory optimization checks
  const dirSrc = read('src/pages/BusinessesDirectoryView.tsx');
  assert.ok(dirSrc.includes('activeServicesByTenant'));
  assert.ok(!dirSrc.includes('text-slate-400 dark:text-slate-500'));
  assert.ok(!dirSrc.includes('bg-emerald-600 dark:bg-emerald-500'));
  assert.ok(!read('src/lib/topicColors.ts').includes('bg-amber-600 hover:bg-amber-700'));
  assert.ok(read('src/pages/ManagerPanelView.tsx').includes('bg-slate-950/25 text-white'));
  assert.ok(read('src/pages/AdminPanelView.tsx').includes('bg-slate-950/25 text-white'));

  // 5. Vite vendor chunk splitting configured
  const viteSrc = read('vite.config.ts');
  assert.ok(viteSrc.includes('manualChunks'));
  assert.ok(viteSrc.includes('vendor-three'));
  assert.ok(viteSrc.includes('vendor-maps'));
  assert.ok(viteSrc.includes('vendor-gsap'));
});

test('Phase 27: ref-based quick-book, URL deep-link appointments, portfolio lightbox, scoped brand color, panel swipe, admin panel menus & UI polish', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1. Quick-book uses React ref + CSS scroll-mt-24 + focus pulse (zero JS height math, no stale #kk-mobile-booking-lab)
  const tenantSrc =
    read('src/pages/TenantProfileView.tsx') +
    '\n' +
    read('src/components/booking/TenantBookingSidebarPanel.tsx');
  assert.ok(!tenantSrc.includes('kk-mobile-booking-lab'), 'Stale #kk-mobile-booking-lab lookup must be removed');
  assert.ok(tenantSrc.includes('mobileBookingAnchorNode'));
  assert.ok(tenantSrc.includes('desktopBookingAnchorRef'));
  assert.ok(tenantSrc.includes('kk-focus-pulse'));
  assert.ok(tenantSrc.includes('whitespace-nowrap'));

  // 2. Server-ready URL query deep-link helpers for customer appointment redirection
  const { buildCustomerPanelDeepLink, parseCustomerPanelDeepLink } = await import('../src/lib/routing');
  const dlUrl = buildCustomerPanelDeepLink({ tenantSlug: 'Bamdad-Roastery!', appointmentRef: 'KK-4092' });
  assert.equal(dlUrl, '/panel/customer?tenant=bamdad-roastery&appt=KK-4092');
  const parsed = parseCustomerPanelDeepLink('?tenant=bamdad-roastery&appt=KK-4092');
  assert.deepEqual(parsed, { tenantSlug: 'bamdad-roastery', appointmentRef: 'KK-4092' });
  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('openCustomerAppointmentDeepLink'));
  assert.ok(read('src/pages/CustomerPanelView.tsx').includes('focusTenantObj'));

  // 3. Portfolio Lightbox & scrollable snap carousel for 3+ items
  assert.ok(tenantSrc.includes('<PortfolioLightbox'));
  assert.ok(tenantSrc.includes('snap-x snap-mandatory'));
  assert.ok(read('src/components/tenant/PortfolioLightbox.tsx').includes('رزرو این خدمت'));

  // 4. Scoped dynamic business brand color helper & WCAG readability guarantee
  const { applyScopedBrandAccent, ensureReadableAccentForMode, getContrastRatio } = await import('../src/lib/themes');
  assert.equal(typeof applyScopedBrandAccent, 'function');
  const safeLight = ensureReadableAccentForMode('#fef08a', 'light');
  assert.ok(getContrastRatio(safeLight, '#ffffff') >= 4.5, 'Light brand accent must meet WCAG AA');
  const safeDark = ensureReadableAccentForMode('#0f172a', 'dark');
  assert.ok(getContrastRatio(safeDark, '#0f172a') >= 4.5, 'Dark brand accent must meet WCAG AA');
  assert.ok(appSrc.includes('applyScopedBrandAccent'));
  const mgrSrc = read('src/pages/ManagerPanelView.tsx');
  assert.ok(mgrSrc.includes('onActiveTenantChange'));
  assert.ok(!mgrSrc.includes('bg-teal-700 dark:bg-blue-600 text-white'));

  // 5. Instagram-style horizontal swipe navigation with nested sub-tab rollover
  const swipeSrc = read('src/hooks/usePanelSwipe.ts');
  assert.ok(swipeSrc.includes('activeSubTabs'));
  assert.ok(swipeSrc.includes('data-swipe-ignore'));
  assert.ok(mgrSrc.includes('usePanelSwipe'));
  assert.ok(mgrSrc.includes('activeSubTab={offersSubTab}'));
  assert.ok(read('src/components/manager/OffersAndGiftCardsTab.tsx').includes('onSubTabChange'));
  assert.ok(read('src/pages/CustomerPanelView.tsx').includes('usePanelSwipe'));

  // 6. Admin-editable panel menus + WordPress kk/v1 parity
  const { DEFAULT_PANEL_MENUS, cloneDefaultPanelMenus } = await import('../src/data/landingContent');
  assert.ok(DEFAULT_PANEL_MENUS.manager.groups.length >= 5);
  assert.ok(DEFAULT_PANEL_MENUS.customer.items.length === 5);
  const cloned = cloneDefaultPanelMenus();
  assert.notEqual(cloned.manager.groups, DEFAULT_PANEL_MENUS.manager.groups);
  assert.ok(read('src/pages/AdminPanelView.tsx').includes('<AdminPanelMenusEditor'));
  assert.ok(read('src/components/admin/AdminPanelMenusEditor.tsx').includes('بازگردانی پیش‌فرض'));
  assert.ok(read('src/lib/wpRepository.ts').includes('panelMenus'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php').includes('panelMenus'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php').includes('panelMenus'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-admin-page.php').includes('panelMenusJson'));

  // 7. Stage 1 UI polish checks (Img 2, 3, 5, 6, 7, 13)
  assert.ok(read('src/components/ui/ConfirmDialog.tsx').includes('kk-popup-aura'));
  assert.ok(read('src/components/booking/ReceiptFlipPass.tsx').includes('kk-pass-face-front'));
  assert.ok(read('src/index.css').includes('.kk-pass-face-back'));
  assert.ok(read('src/components/home/AnimatedBookingBoard.tsx').includes('زمان آزاد'));
  assert.ok(read('src/components/manager/SpaceAndStationManager.tsx').includes('grid grid-cols-2'));
  assert.ok(read('src/components/manager/SmsMarketingTab.tsx').includes('بازگردانی به متن پیش‌فرض'));
});

test('Phase 28: desktop/mobile overlap fixes, opaque sticky nav vs isolated wallet deck, crisp customer tab labels, full-width ConfirmDialog, and focused scroll on modal close', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1. ConfirmDialog description spans full width outside icon flex column
  const confirmSrc = read('src/components/ui/ConfirmDialog.tsx');
  assert.ok(confirmSrc.includes('id="kk-confirm-desc"'));
  assert.ok(confirmSrc.includes('w-full text-xs sm:text-[13px] leading-6 text-slate-600 dark:text-slate-300 text-justify'));

  // 2. StackedWalletDeck isolates card z-index stacking context below sticky tab bars
  const walletSrc = read('src/components/customer/StackedWalletDeck.tsx');
  assert.ok(walletSrc.includes('relative z-10 isolate'));

  // 3. Sticky panel bars use opaque background + z-40
  const mobileNavSrc = read('src/components/layout/MobilePanelNav.tsx');
  assert.ok(mobileNavSrc.includes('z-40'));
  assert.ok(mobileNavSrc.includes('bg-[var(--kk-bg-light)] dark:bg-[var(--kk-bg-dark)]'));
  const custSrc = read('src/pages/CustomerPanelView.tsx');
  assert.ok(custSrc.includes('z-40'));
  assert.ok(custSrc.includes('bg-[var(--kk-bg-light)] dark:bg-[var(--kk-bg-dark)]'));
  assert.ok(custSrc.includes('block lg:hidden pt-1.5 pb-0.5'));

  // 4. Customer panel default menu uses concise short labels + legacy localStorage normalization
  const { DEFAULT_PANEL_MENUS } = await import('../src/data/landingContent');
  assert.deepEqual(
    DEFAULT_PANEL_MENUS.customer.items.map((i) => i.label),
    ['نوبت‌های من', 'کیف پول', 'پاسپورت و انتظار', 'محبوب‌ها', 'پروفایل'],
  );
  assert.ok(custSrc.includes('LEGACY_SHORT_LABELS'));
  assert.ok(custSrc.includes('flex-auto lg:flex-initial'));

  // 5. ManagerPanelView replaces overlapping -mb-3 dot strip above h1 with mobile-only progress bar
  const mgrSrc = read('src/pages/ManagerPanelView.tsx');
  assert.ok(!mgrSrc.includes('lg:hidden flex items-center justify-center gap-1 -mb-3'));
  assert.ok(mgrSrc.includes('block lg:hidden h-1 w-full rounded-full'));

  // 6. Closing focused appointment modal scrolls straight back to the visible mobile/desktop appointment card
  assert.ok(custSrc.includes('scrollToFocusedAppointments(keepApptId)'));
  assert.ok(custSrc.includes('kk-cust-appt-desk-${appt.id}'));
  assert.ok(custSrc.includes('kk-cust-appt-${appt.id}'));
  assert.ok(custSrc.includes("window.matchMedia('(min-width: 768px)')"));
  assert.ok(custSrc.includes('kk-focused-tenant-banner'));

  // 7. Phase 29: full-width street header, reusable FieldInfoPopover, and compact SMS toolbar
  const streetSrc = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(streetSrc.includes('max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-3'));
  assert.ok(!streetSrc.includes('leading-tight text-balance'));
  const infoSrc = read('src/components/ui/FieldInfoPopover.tsx');
  assert.ok(infoSrc.includes('HelpCircle'));
  assert.ok(infoSrc.includes('MotionPortalModal'));
  assert.ok(infoSrc.includes('kk-popup-aura'));
  assert.ok(read('src/components/manager/OffersAndGiftCardsTab.tsx').includes('<FieldInfoPopover'));
  assert.ok(read('src/components/manager/CustomerCrmTab.tsx').includes('<FieldInfoPopover'));
  assert.ok(read('src/components/manager/SpaceAndStationManager.tsx').includes('<FieldInfoPopover'));
  assert.ok(read('src/components/tenant/TenantQrPosterCard.tsx').includes('<FieldInfoPopover'));
  assert.ok(read('src/components/admin/AdminPanelMenusEditor.tsx').includes('<FieldInfoPopover'));
  assert.ok(mgrSrc.includes('<FieldInfoPopover'));
  const smsSrc = read('src/components/manager/SmsMarketingTab.tsx');
  assert.ok(smsSrc.includes('<FieldInfoPopover'));
  assert.ok(smsSrc.includes('varsModalOpen'));
  assert.ok(smsSrc.includes('copiedToken'));
  assert.ok(smsSrc.includes('previewRuleId'));
  assert.ok(smsSrc.includes('MotionPortalModal'));
  assert.ok(smsSrc.includes('rows={3}'));
});

test('Phase 32: unified popup SmartSelect, SmartMultiSelect & creatable Combobox rollout across Manager and Admin panels', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1. SmartSelectField implements single SmartSelect & SmartMultiSelect with centered MotionPortalModal and creatable combobox support
  const smartSrc = read('src/components/ui/SmartSelectField.tsx');
  assert.ok(smartSrc.includes('export function SmartSelect'));
  assert.ok(smartSrc.includes('export function SmartMultiSelect'));
  assert.ok(smartSrc.includes('MotionPortalModal'));
  assert.ok(smartSrc.includes('kk-popup-aura'));
  assert.ok(smartSrc.includes('z-[140]'));
  assert.ok(smartSrc.includes('onCreateOption'));
  assert.ok(smartSrc.includes('aria-multiselectable="true"'));

  // 2. Time24Select, CustomerCrmTab & SpaceAndStationManager use SmartSelect / creatable SmartMultiSelect for services & amenities
  assert.ok(read('src/components/ui/Time24Select.tsx').includes('<SmartSelect'));
  const crmSrc = read('src/components/manager/CustomerCrmTab.tsx');
  assert.ok(crmSrc.includes('<SmartSelect'));
  assert.ok(crmSrc.includes('<SmartMultiSelect'));
  const spaceSrc = read('src/components/manager/SpaceAndStationManager.tsx');
  assert.ok(spaceSrc.includes('<SmartSelect'));
  assert.ok(spaceSrc.includes('<SmartMultiSelect'));
  assert.ok(spaceSrc.includes('onQuickAddService'));
  assert.ok(spaceSrc.includes('afzoodan') || spaceSrc.includes('افزودن خدمت'));

  // 3. Zero native <select> tags remain in Manager or Admin panel views and editors
  const panelFiles = [
    'src/components/ui/Time24Select.tsx',
    'src/components/manager/OffersAndGiftCardsTab.tsx',
    'src/components/manager/CustomerCrmTab.tsx',
    'src/components/manager/NfcStandDesignerCard.tsx',
    'src/components/manager/SpaceAndStationManager.tsx',
    'src/components/admin/AdminPanelMenusEditor.tsx',
    'src/components/admin/AdminMenusAndRoadmapEditor.tsx',
    'src/pages/ManagerPanelView.tsx',
    'src/pages/AdminPanelView.tsx',
  ];
  for (const rel of panelFiles) {
    const src = read(rel);
    assert.ok(!src.includes('<select'), `${rel} should not contain native <select elements`);
    assert.ok(src.includes('SmartSelect'), `${rel} should use SmartSelect`);
  }
});

test('Phase 33: strict field validation, formatted 3-digit price captions, WebOTP SMS autofill, 14-point technical SEO, single H1 guard & aggressive bundle splitting', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1. Form validation & formatted 3-digit price captions
  const fv = await import('../src/lib/formValidation');
  assert.equal(fv.sanitizeNumericInput('۱۲۳abc۴۵'), '12345');
  assert.equal(fv.formatGroupedNumberDisplay('1500000', true), '۱,۵۰۰,۰۰۰');
  assert.equal(fv.formatGroupedNumberDisplay('250000', false), '250,000');
  assert.equal(fv.formatPriceFieldCaption(0), 'رایگان (۰ تومان)');
  assert.equal(fv.formatPriceFieldCaption(350000), 'معادل ۳۵۰,۰۰۰ تومان');
  assert.ok(fv.formatPriceFieldCaption(2500000).includes('۲ میلیون و ۵۰۰ هزار تومان'));
  assert.equal(fv.validateStrictEmail('user@example.com', { required: true }).valid, true);
  assert.equal(fv.validateStrictEmail('bad..mail@test.com', { required: true }).valid, false);
  assert.equal(fv.validateStrictEmail('متن الکی', { required: true }).valid, false);
  assert.equal(fv.validateStrictPhone('۰۹۱۲۳۴۵۶۷۸۹', { required: true }).valid, true);
  assert.equal(fv.validateStrictPhone('12345', { required: true }).valid, false);
  assert.equal(fv.validateStrictSlug('Radin Salon!', { minLength: 3 }).normalized, 'radin-salon');
  assert.equal(fv.validateStrictUrl('javascript:alert(1)').valid, false);
  assert.ok(read('src/components/ui/ValidatedInputs.tsx').includes('formatPriceFieldCaption'));
  assert.ok(read('src/components/manager/SpaceAndStationManager.tsx').includes('<FormattedPriceInput'));
  assert.ok(read('src/components/manager/OffersAndGiftCardsTab.tsx').includes('<FormattedPriceInput'));
  assert.ok(read('src/pages/AdminPanelView.tsx').includes('<FormattedPriceInput'));

  // 2. WebOTP & SMS one-time-code autocomplete
  const otpHelpers = await import('../src/lib/otpAutocomplete');
  assert.equal(otpHelpers.extractOtpDigitsFromText('کد ورود شما: ۴۸۲۹۱\n@keykhalie.ir #48291', 5), '48291');
  assert.equal(otpHelpers.formatWebOtpSmsFooter('48291', 'https://keykhalie.ir/auth'), '@keykhalie.ir #48291');
  const otpSrc = read('src/components/ui/OtpInput.tsx');
  assert.ok(otpSrc.includes('subscribeWebOtpAutofill'));
  assert.ok(otpSrc.includes('extractOtpDigitsFromText'));
  assert.ok(otpSrc.includes("autoComplete={idx === 0 ? 'one-time-code' : 'off'}"));

  // 3. SEO assets: favicons, llms.txt, robots.txt, expanded sitemap.xml, BreadcrumbTrail & single H1 guard
  for (const asset of [
    'public/favicon.ico',
    'public/favicon-48x48.png',
    'public/favicon-32x32.png',
    'public/llms.txt',
    'public/robots.txt',
    'public/sitemap.xml',
  ]) {
    assert.ok(fs.existsSync(path.resolve(process.cwd(), asset)), `${asset} must exist`);
  }
  const indexHtml = read('index.html');
  assert.ok(indexHtml.includes('href="/favicon.ico"'));
  assert.ok(indexHtml.includes('WebSite'));
  assert.ok(indexHtml.includes('SearchAction'));
  const llmsTxt = read('public/llms.txt');
  assert.ok(llmsTxt.includes('https://keykhalie.ir/businesses'));
  const robotsTxt = read('public/robots.txt');
  assert.ok(robotsTxt.includes('Disallow: /*?resId='));
  assert.ok(robotsTxt.includes('Sitemap: https://keykhalie.ir/sitemap.xml'));
  const sitemapXml = read('public/sitemap.xml');
  assert.ok(sitemapXml.includes('/business/'));
  assert.ok(sitemapXml.includes('/articles'));

  const db = createSeedDatabase();
  const { buildStructuredJsonLd, generateSitemapXml } = await import('../src/lib/routing');
  const tenantLd = buildStructuredJsonLd(db, { view: 'tenant', tenantSlug: db.tenants[0].slug }, 'https://keykhalie.ir') as Record<string, unknown>;
  assert.equal(tenantLd['@type'], 'LocalBusiness');
  assert.ok(typeof tenantLd.additionalType === 'string' && String(tenantLd.additionalType).startsWith('https://schema.org/'));
  assert.ok(Array.isArray(tenantLd.openingHoursSpecification));
  assert.ok(typeof tenantLd.priceRange === 'string');

  const homeLd = buildStructuredJsonLd(db, { view: 'home' }, 'https://keykhalie.ir') as { '@graph'?: Array<{ '@type'?: string }> };
  assert.ok((homeLd['@graph'] ?? []).some((n) => n['@type'] === 'WebSite'));

  const plansLd = buildStructuredJsonLd(db, { view: 'plans' }, 'https://keykhalie.ir') as { breadcrumb?: { '@type'?: string }; mainEntity?: { '@type'?: string } };
  assert.equal(plansLd.breadcrumb?.['@type'], 'BreadcrumbList');
  assert.equal(plansLd.mainEntity?.['@type'], 'ItemList');

  const generatedXml = generateSitemapXml(db, 'https://keykhalie.ir');
  assert.ok(generatedXml.includes(`<loc>https://keykhalie.ir/business/${db.tenants[0].slug}</loc>`));

  for (const viewPath of [
    'src/pages/TenantProfileView.tsx',
    'src/pages/BusinessesDirectoryView.tsx',
    'src/pages/PlansView.tsx',
    'src/pages/ArticlesView.tsx',
    'src/pages/ArticleDetailView.tsx',
    'src/pages/AboutView.tsx',
    'src/pages/ContactView.tsx',
    'src/pages/RegisterBusinessView.tsx',
    'src/pages/CustomPageView.tsx',
  ]) {
    assert.ok(read(viewPath).includes('<BreadcrumbTrail'), `${viewPath} must render <BreadcrumbTrail`);
  }
  const tenantViewSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(
    /\{isSmUp \?\s*\(\s*<h1/.test(tenantViewSrc) && /\{!isSmUp \?\s*\(\s*<h1/.test(tenantViewSrc),
    'TenantProfileView must mount only one responsive <h1> at a time',
  );
  assert.ok(read('src/components/home/BusinessStreetShowcase.tsx').includes('aria-hidden="true"'));

  // 4. Bundle splitting & lazy loading checks
  assert.ok(fs.existsSync(path.resolve(process.cwd(), 'src/data/defaults.ts')));
  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('lazy(() =>') && appSrc.includes('NotFoundView') && appSrc.includes('AuthModal') && appSrc.includes('BookingAlertsDrawer'));
  const homeSrc = read('src/pages/HomeView.tsx');
  assert.ok(homeSrc.includes("import('gsap')") && homeSrc.includes('AnimatedBookingBoard'));
  const streetSrc = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(streetSrc.includes('stageNearViewport') && streetSrc.includes('IntersectionObserver'));

  // 5. Updated AGENTS.md single-source-of-truth rules alignment
  const agentsMd = read('AGENTS.md');
  for (const needle of [
    'SmartSelect',
    'FieldInfoPopover',
    'ValidatedInputs',
    'llms.txt',
    'BreadcrumbTrail',
    'Next.js SSR',
    'defaults.ts',
    'paginated/filtered',
  ]) {
    assert.ok(agentsMd.includes(needle), `AGENTS.md must document ${needle}`);
  }
});

test('Phase 34: always-on 3D pedestrian, one-tap nearest booking slot & manager simpleNavMode progressive disclosure', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const streetSrc = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(!streetSrc.includes('isLightweightMobile'));
  assert.ok(!streetSrc.includes('mobile3dOptIn'));
  assert.ok(!streetSrc.includes('حالت سبک موبایل'));
  assert.ok(streetSrc.includes('<StreetPedestrian3D'));

  const tenantSrc = read('src/pages/TenantProfileView.tsx');
  assert.ok(tenantSrc.includes('firstAvailableSlot'));
  assert.ok(tenantSrc.includes('انتخاب سریع نزدیک‌ترین زمان'));

  const mgrSrc = read('src/pages/ManagerPanelView.tsx');
  assert.ok(mgrSrc.includes('simpleNavMode'));
  assert.ok(mgrSrc.includes('CORE_MANAGER_TABS'));
  assert.ok(mgrSrc.includes('نمای ساده'));
  assert.ok(read('src/components/layout/MobilePanelNav.tsx').includes('ارتقای پلن'));
});

test('Phase 35: paginated/filtered query layer, directory progressive loading & modular split of App/Admin/Manager', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { apiClient, queryTenantsPage, queryAppointmentsPage } = await import('../src/lib/apiClient');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
  const db = createSeedDatabase();

  // 1. Paginated & filterable tenant directory queries
  const page1 = queryTenantsPage(db, { page: 1, pageSize: 2 });
  assert.equal(page1.items.length, Math.min(2, page1.total));
  assert.equal(page1.page, 1);
  assert.equal(page1.pageSize, 2);
  assert.equal(page1.totalPages, Math.max(1, Math.ceil(page1.total / 2)));
  assert.equal(page1.hasMore, page1.total > 2);

  const page2 = queryTenantsPage(db, { page: 2, pageSize: 2 });
  if (page1.hasMore) {
    assert.notEqual(page2.items[0]?.id, page1.items[0]?.id);
  }

  const firstActiveTenant = db.tenants.find((t) => t.isActive);
  assert.ok(firstActiveTenant);
  const byCategory = queryTenantsPage(db, { categoryId: firstActiveTenant.categoryId, pageSize: 20 });
  assert.ok(byCategory.items.length >= 1);
  assert.ok(byCategory.items.every((t) => t.categoryId === firstActiveTenant.categoryId));

  const firstService = db.services.find((s) => s.isActive && s.tenantId === firstActiveTenant.id);
  if (firstService) {
    const byServiceQuery = queryTenantsPage(db, { query: firstService.name, pageSize: 20 });
    assert.ok(byServiceQuery.items.some((t) => t.id === firstActiveTenant.id));
  }

  const byServicesSort = queryTenantsPage(db, { sortMode: 'services', pageSize: 20 });
  assert.equal(byServicesSort.total, db.tenants.filter((t) => t.isActive).length);

  // 2. Paginated & filterable appointments queries + preview-sandbox apiClient adapters
  const firstAppt = db.appointments[0];
  assert.ok(firstAppt);
  const apptsByTenant = queryAppointmentsPage(db, {
    tenantId: firstAppt.tenantId,
    page: 1,
    pageSize: 3,
  });
  assert.ok(apptsByTenant.items.length >= 1);
  assert.ok(apptsByTenant.items.every((a) => a.tenantId === firstAppt.tenantId));
  const apptsBySearch = queryAppointmentsPage(db, {
    tenantId: firstAppt.tenantId,
    search: firstAppt.trackingCode,
  });
  assert.ok(apptsBySearch.items.some((a) => a.id === firstAppt.id));

  const sandboxTenantsPage = await apiClient.fetchTenantsPage({ page: 1, pageSize: 4 });
  assert.ok(Array.isArray(sandboxTenantsPage.items) && sandboxTenantsPage.pageSize === 4);
  const sandboxApptsPage = await apiClient.fetchAppointmentsPage({ page: 1, pageSize: 5 });
  assert.ok(Array.isArray(sandboxApptsPage.items) && sandboxApptsPage.pageSize === 5);

  // 3. BusinessesDirectoryView uses paginated query & load-more progressive disclosure
  const dirSrc = read('src/pages/BusinessesDirectoryView.tsx');
  assert.ok(dirSrc.includes('queryTenantsPage'));
  assert.ok(dirSrc.includes('DIRECTORY_PAGE_SIZE'));
  assert.ok(dirSrc.includes('hasMore'));

  // 4. Incremental God-file extractions exist and are wired via hook / lazy Suspense
  for (const rel of [
    'src/hooks/useDocumentSeoSync.ts',
    'src/components/admin/AdminCmsTab.tsx',
    'src/components/manager/ManagerAccountTab.tsx',
    'src/components/manager/ManagerTicketsTab.tsx',
    'src/components/manager/ManagerContactTab.tsx',
    'src/components/manager/ManagerManualBookingModal.tsx',
  ]) {
    assert.ok(fs.existsSync(path.resolve(process.cwd(), rel)), `${rel} must exist`);
  }

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('useDocumentSeoSync'));
  const adminSrc = read('src/pages/AdminPanelView.tsx');
  assert.ok(adminSrc.includes('AdminCmsTab'));
  const mgrSrc = read('src/pages/ManagerPanelView.tsx');
  assert.ok(
    mgrSrc.includes('ManagerAccountTab') &&
      mgrSrc.includes('ManagerTicketsTab') &&
      mgrSrc.includes('ManagerContactTab') &&
      mgrSrc.includes('ManagerManualBookingModal'),
  );
});

test('Phase 36: swipe isolation, valid gallery animations, Admin parity, and business insights', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1. Touch-gesture isolation attributes on interactive horizontal widgets
  for (const rel of [
    'src/components/ui/SwipeActionRow.tsx',
    'src/components/customer/StackedWalletDeck.tsx',
    'src/components/tenant/GalleryAlbumSlider.tsx',
    'src/components/tenant/PortfolioLightbox.tsx',
    'src/components/manager/OffersAndGiftCardsTab.tsx',
  ]) {
    assert.ok(read(rel).includes('data-swipe-ignore="true"'), `${rel} must isolate swipe gestures`);
  }

  const swipeHook = read('src/hooks/usePanelSwipe.ts');
  assert.ok(swipeHook.includes('[data-swipe-ignore="true"]'));
  assert.ok(swipeHook.includes('[role="tablist"]'));
  assert.ok(swipeHook.includes('swipeDirection'));

  // 2. Overflow clipping on swipeable panel columns + OffersAndGiftCardsTab smooth transitions
  assert.ok(read('src/pages/ManagerPanelView.tsx').includes('overflow-x-clip'));
  assert.ok(read('src/pages/CustomerPanelView.tsx').includes('overflow-x-clip'));
  assert.ok(read('src/components/manager/OffersAndGiftCardsTab.tsx').includes('kk-tab-panel-enter'));

  // 3. PortfolioLightbox fixed keyframe + fixed height stage (no jumping)
  const lightboxSrc = read('src/components/tenant/PortfolioLightbox.tsx');
  assert.ok(
    !lightboxSrc.includes('animate-[kk-gallery-fade-zoom_'),
    'PortfolioLightbox must not reference non-existent Tailwind arbitrary keyframe',
  );
  assert.ok(lightboxSrc.includes('kk-gallery-fade-zoom'));
  assert.ok(lightboxSrc.includes('kk-gallery-slide-next'));
  assert.ok(lightboxSrc.includes('kk-gallery-slide-prev'));
  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('@keyframes kk-gallery-fade-zoom-in'));
  assert.ok(cssSrc.includes('.kk-gallery-fade-zoom {'));

  // 4. Admin panel parity + business insights modal wiring
  const adminSrc = read('src/pages/AdminPanelView.tsx');
  assert.ok(adminSrc.includes('usePanelSwipe'));
  assert.ok(adminSrc.includes('FieldInfoPopover'));
  assert.ok(adminSrc.includes('kk-tab-panel-enter'));
  assert.ok(adminSrc.includes('overflow-x-clip'));
  const adminTenantsSrc = read('src/components/admin/AdminTenantsTab.tsx');
  assert.ok(adminSrc.includes('AdminTenantInsightsModal'));
  assert.ok(adminSrc.includes('AdminTenantsTab'));
  assert.ok(adminTenantsSrc.includes('onOpenInsights(t.id)'));
  assert.ok(adminTenantsSrc.includes('جزئیات'));

  // 5. Updated AGENTS.md rules gate + parity law
  const agentsSrc = read('AGENTS.md');
  assert.ok(agentsSrc.includes('three-panel parity'));
  assert.ok(agentsSrc.includes('Touch-Gesture Isolation'));
  assert.ok(agentsSrc.includes('Rule Gate'));

  // 6. Unit tests for estimateMediaBytes, formatStorageBytes & computeTenantAdminInsights
  assert.equal(estimateMediaBytes('https://example.com/photo.webp'), 0);
  // 4 base64 chars "YWJj" => 3 bytes ("abc")
  assert.equal(estimateMediaBytes('data:image/png;base64,YWJj'), 3);
  assert.equal(estimateMediaBytes('data:image/png;base64,YWI='), 2);
  assert.ok(formatStorageBytes(2048).includes('کیلوبایت'));
  assert.ok(formatStorageBytes(2 * 1024 * 1024).includes('مگابایت'));

  const db = createSeedDatabase();
  const sampleTenant = db.tenants[0];
  assert.ok(sampleTenant);

  const syntheticDb = {
    ...db,
    gallery: [
      ...db.gallery.filter((g) => g.tenantId !== sampleTenant.id),
      {
        id: 'g-inline-test',
        tenantId: sampleTenant.id,
        title: 'آپلود محلی',
        caption: 'توضیح تستی',
        imageUrl: 'data:image/webp;base64,YWJjZA==', // 4 bytes
        galleryType: 'gallery' as const,
        isVisible: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: 'g-port-test',
        tenantId: sampleTenant.id,
        title: 'نمونه‌کار تستی',
        caption: 'نمونه‌کار تستی',
        imageUrl: 'https://cdn.example.com/sample.webp',
        galleryType: 'portfolio' as const,
        isVisible: true,
        createdAt: new Date().toISOString(),
      },
    ],
    mediaAssets: [
      ...(db.mediaAssets ?? []),
      {
        id: 'ma-test',
        tenantId: sampleTenant.id,
        ownerUserId: sampleTenant.ownerUserId,
        url: 'https://cdn.example.com/reported.webp',
        mimeType: 'image/webp',
        sizeBytes: 120_000,
        purpose: 'gallery' as const,
        storageDriver: 'wp-media' as const,
        createdAt: new Date().toISOString(),
      },
    ],
  };

  const insights = computeTenantAdminInsights(syntheticDb, sampleTenant);
  assert.equal(insights.storage.galleryCount, 1);
  assert.equal(insights.storage.portfolioCount, 1);
  assert.equal(insights.storage.inlineBytes, 4);
  assert.equal(insights.storage.reportedBytes, 120_000);
  assert.equal(insights.storage.measuredBytes, 120_004);
  assert.ok(insights.storage.externalUrlCount >= 1);
  assert.equal(
    insights.booking.total,
    syntheticDb.appointments.filter((a) => a.tenantId === sampleTenant.id).length,
  );
  assert.ok(insights.booking.completionRate >= 0 && insights.booking.completionRate <= 100);
});

test('Phase 37: zero native select tags site-wide and Admin businesses search/filter/sort', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const scanDirs = ['src/pages', 'src/components'];
  const offenders: string[] = [];

  for (const dir of scanDirs) {
    const absDir = path.resolve(process.cwd(), dir);
    for (const file of fs.readdirSync(absDir)) {
      if (!file.endsWith('.tsx')) continue;
      const content = fs.readFileSync(path.join(absDir, file), 'utf8');
      if (/<select\b/.test(content)) {
        offenders.push(`${dir}/${file}`);
      }
    }
  }
  assert.deepEqual(offenders, [], `Found remaining native <select> tags in: ${offenders.join(', ')}`);

  const adminSrc =
    fs.readFileSync(path.resolve(process.cwd(), 'src/pages/AdminPanelView.tsx'), 'utf8') +
    '\n' +
    fs.readFileSync(path.resolve(process.cwd(), 'src/components/admin/AdminTenantsTab.tsx'), 'utf8');
  assert.ok(adminSrc.includes('tenantSearch'));
  assert.ok(adminSrc.includes('tenantStatusFilter'));
  assert.ok(adminSrc.includes('tenantPlanFilter'));
  assert.ok(adminSrc.includes('tenantSort'));
  assert.ok(adminSrc.includes('بیشترین فضا'));
  assert.ok(adminSrc.includes('بیشترین رزرو'));
});

test('Phase 38: lazy ManagerGalleryTab extraction and multi-file upload FileList order fix', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const managerSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/pages/ManagerPanelView.tsx'), 'utf8');
  const galleryTabSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/manager/ManagerGalleryTab.tsx'), 'utf8');
  assert.ok(managerSrc.includes("import('@/src/components/manager/ManagerGalleryTab')"));
  assert.ok(managerSrc.includes('<ManagerGalleryTab'));
  assert.ok(!managerSrc.includes('const [galTitle'));
  assert.ok(galleryTabSrc.includes('SmartSelect'));
  assert.ok(galleryTabSrc.includes('FieldInfoPopover'));
  assert.ok(galleryTabSrc.includes('kk-tab-panel-enter'));
  assert.ok(!/<select\b/.test(galleryTabSrc));
  // Ensure FileList is cloned BEFORE clearing e.target.value so uploads never drop files.
  const filesIdx = galleryTabSrc.indexOf('Array.from(e.target.files ?? [])');
  const clearIdx = galleryTabSrc.indexOf("e.target.value = ''");
  assert.ok(filesIdx > -1 && clearIdx > filesIdx);
});

test('Phase 39: extended Admin business insights (retention, peak schedule, top services, finance, profile score & quota alerts)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { createSeedDatabase } = await import('../src/data/seed');
  const { computeTenantAdminInsights } = await import('../src/lib/adminTenantInsights');

  const db = createSeedDatabase();
  const baseTenant = db.tenants[0];
  const syntheticTenant = {
    ...baseTenant,
    description: '', // Missing description (< 20 chars)
    limitOverrides: { ...baseTenant.limitOverrides, maxServices: 1 },
  };
  const syntheticDb = {
    ...db,
    tenants: [syntheticTenant, ...db.tenants.slice(1)],
    services: [
      {
        id: 'svc-a',
        tenantId: syntheticTenant.id,
        name: 'سرویس الف',
        description: '',
        durationMinutes: 45,
        price: 300_000,
        isActive: true,
      },
      {
        id: 'svc-b',
        tenantId: syntheticTenant.id,
        name: 'سرویس ب',
        description: '',
        durationMinutes: 30,
        price: 100_000,
        isActive: true,
      },
    ],
    appointments: [
      {
        id: 'a1',
        trackingCode: 'KK-1',
        tenantId: syntheticTenant.id,
        serviceId: 'svc-a',
        serviceName: 'سرویس الف',
        customerId: 'c1',
        customerName: 'علی',
        customerPhone: '09120000001',
        date: '2026-12-26', // Saturday (index 0)
        startTime: '16:00',
        endTime: '16:45',
        durationMinutes: 45,
        price: 300_000,
        discountAmount: 50_000,
        giftCardAmount: 20_000,
        status: 'completed' as const,
        paymentStatus: 'paid' as const,
        createdAt: '2026-12-26T10:00:00Z',
      },
      {
        id: 'a2',
        trackingCode: 'KK-2',
        tenantId: syntheticTenant.id,
        serviceId: 'svc-a',
        serviceName: 'سرویس الف',
        customerId: 'c1',
        customerName: 'علی',
        customerPhone: '09120000001',
        date: '2026-12-19', // Saturday (index 0)
        startTime: '17:00',
        endTime: '17:45',
        durationMinutes: 45,
        price: 300_000,
        status: 'confirmed' as const,
        paymentStatus: 'not_required' as const,
        isManualByManager: true,
        createdAt: '2026-12-19T10:00:00Z',
      },
      {
        id: 'a3',
        trackingCode: 'KK-3',
        tenantId: syntheticTenant.id,
        serviceId: 'svc-b',
        serviceName: 'سرویس ب',
        customerId: 'c2',
        customerName: 'مریم',
        customerPhone: '09120000002',
        date: '2026-11-01', // > 30 days before 2026-12-27
        startTime: '11:00',
        endTime: '11:30',
        durationMinutes: 30,
        price: 100_000,
        status: 'completed' as const,
        paymentStatus: 'paid' as const,
        createdAt: '2026-11-01T08:00:00Z',
      },
      {
        id: 'a4',
        trackingCode: 'KK-4',
        tenantId: syntheticTenant.id,
        serviceId: 'svc-b',
        serviceName: 'سرویس ب',
        customerId: 'c3',
        customerName: 'رضا',
        customerPhone: '09120000003',
        date: '2026-12-25',
        startTime: '10:00',
        endTime: '10:30',
        durationMinutes: 30,
        price: 100_000,
        status: 'cancelled' as const,
        paymentStatus: 'not_required' as const,
        createdAt: '2026-12-25T08:00:00Z',
      },
    ],
    giftCards: [
      {
        id: 'gc-1',
        tenantId: syntheticTenant.id,
        code: 'GIFT-1',
        initialBalance: 200_000,
        remainingBalance: 140_000,
        status: 'active' as const,
        createdAt: '2026-12-01T08:00:00Z',
      },
      {
        id: 'gc-2',
        tenantId: syntheticTenant.id,
        code: 'GIFT-2',
        initialBalance: 100_000,
        remainingBalance: 0,
        status: 'used' as const,
        createdAt: '2026-11-01T08:00:00Z',
      },
    ],
  };

  const insights = computeTenantAdminInsights(syntheticDb, syntheticTenant, '2026-12-27');
  assert.equal(insights.retention.uniqueCustomers, 2);
  assert.equal(insights.retention.repeatCustomers, 1);
  assert.equal(insights.retention.repeatRate, 50);
  assert.equal(insights.retention.avgRevenuePerCustomer, 350_000);
  assert.equal(insights.retention.avgTicketValue, Math.round(700_000 / 3));
  assert.equal(insights.retention.inactiveCustomers30d, 1);

  assert.equal(insights.schedule.busiestDayIndex, 0);
  assert.equal(insights.schedule.busiestDayLabel, 'شنبه');
  assert.equal(insights.schedule.busiestDayCount, 2);
  assert.equal(insights.schedule.busiestHourCount, 2);
  assert.ok(insights.schedule.busiestHourRange?.includes('۱۶:۰۰'));

  assert.equal(insights.topServices.length, 2);
  assert.equal(insights.topServices[0].serviceName, 'سرویس الف');
  assert.equal(insights.topServices[0].revenue, 600_000);
  assert.equal(insights.topServices[0].sharePercent, 86);

  assert.equal(insights.finance.totalDiscountsGiven, 50_000);
  assert.equal(insights.finance.giftCardRedeemed, 20_000);
  assert.equal(insights.finance.giftCardRemainingLiability, 140_000);
  assert.equal(insights.finance.onlinePaidSharePercent, 67);
  assert.equal(insights.finance.manualSharePercent, 25);

  assert.ok(insights.readiness.missingItems.includes('توضیحات معرفی'));
  assert.ok(insights.readiness.profileScore < 100);
  assert.ok(insights.readiness.quotaAlerts.some((a) => a.includes('تعداد خدمات')));

  const modalSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/admin/AdminTenantInsightsModal.tsx'),
    'utf8',
  );
  assert.ok(modalSrc.includes('بازگشت مشتری و رفتار مالی'));
  assert.ok(modalSrc.includes('شلوغ‌ترین روزها و بازه ساعت'));
  assert.ok(modalSrc.includes('پرفروش‌ترین خدمات'));
  assert.ok(modalSrc.includes('امتیاز تکمیل پروفایل'));
  assert.ok(modalSrc.includes('نزدیک سقف سهمیه'));
});

test('Phase 40: zero hardcoded input placeholders and zero example.com references in UI', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const offenders: string[] = [];
  const exampleHits: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(tsx|ts)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        const rel = path.relative(process.cwd(), full);
        if (entry.name.endsWith('.tsx')) {
          const matches = text.match(/placeholder\s*=\s*(?:"[^"]+"|'[^']+'|\{[^}]+\})/g) ?? [];
          for (const m of matches) {
            if (m.replace(/\s+/g, '') === 'placeholder={placeholder}') continue;
            // Allow dropdown button default labels inside SmartSelectField
            if (rel.endsWith('SmartSelectField.tsx') && (m.includes('انتخاب کنید') || m.includes('انتخاب موارد'))) {
              continue;
            }
            offenders.push(`${rel}: ${m}`);
          }
        }
        if (/example\.com/i.test(text)) {
          exampleHits.push(rel);
        }
      }
    }
  };
  walk(path.resolve(process.cwd(), 'src'));
  assert.deepEqual(offenders, [], `Found remaining hardcoded placeholders: ${offenders.join(', ')}`);
  assert.deepEqual(exampleHits, [], `Found remaining example.com references: ${exampleHits.join(', ')}`);
});

test('Phase 41: humanized Persian public copy without repetitive AI buzzwords', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
  const targets = [
    'src/data/landingContent.ts',
    'public/llms.txt',
    'src/pages/AboutView.tsx',
    'src/components/auth/AuthModal.tsx',
    'src/components/manager/SmsMarketingTab.tsx',
    'src/components/branch/BranchesAndNfcTab.tsx',
    'src/components/auth/LockProgressEmblem.tsx',
  ];
  const buzzwords = ['هوشمند', 'یکپارچه', 'بی‌دردسر'];
  const hits: string[] = [];
  for (const rel of targets) {
    const content = read(rel);
    for (const word of buzzwords) {
      if (content.includes(word)) {
        hits.push(`${rel}: ${word}`);
      }
    }
  }
  assert.deepEqual(hits, [], `Found remaining buzzwords: ${hits.join(', ')}`);
});

test('Phase 42: hybrid mobile app-first HomeDiscoveryDeck, desktop section preservation & swipeable ShowcaseTenants rail', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const deckSrc = read('src/components/home/HomeDiscoveryDeck.tsx');
  assert.ok(!deckSrc.includes('<h1'), 'HomeDiscoveryDeck must never add a second H1');
  assert.ok(!deckSrc.includes('kk-surface'), 'HomeDiscoveryDeck must stay unboxed (no kk-surface)');
  assert.ok(!deckSrc.includes('kk-box-sub'), 'HomeDiscoveryDeck must avoid nested kk-box-sub');
  assert.ok(deckSrc.includes('kk-btn-beam'), 'Search pill trigger should include beam accent');
  assert.ok(deckSrc.includes('kk-spotlight-card'), 'Bento quick actions should use spotlight interaction');
  assert.ok(deckSrc.includes('data-swipe-ignore="true"'), 'Story rail must isolate horizontal swipe');
  assert.ok(deckSrc.includes('lg:grid-cols-6'), 'Story rail should settle into 6-column grid on desktop');
  assert.ok(deckSrc.includes('RollingNumberTicker'), 'Proof strip should use animated real DB counters');
  for (const word of ['هوشمند', 'یکپارچه', 'بی‌دردسر']) {
    assert.ok(!deckSrc.includes(word), `HomeDiscoveryDeck must not include AI buzzword: ${word}`);
  }

  const homeSrc = read('src/pages/HomeView.tsx');
  assert.ok(homeSrc.includes('HomeDiscoveryDeck'), 'HomeView must render HomeDiscoveryDeck');
  assert.ok(homeSrc.includes('onOpenGlobalSearch'), 'HomeView must accept onOpenGlobalSearch');
  assert.ok(homeSrc.includes('data-section="discovery_deck"'), 'HomeView must tag discovery deck section');
  assert.ok(!homeSrc.includes('order-2 lg:order-none'), 'Hero must stay first visually on mobile and desktop');
  assert.ok(homeSrc.includes('data-section={sec.id}'), 'Home sections must expose data-section anchors');

  const appSrc = read('src/App.tsx');
  assert.ok(
    appSrc.includes('onOpenGlobalSearch={handleOpenGlobalSearch}') ||
      appSrc.includes('onOpenGlobalSearch={() => setSearchModalOpen(true)}'),
    'App.tsx must wire search pill to GlobalSearchModal',
  );

  const showcaseSrc = read('src/components/home/ShowcaseTenantsSection.tsx');
  assert.ok(showcaseSrc.includes('snap-x snap-mandatory'), 'ShowcaseTenantsSection must swipe cleanly on mobile');
  assert.ok(showcaseSrc.includes('data-swipe-ignore="true"'), 'ShowcaseTenantsSection must isolate horizontal swipe');
  assert.ok(showcaseSrc.includes('md:grid md:grid-cols-3'), 'ShowcaseTenantsSection must preserve 3-column desktop grid');
});

test('Phase 43: zero-jump hero/features animation stages, top_rated & offersOnly directory pages, and high-contrast cities strip', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
  const { queryTenantsPage } = await import('../src/lib/apiClient');

  // 1) Fixed heights prevent jump in LiveBookingScene and FeaturesTabShowcase
  const liveScene = read('src/components/home/LiveBookingScene.tsx');
  assert.ok(liveScene.includes('h-[196px] overflow-hidden'));
  assert.ok(liveScene.includes('h-[228px] sm:h-[244px]'));
  assert.ok(liveScene.includes('shrink-0'));

  const featuresSrc = read('src/components/home/FeaturesTabShowcase.tsx');
  const fixedStageMatches = featuresSrc.match(/h-\[288px\] sm:h-\[300px\]/g) ?? [];
  assert.equal(fixedStageMatches.length, 7, 'All 7 feature stages must share one exact fixed height');

  // 2) Directory query supports offersOnly and top_rated sorting
  const db = createSeedDatabase();
  const offerPage = queryTenantsPage(db, { offersOnly: true, pageSize: 50 });
  const offerTenantIds = new Set([
    ...(db.discountCodes ?? []).filter((d) => d.isActive).map((d) => d.tenantId),
    ...(db.servicePackages ?? []).filter((p) => p.isActive).map((p) => p.tenantId),
  ]);
  assert.ok(offerPage.items.every((t) => offerTenantIds.has(t.id)));

  const topRatedPage = queryTenantsPage(db, { sortMode: 'top_rated', pageSize: 50 });
  assert.ok(topRatedPage.items.length > 0);

  // 3) Bento cards navigate to filtered directory pages instead of single tenant pages
  const deckSrc = read('src/components/home/HomeDiscoveryDeck.tsx');
  assert.ok(deckSrc.includes("onOpenBusinesses({ sortMode: 'top_rated' })"));
  assert.ok(deckSrc.includes('onOpenBusinesses({ offersOnly: true })'));
  assert.ok(deckSrc.includes('citiesRailRef'), 'Popular cities must use a scrollable rail ref');
  assert.ok(deckSrc.includes('overflow-x-auto kk-scrollbar-none snap-x snap-mandatory scroll-smooth'));

  // 4) BusinessesDirectoryView exposes top_rated sort and offersOnly controls
  const dirSrc = read('src/pages/BusinessesDirectoryView.tsx');
  assert.ok(dirSrc.includes('initialOffersOnly'));
  assert.ok(dirSrc.includes('initialSortMode'));
  assert.ok(dirSrc.includes("value: 'top_rated'"));
  assert.ok(dirSrc.includes('تخفیف‌دار'));
});

test('Phase 44: always-on 3D pedestrian, non-interactive showcase animations, top personal activity strip, newest registered heading, search pill fix, and scrollable cities affordances', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const streetSrc = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(!streetSrc.includes('isLightweightMobile'));
  assert.ok(!streetSrc.includes('mobile3dOptIn'));
  assert.ok(!streetSrc.includes('حالت سبک موبایل'));
  assert.ok(streetSrc.includes('<StreetPedestrian3D'));

  const liveScene = read('src/components/home/LiveBookingScene.tsx');
  assert.ok(liveScene.includes('h-[196px] overflow-hidden'));
  assert.ok(liveScene.includes('compact = false'));
  assert.ok(liveScene.includes('h-[96px] overflow-hidden'));
  assert.ok(liveScene.includes('pointer-events-none'));
  assert.ok(!liveScene.includes('onClick='));
  assert.ok(!liveScene.includes('playUiSound'));

  const featuresSrc = read('src/components/home/FeaturesTabShowcase.tsx');
  assert.ok(featuresSrc.includes('pointer-events-none'));
  assert.ok(!featuresSrc.includes('onClick='));
  assert.ok(!featuresSrc.includes('playUiSound'));

  const deckSrc = read('src/components/home/HomeDiscoveryDeck.tsx');
  assert.ok(deckSrc.includes('floatingUnderHero'));
  assert.ok(deckSrc.includes('w-full max-w-full min-w-0 flex items-stretch'));
  assert.ok(deckSrc.includes('kk-btn-beam flex-1 min-w-0 overflow-hidden'));
  assert.ok(deckSrc.includes('جدیدترین کسب‌وکارهای ثبت‌شده'));
  assert.ok(!deckSrc.includes('منتخب نزدیک‌تر به شما'));
  assert.ok(deckSrc.includes('Date.parse(tenant.createdAt'));
  assert.ok(deckSrc.includes('ChevronLeft') && deckSrc.includes('ChevronRight'));
  assert.ok(deckSrc.includes('برای دیدن همه بکشید'));
  assert.ok(deckSrc.includes('bg-gradient-to-l') && deckSrc.includes('bg-gradient-to-r'));

  const activitySrc = read('src/components/home/HomePersonalActivityStrip.tsx');
  assert.ok(activitySrc.includes('نوبت بعدی من'));
  assert.ok(activitySrc.includes('آخرین بازدیدهای شما'));
  assert.ok(activitySrc.includes('!currentUser || (!nextAppointment && recentTenants.length === 0)'));

  const homeSrc = read('src/pages/HomeView.tsx');
  const stripIdx = homeSrc.indexOf('<HomePersonalActivityStrip');
  const sectionsIdx = homeSrc.indexOf('activeSections.map(');
  assert.ok(stripIdx > 0 && sectionsIdx > stripIdx, 'Personal activity strip must render at the very top of HomeView');
  assert.ok(homeSrc.includes('-mt-6 sm:-mt-7 lg:mt-2'));
  assert.ok(homeSrc.includes('floatingUnderHero={hasHeroSection}'));
  assert.ok(homeSrc.includes('<LiveBookingScene compact'));
  assert.ok(homeSrc.includes('hidden lg:block lg:col-span-6 kk-hero-stagger py-6'));

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('kk_recent_tenants_v1'));
  assert.ok(appSrc.includes('recentTenantSlugs={recentTenantSlugs}'));
  assert.ok(appSrc.includes('onOpenCustomerAppointment={openCustomerAppointmentDeepLink}'));
});

test('Phase 45: portaled safe-area mobile drawer, zero text clipping across home & directory cards, and full-width RTL street header', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) Navbar mobile drawer portals to document.body with 100dvh, rounded edges, and safe-area top/bottom padding
  const navbarSrc = read('src/components/layout/Navbar.tsx');
  assert.ok(navbarSrc.includes('createPortal('));
  assert.ok(navbarSrc.includes('h-[100dvh]'));
  assert.ok(navbarSrc.includes('safe-area-inset-top'));
  assert.ok(navbarSrc.includes('safe-area-inset-bottom'));
  assert.ok(navbarSrc.includes('rounded-l-3xl'));

  // 2) Hero subtitle, search pill, category icons, bento quick actions, story rail, and directory titles do not chop text with line-clamp-1 / truncate
  const homeSrc = read('src/pages/HomeView.tsx');
  assert.ok(!homeSrc.includes('line-clamp-1 sm:line-clamp-2'));

  const deckSrc = read('src/components/home/HomeDiscoveryDeck.tsx');
  assert.ok(!deckSrc.includes('leading-tight line-clamp-1'));
  assert.ok(!deckSrc.includes('text-[11px] text-slate-500 dark:text-slate-400 truncate'));
  assert.ok(!deckSrc.includes('text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-50 truncate'));
  assert.ok(!deckSrc.includes('leading-snug line-clamp-1'));

  const dirSrc = read('src/pages/BusinessesDirectoryView.tsx');
  assert.ok(!dirSrc.includes('line-clamp-1 sm:line-clamp-none'));

  // 3) Global CSS removes forced balance/pretty squishing on RTL start-aligned headings/paragraphs while preserving .text-pretty utility
  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('text-wrap: wrap;'));
  assert.ok(cssSrc.includes('text-wrap: pretty;'));

  const streetSrc = read('src/components/home/BusinessStreetShowcase.tsx');
  assert.ok(streetSrc.includes('w-full text-[1.2rem] sm:text-3xl'));
  assert.ok(streetSrc.includes('w-full flex lg:hidden flex-wrap items-center justify-between'));
});

test('Phase 46: scroll threshold state, debounced DB save with lifecycle flush, idle chunk prefetch, offscreen animation pausing, O(1) alert maps & lighter mobile blur', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('useMemo'));
  assert.ok(!appSrc.includes('const [scrollY, setScrollY] = useState'), 'App must not re-render whole tree on every scroll pixel');
  assert.ok(appSrc.includes('const [isScrolled, setIsScrolled] = useState<boolean>'));
  assert.ok(appSrc.includes('pendingDbSaveRef'));
  assert.ok(appSrc.includes("window.addEventListener('pagehide', flushPendingSave)"));
  assert.ok(appSrc.includes("document.addEventListener('visibilitychange', onVisibilityChange)"));
  assert.ok(appSrc.includes("void import('@/src/components/auth/AuthModal')"));
  assert.ok(appSrc.includes("void import('@/src/components/booking/BookingAlertsDrawer')"));
  assert.ok(appSrc.includes("void import('@/src/components/layout/GlobalSearchModal')"));
  assert.ok(appSrc.includes('const activeUnreadAlerts = useMemo('));
  assert.ok(appSrc.includes('const activeTenantContact: TenantFloatingContactContext | undefined = useMemo('));

  for (const rel of [
    'src/components/home/LiveBookingScene.tsx',
    'src/components/home/FeaturesTabShowcase.tsx',
    'src/components/home/AnimatedBookingBoard.tsx',
  ]) {
    const src = read(rel);
    assert.ok(src.includes('IntersectionObserver'), `${rel} must pause offscreen timers/tweens via IntersectionObserver`);
  }

  const alertsSrc = read('src/components/booking/BookingAlertsDrawer.tsx');
  assert.ok(alertsSrc.includes('appointmentsById'));
  assert.ok(alertsSrc.includes('tenantsById'));
  assert.ok(alertsSrc.includes('backdrop-blur-none sm:backdrop-blur-xs'));

  const authSrc = read('src/components/auth/AuthModal.tsx');
  assert.ok(authSrc.includes('const previewAccounts = useMemo('));
  assert.ok(authSrc.includes('backdrop-blur-none sm:backdrop-blur-xs'));

  const cssSrc = read('src/index.css');
  assert.ok(cssSrc.includes('backdrop-filter: blur(12px) saturate(1.35);'));
});

test('Phase 47: zero Vite build warnings, centralized canUserManageTenant helper, extracted App hooks & memoized shell components', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) Vite config uses import.meta.dirname and clean chunk limits without losing vendor-three
  const viteSrc = read('vite.config.ts');
  assert.ok(!viteSrc.includes('__dirname'), 'vite.config.ts must not use __dirname');
  assert.ok(viteSrc.includes('import.meta.dirname'));
  assert.ok(viteSrc.includes('vendor-three'));
  assert.ok(viteSrc.includes('chunkSizeWarningLimit: 620'));

  // 2) Centralized canUserManageTenant access boundary supports admin, owner, tenantIds & memberships
  const { canUserManageTenant } = await import('../src/lib/access');
  const db = createSeedDatabase();
  const t0 = db.tenants[0]!;
  const adminUser = db.users.find((u) => u.role === 'admin')!;
  const baseMgr = db.users.find((u) => u.role === 'manager' && u.tenantId === t0.id)!;
  const t1 = db.tenants.find((t) => t.ownerUserId !== baseMgr.id)!;
  const custUser = db.users.find((u) => u.role === 'customer')!;

  assert.equal(canUserManageTenant(db, adminUser, t0.id), true);
  assert.equal(canUserManageTenant(db, baseMgr, t0.id), true);
  assert.equal(canUserManageTenant(db, baseMgr, t1.id), false);
  assert.equal(canUserManageTenant(db, { ...baseMgr, isDisabled: true }, t0.id), false);
  assert.equal(canUserManageTenant(db, custUser, t0.id), false);
  assert.equal(canUserManageTenant(db, { ...baseMgr, tenantIds: [t1.id] }, t1.id), true);
  assert.equal(
    canUserManageTenant(
      {
        ...db,
        memberships: [
          {
            id: 'mem-1',
            userId: baseMgr.id,
            tenantId: t1.id,
            role: 'manager',
            permissions: [],
            createdAt: new Date().toISOString(),
          },
        ],
      },
      baseMgr,
      t1.id,
    ),
    true,
  );

  // 3) Extracted hooks wired in App.tsx & reduced App.tsx footprint
  assert.ok(fs.existsSync(path.resolve(process.cwd(), 'src/hooks/useManagerCatalogActions.ts')));
  assert.ok(fs.existsSync(path.resolve(process.cwd(), 'src/hooks/useAdminActions.ts')));
  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('useManagerCatalogActions'));
  assert.ok(appSrc.includes('useAdminActions'));
  assert.ok(appSrc.includes('canUserManageTenant'));

  // 4) Core shell views/bars wrapped in memo for smooth universal device responsiveness
  for (const rel of [
    'src/pages/HomeView.tsx',
    'src/components/layout/Navbar.tsx',
    'src/components/layout/Footer.tsx',
    'src/components/layout/MobileBottomTabBar.tsx',
  ]) {
    assert.ok(read(rel).includes('= memo('), `${rel} must be wrapped in React.memo`);
  }
});

test('Phase 48: AdminPanelView, ManagerPanelView, and TenantProfileView modular lazy chunks and React.memo isolation hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const extractedGroups: Array<{ host: string; modules: Array<{ file: string; symbol: string }> }> = [
    {
      host: 'src/pages/AdminPanelView.tsx',
      modules: [
        { file: 'src/components/admin/AdminCatalogTab.tsx', symbol: 'AdminCatalogTab' },
        { file: 'src/components/admin/AdminCategoriesTab.tsx', symbol: 'AdminCategoriesTab' },
        { file: 'src/components/admin/AdminTicketsTab.tsx', symbol: 'AdminTicketsTab' },
        { file: 'src/components/admin/AdminUsersTab.tsx', symbol: 'AdminUsersTab' },
      ],
    },
    {
      host: 'src/pages/ManagerPanelView.tsx',
      modules: [
        { file: 'src/components/manager/ManagerServicesTab.tsx', symbol: 'ManagerServicesTab' },
        { file: 'src/components/manager/ManagerHoursTab.tsx', symbol: 'ManagerHoursTab' },
        { file: 'src/components/manager/ManagerProfileTab.tsx', symbol: 'ManagerProfileTab' },
        { file: 'src/components/manager/ManagerApptDetailModal.tsx', symbol: 'ManagerApptDetailModal' },
      ],
    },
    {
      host: 'src/pages/TenantProfileView.tsx',
      modules: [
        { file: 'src/components/tenant/TenantPortfolioGallerySection.tsx', symbol: 'TenantPortfolioGallerySection' },
        { file: 'src/components/tenant/TenantReviewsSection.tsx', symbol: 'TenantReviewsSection' },
        { file: 'src/components/booking/TenantBookingSidebarPanel.tsx', symbol: 'TenantBookingSidebarPanel' },
        { file: 'src/components/booking/TenantReceiptModal.tsx', symbol: 'TenantReceiptModal' },
      ],
    },
    {
      host: 'src/components/booking/TenantBookingSidebarPanel.tsx',
      modules: [
        { file: 'src/components/booking/TenantPaymentGatewayBox.tsx', symbol: 'TenantPaymentGatewayBox' },
      ],
    },
  ];

  for (const group of extractedGroups) {
    const hostSrc = read(group.host);
    for (const mod of group.modules) {
      assert.ok(fs.existsSync(path.resolve(process.cwd(), mod.file)), `${mod.file} must exist`);
      const modSrc = read(mod.file);
      assert.ok(modSrc.includes('= memo('), `${mod.file} must be wrapped in React.memo`);
      assert.ok(!modSrc.includes('<select'), `${mod.file} must not contain native <select>`);
      assert.ok(!modSrc.includes('placeholder='), `${mod.file} must not contain placeholder text`);
      assert.ok(hostSrc.includes(`const ${mod.symbol} = lazy(`), `${group.host} must lazy-import ${mod.symbol}`);
    }
  }
});

test('Phase 49: AGENTS.md, RULES.md, GEMINI.md & HANDOFF.md enforce cross-device speed, zero-truncation RTL, anti-monolith limits & Pre-Edit Stop-and-Ask Gate', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const agentsSrc = read('AGENTS.md');
  for (const needle of [
    'Zero-Truncation',
    '100dvh',
    '0 bundler warnings',
    'React.lazy',
    'React.memo',
    'requestIdleCallback',
    'Pre-Edit Stop-and-Ask Gate',
    'TenantMembership',
  ]) {
    assert.ok(agentsSrc.includes(needle), `AGENTS.md missing ${needle}`);
  }

  const rulesSrc = read('.antigravity/RULES.md');
  assert.ok(rulesSrc.includes('Pre-Edit Stop-and-Ask Gate'));
  assert.ok(rulesSrc.includes('Zero-Truncation'));
  assert.ok(rulesSrc.includes('Zero-Warning'));

  const geminiSrc = read('GEMINI.md');
  assert.ok(geminiSrc.includes('Pre-Edit Stop-and-Ask Rule Gate'));

  const handoffLines = read('.antigravity/HANDOFF.md').trimEnd().split('\n');
  assert.ok(handoffLines.length <= 25, `HANDOFF.md must stay <= 25 lines, got ${handoffLines.length}`);
});

test('Phase 51: Zero static seed.ts entry imports, CustomerPanelView lazy tabs, full page React.memo parity & CSS/rule hygiene', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // Entry/production modules must never statically import heavy seed fixtures
  for (const rel of ['src/App.tsx', 'src/lib/apiClient.ts', 'src/lib/wpRepository.ts', 'src/lib/storage.ts']) {
    const src = read(rel);
    assert.ok(!/from\s+['"]@?\.?\.?\/?.*data\/seed['"]/.test(src), `${rel} must not statically import src/data/seed`);
  }
  assert.ok(read('src/data/defaults.ts').includes('export const DEFAULT_NAV_MENU'));
  assert.ok(read('src/lib/storage.ts').includes('export function loadCachedDatabaseSync'));
  assert.ok(read('src/App.tsx').includes("import('@/src/lib/repository')"));
  assert.ok(read('src/lib/apiClient.ts').includes("await import('./repository')"));

  // Every page view in src/pages/ must be wrapped in React.memo
  const pagesDir = path.resolve(process.cwd(), 'src/pages');
  for (const entry of fs.readdirSync(pagesDir).filter((f) => f.endsWith('.tsx'))) {
    const src = fs.readFileSync(path.join(pagesDir, entry), 'utf8');
    assert.ok(src.includes('= memo('), `src/pages/${entry} must be wrapped in React.memo`);
  }

  // CustomerPanelView lazy-loads extracted memo tabs
  const custSrc = read('src/pages/CustomerPanelView.tsx');
  for (const mod of [
    { file: 'src/components/customer/CustomerProfileTab.tsx', symbol: 'CustomerProfileTab' },
    { file: 'src/components/customer/CustomerFavoritesTab.tsx', symbol: 'CustomerFavoritesTab' },
  ]) {
    assert.ok(fs.existsSync(path.resolve(process.cwd(), mod.file)), `${mod.file} must exist`);
    assert.ok(read(mod.file).includes('= memo('), `${mod.file} must be wrapped in React.memo`);
    assert.ok(custSrc.includes(`const ${mod.symbol} = lazy(`), `CustomerPanelView must lazy-import ${mod.symbol}`);
  }

  // Key content views/modals have zero leftover truncate/line-clamp classes
  for (const rel of [
    'src/pages/AboutView.tsx',
    'src/pages/BusinessesDirectoryView.tsx',
    'src/components/home/GuidesSection.tsx',
    'src/components/manager/CustomerCrmTab.tsx',
    'src/components/auth/AuthModal.tsx',
    'src/components/home/FeaturesTabShowcase.tsx',
  ]) {
    assert.ok(!/\b(truncate|line-clamp-\d+)\b/.test(read(rel)), `${rel} must not contain truncate or line-clamp classes`);
  }

  // Unused CSS helpers pruned and AGENTS.md updated with explicit rules
  const cssSrc = read('src/index.css');
  for (const unused of ['.kk-heading-bar', '.kk-full-bleed', '.kk-heading-delay-1', '.kk-heading-delay-2']) {
    assert.ok(!cssSrc.includes(unused), `src/index.css should not retain unused ${unused}`);
  }
  const agentsSrc = read('AGENTS.md');
  assert.ok(agentsSrc.includes('Permitted `truncate` exceptions'));
  assert.ok(agentsSrc.includes('src/lib/storage.ts'));
  assert.ok(agentsSrc.includes('never statically import `src/data/seed.ts`'));
});

test('Phase 52: Bespoke editorial WebP assets (<120KB), photography-first sections & zero static GSAP imports', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const expectedAssets = [
    'public/images/hero-mobile-backdrop.webp',
    'public/images/how-step-discover.webp',
    'public/images/how-step-schedule.webp',
    'public/images/how-step-confirmed.webp',
    'public/images/plans-editorial-banner.webp',
    'public/images/contact-studio-scene.webp',
  ];
  for (const asset of expectedAssets) {
    const abs = path.resolve(process.cwd(), asset);
    assert.ok(fs.existsSync(abs), `${asset} must exist`);
    const bytes = fs.statSync(abs).size;
    assert.ok(bytes > 0 && bytes < 120 * 1024, `${asset} must be < 120 KB (got ${bytes} bytes)`);
  }

  for (const rel of [
    'src/components/home/LiveBookingScene.tsx',
    'src/components/home/FeaturesTabShowcase.tsx',
    'src/components/home/HowItWorksStrip.tsx',
  ]) {
    const src = read(rel);
    assert.ok(!/from\s+['"]gsap(?:\/[^'"]+)?['"]/.test(src), `${rel} must not statically import gsap`);
    assert.ok(src.includes("import('gsap')"), `${rel} must dynamically import gsap`);
  }

  assert.ok(read('src/pages/HomeView.tsx').includes('EDITORIAL_IMAGES.heroMobileBackdrop'));
  const mapSrc = read('src/components/home/NearbyMapSection.tsx');
  assert.ok(mapSrc.includes('SafeImage'), 'NearbyMapSection must render tenant cover photos via SafeImage');
  assert.ok(!mapSrc.includes('line-clamp-2'), 'NearbyMapSection must not truncate card text with line-clamp-2');
  const stepsSrc = read('src/components/home/HowItWorksStrip.tsx');
  assert.ok(stepsSrc.includes('resolveRoadmapStepImage'));
  assert.ok(read('src/pages/PlansView.tsx').includes('GRAPHICS_3D.plansGrowth'));
  assert.ok(read('src/pages/ContactView.tsx').includes('EDITORIAL_IMAGES.contactStudio'));
  assert.ok(read('src/pages/RegisterBusinessView.tsx').includes('GRAPHICS_3D.storeLaunch'));
});

test('Phase 53: 3D isometric WebP suite, icon categories, compact mobile roadmap, 3D flipping booking pass & full Admin visual/motion CMS', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const assets3d = [
    'public/images/3d-step-map.webp',
    'public/images/3d-step-service.webp',
    'public/images/3d-step-calendar.webp',
    'public/images/3d-step-ticket.webp',
    'public/images/3d-lock-deposit.webp',
    'public/images/3d-loyalty-sms.webp',
    'public/images/3d-nfc-stand.webp',
    'public/images/3d-pwa-support.webp',
    'public/images/3d-plans-growth.webp',
    'public/images/3d-store-launch.webp',
  ];
  for (const asset of assets3d) {
    const abs = path.resolve(process.cwd(), asset);
    assert.ok(fs.existsSync(abs), `${asset} must exist`);
    const bytes = fs.statSync(abs).size;
    assert.ok(bytes > 0 && bytes < 120 * 1024, `${asset} must be < 120 KB (got ${bytes} bytes)`);
  }

  // Category tiles reverted to minimalist line icons (no photo resolver)
  const deckSrc = read('src/components/home/HomeDiscoveryDeck.tsx');
  assert.ok(!deckSrc.includes('resolveCategoryImage'), 'HomeDiscoveryDeck category tiles must use icons, not photos');
  assert.ok(deckSrc.includes('resolveCategoryVisual'));

  // Roadmap compact on mobile + smart keyword/icon image resolver
  const roadmapSrc = read('src/components/home/HowItWorksStrip.tsx');
  assert.ok(roadmapSrc.includes('resolveRoadmapStepImage'));
  assert.ok(roadmapSrc.includes('w-20 h-20'), 'HowItWorksStrip must render compact thumbnails on mobile');
  assert.ok(roadmapSrc.includes('md:max-w-[300px]'), 'HowItWorksStrip must keep editorial 4:3 cards on desktop');

  // 3D perspective flipping booking pass driven by editable BookingBoardConfig
  const boardSrc = read('src/components/home/AnimatedBookingBoard.tsx');
  assert.ok(boardSrc.includes('preserve-3d'));
  assert.ok(boardSrc.includes('rotateY(180deg)'));
  assert.ok(boardSrc.includes('BookingBoardConfig'));

  // FeaturesTabShowcase Tab 01 unified to barber business only + editable tabsOverride
  const featSrc = read('src/components/home/FeaturesTabShowcase.tsx');
  assert.ok(featSrc.includes('tabsOverride'));
  assert.ok(!featSrc.includes('GENERATED_IMAGES.beauty'), 'Tab 01 barber profile must not mix beauty image');
  assert.ok(featSrc.includes('GRAPHICS_3D.lockDeposit'));
  assert.ok(featSrc.includes('GRAPHICS_3D.loyaltySms'));
  assert.ok(featSrc.includes('GRAPHICS_3D.nfcStand'));
  assert.ok(featSrc.includes('GRAPHICS_3D.pwaSupport'));

  // Full Admin editability: lazy React.memo AdminVisualSectionsEditor + per-step image picker in AdminMenusAndRoadmapEditor
  const editorSrc = read('src/components/admin/AdminVisualSectionsEditor.tsx');
  assert.ok(editorSrc.includes('= memo('), 'AdminVisualSectionsEditor must be wrapped in React.memo');
  assert.ok(!/<select[\s>]/.test(editorSrc), 'AdminVisualSectionsEditor must not use native <select>');
  assert.ok(!/placeholder\s*=/.test(editorSrc), 'AdminVisualSectionsEditor must not use placeholder attributes');

  const cmsSrc = read('src/components/admin/AdminCmsTab.tsx');
  assert.ok(cmsSrc.includes('const AdminVisualSectionsEditor = lazy('), 'AdminCmsTab must lazy-load AdminVisualSectionsEditor');
  assert.ok(cmsSrc.includes('visual_motion'));

  const menusSrc = read('src/components/admin/AdminMenusAndRoadmapEditor.tsx');
  assert.ok(menusSrc.includes('VISUAL_MEDIA_LIBRARY'));
  assert.ok(menusSrc.includes('imageUrl'));
  assert.ok(!/<select[\s>]/.test(menusSrc), 'AdminMenusAndRoadmapEditor must not use native <select>');

  // Dynamic smart roadmap resolver tests
  const { resolveRoadmapStepImage, GRAPHICS_3D } = await import('../src/data/defaults');
  assert.equal(resolveRoadmapStepImage({ title: 'جستجو روی نقشه محله' }).src, GRAPHICS_3D.stepMap);
  assert.equal(resolveRoadmapStepImage({ title: 'پرداخت بیعانه امن' }).src, GRAPHICS_3D.lockDeposit);
  assert.equal(resolveRoadmapStepImage({ title: 'اسکن استند NFC' }).src, GRAPHICS_3D.nfcStand);
  assert.equal(
    resolveRoadmapStepImage({ title: 'مرحله سفارشی', imageUrl: '/images/3d-pwa-support.webp' }).src,
    '/images/3d-pwa-support.webp',
  );
});

test('Phase 54: single-line category shortName, tactile icon squircles, alternating surface bands, asymmetric bento, cinematic stories & 3D Final CTAs hold', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const contractsSrc = read('src/types/contracts.ts');
  assert.ok(contractsSrc.includes('shortName?: string;'));

  const wpSyncSrc = read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
  assert.ok(wpSyncSrc.includes("'shortName' => 'گیم‌نت'"));
  assert.ok(wpSyncSrc.includes("'shortName' => 'تعمیرگاه'"));

  const adminCatSrc = read('src/components/admin/AdminCategoriesTab.tsx');
  const adminCatModalSrc = read('src/components/admin/AdminCategoryEditModal.tsx');
  assert.ok(adminCatSrc.includes('AdminCategoryEditModal'));
  assert.ok(adminCatSrc.includes('نام کوتاه نمایشی'));
  assert.ok(adminCatModalSrc.includes('نام کوتاه زیر آیکون'));
  assert.ok(!/<select[\s>]/.test(adminCatSrc));
  assert.ok(!/placeholder\s*=/.test(adminCatSrc));

  const deckSrc = read('src/components/home/HomeDiscoveryDeck.tsx');
  assert.ok(deckSrc.includes('resolveCategoryShortName'));
  assert.ok(deckSrc.includes('mt-auto text-[10px]'));
  assert.ok(deckSrc.includes('kk-cat-squircle'));
  assert.ok(deckSrc.includes('kk-cat-squircle-primary'));
  assert.ok(deckSrc.includes('kk-story-card'));
  assert.ok(deckSrc.includes('isNearbyHero'));
  assert.ok(deckSrc.includes('isOffersTile'));
  assert.ok(!deckSrc.includes('kk-surface'));
  assert.ok(!deckSrc.includes('kk-box-sub'));

  const homeSrc = read('src/pages/HomeView.tsx');
  assert.ok(homeSrc.includes('kk-surface-band'));
  assert.ok(homeSrc.includes('kk-surface-band-accent'));
  assert.ok(homeSrc.includes('GRAPHICS_3D.stepTicket'));
  assert.ok(homeSrc.includes('GRAPHICS_3D.storeLaunch'));

  const cssSrc = read('src/index.css');
  for (const cls of [
    '.kk-cat-squircle',
    '.kk-cat-squircle-primary',
    '.kk-surface-band',
    '.kk-surface-band-accent',
    '.kk-story-card',
    '.kk-icon-anim-snip',
    '.kk-icon-anim-pulse',
    '.kk-icon-anim-grid',
  ]) {
    assert.ok(cssSrc.includes(cls), `src/index.css missing ${cls}`);
  }

  const { resolveCategoryShortName } = await import('../src/data/defaults');
  assert.equal(resolveCategoryShortName({ name: 'گیم‌نت و مرکز بازی', slug: 'gamenet' }), 'گیم‌نت');
  assert.equal(resolveCategoryShortName({ name: 'تعمیرگاه و مکانیکی', slug: 'mechanic' }), 'تعمیرگاه');
  assert.equal(resolveCategoryShortName({ name: 'سالن زیبایی زنانه', slug: 'beauty' }), 'زیبایی');
  assert.equal(resolveCategoryShortName({ name: 'سالن تخصصی عروس', shortName: 'عروس' }), 'عروس');
  assert.equal(resolveCategoryShortName({ name: 'کارواش و دیتیلینگ' }), 'کارواش');
});

test('Phase 55: full-field compact AdminCategoryEditModal, clean responsive AdminCategoriesTab, full patch validation & WP category sync', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) Lazy memoized AdminCategoryEditModal covers every BusinessCategory field cleanly
  const modalSrc = read('src/components/admin/AdminCategoryEditModal.tsx');
  assert.ok(modalSrc.includes('= memo('), 'AdminCategoryEditModal must be wrapped in React.memo');
  assert.ok(modalSrc.includes('<MotionPortalModal'), 'AdminCategoryEditModal must render inside MotionPortalModal');
  assert.ok(!/<select[\s>]/.test(modalSrc), 'AdminCategoryEditModal must not use native <select>');
  assert.ok(!/placeholder\s*=/.test(modalSrc), 'AdminCategoryEditModal must not use placeholder attributes');
  assert.ok(!/\b(truncate|line-clamp-\d+)\b/.test(modalSrc), 'AdminCategoryEditModal must not truncate copy or titles');
  assert.ok(modalSrc.includes('CATEGORY_THEME_OPTIONS'));
  assert.ok(modalSrc.includes('ValidatedInput'));
  for (const field of [
    'name',
    'shortName',
    'slug',
    'description',
    'themePreset',
    'serviceLabel',
    'bookingNoun',
    'bookingVerb',
    'coverImage',
    'streetImage',
    'isActive',
  ]) {
    assert.ok(modalSrc.includes(field), `AdminCategoryEditModal must support editing ${field}`);
  }

  // 2) defaults.ts exposes all 8 ThemePresetId options including clinic & sports
  const { CATEGORY_THEME_OPTIONS } = await import('../src/data/defaults');
  const presetValues = CATEGORY_THEME_OPTIONS.map((o) => o.value);
  for (const requiredPreset of ['neutral', 'barber', 'beauty', 'gamenet', 'mechanic', 'cafe', 'clinic', 'sports'] as const) {
    assert.ok(presetValues.includes(requiredPreset), `CATEGORY_THEME_OPTIONS missing ${requiredPreset}`);
  }

  // 3) AdminCategoriesTab is compact, lazy-loads AdminCategoryEditModal, and removes cluttered inline row drafts
  const tabSrc = read('src/components/admin/AdminCategoriesTab.tsx');
  assert.ok(tabSrc.includes('= memo('));
  assert.ok(tabSrc.includes('const AdminCategoryEditModal = lazy('), 'AdminCategoriesTab must lazy-load AdminCategoryEditModal');
  assert.ok(!tabSrc.includes('shortNameDrafts'), 'AdminCategoriesTab must not retain cluttered inline row shortNameDrafts');
  assert.ok(tabSrc.includes('ویرایش کامل'));
  assert.ok(tabSrc.includes('kk-surface'));
  assert.ok(!/<select[\s>]/.test(tabSrc));
  assert.ok(!/placeholder\s*=/.test(tabSrc));
  assert.ok(!/\b(truncate|line-clamp-\d+)\b/.test(tabSrc));

  // 4) useAdminActions, AdminPanelView & WP REST API keep full patch validation & sync parity
  const actionsSrc = read('src/hooks/useAdminActions.ts');
  assert.ok(actionsSrc.includes("Partial<Omit<BusinessCategory, 'id'>>"));
  assert.ok(actionsSrc.includes('validateStrictSlug'));
  assert.ok(actionsSrc.includes('apiClient.updateCategories(nextCategories)'));

  const panelSrc = read('src/pages/AdminPanelView.tsx');
  assert.ok(panelSrc.includes('isEditingCategoryOpen'));
  assert.ok(panelSrc.includes('onEditModalOpenChange={setIsEditingCategoryOpen}'));

  const wpRestSrc = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  assert.ok(wpRestSrc.includes('handle_update_categories'));
  assert.ok(wpRestSrc.includes('sanitize_recursive_text'));
});

test('Phase 56: reliable lazy Home heading reveals, unclipped FeaturesTabShowcase highlights, and compact mobile band-aware spacing', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) Lazy Home section headings do not start hidden with .kk-reveal; HomeView adds MutationObserver fallback
  for (const rel of [
    'src/components/home/NearbyMapSection.tsx',
    'src/components/home/FeaturesTabShowcase.tsx',
    'src/components/home/ShowcaseTenantsSection.tsx',
    'src/components/home/GuidesSection.tsx',
  ]) {
    const src = read(rel);
    assert.ok(!src.includes('kk-reveal'), `${rel} must not use mount-locked .kk-reveal`);
  }

  const homeSrc = read('src/pages/HomeView.tsx');
  assert.ok(homeSrc.includes('new MutationObserver('), 'HomeView must attach MutationObserver for any dynamic .kk-reveal');
  assert.ok(!homeSrc.includes('kk-reveal text-center'), 'HomeView final_cta heading must not start hidden with kk-reveal');
  assert.ok(homeSrc.includes('amount: 0.02'), 'HomeView final_cta cards must use low mobile viewport threshold');

  // 2) ScrollChoreography uses IntersectionObserver + above-fold safety fallback so tall sections never stall
  const motionSrc = read('src/components/ui/MotionPrimitives.tsx');
  assert.ok(motionSrc.includes("rootMargin: '100px 0px 100px 0px'"));
  assert.ok(motionSrc.includes('checkVisibleNow'));
  assert.ok(motionSrc.includes('window.setTimeout'));

  // 3) FeaturesTabShowcase highlights bar removes fixed height/clipping while keeping stage contract intact
  const featSrc = read('src/components/home/FeaturesTabShowcase.tsx');
  assert.ok(!featSrc.includes('h-[46px] sm:h-[34px]'), 'FeaturesTabShowcase highlights bar must not fix height and clip 3rd line on mobile');
  assert.ok(featSrc.includes('h-[438px] sm:h-[448px] lg:h-[456px] overflow-hidden'));
  assert.equal((featSrc.match(/h-\[288px\] sm:h-\[300px\]/g) ?? []).length, 7);

  // 4) Eliminate double band padding on how_it_works and tighten mobile section gaps
  assert.ok(!homeSrc.includes('<div className="kk-surface-band py-12'), 'HomeView must not double-pad how_it_works band');
  assert.ok(homeSrc.includes('<div className="kk-surface-band">'));
  assert.ok(!homeSrc.includes('mt-14 lg:mt-20'), 'HomeView must use band-aware compact mobile vertical spacing');
  assert.ok(homeSrc.includes('mt-5 sm:mt-9 lg:mt-14'));
  assert.ok(homeSrc.includes('mt-7 sm:mt-11 lg:mt-16'));

  const howSrc = read('src/components/home/HowItWorksStrip.tsx');
  assert.ok(howSrc.includes('py-7 sm:py-12 lg:py-16'));
  assert.ok(howSrc.includes('space-y-6 md:space-y-14 py-3 md:py-8'));
});

test('Phase 57: automated whole-site verification gate (npm run verify) and AGENTS.md auto-audit + asset/WP-parity rules', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const pkg = JSON.parse(read('package.json')) as { scripts?: Record<string, string> };
  assert.equal(pkg.scripts?.verify, 'node scripts/site-audit.mjs');
  assert.equal(pkg.scripts?.audit, 'node scripts/site-audit.mjs --audit-only');

  const auditSrc = read('scripts/site-audit.mjs');
  for (const check of [
    'Anti-monolith',
    'public/assets/aistudio',
    'featureTabs',
    'formatCompactTestError',
    'npm run lint',
    'npm test',
    'npm run build',
  ]) {
    assert.ok(auditSrc.includes(check), `scripts/site-audit.mjs missing check for ${check}`);
  }

  const agentsSrc = read('AGENTS.md');
  for (const clause of [
    'npm run audit',
    'npm run verify',
    'public/assets/aistudio/',
    'anti-monolith line ceilings',
    'without waiting for the user to ask',
  ]) {
    assert.ok(agentsSrc.includes(clause), `AGENTS.md missing clause: ${clause}`);
  }
});

test('Phase 58: build hygiene (zero public/assets/aistudio bloat) and full WordPress SiteConfig visual schema parity & image sanitization', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  // 1) No temporary chat attachments remain under public/assets/aistudio
  assert.equal(
    fs.existsSync(path.resolve(process.cwd(), 'public/assets/aistudio')),
    false,
    'public/assets/aistudio must not remain in public/ build artifacts',
  );

  // 2) wpRepository, class-kk-wp-sync.php, and class-kk-rest-api.php keep all visual SiteConfig keys synced & sanitized
  const wpRepoSrc = read('src/lib/wpRepository.ts');
  const wpSyncSrc = read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
  const wpRestSrc = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  for (const key of ['featureTabs', 'bookingBoard', 'heroScenarios', 'mediaSlots']) {
    assert.ok(wpRepoSrc.includes(key), `wpRepository.ts missing ${key}`);
    assert.ok(wpSyncSrc.includes(key), `class-kk-wp-sync.php missing ${key}`);
  }
  assert.ok(wpSyncSrc.includes('sanitize_site_config_payload'));
  assert.ok(wpSyncSrc.includes('apply_site_config_merge'));
  assert.ok(wpRestSrc.includes('KK_WP_Sync::apply_site_config_merge'));

  // 3) Verify mergeWpBootstrapWithFallback preserves custom visual SiteConfig fields and rejects unsafe image URLs
  const { mergeWpBootstrapWithFallback } = await import('../src/lib/wpRepository');
  const merged = mergeWpBootstrapWithFallback(
    {
      version: 1,
      siteConfig: {
        heroScenarios: [
          {
            id: 'barber',
            businessName: 'تست',
            categoryLabel: 'آرایشگاه',
            serviceName: 'اصلاح',
            duration: '۳۰ دقیقه',
            priceLabel: '۲۰۰,۰۰۰ تومان',
            dayLabel: 'امروز',
            image: 'javascript:alert(1)',
            imageAlt: 'تست',
            slots: [{ time: '۱۰:۰۰' }],
            selectedSlotIndex: 0,
            icon: 'scissors',
          },
        ],
        mediaSlots: {
          plansBanner: '/images/3d-plans-growth.webp',
          registerVisual: 'javascript:alert(2)',
        },
      },
    },
    { allowSeedFallback: false },
  );
  assert.equal(merged.siteConfig?.heroScenarios?.[0]?.image, '/images/hero-studio.webp');
  assert.equal(merged.siteConfig?.mediaSlots?.plansBanner, '/images/3d-plans-growth.webp');
  assert.equal(merged.siteConfig?.mediaSlots?.registerVisual, '/images/3d-store-launch.webp');
});

test('Phase 1 Multi-Branch & Dynamic RBAC: role inheritance, custom roles, UI wiring & WP parity', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const access = await import('../src/lib/access');
  const wpRepo = await import('../src/lib/wpRepository');
  const { sanitizeRoleDefinitionsInput } = await import('../src/hooks/useBranchActions');
  const { createEmptyProductionDatabase } = await import('../src/lib/runtimeMode');

  const baseDb = createEmptyProductionDatabase();
  const ownerUser = {
    id: 'u-owner-1',
    name: 'مالک برند',
    phone: '09121110001',
    passwordHash: 'hash',
    role: 'manager' as const,
    tenantId: 't-root',
    createdAt: '2026-01-01T00:00:00Z',
  };
  const accountantUser = {
    id: 'u-acc-1',
    name: 'حسابدار شعبه',
    phone: '09121110002',
    passwordHash: 'hash',
    role: 'manager' as const,
    tenantIds: ['t-child-ok'],
    createdAt: '2026-01-01T00:00:00Z',
  };

  const rootTenant = {
    id: 't-root',
    slug: 'brand-root',
    name: 'برند نمونه',
    tagline: 'شعبه مرکزی',
    categoryId: 'cat-barber',
    planId: 'growth',
    ownerUserId: 'u-owner-1',
    businessStructure: 'multi_branch' as const,
    isPrimaryBranch: true,
    branchLabel: 'شعبه مرکزی',
    province: 'تهران',
    city: 'تهران',
    neighborhood: 'جردن',
    address: 'خیابان آفریقا',
    phone: '02122001122',
    description: 'شعبه اصلی',
    coverImage: '/images/biz-barber.webp',
    logoText: 'ب',
    slotIntervalMinutes: 30,
    workingDays: [],
    visibleSections: { showDescription: true, showGallery: true, showHours: true, showContact: true },
    staffMembers: [],
    isActive: true,
    createdAt: '2026-01-01T00:00:00Z',
    roleDefinitions: [
      {
        id: 'role-accountant',
        name: 'حسابدار شعبه',
        baseRole: 'staff' as const,
        permissions: ['tab:overview', 'tab:analytics', 'tab:offers', 'tab:account'] as const,
        scope: 'brand' as const,
      },
    ],
  };

  const approvedChild = {
    ...rootTenant,
    id: 't-child-ok',
    slug: 'brand-west',
    name: 'برند نمونه - غرب',
    ownerUserId: 'u-other-manager',
    parentTenantId: 't-root',
    branchLabel: 'شعبه غرب',
    branchLinkStatus: 'approved' as const,
    isPrimaryBranch: false,
    roleDefinitions: undefined,
  };

  const pendingChild = {
    ...rootTenant,
    id: 't-child-pending',
    slug: 'brand-east',
    name: 'برند نمونه - شرق',
    ownerUserId: 'u-other-manager-2',
    parentTenantId: 't-root',
    branchLabel: 'شعبه شرق',
    branchLinkStatus: 'pending' as const,
    isPrimaryBranch: false,
    roleDefinitions: undefined,
  };

  const db = {
    ...baseDb,
    tenants: [rootTenant, approvedChild, pendingChild] as unknown as typeof baseDb.tenants,
    memberships: [
      {
        id: 'mem-acc-1',
        userId: 'u-acc-1',
        tenantId: 't-child-ok',
        role: 'staff' as const,
        roleId: 'role-accountant',
        customRoleName: 'حسابدار شعبه',
        permissions: [],
        createdAt: '2026-01-01T00:00:00Z',
      },
    ],
  };

  // 1) Branch family & owner inheritance
  assert.equal(access.getTenantRoot(db, 't-child-ok')?.id, 't-root');
  const family = access.getTenantBranchFamily(db, 't-child-ok');
  assert.equal(family.branches.length, 3);
  assert.equal(family.approvedBranches.length, 2);
  assert.equal(family.pendingBranches.length, 1);

  assert.equal(access.getUserBranchRole(db, ownerUser, 't-child-ok'), 'owner');
  assert.equal(access.getUserBranchRole(db, ownerUser, 't-child-pending'), null);
  assert.equal(access.canUserManageTenant(db, ownerUser, 't-child-ok', 'action:manage_branches'), true);
  assert.equal(access.canUserManageTenant(db, ownerUser, 't-child-pending'), false);
  assert.deepEqual(
    access.getManageableTenants(db, ownerUser).map((t) => t.id),
    ['t-root', 't-child-ok'],
  );

  // 2) Custom role permissions & tab gating
  const accEffective = access.getEffectiveRolePermissions(db, accountantUser, 't-child-ok');
  assert.equal(accEffective.roleDefinition?.id, 'role-accountant');
  assert.equal(access.canUserAccessManagerTab(db, accountantUser, 't-child-ok', 'analytics'), true);
  assert.equal(access.canUserAccessManagerTab(db, accountantUser, 't-child-ok', 'offers'), true);
  assert.equal(access.canUserAccessManagerTab(db, accountantUser, 't-child-ok', 'branches'), false);
  assert.equal(access.hasBranchPermission(db, accountantUser, 't-child-ok', 'action:edit_catalog'), false);

  // 3) Role definition sanitization enforces owner '*' and removes unknown keys
  const sanitizedInput = sanitizeRoleDefinitionsInput(
    [
      { id: 'owner', name: 'مالک', baseRole: 'staff', permissions: ['tab:overview'] },
      { id: 'custom-1', name: 'نقش تست', baseRole: 'manager', permissions: ['*', 'tab:overview'] },
    ],
    'brand',
  );
  assert.deepEqual(sanitizedInput[0].permissions, ['*']);
  assert.deepEqual(sanitizedInput[1].permissions, ['tab:overview']);

  const wpNormalized = wpRepo.mergeWpBootstrapWithFallback(
    {
      version: 1,
      siteConfig: {
        roleDefinitions: [
          {
            id: 'role-shift',
            name: 'پذیرش شیفت',
            baseRole: 'staff',
            permissions: ['tab:appointments', 'invalid:perm' as never],
            scope: 'platform',
          },
        ],
      },
      tenants: [
        {
          ...rootTenant,
          businessStructure: 'multi_branch',
          roleDefinitions: [
            {
              id: 'owner',
              name: 'مالک',
              baseRole: 'staff',
              permissions: ['tab:overview'],
            },
          ],
        },
      ],
    },
    { allowSeedFallback: false },
  );
  assert.deepEqual(wpNormalized.siteConfig?.roleDefinitions?.[0].permissions, ['tab:appointments']);
  assert.deepEqual(wpNormalized.tenants[0].roleDefinitions?.[0].permissions, ['*']);

  // 4) Legacy tenantId checks migrated & modular files / WP parity intact
  const appSrc = read('src/App.tsx');
  const plansSrc = read('src/pages/PlansView.tsx');
  assert.ok(!appSrc.includes('currentUser.tenantId ==='), 'App.tsx must use canUserManageTenant/getManageableTenants');
  assert.ok(!plansSrc.includes('currentUser.tenantId'), 'PlansView.tsx must use getManageableTenants');

  for (const rel of [
    'src/hooks/useBranchActions.ts',
    'src/components/branch/ManagerBranchSwitcher.tsx',
    'src/components/branch/RolePermissionsEditor.tsx',
    'wordpress-plugin/keykhalie-core/includes/class-kk-branch-api.php',
  ]) {
    assert.ok(fs.existsSync(path.resolve(process.cwd(), rel)), `Missing modular file: ${rel}`);
  }

  const pluginEntry = read('wordpress-plugin/keykhalie-core/keykhalie-core.php');
  const wpSecurity = read('wordpress-plugin/keykhalie-core/includes/class-kk-security.php');
  const wpSync = read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
  const apiClientSrc = read('src/lib/apiClient.ts');

  assert.ok(pluginEntry.includes('KK_Branch_API::init()'));
  assert.ok(wpSecurity.includes('get_actor_tenant_role'));
  assert.ok(wpSecurity.includes('_kk_parent_tenant_id'));
  assert.ok(wpSync.includes('sanitize_role_definitions'));
  assert.ok(wpSync.includes('businessStructure'));
  assert.ok(apiClientSrc.includes('/branch-meta'));
});

test('Phase 61 / Multi-Branch Phase 2: enforces invite code helpers, child branch modal/registration/directory/admin wiring, WP Phase 2 routes & file ceilings', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const branchActionsMod = await import('../src/hooks/useBranchActions');
  const { createSeedDatabase } = await import('../src/data/seed');

  const seed = createSeedDatabase();
  const rootTenant = seed.tenants[0];
  assert.ok(rootTenant);

  // 1) Invite code format & case-insensitive resolution
  const generatedCode = branchActionsMod.generateBranchInviteCodeValue();
  assert.match(generatedCode, /^KKB-[A-Z2-9]{6}$/);
  assert.equal(branchActionsMod.normalizeBranchInviteCode(`  ${generatedCode.toLowerCase()} `), generatedCode);

  const dbWithInvite = {
    tenants: seed.tenants.map((t, idx) =>
      idx === 0
        ? {
            ...t,
            isActive: true,
            businessStructure: 'multi_branch' as const,
            parentTenantId: undefined,
            branchInviteCode: generatedCode,
          }
        : t,
    ),
  };

  const invalidLink = branchActionsMod.resolveInviteLinkForRegistration(dbWithInvite, 'KKB-BAD999', 'شعبه غرب');
  assert.ok(invalidLink.error);
  assert.equal(invalidLink.fields, undefined);

  const validLink = branchActionsMod.resolveInviteLinkForRegistration(
    dbWithInvite,
    generatedCode.toLowerCase(),
    'شعبه غرب',
  );
  assert.equal(validLink.error, undefined);
  assert.equal(validLink.rootName, rootTenant.name);
  assert.deepEqual(validLink.fields, {
    businessStructure: 'multi_branch',
    parentTenantId: rootTenant.id,
    branchLinkStatus: 'pending',
    isPrimaryBranch: false,
    branchLabel: 'شعبه غرب',
  });

  // 2) UI & Hook Wiring checks
  const branchCreateModalSrc = read('src/components/branch/BranchCreateModal.tsx');
  const branchesTabSrc = read('src/components/branch/BranchesAndNfcTab.tsx');
  const registerSrc = read('src/pages/RegisterBusinessView.tsx');
  const managerPanelSrc = read('src/pages/ManagerPanelView.tsx');
  const adminPanelSrc = read('src/pages/AdminPanelView.tsx');
  const insightsModalSrc = read('src/components/admin/AdminTenantInsightsModal.tsx');
  const directorySrc = read('src/pages/BusinessesDirectoryView.tsx');
  const apiClientSrc = read('src/lib/apiClient.ts');
  const adminActionsSrc = read('src/hooks/useAdminActions.ts');

  assert.ok(branchCreateModalSrc.includes('BranchCreateModal'));
  assert.ok(branchesTabSrc.includes('BranchCreateModal'));
  assert.ok(branchesTabSrc.includes('handleGenerateBranchInviteCode'));
  assert.ok(branchesTabSrc.includes('handleRequestBranchLinkByInvite'));
  assert.ok(branchesTabSrc.includes('handleReviewBranchLink'));
  assert.ok(branchesTabSrc.includes('handleUnlinkBranch'));
  assert.ok(registerSrc.includes('branchInviteCode'));
  assert.ok(registerSrc.includes('attach_existing'));
  assert.ok(managerPanelSrc.includes('branchActions={branchActions}'));
  assert.ok(adminPanelSrc.includes('onToggleTenantVerified'));
  assert.ok(insightsModalSrc.includes('onToggleTenantVerified'));
  assert.ok(insightsModalSrc.includes('onReviewBranchLink'));
  assert.ok(directorySrc.includes('isVerifiedByAdmin'));
  assert.ok(adminActionsSrc.includes('handleToggleTenantVerified'));

  // 3) API client & WordPress endpoints parity
  for (const route of ['/branches', '/invite-code', '/link-branch', '/branch-link', '/verify']) {
    assert.ok(apiClientSrc.includes(route), `apiClient.ts missing ${route}`);
  }
  const wpBranchApi = read('wordpress-plugin/keykhalie-core/includes/class-kk-branch-api.php');
  const wpAuth = read('wordpress-plugin/keykhalie-core/includes/class-kk-auth.php');
  for (const handler of [
    'handle_create_child_branch',
    'handle_generate_invite_code',
    'handle_request_branch_link',
    'handle_review_branch_link',
    'handle_toggle_verified',
    '_kk_is_verified_by_admin',
  ]) {
    assert.ok(wpBranchApi.includes(handler), `class-kk-branch-api.php missing ${handler}`);
  }
  assert.ok(wpAuth.includes('branchInviteCode'));

  // 4) Strict anti-monolith line ceilings check
  const countLines = (rel: string) => read(rel).split(/\r?\n/).length;
  assert.ok(countLines('src/App.tsx') <= 2830, `App.tsx exceeded ceiling: ${countLines('src/App.tsx')}`);
  assert.ok(countLines('src/pages/ManagerPanelView.tsx') <= 2600, `ManagerPanelView.tsx exceeded ceiling: ${countLines('src/pages/ManagerPanelView.tsx')}`);
  assert.ok(countLines('src/pages/AdminPanelView.tsx') <= 2030, `AdminPanelView.tsx exceeded ceiling: ${countLines('src/pages/AdminPanelView.tsx')}`);
  assert.ok(countLines('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php') <= 2420, 'class-kk-rest-api.php exceeded ceiling');
});

test('Phase 62 / Multi-Branch Phase 3: enforces team memberships, custom role permissions, UI gating & WP member APIs', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  const accessMod = await import('../src/lib/access');
  const wpRepo = await import('../src/lib/wpRepository');
  const { createSeedDatabase } = await import('../src/data/seed');

  const seed = createSeedDatabase();
  const rootTenant = seed.tenants[0];
  assert.ok(rootTenant);
  assert.ok(seed.siteConfig);

  const ownerUser = {
    ...seed.users.find((u) => u.id === rootTenant.ownerUserId)!,
    role: 'manager' as const,
  };
  const receptionUser = {
    id: 'u-recept-p3',
    name: 'سارا پذیرش',
    phone: '09120001122',
    passwordHash: 'hashed',
    role: 'manager' as const,
    tenantId: rootTenant.id,
    tenantIds: [rootTenant.id],
    createdAt: '2026-01-01T00:00:00Z',
  };
  const legacyMgrUser = {
    id: 'u-legacy-p3',
    name: 'مدیر قدیمی',
    phone: '09120003344',
    passwordHash: 'hashed',
    role: 'manager' as const,
    tenantId: rootTenant.id,
    tenantIds: [rootTenant.id],
    createdAt: '2026-01-01T00:00:00Z',
  };

  const childBranch = {
    ...rootTenant,
    id: 't-child-p3',
    slug: 'child-p3-branch',
    name: 'شعبه غرب',
    parentTenantId: rootTenant.id,
    branchLinkStatus: 'approved' as const,
    businessStructure: 'multi_branch' as const,
    ownerUserId: ownerUser.id,
  };

  const seedSiteConfig = seed.siteConfig;
  if (!seedSiteConfig) throw new Error('seed.siteConfig missing');

  const customRoles = [
    ...(seedSiteConfig.roleDefinitions ?? []),
    {
      id: 'role-reception-view',
      name: 'پذیرش مشاهده‌گر',
      baseRole: 'staff' as const,
      permissions: ['tab:overview', 'tab:appointments'] as any,
      scope: 'brand' as const,
    },
  ];

  const mockDb = {
    ...seed,
    siteConfig: {
      ...seedSiteConfig,
      roleDefinitions: customRoles,
    },
    tenants: [
      { ...rootTenant, businessStructure: 'multi_branch' as const },
      childBranch,
    ],
    users: [...seed.users, receptionUser, legacyMgrUser],
    memberships: [
      {
        id: 'mem-p3-owner',
        userId: ownerUser.id,
        tenantId: rootTenant.id,
        role: 'owner' as const,
        roleId: 'owner',
        permissions: ['*'] as any,
        createdAt: '2026-01-01T00:00:00Z',
      },
      {
        id: 'mem-p3-recept',
        userId: receptionUser.id,
        tenantId: rootTenant.id,
        role: 'staff' as const,
        roleId: 'role-reception-view',
        customRoleName: 'پذیرش مشاهده‌گر',
        permissions: [] as any,
        createdAt: '2026-01-02T00:00:00Z',
      },
    ],
  };

  // 1) Resolved branch members includes primary owner, custom-role staff, and legacy tenantId manager
  const rootMembers = accessMod.getBranchMembers(mockDb, rootTenant.id);
  assert.ok(rootMembers.some((m) => m.user?.id === ownerUser.id && m.isPrimaryOwner));
  const receptMember = rootMembers.find((m) => m.user?.id === receptionUser.id);
  assert.ok(receptMember);
  assert.equal(receptMember.roleId, 'role-reception-view');
  assert.ok(rootMembers.some((m) => m.user?.id === legacyMgrUser.id && m.role === 'manager'));

  // Child branch inherits primary/brand owner cleanly
  const childMembers = accessMod.getBranchMembers(mockDb, childBranch.id);
  assert.ok(childMembers.some((m) => m.user?.id === ownerUser.id));

  // 2) Custom role enforcement: reception-view sees overview/appointments, blocked from services & action mutations
  assert.equal(accessMod.canUserAccessManagerTab(mockDb, receptionUser, rootTenant.id, 'overview'), true);
  assert.equal(accessMod.canUserAccessManagerTab(mockDb, receptionUser, rootTenant.id, 'appointments'), true);
  assert.equal(accessMod.canUserAccessManagerTab(mockDb, receptionUser, rootTenant.id, 'services'), false);
  assert.equal(accessMod.canUserManageTenant(mockDb, receptionUser, rootTenant.id, 'action:manage_appointments'), false);
  assert.equal(accessMod.canUserManageTenant(mockDb, receptionUser, rootTenant.id, 'action:edit_catalog'), false);
  assert.equal(accessMod.canUserManageTenant(mockDb, ownerUser, rootTenant.id, 'action:manage_branches'), true);

  // 3) wpRepository membership sanitizer strips unknown/wildcard permissions on non-owner roles
  const cleanMems = wpRepo.sanitizeTenantMemberships([
    {
      id: 'mem-1',
      userId: receptionUser.id,
      tenantId: rootTenant.id,
      role: 'staff',
      roleId: 'role-reception-view',
      customRoleName: 'پذیرش',
      permissions: ['tab:appointments', '*', 'hack:perm' as any],
      createdAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'mem-2',
      userId: ownerUser.id,
      tenantId: rootTenant.id,
      role: 'owner',
      roleId: 'owner',
      permissions: ['*'],
      createdAt: '2026-01-01T00:00:00Z',
    },
  ]);
  assert.deepEqual(cleanMems[0].permissions, ['tab:appointments']);
  assert.deepEqual(cleanMems[1].permissions, ['*']);

  // 4) UI, hook & WordPress Phase 3 parity checks
  const teamCardSrc = read('src/components/branch/BranchTeamMembersCard.tsx');
  const branchesTabSrc = read('src/components/branch/BranchesAndNfcTab.tsx');
  const managerPanelSrc = read('src/pages/ManagerPanelView.tsx');
  const apptModalSrc = read('src/components/manager/ManagerApptDetailModal.tsx');
  const adminUsersSrc = read('src/components/admin/AdminUsersTab.tsx');
  const adminPanelSrc = read('src/pages/AdminPanelView.tsx');
  const branchHookSrc = read('src/hooks/useBranchActions.ts');
  const apiClientSrc = read('src/lib/apiClient.ts');

  assert.ok(teamCardSrc.includes('BranchTeamMembersCard'));
  assert.ok(branchesTabSrc.includes('BranchTeamMembersCard'));
  assert.ok(managerPanelSrc.includes('canManageAppointments'));
  assert.ok(managerPanelSrc.includes('canEditCatalog'));
  assert.ok(apptModalSrc.includes('canManageAppointments'));
  assert.ok(adminUsersSrc.includes('liveEditingUser'));
  assert.ok(adminUsersSrc.includes('getUserBranchSummaries'));
  assert.ok(adminPanelSrc.includes('branchActions={branchActions}'));
  assert.ok(branchHookSrc.includes('handleUpsertBranchMember'));
  assert.ok(branchHookSrc.includes('handleRemoveBranchMember'));
  for (const method of ['fetchTenantMembers', 'upsertBranchMember', 'removeBranchMember']) {
    assert.ok(apiClientSrc.includes(method), `apiClient.ts missing ${method}`);
  }

  const wpMigrations = read('wordpress-plugin/keykhalie-core/includes/class-kk-migrations.php');
  const wpBranchApi = read('wordpress-plugin/keykhalie-core/includes/class-kk-branch-api.php');
  const wpSync = read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
  const wpAuth = read('wordpress-plugin/keykhalie-core/includes/class-kk-auth.php');

  assert.match(wpMigrations, /DB_VERSION\s*=\s*'1\.2\.0'/);
  assert.ok(wpMigrations.includes('role_id varchar(64)'));
  assert.ok(wpMigrations.includes('permissions_json longtext'));
  for (const token of [
    'handle_list_branch_members',
    'handle_upsert_branch_member',
    'handle_remove_branch_member',
    'kk_manager',
    'kk_customer',
  ]) {
    assert.ok(wpBranchApi.includes(token), `class-kk-branch-api.php missing ${token}`);
  }
  assert.ok(wpSync.includes('allowed_branch_permissions'));
  assert.ok(wpSync.includes('sanitize_branch_permissions'));
  assert.equal((wpSync.match(/function sanitize_role_definitions/g) ?? []).length, 1);
  assert.ok(wpAuth.includes('_kk_tenant_ids'));
});

test('Multi-Branch Phases 1–3 Completion: diagnostics, 3-mode registration, selective sync, admin governance, support mode, storefront branches & WP parity', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);
  const lineCount = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8').split('\n').length;

  const { createSeedDatabase } = await import('../src/data/seed');
  const { computeBranchHealthDiagnostics, getTenantTeamSummary } = await import(
    '../src/lib/branchDiagnostics'
  );
  const { buildRegistrationMutation } = await import('../src/lib/registrationHelper');

  const db = createSeedDatabase();
  const baseTenant = db.tenants[0];
  assert.ok(baseTenant);

  // 1) Health Diagnostics detects critical & warning issues accurately
  const unhealthyTenant = {
    ...baseTenant,
    id: 't-unhealthy-test',
    isActive: false,
    parentTenantId: baseTenant.id,
    branchLinkStatus: 'pending' as const,
    workingDays: baseTenant.workingDays.map((d) => ({ ...d, isOpen: false })),
  };
  const diag = computeBranchHealthDiagnostics(db, unhealthyTenant);
  assert.equal(diag.isHealthy, false);
  const codes = new Set(diag.issues.map((i) => i.code));
  assert.ok(codes.has('inactive'));
  assert.ok(codes.has('no_active_services'));
  assert.ok(codes.has('no_active_resources'));
  assert.ok(codes.has('all_days_closed'));
  assert.ok(codes.has('pending_link'));
  assert.equal(diag.criticalCount, 3);
  assert.equal(diag.warningCount, 2);

  // 2) Team summary resolves primary owner + assigned members cleanly
  const team = getTenantTeamSummary(db, baseTenant);
  assert.ok(team.some((m) => m.isPrimaryOwner));

  // 3) Smart 3-mode registration:
  //    (a) customer phone auto-promotes to manager without duplicate error
  const existingCustomer = db.users.find((u) => u.role === 'customer');
  assert.ok(existingCustomer);
  const autoPromoteRes = buildRegistrationMutation(db, {
    name: existingCustomer.name,
    phone: existingCustomer.phone,
    passwordHash: 'hash-test',
    role: 'manager',
    registrationMode: 'single',
    businessName: 'کسب‌وکار آزمایشی ارتقا',
    businessSlug: 'auto-promo-test-slug',
    categoryId: db.categories[0]?.id,
    province: 'تهران',
    city: 'تهران',
    neighborhood: 'ونک',
  });
  assert.equal(autoPromoteRes.error, undefined);
  assert.equal(autoPromoteRes.nextUserId, existingCustomer.id);
  assert.ok(autoPromoteRes.createdTenant && autoPromoteRes.updater);
  const promotedDb = autoPromoteRes.updater(db);
  const promotedUser = promotedDb.users.find((u) => u.id === existingCustomer.id);
  assert.equal(promotedUser?.role, 'manager');
  assert.ok(promotedUser?.tenantIds?.includes(autoPromoteRes.createdTenant.id));

  //    (b) multi_branch_root sets structure & primary flag
  const rootRes = buildRegistrationMutation(db, {
    name: 'مالک برند آزمایشی',
    phone: '09128887766',
    passwordHash: 'hash-root',
    role: 'manager',
    registrationMode: 'multi_branch_root',
    businessName: 'برند چندشعبه تست',
    businessSlug: 'multi-root-test-slug',
    categoryId: db.categories[0]?.id,
    province: 'تهران',
    city: 'تهران',
    neighborhood: 'سعادت‌آباد',
    branchLabel: 'شعبه مرکزی',
  });
  assert.equal(rootRes.error, undefined);
  assert.equal(rootRes.createdTenant?.businessStructure, 'multi_branch');
  assert.equal(rootRes.createdTenant?.isPrimaryBranch, true);
  assert.equal(rootRes.createdTenant?.branchLabel, 'شعبه مرکزی');

  //    (c) attach_existing via pending_brand sets branchLinkStatus: 'pending'
  const pendingRes = buildRegistrationMutation(db, {
    name: 'مدیر شعبه درخواست‌دهنده',
    phone: '09127776655',
    passwordHash: 'hash-pend',
    role: 'manager',
    registrationMode: 'attach_existing',
    attachPath: 'pending_brand',
    parentTenantId: baseTenant.id,
    businessName: 'شعبه جدید تست',
    businessSlug: 'pending-child-test-slug',
    categoryId: baseTenant.categoryId,
    province: 'تهران',
    city: 'تهران',
    neighborhood: 'تجریش',
    branchLabel: 'شعبه تجریش',
  });
  assert.equal(pendingRes.error, undefined);
  assert.equal(pendingRes.createdTenant?.parentTenantId, baseTenant.id);
  assert.equal(pendingRes.createdTenant?.branchLinkStatus, 'pending');

  //    (d) attach_existing via invite_code approves immediately
  const dbWithInvite = {
    ...db,
    tenants: db.tenants.map((t) =>
      t.id === baseTenant.id
        ? { ...t, businessStructure: 'multi_branch' as const, branchInviteCode: 'KKB-TEST99' }
        : t,
    ),
  };
  const inviteRes = buildRegistrationMutation(dbWithInvite, {
    name: 'مدیر با کد دعوت',
    phone: '09126665544',
    passwordHash: 'hash-inv',
    role: 'manager',
    registrationMode: 'attach_existing',
    attachPath: 'invite_code',
    branchInviteCode: 'KKB-TEST99',
    businessName: 'شعبه کد دعوت',
    businessSlug: 'invite-child-test-slug',
    categoryId: baseTenant.categoryId,
    province: 'تهران',
    city: 'تهران',
    neighborhood: 'اندرزگو',
    branchLabel: 'شعبه اندرزگو',
  });
  assert.equal(inviteRes.error, undefined);
  assert.equal(inviteRes.createdTenant?.parentTenantId, baseTenant.id);
  assert.equal(inviteRes.createdTenant?.branchLinkStatus, 'approved');

  // 4) Components, hooks & API parity checks
  for (const rel of [
    'src/components/admin/AdminTenantsTab.tsx',
    'src/components/admin/AdminBranchActionsModal.tsx',
    'src/components/admin/AdminSupportBanner.tsx',
    'src/components/tenant/TenantBranchesStrip.tsx',
    'src/lib/branchDiagnostics.ts',
    'src/lib/registrationHelper.ts',
  ]) {
    assert.ok(fs.existsSync(path.resolve(process.cwd(), rel)), `Missing ${rel}`);
  }

  const branchHookSrc = read('src/hooks/useBranchActions.ts');
  for (const token of [
    'cloneResources',
    'cloneWorkingDays',
    'managerPhone',
    'handleRequestBranchLinkByRootId',
    'handleSyncBranchFromRoot',
    'handleAdminBranchGovernance',
    'auditLogs',
  ]) {
    assert.ok(branchHookSrc.includes(token), `useBranchActions.ts missing ${token}`);
  }

  const apiClientSrc = read('src/lib/apiClient.ts');
  for (const token of [
    'syncBranchesFromRoot',
    'adminBranchGovernance',
    'fetchTenantHealth',
    'cloneResources?: boolean',
    'parentTenantId?: string',
  ]) {
    assert.ok(apiClientSrc.includes(token), `apiClient.ts missing ${token}`);
  }

  const wpBranchApi = read('wordpress-plugin/keykhalie-core/includes/class-kk-branch-api.php');
  for (const token of [
    '/sync-branches',
    '/admin/tenants/(?P<id>[a-zA-Z0-9_-]+)/branch-governance',
    '/health',
    'handle_sync_branches',
    'handle_admin_branch_governance',
    'handle_tenant_health',
    'cloneResources',
    'managerPhone',
    'parentTenantId',
  ]) {
    assert.ok(wpBranchApi.includes(token), `class-kk-branch-api.php missing ${token}`);
  }

  // 5) Anti-monolith line ceilings strictly respected
  assert.ok(lineCount('src/pages/TenantProfileView.tsx') <= 3310);
  assert.ok(lineCount('src/App.tsx') <= 2830);
  assert.ok(lineCount('src/pages/ManagerPanelView.tsx') <= 2600);
  assert.ok(lineCount('src/pages/AdminPanelView.tsx') <= 2030);
  assert.ok(lineCount('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php') <= 2420);
  assert.ok(lineCount('.antigravity/HANDOFF.md') <= 25);
});

test('Multi-Branch Phases 1–3 Hardening: Next.js SSR parity, WP audit-logs sync & optimistic rollback', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);

  // 1) Next.js SSR blueprint parity (multi-branch links, verified badge, branchOf schema)
  const nextSlug = read('deploy/nextjs-blueprint/app/business/[slug]/page.tsx');
  for (const token of [
    'businessStructure',
    'parentTenantId',
    'branchLinkStatus',
    'isVerifiedByAdmin',
    'branchFamily',
    'branchOf',
    'سایر شعب این برند',
    'تاییدشده',
  ]) {
    assert.ok(nextSlug.includes(token), `Next.js business/[slug]/page.tsx missing ${token}`);
  }
  const nextHome = read('deploy/nextjs-blueprint/app/page.tsx');
  assert.ok(nextHome.includes('isVerifiedByAdmin'));
  assert.ok(nextHome.includes('branchLabel'));

  // 2) WordPress audit-logs endpoint & live modal integration
  const wpBranchApi = read('wordpress-plugin/keykhalie-core/includes/class-kk-branch-api.php');
  assert.ok(wpBranchApi.includes('/admin/tenants/(?P<id>[a-zA-Z0-9_-]+)/audit-logs'));
  assert.ok(wpBranchApi.includes('handle_tenant_audit_logs'));
  assert.ok(wpBranchApi.includes('kk_audit_logs'));

  const apiClientSrc = read('src/lib/apiClient.ts');
  assert.ok(apiClientSrc.includes('fetchTenantAuditLogs'));

  const branchModalSrc = read('src/components/admin/AdminBranchActionsModal.tsx');
  assert.ok(branchModalSrc.includes('fetchTenantAuditLogs'));
  assert.ok(branchModalSrc.includes('remoteAuditLogs'));
  assert.ok(branchModalSrc.includes('auditLogsError'));

  // 3) Zero silent catches in useBranchActions.ts and rollback in useAdminActions.ts toggleTenantVerified
  const branchHookSrc = read('src/hooks/useBranchActions.ts');
  assert.equal(
    (branchHookSrc.match(/\.catch\(\(\) => undefined\)/g) ?? []).length,
    0,
    'useBranchActions.ts must not swallow WP API errors silently',
  );
  assert.ok(branchHookSrc.includes('extractSyncErrorMessage'));

  const adminHookSrc = read('src/hooks/useAdminActions.ts');
  assert.ok(adminHookSrc.includes('const prevVerified = Boolean(target.isVerifiedByAdmin)'));
});

test('Part 2 Phase 4: repeat booking, waitlist auto-fill, wallet cashback/refund, golden hour, prep note, resource QR, SMS credits & WP growth API', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);
  const lineCount = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8').replace(/\r\n/g, '\n').split('\n').length;

  const {
    SMS_CREDIT_PACKS,
    buildRepeatBookingQuery,
    buildResourceQrUrl,
    computeCashbackAmount,
    computeEligibleRefundAmount,
    computeGoldenHourPrice,
    findNextWaitlistMatch,
    getCustomerWalletBalance,
    getLastRepeatableBooking,
    isSlotInGoldenHour,
    resolveWalletScopeTenantId,
  } = await import('../src/lib/phase4Helpers');
  const {
    applyWaitlistAutoFillOnCancel,
    applyWalletCreditOnStatusChange,
  } = await import('../src/hooks/usePlatformGrowthActions');

  // 1) Pure helpers
  assert.equal(SMS_CREDIT_PACKS.length, 3);
  assert.equal(computeCashbackAmount(500000, 10), 50000);
  assert.equal(computeCashbackAmount(500000, 0), 0);
  assert.equal(buildResourceQrUrl('studio-radin', 'res-1'), 'https://studio-radin.keykhalie.ir?resource=res-1');
  assert.equal(buildRepeatBookingQuery('svc-1', 'res-1'), '?repeatService=svc-1&resource=res-1');

  const ghService = {
    isGoldenHour: true,
    goldenHourDiscountPercent: 25,
    goldenHourStartTime: '12:00',
    goldenHourEndTime: '15:00',
  };
  assert.equal(isSlotInGoldenHour(ghService, '13:30'), true);
  assert.equal(isSlotInGoldenHour(ghService, '16:00'), false);
  const ghCalc = computeGoldenHourPrice(400000, ghService, '13:00');
  assert.equal(ghCalc.isApplied, true);
  assert.equal(ghCalc.discountAmount, 100000);
  assert.equal(ghCalc.finalPrice, 300000);

  // 2) Waitlist auto-fill on cancel
  const db = createSeedDatabase();
  const baseTenant = db.tenants[0];
  const sampleAppt = {
    ...db.appointments[0],
    id: 'appt-p4-cancel',
    tenantId: baseTenant.id,
    serviceId: 'svc-p4',
    serviceName: 'اصلاح ویژه',
    date: '2099-05-10',
    startTime: '14:00',
    price: 400000,
    depositAmount: 120000,
    freeCancelHours: 12,
    noShowPenaltyPercent: 50,
    status: 'confirmed' as const,
    paymentStatus: 'paid' as const,
    createdAt: '2026-12-20T10:00:00.000Z',
  };
  assert.equal(computeEligibleRefundAmount(sampleAppt, Date.parse('2099-05-09T10:00:00.000Z')), 120000);
  assert.equal(computeEligibleRefundAmount(sampleAppt, Date.parse('2099-05-10T12:00:00.000Z')), 60000);

  const dbWithWl = {
    ...db,
    appointments: [sampleAppt, ...db.appointments],
    waitlist: [
      {
        id: 'wl-p4-1',
        tenantId: baseTenant.id,
        serviceId: 'svc-p4',
        serviceName: 'اصلاح ویژه',
        date: '2099-05-10',
        desiredTime: '14:00',
        customerId: 'u-wl-1',
        customerName: 'مریم آزمون',
        customerPhone: '09121112233',
        status: 'waiting' as const,
        createdAt: '2026-12-21T08:00:00.000Z',
      },
    ],
  };
  assert.equal(findNextWaitlistMatch(dbWithWl, sampleAppt)?.id, 'wl-p4-1');
  const wlRes = applyWaitlistAutoFillOnCancel(dbWithWl, sampleAppt, '2026-12-28T10:00:00.000Z');
  assert.equal(wlRes.notifiedEntry?.status, 'notified');
  assert.equal(wlRes.nextDb.waitlist?.find((w) => w.id === 'wl-p4-1')?.status, 'notified');
  assert.ok(wlRes.nextDb.notifications.some((n) => n.recipientUserId === 'u-wl-1'));

  // 3) Wallet cashback on completed & brand-shared scope across multi-branch family
  const rootId = baseTenant.id;
  const childId = `${rootId}-child`;
  const multiDb = {
    ...db,
    customerWallets: [],
    walletTransactions: [],
    tenants: [
      { ...baseTenant, businessStructure: 'multi_branch' as const },
      { ...baseTenant, id: childId, slug: `${baseTenant.slug}-b2`, parentTenantId: rootId, branchLinkStatus: 'approved' as const },
    ],
    tenantGrowth: [
      {
        tenantId: rootId,
        finance: { fixedMonthlyCost: 0, variableCostPercent: 10, staffCommissionPercent: 30 },
        smsRules: [],
        loyalty: {
          enabled: true,
          pointsPer10kToman: 1,
          rewardThresholdPoints: 100,
          rewardDiscountPercent: 10,
          rewardTitle: 'تخفیف',
          cashbackPercent: 10,
          shareWalletAcrossBranches: true,
        },
        nfcStand: {
          standTitle: 'رزرو',
          tagline: 'اسکن',
          ctaLabel: 'شروع',
          cardTheme: 'accent' as const,
          includeQrFallback: true,
        },
        updatedAt: '2026-12-28T10:00:00.000Z',
      },
    ],
  };
  assert.equal(resolveWalletScopeTenantId(multiDb, childId), rootId);
  const childAppt = { ...sampleAppt, id: 'appt-p4-child', tenantId: childId, status: 'confirmed' as const, price: 300000 };
  const cbRes = applyWalletCreditOnStatusChange(multiDb, childAppt, 'completed', '2026-12-28T12:00:00.000Z');
  assert.equal(cbRes.creditedAmount, 30000);
  assert.equal(cbRes.creditKind, 'cashback');
  assert.equal(getCustomerWalletBalance(cbRes.nextDb, childAppt.customerId, rootId), 30000);
  assert.equal(getCustomerWalletBalance(cbRes.nextDb, childAppt.customerId, childId), 30000);

  // Repeat last booking skips cancelled
  const rep = getLastRepeatableBooking(
    {
      ...db,
      appointments: [
        { ...sampleAppt, id: 'appt-new-cancelled', status: 'cancelled' as const, createdAt: '2026-12-29T10:00:00.000Z' },
        { ...sampleAppt, id: 'appt-old-ok', status: 'completed' as const, createdAt: '2026-12-28T10:00:00.000Z' },
      ],
    },
    sampleAppt.customerId,
    baseTenant.id,
  );
  assert.equal(rep?.id, 'appt-old-ok');

  // 4) Wiring & WP growth API parity + zero silent catches
  const growthHookSrc = read('src/hooks/usePlatformGrowthActions.ts');
  assert.equal((growthHookSrc.match(/\.catch\(\(\) => undefined\)/g) ?? []).length, 0);
  assert.ok(read('src/pages/CustomerPanelView.tsx').includes('CustomerWalletAndRepeatCard'));
  assert.ok(read('src/pages/CustomerPanelView.tsx').includes("item.status === 'notified'"));
  assert.ok(read('src/components/manager/ManagerServicesTab.tsx').includes('ServicePrepAndGoldenHourFields'));
  assert.ok(read('src/components/manager/SmsMarketingTab.tsx').includes('SmsCreditsCard'));
  assert.ok(read('src/components/manager/SpaceAndStationManager.tsx').includes('ResourceQrLinkButton'));
  assert.ok(read('src/components/booking/TenantBookingSidebarPanel.tsx').includes('onRepeatLastBooking'));
  assert.ok(read('src/components/booking/TenantBookingSidebarPanel.tsx').includes('isVerifiedByAdmin'));
  assert.ok(read('src/lib/apiClient.ts').includes('purchaseSmsCredits'));
  assert.ok(read('src/lib/apiClient.ts').includes('adjustCustomerWallet'));
  assert.ok(read('wordpress-plugin/keykhalie-core/keykhalie-core.php').includes('class-kk-growth-api.php'));
  const wpGrowthPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-growth-api.php');
  assert.ok(wpGrowthPhp.includes('/wallet/adjust'));
  assert.ok(wpGrowthPhp.includes('/sms-credits/purchase'));
  assert.ok(wpGrowthPhp.includes('/waitlist/auto-fill'));

  // 5) Anti-monolith line ceilings strictly respected
  assert.ok(lineCount('src/pages/TenantProfileView.tsx') <= 3310, `TenantProfileView=${lineCount('src/pages/TenantProfileView.tsx')}`);
  assert.ok(lineCount('src/App.tsx') <= 2830, `App=${lineCount('src/App.tsx')}`);
  assert.ok(lineCount('src/pages/ManagerPanelView.tsx') <= 2600, `ManagerPanelView=${lineCount('src/pages/ManagerPanelView.tsx')}`);
  assert.ok(lineCount('src/pages/AdminPanelView.tsx') <= 2030, `AdminPanelView=${lineCount('src/pages/AdminPanelView.tsx')}`);
  assert.ok(lineCount('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php') <= 2420);
  assert.ok(lineCount('.antigravity/HANDOFF.md') <= 25, `HANDOFF=${lineCount('.antigravity/HANDOFF.md')}`);
});

test('Part 2 Phase 5: live free-now radar, brand-shared service passport, delay cascade & WP parity', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
  const lineCount = (rel: string) => read(rel).replace(/\r\n/g, '\n').split('\n').length;

  const {
    computeLiveFreeNowRadar,
    findServicePassport,
    getPassportTemplatesForVertical,
    planDayDelayCascade,
    resolvePassportScopeTenantId,
    shiftTimeMinutes,
  } = await import('../src/lib/phase5Helpers');

  // 1) Time shifting & templates
  assert.equal(shiftTimeMinutes('14:45', 30), '15:15');
  assert.equal(shiftTimeMinutes('23:50', 30), '23:59');
  assert.ok(getPassportTemplatesForVertical('barber_beauty').length >= 3);
  assert.ok(getPassportTemplatesForVertical('clinic').some((f) => f.key === 'allergy'));
  assert.ok(getPassportTemplatesForVertical('mechanic').some((f) => f.key === 'vehicle_plate'));

  // 2) Brand-shared passport scope
  const db = createSeedDatabase();
  const root = db.tenants[0];
  const childId = `${root.id}-p5-child`;
  const multiDb = {
    ...db,
    tenants: [
      { ...root, businessStructure: 'multi_branch' as const },
      { ...root, id: childId, slug: `${root.slug}-p5`, parentTenantId: root.id, branchLinkStatus: 'approved' as const },
    ],
    servicePassports: [
      {
        id: 'psp-1',
        scopeTenantId: root.id,
        customerPhone: '0912-345-6789',
        vertical: 'barber_beauty',
        fields: { cut_spec: 'فید شماره ۱' },
        notes: 'ترجیح مشتری روی قیچی کوتاه',
        updatedAt: '2026-12-28T10:00:00.000Z',
      },
    ],
  };
  assert.equal(resolvePassportScopeTenantId(multiDb, childId), root.id);
  assert.equal(findServicePassport(multiDb, childId, '09123456789')?.id, 'psp-1');

  // 3) Live delay cascade skips cancelled/completed & shifts only >= fromStartTime
  const baseAppt = db.appointments[0];
  const cascadeDb = {
    ...db,
    appointments: [
      { ...baseAppt, id: 'c1', tenantId: root.id, date: '2099-06-01', startTime: '10:00', endTime: '10:45', status: 'confirmed' as const },
      { ...baseAppt, id: 'c2', tenantId: root.id, date: '2099-06-01', startTime: '11:00', endTime: '11:45', status: 'confirmed' as const },
      { ...baseAppt, id: 'c3', tenantId: root.id, date: '2099-06-01', startTime: '12:00', endTime: '12:45', status: 'cancelled' as const },
      { ...baseAppt, id: 'c4', tenantId: root.id, date: '2099-06-01', startTime: '13:00', endTime: '13:45', status: 'pending' as const },
    ],
  };
  const plan = planDayDelayCascade(cascadeDb, root.id, '2099-06-01', '11:00', 15);
  assert.deepEqual(plan.map((p) => p.appointmentId), ['c2', 'c4']);
  assert.equal(plan[0].newStartTime, '11:15');
  assert.equal(plan[0].newEndTime, '12:00');
  assert.equal(plan[1].newStartTime, '13:15');

  // 4) Radar returns sorted active slots cleanly
  const radar = computeLiveFreeNowRadar(db, 90, new Date('2026-12-28T10:00:00'));
  assert.ok(Array.isArray(radar));

  // 5) Wiring, WP parity, zero silent catches & anti-monolith ceilings
  assert.ok(read('src/pages/BusinessesDirectoryView.tsx').includes('LiveFreeNowRadar'));
  assert.ok(read('src/components/manager/CustomerCrmTab.tsx').includes('ServicePassportEditor'));
  assert.ok(read('src/pages/CustomerPanelView.tsx').includes('CustomerServicePassportCard'));
  assert.ok(read('src/components/manager/ManagerApptDetailModal.tsx').includes('LiveDelayCascadeButton'));
  assert.ok(read('src/lib/apiClient.ts').includes('saveServicePassport'));
  assert.ok(read('src/lib/apiClient.ts').includes('triggerDelayCascade'));
  const wpGrowth = read('wordpress-plugin/keykhalie-core/includes/class-kk-growth-api.php');
  assert.ok(wpGrowth.includes('/passport'));
  assert.ok(wpGrowth.includes('/delay-cascade'));
  assert.equal((read('src/hooks/usePlatformGrowthActions.ts').match(/\.catch\(\(\) => undefined\)/g) ?? []).length, 0);

  assert.ok(lineCount('src/pages/TenantProfileView.tsx') <= 3310, `TenantProfileView=${lineCount('src/pages/TenantProfileView.tsx')}`);
  assert.ok(lineCount('src/App.tsx') <= 2830, `App=${lineCount('src/App.tsx')}`);
  assert.ok(lineCount('src/pages/ManagerPanelView.tsx') <= 2600, `ManagerPanelView=${lineCount('src/pages/ManagerPanelView.tsx')}`);
  assert.ok(lineCount('src/pages/AdminPanelView.tsx') <= 2030, `AdminPanelView=${lineCount('src/pages/AdminPanelView.tsx')}`);
  assert.ok(lineCount('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php') <= 2420);
  assert.ok(lineCount('.antigravity/HANDOFF.md') <= 25, `HANDOFF=${lineCount('.antigravity/HANDOFF.md')}`);
});

test('Part 2 Phase 6: zero-wait check-in compensation, adjacent group booking, walk-in NFC queue & WP parity', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
  const lineCount = (rel: string) => read(rel).replace(/\r\n/g, '\n').split('\n').length;

  const {
    computeZeroWaitCompensation,
    findAdjacentAvailableGroup,
    getNextWalkInTicketNumber,
  } = await import('../src/lib/phase6Helpers');
  const { applyZeroWaitCheckInCompensation } = await import('../src/hooks/usePlatformGrowthActions');

  // 1) Zero-Wait guarantee math + duplicate compensation guard
  const db = createSeedDatabase();
  const baseAppt = {
    ...db.appointments[0],
    id: 'zw-test-1',
    trackingCode: 'KK-ZW01',
    price: 200000,
    checkedInAt: '2026-12-28T10:00:00.000Z',
    zeroWaitThresholdMinutes: 15,
  };
  const onTime = computeZeroWaitCompensation(baseAppt, '2026-12-28T10:12:00.000Z', 15);
  assert.equal(onTime.exceeded, false);
  assert.equal(onTime.compensationAmount, 0);

  const delayed = computeZeroWaitCompensation(baseAppt, '2026-12-28T10:25:00.000Z', 15);
  assert.equal(delayed.waitMinutes, 25);
  assert.equal(delayed.exceeded, true);
  assert.equal(delayed.compensationAmount, 30000);

  const seedWithAppt = { ...db, appointments: [baseAppt, ...db.appointments] };
  const firstRun = applyZeroWaitCheckInCompensation(
    seedWithAppt,
    baseAppt,
    '2026-12-28T10:25:00.000Z',
    15,
  );
  assert.equal(firstRun.compensationAmount, 30000);
  assert.equal(firstRun.duplicateBlocked, false);
  const walletAfterFirst = firstRun.nextDb.customerWallets?.find(
    (w) => w.customerId === baseAppt.customerId,
  );
  assert.ok((walletAfterFirst?.balance ?? 0) >= 30000);

  const secondRun = applyZeroWaitCheckInCompensation(
    firstRun.nextDb,
    baseAppt,
    '2026-12-28T10:30:00.000Z',
    15,
  );
  assert.equal(secondRun.compensationAmount, 0);
  assert.equal(secondRun.duplicateBlocked, true);

  // 2) Adjacent / parallel group booking availability
  const tenant = db.tenants[0];
  const groupDb = {
    ...db,
    resources: [
      {
        id: 'grp-r1',
        tenantId: tenant.id,
        name: 'میز A1',
        kind: 'table' as const,
        capacity: 1,
        seats: 2,
        tableCode: 'A1',
        zone: 'indoor' as const,
        isActive: true,
      },
      {
        id: 'grp-r2',
        tenantId: tenant.id,
        name: 'میز A2',
        kind: 'table' as const,
        capacity: 1,
        seats: 2,
        tableCode: 'A2',
        zone: 'indoor' as const,
        isActive: true,
      },
    ],
    appointments: [],
  };
  const groupOk = findAdjacentAvailableGroup(groupDb, tenant.id, '2099-07-01', '14:00', 60, 4);
  assert.equal(groupOk.available, true);
  assert.equal(groupOk.resources.length, 2);
  assert.equal(groupOk.totalFreeCapacity, 4);

  const groupFail = findAdjacentAvailableGroup(groupDb, tenant.id, '2099-07-01', '14:00', 60, 6);
  assert.equal(groupFail.available, false);
  assert.equal(groupFail.missingCount, 2);

  // 3) Sequential walk-in NFC queue numbering per tenant
  const queue = [
    { id: 'q1', tenantId: tenant.id, number: 4, customerName: 'علی', status: 'waiting' as const, createdAt: '2026-12-28T10:00:00.000Z' },
    { id: 'q2', tenantId: 'other-tenant', number: 19, customerName: 'رضا', status: 'waiting' as const, createdAt: '2026-12-28T10:01:00.000Z' },
  ];
  assert.equal(getNextWalkInTicketNumber(queue, tenant.id), 5);
  assert.equal(getNextWalkInTicketNumber(queue, 'brand-new'), 1);

  // 4) Modular UI wiring, WP REST parity, zero silent catches & anti-monolith ceilings
  assert.ok(read('src/components/manager/ManagerApptDetailModal.tsx').includes('ZeroWaitCheckInCard'));
  assert.ok(read('src/components/booking/TenantBookingSidebarPanel.tsx').includes('GroupBookingPlannerCard'));
  assert.ok(read('src/components/manager/ManagerAppointmentsTab.tsx').includes('WalkInLiveQueueCard'));
  assert.ok(read('src/lib/apiClient.ts').includes('checkInAppointment'));
  assert.ok(read('src/lib/apiClient.ts').includes('mutateWalkInQueue'));
  const wpGrowth = read('wordpress-plugin/keykhalie-core/includes/class-kk-growth-api.php');
  assert.ok(wpGrowth.includes('/check-in'));
  assert.ok(wpGrowth.includes('/walk-in-queue'));
  assert.equal((read('src/hooks/usePlatformGrowthActions.ts').match(/\.catch\(\(\) => undefined\)/g) ?? []).length, 0);

  // Zero raw <select> or <input type="number"> in new Phase 6 components
  for (const rel of [
    'src/components/growth/ZeroWaitCheckInCard.tsx',
    'src/components/growth/GroupBookingPlannerCard.tsx',
    'src/components/growth/WalkInLiveQueueCard.tsx',
  ]) {
    const src = read(rel);
    assert.ok(!src.includes('<select'), `${rel} must not use raw <select>`);
    assert.ok(!src.includes('type="number"'), `${rel} must not use raw <input type="number">`);
    assert.ok(!src.includes('dangerouslySetInnerHTML'), `${rel} must not use dangerouslySetInnerHTML`);
  }

  assert.ok(lineCount('src/pages/TenantProfileView.tsx') <= 3310, `TenantProfileView=${lineCount('src/pages/TenantProfileView.tsx')}`);
  assert.ok(lineCount('src/App.tsx') <= 2830, `App=${lineCount('src/App.tsx')}`);
  assert.ok(lineCount('src/pages/ManagerPanelView.tsx') <= 2600, `ManagerPanelView=${lineCount('src/pages/ManagerPanelView.tsx')}`);
  assert.ok(lineCount('src/pages/AdminPanelView.tsx') <= 2030, `AdminPanelView=${lineCount('src/pages/AdminPanelView.tsx')}`);
  assert.ok(lineCount('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php') <= 2420);
  assert.ok(lineCount('.antigravity/HANDOFF.md') <= 25, `HANDOFF=${lineCount('.antigravity/HANDOFF.md')}`);
});

test('Stage 1: categorized 96-feature catalog, matrix search, legal page backfill & category-scoped radar', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const db = createSeedDatabase();
  assert.equal(db.featureCatalog.length, 96);
  const groups = new Set(db.featureCatalog.map((f) => f.group));
  for (const expectedGroup of ['profile', 'booking', 'operations', 'growth', 'loyalty', 'branches', 'branding']) {
    assert.ok(groups.has(expectedGroup as typeof db.featureCatalog[number]['group']), `missing group ${expectedGroup}`);
  }

  // Grouped matrix UI with inline descriptions & search, editorial legal page, and category-scoped collapsed radar
  const plansMatrixSrc = read('src/components/ui/PlanFeatureComparisonMatrix.tsx');
  assert.ok(plansMatrixSrc.includes('PLAN_FEATURE_GROUPS'));
  assert.ok(plansMatrixSrc.includes('onlyDifferences'));
  assert.ok(plansMatrixSrc.includes('feature.description'));
  assert.ok(plansMatrixSrc.includes('قابلیت و توضیح کاربرد'));
  assert.ok(plansMatrixSrc.includes('kk-plans-feature-search'));
  const customPageSrc = read('src/pages/CustomPageView.tsx');
  assert.ok(!customPageSrc.includes('/page/{page.slug}'));
  assert.ok(customPageSrc.includes('فهرست مطالب این صفحه'));
  const radarSrc = read('src/components/growth/LiveFreeNowRadar.tsx');
  assert.ok(radarSrc.includes('MOBILE_INITIAL_LIMIT'));
  assert.ok(radarSrc.includes('grid-cols-3'));
  assert.ok(radarSrc.includes('useState(false)'));
  assert.ok(radarSrc.includes('aria-expanded={isOpen}'));
  assert.ok(radarSrc.includes('kk-live-free-radar-body'));
  assert.ok(radarSrc.includes('categoryId'));
  assert.ok(read('src/pages/BusinessesDirectoryView.tsx').includes('categoryId={selectedCategoryId}'));

  const { computeLiveFreeNowRadar } = await import('../src/lib/phase5Helpers');
  const morningNow = new Date(2026, 11, 29, 10, 0, 0);
  const barberOnly = computeLiveFreeNowRadar(db, 90, morningNow, 'all', 'cat-barber');
  assert.ok(barberOnly.every((item) => item.tenant.categoryId === 'cat-barber'));

  // Canonical legal/guide pages backfill & upgrade safely across storage, repository, and WP sync
  const { mergeMissingCustomPages, DEFAULT_CUSTOM_PAGES } = await import('../src/data/landingContent');
  assert.ok(DEFAULT_CUSTOM_PAGES.length >= 4);
  const minSections: Record<string, number> = {
    terms: 9,
    privacy: 8,
    'refund-policy': 8,
    'collaboration-guide': 7,
  };
  for (const [slug, minCount] of Object.entries(minSections)) {
    const page = DEFAULT_CUSTOM_PAGES.find((p) => p.slug === slug);
    assert.ok(page, `missing canonical legal page ${slug}`);
    assert.ok(page.sections.length >= minCount, `${slug} has only ${page.sections.length} sections`);
  }
  const mergedFromLegacy = mergeMissingCustomPages([
    {
      id: 'cp-terms',
      slug: 'collaboration-guide',
      title: 'قدیمی',
      subtitle: 'قدیمی',
      metaDescription: 'توضیح قدیمی',
      isPublished: true,
      updatedAt: '2025-01-01T00:00:00.000Z',
      sections: [{ id: 's1', heading: 'قدیمی', body: 'متن کوتاه' }],
    },
  ]);
  assert.equal(mergedFromLegacy.changed, true);
  assert.ok(mergedFromLegacy.pages.some((p) => p.slug === 'terms'));
  assert.ok(mergedFromLegacy.pages.some((p) => p.slug === 'privacy'));
  assert.ok(mergedFromLegacy.pages.some((p) => p.slug === 'refund-policy'));
  const upgradedGuide = mergedFromLegacy.pages.find((p) => p.slug === 'collaboration-guide');
  assert.ok(upgradedGuide && upgradedGuide.sections.length >= 7);

  assert.ok(read('src/lib/storage.ts').includes('mergeMissingCustomPages'));
  assert.ok(read('src/lib/repository.ts').includes('mergeMissingCustomPages'));
  assert.ok(read('src/lib/wpRepository.ts').includes('mergeMissingCustomPages'));

  // Every feature key has a clear description, is mapped in every plan, and mirrored in WP + FEATURES.md
  const wpSync = read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
  const featuresMd = read('FEATURES.md');
  for (const feat of db.featureCatalog) {
    assert.ok(feat.description.trim().length >= 25, `feature ${feat.key} description too short`);
    assert.ok(wpSync.includes(`'${feat.key}'`), `WP sync missing feature key ${feat.key}`);
    assert.ok(featuresMd.includes(feat.key), `FEATURES.md missing feature key ${feat.key}`);
    for (const plan of db.plans) {
      assert.equal(typeof plan.features[feat.key], 'boolean', `plan ${plan.id} missing boolean for ${feat.key}`);
    }
  }

  // Rich live demo fixtures populated for testing all Phase 1-6 features
  const rootBarber = db.tenants.find((t) => t.id === 't-barber');
  const childBarber = db.tenants.find((t) => t.id === 't-barber-saadat');
  assert.equal(rootBarber?.businessStructure, 'multi_branch');
  assert.equal(rootBarber?.isVerifiedByAdmin, true);
  assert.equal(childBarber?.parentTenantId, 't-barber');
  assert.equal(childBarber?.branchLinkStatus, 'approved');
  assert.ok(db.services.some((s) => s.isGoldenHour && (s.goldenHourDiscountPercent ?? 0) > 0));
  assert.ok(db.services.some((s) => Boolean(s.preparationNote)));
  assert.ok((db.customerWallets ?? []).length >= 2);
  assert.ok((db.servicePassports ?? []).length >= 2);
  assert.ok((db.walkInQueue ?? []).length >= 2);
  assert.ok(db.appointments.some((a) => Boolean(a.checkedInAt)));

  // Returning-user localStorage hydration still triggers loadDatabaseDetailed so cached plans/features upgrade to 96 items
  const appSrc = read('src/App.tsx');
  assert.ok(appSrc.includes('sandboxMigratedRef'));
  assert.ok(appSrc.includes('loadDatabaseDetailed'));
  const legacyDb = createSeedDatabase();
  legacyDb.featureCatalog = legacyDb.featureCatalog.slice(0, 5).map((f) => ({ ...f, description: 'قدیمی' }));
  legacyDb.plans = legacyDb.plans.map((p) => ({ ...p, customHighlightBullets: ['بولت قدیمی'] }));
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
  const memStore = new Map<string, string>([['keykhalie_mvp_db_v1', JSON.stringify(legacyDb)]]);
  (globalThis as { localStorage?: Storage }).localStorage = {
    get length() {
      return memStore.size;
    },
    clear: () => memStore.clear(),
    getItem: (k: string) => memStore.get(k) ?? null,
    key: (i: number) => Array.from(memStore.keys())[i] ?? null,
    removeItem: (k: string) => {
      memStore.delete(k);
    },
    setItem: (k: string, v: string) => {
      memStore.set(k, v);
    },
  };
  try {
    const { loadDatabaseDetailed } = await import('../src/lib/repository');
    const upgraded = loadDatabaseDetailed();
    assert.equal(upgraded.migrated, true);
    assert.equal(upgraded.db.featureCatalog.length, 96);
    assert.ok(upgraded.db.featureCatalog[0].description.length >= 25);
    const growthPlan = upgraded.db.plans.find((p) => p.id === 'growth');
    assert.ok(growthPlan?.customHighlightBullets?.some((b) => b.includes('۹۶ قابلیت')));
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage?: Storage }).localStorage = prevStorage;
    }
  }
});

test('Stage 2: wallet checkout redemption, brand-shared balance, privacy-safe live queue & ceilings', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
  const lineCount = (rel: string) => read(rel).split(/\r?\n/).length;

  const {
    applyWalletRedemption,
    computeWalletRedemption,
    consumePendingWalletRedeem,
    getCustomerWalletBalance,
    getPendingWalletRedeem,
    maskQueueDisplayName,
    setPendingWalletRedeem,
  } = await import('../src/lib/walletCheckout');

  // 1) Brand-shared wallet balance across root & approved child branch
  const db = createSeedDatabase();
  const rootBal = getCustomerWalletBalance(db, 'u-customer-1', 't-barber');
  const childBal = getCustomerWalletBalance(db, 'u-customer-1', 't-barber-saadat');
  assert.ok(rootBal > 0);
  assert.equal(rootBal, childBal);

  // 2) Redemption cap & remaining payable math
  const capped = computeWalletRedemption(120000, 80000);
  assert.equal(capped.usableAmount, 80000);
  assert.equal(capped.remainingPayable, 0);
  const partial = computeWalletRedemption(35000, 80000);
  assert.equal(partial.usableAmount, 35000);
  assert.equal(partial.remainingPayable, 45000);

  // 3) Atomic wallet redemption with overdraft cap & duplicate-redeem guard
  const firstRedeem = applyWalletRedemption(db, {
    customerId: 'u-customer-1',
    tenantId: 't-barber-saadat',
    amount: rootBal + 50000,
    description: 'تست کسر کیف پول',
    appointmentId: 'appt-stage2-test',
    nowIso: '2026-12-29T10:00:00.000Z',
  });
  assert.equal(firstRedeem.deductedAmount, rootBal);
  assert.equal(getCustomerWalletBalance(firstRedeem.nextDb, 'u-customer-1', 't-barber'), 0);
  const redeemTx = (firstRedeem.nextDb.walletTransactions ?? []).find(
    (tx) => tx.appointmentId === 'appt-stage2-test' && tx.type === 'redeem',
  );
  assert.ok(redeemTx);
  assert.equal(redeemTx.amount, -rootBal);

  const dupRedeem = applyWalletRedemption(firstRedeem.nextDb, {
    customerId: 'u-customer-1',
    tenantId: 't-barber',
    amount: 10000,
    description: 'تست تکرار',
    appointmentId: 'appt-stage2-test',
  });
  assert.equal(dupRedeem.deductedAmount, 0);

  // 4) Pending redemption intent map
  setPendingWalletRedeem('t-barber', 25000.6);
  assert.equal(getPendingWalletRedeem('t-barber'), 25001);
  assert.equal(consumePendingWalletRedeem('t-barber'), 25001);
  assert.equal(getPendingWalletRedeem('t-barber'), 0);

  // 5) Privacy-safe queue name masking
  assert.equal(maskQueueDisplayName('علی رضایی'), 'علی');
  assert.equal(maskQueueDisplayName('  سارا   محمدی '), 'سارا');
  assert.equal(maskQueueDisplayName('   '), 'مراجع');

  // 6) Modular wiring & WP public endpoint privacy guarantees
  const sidebar = read('src/components/booking/TenantBookingSidebarPanel.tsx');
  assert.ok(sidebar.includes('BookingWalletCheckoutCard'));
  assert.ok(sidebar.includes('PublicLiveQueueModal'));
  assert.ok(sidebar.includes('queue'));
  assert.ok(read('src/components/growth/WalkInLiveQueueCard.tsx').includes('PublicLiveQueueModal'));
  assert.ok(read('src/App.tsx').includes('useAppointmentActions'));
  assert.ok(read('src/hooks/useAppointmentActions.ts').includes('applyWalletRedemption'));
  assert.ok(read('src/lib/apiClient.ts').includes('fetchPublicWalkInQueue'));

  const wpGrowth = read('wordpress-plugin/keykhalie-core/includes/class-kk-growth-api.php');
  assert.ok(wpGrowth.includes('/walk-in-queue/public'));
  const pubFnStart = wpGrowth.indexOf('function get_public_walk_in_queue');
  const nextFnStart = wpGrowth.indexOf('public static function mutate_walk_in_queue');
  assert.ok(pubFnStart >= 0 && nextFnStart > pubFnStart, 'missing get_public_walk_in_queue');
  const pubFnSlice = wpGrowth.slice(pubFnStart, nextFnStart);
  assert.ok(!pubFnSlice.includes('customerPhone'), 'public queue endpoint must not expose customerPhone');

  // 7) Zero raw selects/number inputs/dangerouslySetInnerHTML in new Stage 2 components
  for (const rel of [
    'src/components/growth/PublicLiveQueueModal.tsx',
    'src/components/booking/BookingWalletCheckoutCard.tsx',
  ]) {
    const src = read(rel);
    assert.ok(!src.includes('<select'), `${rel} must not use raw <select>`);
    assert.ok(!src.includes('type="number"'), `${rel} must not use raw <input type="number">`);
    assert.ok(!src.includes('dangerouslySetInnerHTML'), `${rel} must not use dangerouslySetInnerHTML`);
  }

  // 8) Anti-monolith & handoff ceilings
  assert.ok(lineCount('src/pages/TenantProfileView.tsx') <= 3310, `TenantProfileView=${lineCount('src/pages/TenantProfileView.tsx')}`);
  assert.ok(lineCount('src/App.tsx') <= 2830, `App=${lineCount('src/App.tsx')}`);
  assert.ok(lineCount('src/pages/ManagerPanelView.tsx') <= 2600, `ManagerPanelView=${lineCount('src/pages/ManagerPanelView.tsx')}`);
  assert.ok(lineCount('src/pages/AdminPanelView.tsx') <= 2030, `AdminPanelView=${lineCount('src/pages/AdminPanelView.tsx')}`);
  assert.ok(lineCount('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php') <= 2420);
  assert.ok(lineCount('.antigravity/HANDOFF.md') <= 25, `HANDOFF=${lineCount('.antigravity/HANDOFF.md')}`);
});

test('Modularization: extracted hooks, lazy memo tabs/sections & tighter orchestrator ceilings', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
  const lineCount = (rel: string) => read(rel).split(/\r?\n/).length;

  for (const rel of [
    'src/hooks/useAppointmentActions.ts',
    'src/hooks/useCommunityActions.ts',
  ]) {
    assert.ok(fs.existsSync(path.resolve(process.cwd(), rel)), `missing ${rel}`);
  }

  for (const rel of [
    'src/components/manager/ManagerOverviewTab.tsx',
    'src/components/manager/ManagerAppointmentsTab.tsx',
    'src/components/tenant/TenantHeroSection.tsx',
    'src/components/booking/TenantBookingWizardSection.tsx',
  ]) {
    const src = read(rel);
    assert.ok(src.includes('memo('), `${rel} must be wrapped in React.memo`);
    assert.ok(!src.includes('<select'), `${rel} must not use raw <select>`);
    assert.ok(!src.includes('type="number"'), `${rel} must not use raw <input type="number">`);
    assert.ok(!src.includes('dangerouslySetInnerHTML'), `${rel} must not use dangerouslySetInnerHTML`);
  }

  assert.ok(read('src/App.tsx').includes('useCommunityActions'));
  assert.ok(read('src/pages/ManagerPanelView.tsx').includes('lazy(() =>'));
  assert.ok(read('src/pages/TenantProfileView.tsx').includes('TenantHeroSection'));
  assert.ok(read('src/pages/TenantProfileView.tsx').includes('TenantBookingWizardSection'));

  assert.ok(lineCount('src/App.tsx') <= 2150, `App=${lineCount('src/App.tsx')}`);
  assert.ok(lineCount('src/pages/ManagerPanelView.tsx') <= 1550, `ManagerPanelView=${lineCount('src/pages/ManagerPanelView.tsx')}`);
  assert.ok(lineCount('src/pages/TenantProfileView.tsx') <= 2200, `TenantProfileView=${lineCount('src/pages/TenantProfileView.tsx')}`);
});

test('Domain-folder layout & permanent split guardrails: 11 subfolders, 0 flat files, 5 heavy modules split', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
  const lineCount = (rel: string) => read(rel).split(/\r?\n/).length;

  const expectedFolders = [
    'admin', 'auth', 'booking', 'branch', 'customer',
    'growth', 'home', 'layout', 'manager', 'tenant', 'ui',
  ];
  for (const folder of expectedFolders) {
    const abs = path.resolve(process.cwd(), 'src/components', folder);
    assert.ok(fs.existsSync(abs) && fs.statSync(abs).isDirectory(), `missing folder src/components/${folder}`);
  }
  const flatFiles = fs
    .readdirSync(path.resolve(process.cwd(), 'src/components'), { withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(ts|tsx)$/.test(entry.name))
    .map((entry) => entry.name);
  assert.deepEqual(flatFiles, [], `flat files forbidden in src/components/: ${flatFiles.join(', ')}`);

  const memoComponents = [
    'src/components/admin/AdminCmsHeaderFooterSection.tsx',
    'src/components/admin/AdminCmsPagesTextsSection.tsx',
    'src/components/admin/AdminCmsArticlesReviewsSection.tsx',
    'src/components/admin/AdminCmsCustomInboxSection.tsx',
    'src/components/manager/SpaceItemEditorForm.tsx',
    'src/components/manager/SpaceCafeBuilderSection.tsx',
    'src/components/manager/SpaceGameNetBuilderSection.tsx',
    'src/components/manager/SpaceVerticalResourceSection.tsx',
    'src/components/home/StreetSceneElements.tsx',
    'src/components/auth/AuthLoginSection.tsx',
    'src/components/auth/AuthRegisterSection.tsx',
    'src/components/auth/AuthClaimAdminSection.tsx',
  ];
  for (const rel of memoComponents) {
    const src = read(rel);
    assert.ok(src.includes('memo('), `${rel} must be wrapped in React.memo`);
    assert.ok(!src.includes('<select'), `${rel} must not use raw <select>`);
    assert.ok(!src.includes('type="number"'), `${rel} must not use raw <input type="number">`);
    assert.ok(!src.includes('dangerouslySetInnerHTML'), `${rel} must not use dangerouslySetInnerHTML`);
  }

  for (const helper of [
    'src/components/home/streetBlueprints.ts',
    'src/components/auth/authShared.ts',
    'src/hooks/branchActionHelpers.ts',
    'src/hooks/useBranchStructureActions.ts',
    'src/hooks/useBranchMemberSyncActions.ts',
  ]) {
    assert.ok(fs.existsSync(path.resolve(process.cwd(), helper)), `missing ${helper}`);
  }

  assert.ok(lineCount('src/components/admin/AdminCmsTab.tsx') <= 250);
  assert.ok(lineCount('src/components/manager/SpaceAndStationManager.tsx') <= 550);
  assert.ok(lineCount('src/components/home/BusinessStreetShowcase.tsx') <= 1560);
  assert.ok(lineCount('src/hooks/useBranchActions.ts') <= 60);
  assert.ok(lineCount('src/components/auth/AuthModal.tsx') <= 940);
});

test('Trust & Polish: legal pages, footer links, register consent, customer wallet/passport tabs, live queue shortcut & cafe/gamenet demos', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');

  const landing = read('src/data/landingContent.ts');
  const sitemap = read('public/sitemap.xml');
  const footer = read('src/components/layout/Footer.tsx');
  for (const slug of ['terms', 'privacy', 'refund-policy']) {
    assert.ok(landing.includes(`slug: '${slug}'`), `landingContent missing customPage ${slug}`);
    assert.ok(sitemap.includes(`/page/${slug}`), `sitemap.xml missing /page/${slug}`);
    assert.ok(footer.includes(`slug: '${slug}'`), `Footer missing legal link ${slug}`);
  }

  const regSrc = read('src/components/auth/AuthRegisterSection.tsx');
  assert.ok(regSrc.includes('acceptedTerms'), 'AuthRegisterSection must enforce terms checkbox');
  assert.ok(regSrc.includes('/page/terms') && regSrc.includes('/page/privacy'));

  const custSrc = read('src/pages/CustomerPanelView.tsx');
  assert.ok(custSrc.includes("id: 'wallet' as const"));
  assert.ok(custSrc.includes("id: 'passport' as const"));
  assert.ok(custSrc.includes("activeTab === 'wallet'"));
  assert.ok(custSrc.includes("activeTab === 'passport'"));

  const mgrAppts = read('src/components/manager/ManagerAppointmentsTab.tsx');
  assert.ok(mgrAppts.includes('id="kk-walk-in-queue-section"'));

  const db = createSeedDatabase();
  assert.ok((db.walkInQueue ?? []).some((q) => q.tenantId === 't-cafe'));
  assert.ok((db.walkInQueue ?? []).some((q) => q.tenantId === 't-gamenet'));
  assert.ok((db.servicePassports ?? []).some((p) => p.scopeTenantId === 't-cafe'));
  assert.ok((db.servicePassports ?? []).some((p) => p.scopeTenantId === 't-gamenet'));
});

test('Stage 3: multi-map routing, CRM ledger, intake->passport sync, smart alternatives, plan group cards & custom domain', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.resolve(process.cwd(), rel), 'utf8');
  const lineCount = (rel: string) => read(rel).split(/\r?\n/).length;

  // 1) Multi-map routing (Neshan, Balad, Waze, Google Maps)
  const { buildMapNavigationLinks } = await import('../src/lib/mapLinks');
  const links = buildMapNavigationLinks(35.7646, 51.4158, 'آرایشگاه رادین');
  assert.deepEqual(
    links.map((l) => l.id),
    ['neshan', 'balad', 'waze', 'google'],
  );
  assert.ok(links[0].href.startsWith('https://neshan.org/'));
  assert.ok(links[1].href.startsWith('https://balad.ir/'));
  assert.ok(links[2].href.startsWith('https://waze.com/'));
  assert.ok(links[3].href.startsWith('https://www.google.com/maps/'));
  assert.deepEqual(buildMapNavigationLinks(Number.NaN, 51.4), []);

  assert.ok(read('src/components/booking/ReceiptFlipPass.tsx').includes('MultiMapRoutingButtons'));
  assert.ok(read('src/components/tenant/TenantHeroSection.tsx').includes('MultiMapRoutingButtons'));
  assert.ok(read('src/App.tsx').includes('buildMapNavigationLinks'));

  // 2) CRM debit/credit ledger + CSV column + CustomerLedgerBox wiring
  const { computeLedgerBalance, sanitizeCrmRecord, buildCrmCsv, buildCustomerSummaries } = await import('../src/lib/customerCrm');
  assert.equal(
    computeLedgerBalance([
      { id: '1', type: 'debit', amount: 250000, note: 'بدهی اولیه', createdAt: '2026-12-28T10:00:00.000Z' },
      { id: '2', type: 'credit', amount: 100000, note: 'پرداخت بخشی', createdAt: '2026-12-28T11:00:00.000Z' },
    ]),
    -150000,
  );
  const sanitizedCrm = sanitizeCrmRecord({
    tenantId: 't-barber',
    phone: '+989123456789',
    tags: ['vip'],
    notes: 'تست',
    birthDate: '',
    ledgerEntries: [
      { id: 'l1', type: 'debit', amount: 300000, note: 'باقی‌مانده', createdAt: '2026-12-28T09:00:00.000Z' },
      { id: 'l2', type: 'credit', amount: 400000, note: 'پیش‌پرداخت', createdAt: '2026-12-28T10:00:00.000Z' },
      { id: 'bad', type: 'credit', amount: -50, note: 'نامعتبر', createdAt: '2026-12-28T10:00:00.000Z' },
    ],
    updatedAt: '2026-12-28T10:00:00.000Z',
  });
  assert.equal(sanitizedCrm.phone, '09123456789');
  assert.equal(sanitizedCrm.ledgerEntries?.length, 2);
  assert.equal(sanitizedCrm.ledgerBalance, 100000);

  const db = createSeedDatabase();
  const barberCustomers = buildCustomerSummaries({
    tenantId: 't-barber',
    appointments: db.appointments,
    reviews: db.reviews,
    crmRecords: db.customerCrm ?? [],
    todayIso: '2026-12-29',
  });
  const csv = buildCrmCsv(barberCustomers);
  assert.ok(csv.includes('مانده حساب بدهکار/بستانکار'));
  assert.ok(read('src/components/manager/CustomerCrmTab.tsx').includes('CustomerLedgerBox'));

  // 3) Pre-booking intake form synced to ServicePassport & manager appointment modal
  assert.ok(db.services.some((s) => s.id === 's-b-1' && Array.isArray(s.intakeFields) && s.intakeFields.length >= 2));
  assert.ok(db.services.some((s) => s.id === 's-be-2' && Array.isArray(s.intakeFields) && s.intakeFields.length >= 2));
  assert.ok(read('src/components/manager/ServicePrepAndGoldenHourFields.tsx').includes('ServiceIntakeFormBuilder'));
  assert.ok(read('src/components/booking/TenantBookingSidebarPanel.tsx').includes('BookingIntakeFormCard'));
  assert.ok(read('src/components/booking/TenantBookingWizardSection.tsx').includes('BookingIntakeFormCard'));
  assert.ok(read('src/components/manager/ManagerApptDetailModal.tsx').includes('intakeAnswers'));
  const apptActionsSrc = read('src/hooks/useAppointmentActions.ts');
  assert.ok(apptActionsSrc.includes('intakeAnswers'));
  assert.ok(apptActionsSrc.includes('servicePassports'));
  assert.ok(apptActionsSrc.includes('saveServicePassport'));

  // 4) Smart alternative slots & specialist suggestions
  const { findSmartSlotAlternatives } = await import('../src/lib/smartAlternatives');
  const barberTenant = db.tenants.find((t) => t.id === 't-barber')!;
  const barberSvc = db.services.find((s) => s.id === 's-b-1')!;
  const barberResources = (db.resources ?? []).filter((r) => r.tenantId === 't-barber');
  assert.ok(barberResources.length >= 2);
  const firstRes = barberResources[0];
  const busyStart = '12:00';
  const busyAppt = {
    id: 'busy-alt-test',
    tenantId: barberTenant.id,
    serviceId: barberSvc.id,
    serviceName: barberSvc.name,
    resourceId: firstRes.id,
    resourceName: firstRes.name,
    customerId: 'u-customer-1',
    customerName: 'مهمان',
    customerPhone: '09120000099',
    date: '2099-08-01',
    startTime: busyStart,
    endTime: '12:45',
    durationMinutes: 45,
    price: barberSvc.price,
    paymentStatus: 'paid' as const,
    trackingCode: 'KK-ALT-1',
    status: 'confirmed' as const,
    createdAt: '2026-12-29T08:00:00.000Z',
  };
  const altResult = findSmartSlotAlternatives({
    tenant: barberTenant,
    service: barberSvc,
    selectedDate: '2099-08-01',
    targetStartTime: busyStart,
    appointments: [busyAppt],
    resources: barberResources,
    selectedResourceId: firstRes.id,
    now: new Date(2099, 6, 31, 9, 0, 0),
  });
  assert.ok(altResult.timeAlternatives.length > 0);
  assert.ok(altResult.timeAlternatives.every((t) => t.startTime !== busyStart || !t.isSameDay));
  assert.ok(altResult.specialistAlternatives.length >= 1);
  assert.ok(altResult.specialistAlternatives.some((sp) => sp.resourceId !== firstRes.id && sp.startTime === busyStart));
  assert.ok(read('src/components/booking/TenantBookingSidebarPanel.tsx').includes('SmartSlotAlternativesBox'));
  assert.ok(read('src/components/booking/TenantBookingWizardSection.tsx').includes('SmartSlotAlternativesBox'));

  // 5) PlansView top cards 7-group summary & click-to-jump
  const plansViewSrc = read('src/pages/PlansView.tsx');
  assert.ok(plansViewSrc.includes('getPlanGroupCounts'));
  assert.ok(plansViewSrc.includes('jumpToGroup'));
  assert.ok(plansViewSrc.includes('PLAN_FEATURE_GROUPS'));

  // 6) Custom Domain validation, routing, Next.js middleware & WP backend parity
  const { validateCustomDomainHostname, buildCustomDomainMap, resolveUrlToRoute } = await import('../src/lib/routing');
  assert.equal(validateCustomDomainHostname('https://nobat.RadinSalon.ir/').normalized, 'nobat.radinsalon.ir');
  assert.equal(validateCustomDomainHostname('barber.keykhalie.ir').valid, false);
  assert.equal(validateCustomDomainHostname('invalid host').valid, false);

  const customMap = buildCustomDomainMap([
    { slug: 'barber', customDomain: 'nobat.radin.ir', customDomainStatus: 'active' },
    { slug: 'cafe', customDomain: 'reserve.bamdad.ir', customDomainStatus: 'unconfigured' },
  ]);
  assert.deepEqual(customMap, { 'nobat.radin.ir': 'barber' });
  const resolvedCustom = resolveUrlToRoute('/', 'nobat.radin.ir', 'keykhalie.ir', customMap);
  assert.deepEqual(resolvedCustom, { view: 'tenant', tenantSlug: 'barber' });

  assert.ok(read('src/components/manager/ManagerProfileTab.tsx').includes('CustomDomainSettingsCard'));
  assert.ok(read('deploy/nextjs-blueprint/middleware.ts').includes('NEXT_PUBLIC_CUSTOM_DOMAIN_MAP'));
  assert.ok(read('src/lib/wpRepository.ts').includes('customDomain'));
  assert.ok(read('src/lib/apiClient.ts').includes('intakeAnswers'));
  const wpSync = read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
  const wpRest = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  assert.ok(wpSync.includes('sanitize_intake_fields'));
  assert.ok(wpSync.includes('sanitize_crm_ledger'));
  assert.ok(wpSync.includes('customDomain'));
  assert.ok(wpRest.includes('_kk_custom_domain'));
  assert.ok(wpRest.includes('sanitize_intake_fields'));
  assert.ok(wpRest.includes('sanitize_crm_ledger'));

  // 7) Security, UI primitive hygiene & anti-monolith ceilings on all Stage 3 files
  const stage3Components = [
    'src/components/booking/MultiMapRoutingButtons.tsx',
    'src/components/booking/BookingIntakeFormCard.tsx',
    'src/components/booking/SmartSlotAlternativesBox.tsx',
    'src/components/manager/CustomerLedgerBox.tsx',
    'src/components/manager/ServiceIntakeFormBuilder.tsx',
    'src/components/manager/CustomDomainSettingsCard.tsx',
  ];
  for (const rel of stage3Components) {
    const src = read(rel);
    assert.ok(src.includes('memo('), `${rel} must be wrapped in React.memo`);
    assert.ok(!src.includes('<select'), `${rel} must not use raw <select>`);
    assert.ok(!src.includes('type="number"'), `${rel} must not use raw <input type="number">`);
    assert.ok(!src.includes('dangerouslySetInnerHTML'), `${rel} must not use dangerouslySetInnerHTML`);
  }

  assert.ok(lineCount('src/App.tsx') <= 2150, `App=${lineCount('src/App.tsx')}`);
  assert.ok(lineCount('src/pages/ManagerPanelView.tsx') <= 1550, `ManagerPanelView=${lineCount('src/pages/ManagerPanelView.tsx')}`);
  assert.ok(lineCount('src/pages/TenantProfileView.tsx') <= 2200, `TenantProfileView=${lineCount('src/pages/TenantProfileView.tsx')}`);
  assert.ok(lineCount('src/components/booking/TenantBookingSidebarPanel.tsx') <= 1020, `Sidebar=${lineCount('src/components/booking/TenantBookingSidebarPanel.tsx')}`);
  assert.ok(lineCount('src/components/booking/TenantBookingWizardSection.tsx') <= 900, `Wizard=${lineCount('src/components/booking/TenantBookingWizardSection.tsx')}`);
  assert.ok(lineCount('src/components/manager/CustomerCrmTab.tsx') <= 900, `CustomerCrmTab=${lineCount('src/components/manager/CustomerCrmTab.tsx')}`);
  assert.ok(lineCount('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php') <= 2420, `RestApi=${lineCount('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php')}`);
  assert.ok(lineCount('.antigravity/HANDOFF.md') <= 25, `HANDOFF=${lineCount('.antigravity/HANDOFF.md')}`);
});

test('Site Audit Packages 1-3: duplicate cleanup, walk-in RBAC, domain approval hardening, panel reorg, feature gates, wp hydration & home radar shortcut', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
  const lineCount = (rel: string) => read(rel).split('\n').length;

  // 1) Zero leftover duplicate flat .tsx files in src/components/
  const rootComponentEntries = fs
    .readdirSync(path.join(process.cwd(), 'src/components'), { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith('.tsx'));
  assert.equal(rootComponentEntries.length, 0, 'src/components/*.tsx must have no duplicate flat files');

  // 2) Walk-In Queue RBAC allows staff with action:manage_appointments
  const growthActions = read('src/hooks/usePlatformGrowthActions.ts');
  assert.ok(!growthActions.includes("'tab:branches'"), 'Walk-in queue must check action:manage_appointments, not tab:branches');
  assert.ok(growthActions.includes("'action:manage_appointments'"));

  // 3) Manager cannot self-approve customDomainStatus = active (FE + WP PHP); Admin has approval controls
  const domainCard = read('src/components/manager/CustomDomainSettingsCard.tsx');
  assert.ok(!domainCard.includes("value: 'active'"), 'Manager domain card must not allow selecting active');
  const wpRest = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  assert.ok(wpRest.includes("pending_dns"), 'WP REST must guard _kk_custom_domain_status');
  const insightsModal = read('src/components/admin/AdminTenantInsightsModal.tsx');
  assert.ok(insightsModal.includes('onUpdateTenantDomainStatus'));
  assert.ok(read('src/hooks/useAdminActions.ts').includes('handleUpdateTenantDomainStatus'));

  // 4) Panel reorganization: NfcStandDesignerCard in qr tab, WalkInLiveQueueCard in appointments, grouped admin nav, customer passport sub-tabs
  assert.ok(lineCount('src/components/branch/BranchesAndNfcTab.tsx') <= 900);
  const mgrSrc = read('src/pages/ManagerPanelView.tsx');
  assert.ok(mgrSrc.includes('NfcStandDesignerCard'));
  assert.ok(mgrSrc.includes('canUseNfcStand'));
  assert.ok(mgrSrc.includes('canUseWalkInQueue'));
  assert.ok(mgrSrc.includes('canUseDelayCascade'));
  assert.ok(mgrSrc.includes('canUseZeroWait'));
  assert.ok(mgrSrc.includes('canUseServicePassport'));
  assert.ok(mgrSrc.includes('canUseSmsCreditPacks'));
  const adminSrc = read('src/pages/AdminPanelView.tsx');
  assert.ok(adminSrc.includes('مدیریت پلتفرم') && adminSrc.includes('فروش و ساختار') && adminSrc.includes('محتوا و ظاهر'));
  const custSrc = read('src/pages/CustomerPanelView.tsx');
  assert.ok(custSrc.includes('passportSubTab'));
  assert.ok(custSrc.includes('سوابق و پاسپورت خدمات'));
  assert.ok(custSrc.includes('لیست انتظار من'));

  // 5) Group booking gate + wpRepository growth hydration + Home radar shortcut
  assert.ok(read('src/components/booking/TenantBookingSidebarPanel.tsx').includes("hasFeature(db, tenant, 'group_adjacent_booking')"));
  const wpRepo = read('src/lib/wpRepository.ts');
  for (const field of ['tenantGrowth', 'customerWallets', 'walletTransactions', 'servicePassports', 'walkInQueue']) {
    assert.ok(wpRepo.includes(field), `wpRepository must hydrate ${field}`);
  }
  assert.ok(read('src/pages/HomeView.tsx').includes('الان چه کسی خالیه؟'));
});

test('Pre-Server Sync: hardened WP growth API RBAC/BFF auth, /growth-snapshot, bootstrap tenantGrowth & Next.js SSR blueprint parity', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

  const wpGrowth = read('wordpress-plugin/keykhalie-core/includes/class-kk-growth-api.php');
  assert.ok(!wpGrowth.includes('can_manage_platform( $user_id )'), 'Must not pass int $user_id to can_manage_platform(WP_REST_Request)');
  assert.ok(wpGrowth.includes('KK_Security::get_actor_context( $request )'), 'Must resolve WP or BFF actor context');
  assert.ok(wpGrowth.includes('KK_Security::get_actor_tenant_role( $actor, $tenant_post_id )'), 'Must check memberships and brand owner inheritance');
  assert.ok(wpGrowth.includes('action:manage_appointments'), 'Walk-in/check-in/delay routes must allow authorized staff');
  assert.ok(wpGrowth.includes('/growth-snapshot'), 'Must register authenticated /growth-snapshot route');
  assert.ok(wpGrowth.includes('get_public_tenant_growth_summary'), 'Must provide privacy-safe public tenantGrowth summary');
  assert.ok(wpGrowth.includes('resolve_brand_scope_id'), 'Must derive brand scope server-side instead of trusting client body');

  const wpSync = read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php');
  assert.ok(wpSync.includes('get_public_tenant_growth_summary'), 'build_public_bootstrap must call get_public_tenant_growth_summary');
  assert.ok(wpSync.includes("'tenantGrowth'"), 'build_public_bootstrap must include tenantGrowth key');

  const nextHome = read('deploy/nextjs-blueprint/app/page.tsx');
  assert.ok(nextHome.includes("'@type': 'WebSite'") && nextHome.includes('SearchAction'));
  assert.ok(nextHome.includes('/page/terms') || nextHome.includes("slug: 'terms'"));
  assert.ok(nextHome.includes('refund-policy') && nextHome.includes('collaboration-guide'));
  assert.ok(nextHome.includes('customDomain'));

  const nextBiz = read('deploy/nextjs-blueprint/app/business/[slug]/page.tsx');
  assert.ok(nextBiz.includes('customDomain') && nextBiz.includes('isValidCustomDomain'));
  assert.ok(nextBiz.includes('neshan.org/maps/routing') && nextBiz.includes('balad.ir/route') && nextBiz.includes('waze.com/ul'));
  assert.ok(nextBiz.includes('walk-in-queue/public'));
  assert.ok(nextBiz.includes('GeoCoordinates') && nextBiz.includes('sameAs'));
  assert.ok(nextBiz.includes('refund-policy') && nextBiz.includes('collaboration-guide'));
  assert.ok(!nextBiz.includes('dangerouslySetInnerHTML'));
  assert.ok(!nextHome.includes('dangerouslySetInnerHTML'));

  // Docs stay synced with 1.2.0 & /growth-snapshot
  assert.ok(read('API.md').includes('/growth-snapshot'));
  assert.ok(read('API.md').includes('1.2.0'));
  assert.ok(read('DATABASE.md').includes('1.2.0'));
  assert.ok(read('PROJECT_STATUS.md').includes('class-kk-growth-api.php'));
  assert.ok(read('wordpress-plugin/keykhalie-core/keykhalie-core.php').includes("define( 'KK_CORE_VERSION', '1.2.0' )"));

  // Client growth snapshot wiring + pure mergeTenantGrowthSnapshot scoping
  assert.ok(read('src/lib/apiClient.ts').includes('fetchTenantGrowthSnapshot'));
  assert.ok(read('src/App.tsx').includes('fetchTenantGrowthSnapshot'));
  const { mergeTenantGrowthSnapshot } = await import('../src/lib/wpRepository');
  const seedDb = createSeedDatabase();
  const merged = mergeTenantGrowthSnapshot(seedDb, {
    tenantId: 't-barber',
    scopeTenantId: 't-barber',
    smsCredits: 777,
    walkInQueue: [
      {
        id: 'wkq-test-1',
        tenantId: 't-barber',
        number: 99,
        customerName: 'تست صف',
        status: 'waiting',
        createdAt: '2026-12-29T09:00:00.000Z',
      },
    ],
  });
  assert.equal(merged.tenantGrowth?.find((g) => g.tenantId === 't-barber')?.smsCredits, 777);
  assert.ok(merged.walkInQueue?.some((q) => q.id === 'wkq-test-1'));
  // Other tenants remain untouched
  assert.ok(merged.walkInQueue?.some((q) => q.tenantId === 't-cafe'));

  // Next.js BFF proxy & new SSR routes (/businesses/[slug], /page/[slug])
  const proxySrc = read('deploy/nextjs-blueprint/app/api/kk/[...path]/route.ts');
  assert.ok(proxySrc.includes('PRIVATE_TENANT_GET_SUBROUTES'));
  assert.ok(proxySrc.includes("'growth-snapshot'"));
  assert.ok(proxySrc.includes('isPublicWalkInQueue'));

  const nextCat = read('deploy/nextjs-blueprint/app/businesses/[slug]/page.tsx');
  assert.ok(nextCat.includes('CollectionPage') && nextCat.includes('BreadcrumbList'));
  assert.ok(!nextCat.includes('dangerouslySetInnerHTML'));

  const nextCustomPage = read('deploy/nextjs-blueprint/app/page/[slug]/page.tsx');
  assert.ok(nextCustomPage.includes('WebPage') && nextCustomPage.includes('isPublished !== false'));
  assert.ok(!nextCustomPage.includes('dangerouslySetInnerHTML'));

  // PHP ArgumentCountError guard + BFF proxy complete allowlist + 1.2.0 parity
  const wpRestSrc = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  assert.ok(!wpRestSrc.includes('can_access_manager_or_admin()'), 'Must pass $request to can_access_manager_or_admin');
  assert.ok(wpRestSrc.includes('can_access_manager_or_admin( $request )'));
  assert.ok(proxySrc.includes("'admin'") && proxySrc.includes("'article-comments'"));
  assert.ok(proxySrc.includes("'customerId'") && proxySrc.includes("'limit'"));
  assert.ok(proxySrc.includes('branch-governance') && proxySrc.includes('audit-logs'));
  assert.ok(proxySrc.includes('sms-credits') && proxySrc.includes('check-in') && proxySrc.includes('auto-fill'));
  assert.ok(proxySrc.includes("segments[2] === 'members'"));
  assert.equal(JSON.parse(read('package.json')).version, '1.2.0');
});

test('UX Fixes: busy-slot waitlist scroll & CTA, manager personal bookings, and universal branch strip', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => readOrchestratorWithExtracted(rel, fs, path);
  const waitlistCard = read('src/components/booking/WaitlistSlotPromptCard.tsx');
  assert.ok(waitlistCard.includes('memo(') && waitlistCard.includes('role="status"') && waitlistCard.includes('عضویت در لیست انتظار'));

  const sidebar = read('src/components/booking/TenantBookingSidebarPanel.tsx');
  const wizard = read('src/components/booking/TenantBookingWizardSection.tsx');
  for (const src of [sidebar, wizard]) {
    assert.ok(src.includes('WaitlistSlotPromptCard'));
    assert.ok(src.includes('scrollIntoView'));
    assert.ok(src.includes('انتظار'));
    assert.ok(src.includes('عضویت در لیست انتظار ساعت'));
  }

  const personalCard = read('src/components/manager/ManagerPersonalBookingsCard.tsx');
  const accountTab = read('src/components/manager/ManagerAccountTab.tsx');
  const managerPanel = read('src/pages/ManagerPanelView.tsx');
  const appSrc = read('src/App.tsx');
  assert.ok(personalCard.includes('memo(') && personalCard.includes('customerId === currentUser.id'));
  assert.ok(accountTab.includes('ManagerPersonalBookingsCard') && accountTab.includes('نوبت‌های شخصی من'));
  assert.ok(managerPanel.includes('حساب و نوبت‌های من') && managerPanel.includes('onOpenCustomerPanel'));
  assert.ok(appSrc.includes("onOpenCustomerPanel={() => navigate('customer')}"));

  const strip = read('src/components/tenant/TenantBranchesStrip.tsx');
  const profile = read('src/pages/TenantProfileView.tsx');
  const nextBiz = read('deploy/nextjs-blueprint/app/business/[slug]/page.tsx');
  assert.ok(strip.includes('getTenantBranchFamily') && strip.includes('family.approvedBranches'));
  assert.ok(strip.includes('data-swipe-ignore="true"') && strip.includes('overflow-x-auto') && strip.includes('sm:grid'));
  assert.ok(strip.includes("'pending'") && strip.includes("'rejected'"));
  assert.ok(profile.includes("t.parentTenantId === tenant.id && t.isActive && t.branchLinkStatus !== 'pending' && t.branchLinkStatus !== 'rejected'"));
  assert.ok(nextBiz.includes("tenant.branchLinkStatus !== 'pending' && tenant.branchLinkStatus !== 'rejected'"));
  assert.ok(nextBiz.includes('family.length >= 2'));
});

test('Waitlist Cascade (30m expiry + instant pass-on), cancel-alert bug fix, WP comment privacy, Admin personal bookings & Persian wrapping', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

  const { processExpiredWaitlistOffers, getWaitlistRemainingMinutes } = await import('../src/lib/phase4Helpers');
  const seed = createSeedDatabase();
  const baseMs = Date.parse('2026-12-29T12:00:00.000Z');
  const expiredAt = new Date(baseMs - 60_000).toISOString();
  const testDb = {
    ...seed,
    appointments: [],
    waitlist: [
      { id: 'wl-1', tenantId: 't-barber', serviceId: 's-1', serviceName: 'اصلاح', date: '2026-12-30', desiredTime: '10:00', customerId: 'u-1', customerName: 'نفر اول', customerPhone: '09120000001', status: 'notified' as const, notifiedAt: new Date(baseMs - 31 * 60_000).toISOString(), offerExpiresAt: expiredAt, createdAt: '2026-12-29T08:00:00.000Z' },
      { id: 'wl-2', tenantId: 't-barber', serviceId: 's-1', serviceName: 'اصلاح', date: '2026-12-30', desiredTime: '10:00', customerId: 'u-2', customerName: 'نفر دوم', customerPhone: '09120000002', status: 'waiting' as const, createdAt: '2026-12-29T08:05:00.000Z' },
      { id: 'wl-3', tenantId: 't-barber', serviceId: 's-1', serviceName: 'اصلاح', date: '2026-12-30', desiredTime: '10:00', customerId: 'u-3', customerName: 'نفر سوم', customerPhone: '09120000003', status: 'waiting' as const, createdAt: '2026-12-29T08:10:00.000Z' },
    ],
  };

  // Person 1 expired -> automatically escalates to Person 2 with fresh 30m window, Person 3 remains waiting
  const step1 = processExpiredWaitlistOffers(testDb, baseMs);
  assert.equal(step1.changed, true);
  assert.equal(step1.expiredCount, 1);
  assert.equal(step1.escalatedCount, 1);
  assert.equal(step1.nextDb.waitlist?.find((w) => w.id === 'wl-1')?.status, 'expired');
  const wl2 = step1.nextDb.waitlist?.find((w) => w.id === 'wl-2');
  assert.equal(wl2?.status, 'notified');
  assert.equal(getWaitlistRemainingMinutes(wl2?.offerExpiresAt, baseMs), 30);
  assert.equal(step1.nextDb.waitlist?.find((w) => w.id === 'wl-3')?.status, 'waiting');

  // Person 2 expired -> automatically escalates to Person 3
  const step2 = processExpiredWaitlistOffers(step1.nextDb, baseMs + 31 * 60_000);
  assert.equal(step2.nextDb.waitlist?.find((w) => w.id === 'wl-2')?.status, 'expired');
  assert.equal(step2.nextDb.waitlist?.find((w) => w.id === 'wl-3')?.status, 'notified');

  // Ownership-based cancellation notification, legacy branch wallet scope, leave waitlist cascade
  const apptActions = read('src/hooks/useAppointmentActions.ts');
  assert.ok(apptActions.includes('const isByCustomer = isOwnerCustomer && !isOwnerManager && !isAdmin;'));
  assert.ok(apptActions.includes("tenant.branchLinkStatus !== 'pending' &&"));
  assert.ok(apptActions.includes('handleLeaveWaitlist'));
  assert.ok(apptActions.includes('applyWaitlistAutoFillOnCancel'));

  // WP comment privacy + growth waitlist FIFO/offerMinutes
  const wpRest = read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php');
  assert.ok(wpRest.includes("KK_Security::can_manage_platform( $request )"));
  assert.ok(wpRest.includes("'approved'") && wpRest.includes('OPT_ARTICLE_COMMENTS'));
  const wpGrowth = read('wordpress-plugin/keykhalie-core/includes/class-kk-growth-api.php');
  assert.ok(wpGrowth.includes("'offerMinutes' => 30"));

  // Admin personal bookings tab + Customer/Manager leave waitlist buttons + CSS/bundle hygiene
  assert.ok(read('src/pages/AdminPanelView.tsx').includes("'my_bookings'") && read('src/pages/AdminPanelView.tsx').includes('ManagerPersonalBookingsCard'));
  assert.ok(read('src/pages/CustomerPanelView.tsx').includes('واگذاری به نفر بعدی') && read('src/pages/CustomerPanelView.tsx').includes('onLeaveWaitlist'));
  assert.ok(read('src/components/manager/ManagerPersonalBookingsCard.tsx').includes('واگذاری به نفر بعدی'));
  assert.ok(read('src/App.tsx').includes('processExpiredWaitlistOffers') && read('src/App.tsx').includes('handleLeaveWaitlist'));
  assert.ok(read('src/index.css').includes('@source not "../tests";'));
  assert.ok(!read('src/components/manager/ManagerGalleryTab.tsx').includes('line-clamp-1'));
  assert.ok(!read('src/components/manager/ProfileLayoutBuilder.tsx').includes('truncate'));
  assert.ok(!read('src/components/manager/ManagerContactTab.tsx').includes('truncate'));
  assert.ok(!read('src/components/manager/AnalyticsReportTab.tsx').includes('truncate'));
});

test('WalkInLiveQueueCard & PublicLiveQueueModal: clear Now Serving stage, FIFO waiting order, 3-step guide, collapsible history & privacy footer', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

  const card = read('src/components/growth/WalkInLiveQueueCard.tsx');
  assert.ok(card.includes('الان نوبت کیست؟') && card.includes('نفر بعدی'));
  assert.ok(card.includes('چطور کار می‌کند؟') && card.includes('تاریخچه انجام‌شده و لغوشده'));
  assert.ok(card.includes('getNextWalkInTicketNumber') && card.includes('PublicLiveQueueModal'));
  assert.ok(!card.includes('<select') && !card.includes('type="number"') && !card.includes('dangerouslySetInnerHTML'));

  const modal = read('src/components/growth/PublicLiveQueueModal.tsx');
  assert.ok(modal.includes('نوبت در حال فراخوانی') && modal.includes('نوبت‌های بعدی به ترتیب'));
  assert.ok(modal.includes('نفر بعدی') && modal.includes('data-swipe-ignore="true"'));
  assert.ok(modal.includes('maskQueueDisplayName') && modal.includes('بروزرسانی خودکار هر ۱۵ ثانیه'));
  assert.ok(
    modal.includes('kk-popup-aura') &&
      modal.includes('kk-popup-aura-inner') &&
      modal.includes('bg-white dark:bg-slate-900'),
  );
  assert.ok(!modal.includes('<select') && !modal.includes('type="number"') && !modal.includes('dangerouslySetInnerHTML'));
});

test('Full-site audit fixes: WP waitlist CPT sync/leave, quick-book date/time prefill, CustomerApptDetailModal split, zero-truncation cards & Next.js SSR routes', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');
  const { buildRepeatBookingQuery } = await import('../src/lib/phase4Helpers');

  // 1) Waitlist quick-book query includes repeatDate & repeatTime and is wired in Customer -> App -> TenantProfile
  const qs = buildRepeatBookingQuery('svc-1', 'res-2', '2026-12-30', '16:30');
  assert.ok(qs.includes('repeatService=svc-1') && qs.includes('resource=res-2'));
  assert.ok(qs.includes('repeatDate=2026-12-30') && qs.includes('repeatTime=16%3A30'));
  assert.ok(read('src/pages/CustomerPanelView.tsx').includes('startTime: item.desiredTime'));
  assert.ok(read('src/pages/TenantProfileView.tsx').includes("qp?.get('repeatDate')") && read('src/pages/TenantProfileView.tsx').includes("qp?.get('repeatTime')"));

  // 2) Waitlist join/leave API methods exist and are wired in useAppointmentActions + WordPress KK_Growth_API CPT storage
  const apiSrc = read('src/lib/apiClient.ts');
  assert.ok(apiSrc.includes('async joinWaitlist(') && apiSrc.includes('async leaveWaitlist('));
  const apptActions = read('src/hooks/useAppointmentActions.ts');
  assert.ok(apptActions.includes('.joinWaitlist(') && apptActions.includes('apiClient.leaveWaitlist('));
  const growthPhp = read('wordpress-plugin/keykhalie-core/includes/class-kk-growth-api.php');
  assert.ok(growthPhp.includes('/waitlist/(?P<wlId>[a-zA-Z0-9_-]+)/leave'));
  assert.ok(growthPhp.includes('create_waitlist(') && growthPhp.includes('promote_next_fifo_waitlist('));
  assert.ok(growthPhp.includes("'post_type'      => 'kk_waitlist'"));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php').includes('KK_Growth_API::create_waitlist'));

  // 3) CustomerPanelView lazy-loads CustomerApptDetailModal & remains under ceiling
  assert.ok(read('src/pages/CustomerPanelView.tsx').includes('const CustomerApptDetailModal = lazy('));
  assert.ok(fs.existsSync(path.join(process.cwd(), 'src/components/customer/CustomerApptDetailModal.tsx')));

  // 4) Zero-truncation cleanups on content cards/posters/headers
  assert.ok(!read('src/components/booking/Vertical2DSelector.tsx').includes('line-clamp-1'));
  assert.ok(!read('src/components/tenant/TenantQrPosterCard.tsx').includes('<div className="text-sm font-black truncate">'));
  assert.ok(!read('src/components/booking/MultiMapRoutingButtons.tsx').includes('truncate'));
  assert.ok(!read('src/components/admin/AdminLayoutAndThemeEditor.tsx').includes('truncate'));

  // 5) Next.js SSR blueprint routes for all public SEO paths
  for (const rel of [
    'deploy/nextjs-blueprint/app/businesses/page.tsx',
    'deploy/nextjs-blueprint/app/articles/page.tsx',
    'deploy/nextjs-blueprint/app/article/[slug]/page.tsx',
    'deploy/nextjs-blueprint/app/plans/page.tsx',
    'deploy/nextjs-blueprint/app/about/page.tsx',
    'deploy/nextjs-blueprint/app/contact/page.tsx',
  ]) {
    assert.ok(fs.existsSync(path.join(process.cwd(), rel)), `Missing Next.js SSR route: ${rel}`);
  }
});

test('Approved enhancements: 31 Iran provinces, popular businesses, multi-photo portfolio, multi-role notifications, 3-level in-person payment, stylist serviceOverrides & bookingFlowOrder', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

  // 1) All 31 Iranian provinces & cities + presets
  const { IRAN_PROVINCES, IRAN_CITY_PRESETS } = await import('../src/lib/geo');
  const provinceNames = Object.keys(IRAN_PROVINCES);
  assert.equal(provinceNames.length, 31, 'Must list all 31 Iranian provinces');
  for (const prov of provinceNames) {
    assert.ok((IRAN_PROVINCES[prov]?.length ?? 0) >= 3, `Province ${prov} must have >= 3 cities`);
  }
  assert.ok(IRAN_CITY_PRESETS.length >= 31, 'City map presets must cover all provinces');

  // 2) Popular businesses copy & ranking
  const showcaseSrc = read('src/components/home/ShowcaseTenantsSection.tsx');
  assert.ok(showcaseSrc.includes('کسب‌وکارهای محبوب') && showcaseSrc.includes('isVerifiedByAdmin'));
  assert.ok(!showcaseSrc.includes('kk-surface') && !showcaseSrc.includes('kk-box-sub'));

  // 3) Multi-photo portfolio items (FE + lightbox + WP parity)
  const lightboxSrc = read('src/components/tenant/PortfolioLightbox.tsx');
  assert.ok(lightboxSrc.includes('images') && read('src/components/manager/ManagerGalleryTab.tsx').includes('onUpdateGalleryItemImages'));
  assert.ok(read('src/lib/wpRepository.ts').includes('sanitizeGalleryImages'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php').includes('sanitize_gallery_images'));

  // 4) Multi-role platform notifications
  const {
    createSystemNotification,
    getUnreadNotificationsForAdmin,
    getUnreadNotificationsForUser,
  } = await import('../src/lib/notifications');
  const { createEmptyProductionDatabase } = await import('../src/lib/runtimeMode');
  const baseDb = createEmptyProductionDatabase();
  const adminAlert = createSystemNotification({
    recipientRole: 'admin',
    recipientName: 'ادمین پلتفرم',
    category: 'system',
    type: 'tenant_registered',
    message: 'ثبت کسب‌وکار جدید',
  });
  const mgrAlert = createSystemNotification({
    recipientRole: 'manager',
    recipientName: 'مدیر کسب‌وکار',
    tenantId: 't-1',
    category: 'domain',
    type: 'domain_event',
    message: 'دامنه تایید شد',
  });
  const custAlert = createSystemNotification({
    recipientRole: 'customer',
    recipientName: 'مشتری نمونه',
    recipientUserId: 'u-1',
    category: 'wallet',
    type: 'wallet_updated',
    message: 'کیف پول شارژ شد',
  });
  const mockDb = { ...baseDb, notifications: [adminAlert, mgrAlert, custAlert] };
  assert.equal(getUnreadNotificationsForAdmin(mockDb).length, 1);
  assert.equal(
    getUnreadNotificationsForUser(
      mockDb,
      { id: 'u-1', name: 'مشتری', phone: '09120000001', role: 'customer', passwordHash: '', createdAt: '' },
      'customer',
    ).length,
    1,
  );
  assert.equal(
    getUnreadNotificationsForUser(
      mockDb,
      { id: 'u-mgr', name: 'مدیر', phone: '09120000002', role: 'manager', passwordHash: '', createdAt: '' },
      'manager',
      ['t-1'],
    ).length,
    1,
  );

  // 5) 3-level in-person payment controls + hard deposit lock + stylist serviceOverrides
  const {
    resolveEffectiveServiceTerms,
    resolveResourceOnlyInPersonTerms,
    getServicePriceRange,
    formatServicePriceSummary,
  } = await import('../src/lib/bookingPricing');

  const tenant = { allowInPersonPayment: true };
  const svc = { id: 's-cut', price: 200000, durationMinutes: 30, depositPercent: 0 };
  const resJunior = {
    isActive: true,
    serviceIds: ['s-cut'],
    serviceOverrides: { 's-cut': { price: 150000, durationMinutes: 30, allowInPersonPayment: 'enabled' as const } },
  };
  const resSenior = {
    isActive: true,
    serviceIds: ['s-cut'],
    serviceOverrides: { 's-cut': { price: 400000, durationMinutes: 45, allowInPersonPayment: 'disabled' as const } },
  };
  const resDeposit = {
    isActive: true,
    serviceIds: ['s-cut'],
    serviceOverrides: { 's-cut': { price: 500000, depositPercent: 30, allowInPersonPayment: 'enabled' as const } },
  };

  const tJunior = resolveEffectiveServiceTerms(tenant, svc, resJunior);
  assert.equal(tJunior.price, 150000);
  assert.equal(tJunior.allowInPersonPayment, true);
  assert.equal(tJunior.inPersonLockedByDeposit, false);

  const tSenior = resolveEffectiveServiceTerms(tenant, svc, resSenior);
  assert.equal(tSenior.price, 400000);
  assert.equal(tSenior.durationMinutes, 45);
  assert.equal(tSenior.allowInPersonPayment, false);

  // Hard rule: deposit > 0 ALWAYS locks upfront in-person payment even if enabled on override
  const tDeposit = resolveEffectiveServiceTerms(tenant, svc, resDeposit);
  assert.equal(tDeposit.depositPercent, 30);
  assert.equal(tDeposit.allowInPersonPayment, false);
  assert.equal(tDeposit.inPersonLockedByDeposit, true);

  const tCafeDeposit = resolveResourceOnlyInPersonTerms(
    { allowInPersonPayment: true },
    { allowInPersonPayment: 'enabled', depositPercent: 25 },
    300000,
  );
  assert.equal(tCafeDeposit.allowInPersonPayment, false);
  assert.equal(tCafeDeposit.inPersonLockedByDeposit, true);

  const range = getServicePriceRange(svc, [resJunior, resSenior, resDeposit]);
  assert.equal(range.minPrice, 150000);
  assert.equal(range.maxPrice, 500000);
  assert.equal(range.hasVariance, true);
  assert.ok(formatServicePriceSummary(svc, [resJunior, resSenior]).includes('از '));

  // 6) Booking flow order toggle + WP/REST parity + Receipt badge
  assert.ok(read('src/components/booking/BookingFlowOrderToggle.tsx').includes('resource_first'));
  assert.ok(read('src/components/tenant/TenantServicesAndSpaceSection.tsx').includes('BookingFlowOrderToggle'));
  assert.ok(read('src/components/booking/ReceiptFlipPass.tsx').includes('پرداخت حضوری در محل'));
  assert.ok(read('src/pages/TenantProfileView.tsx').includes('PaymentMethodSelector'));
  assert.ok(read('src/lib/wpRepository.ts').includes('sanitizeServiceOverrides'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-wp-sync.php').includes('sanitize_service_overrides'));
  assert.ok(read('wordpress-plugin/keykhalie-core/includes/class-kk-rest-api.php').includes('_kk_allow_in_person_payment'));
});

test('Non-desktop responsive parity & portfolio card alignment fixes', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const read = (rel: string) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8');

  const portfolio = read('src/components/tenant/TenantPortfolioGallerySection.tsx');
  assert.ok(portfolio.includes('flex flex-col self-stretch h-full items-stretch justify-start p-0 align-top'));
  assert.ok(portfolio.includes('items-stretch'));
  assert.ok(portfolio.includes('relative w-full aspect-[4/3] shrink-0'));
  assert.ok(portfolio.includes("'snap-start shrink-0 w-[78%] sm:w-[44%] lg:w-[42%]'"));

  const lightbox = read('src/components/tenant/PortfolioLightbox.tsx');
  assert.ok(lightbox.includes('canSwipeAny'));
  assert.ok(lightbox.includes('env(safe-area-inset-bottom)'));
  assert.ok(lightbox.includes('data-swipe-ignore="true"'));
  assert.ok(!lightbox.includes('<h3 className="text-sm sm:text-base font-bold text-white truncate"'));

  const alertsDrawer = read('src/components/booking/BookingAlertsDrawer.tsx');
  assert.ok(alertsDrawer.includes('88dvh'));
  assert.ok(alertsDrawer.includes('env(safe-area-inset-bottom)'));
  assert.ok(!alertsDrawer.includes('truncate">مرکز اعلان‌ها'));

  const mobileLab = read('src/components/booking/MobileBookingLab.tsx');
  assert.ok(mobileLab.includes('spaceFirst?: boolean'));

  const wizard = read('src/components/booking/TenantBookingWizardSection.tsx');
  assert.ok(wizard.includes('BookingFlowOrderToggle'));
  assert.ok(wizard.includes('spaceFirst={isResourceFirst}'));
  assert.ok(wizard.includes('allBookingResources'));

  const galleryTab = read('src/components/manager/ManagerGalleryTab.tsx');
  assert.ok(galleryTab.includes('items-stretch'));
});





