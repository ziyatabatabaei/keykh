import { useEffect } from 'react';
import { KeyKhalieDatabase } from '@/src/types/contracts';
import {
  buildStructuredJsonLd,
  resolveCanonicalOrigin,
  resolveCanonicalUrl,
  resolveSeoMetadata,
  RouteState,
} from '@/src/lib/routing';

export interface UseDocumentSeoSyncOptions {
  db: KeyKhalieDatabase;
  routeState: RouteState;
  jsonLdScriptId?: string;
  resolveJsonLd?: typeof buildStructuredJsonLd;
}

export function useDocumentSeoSync({
  db,
  routeState,
  jsonLdScriptId = 'kk-dynamic-jsonld',
  resolveJsonLd = buildStructuredJsonLd,
}: UseDocumentSeoSyncOptions): void {
  const {
    view,
    tenantSlug,
    categorySlug,
    customPageSlug,
    articleSlug,
    articleCategorySlug,
    requestedPath,
  } = routeState;

  useEffect(() => {
    const activeRouteState: RouteState = {
      view,
      tenantSlug,
      categorySlug,
      customPageSlug,
      articleSlug,
      articleCategorySlug,
      requestedPath,
    };
    const seo = resolveSeoMetadata(db, activeRouteState);
    const rawOrigin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://keykhalie.ir';
    const hostname = typeof window !== 'undefined' ? window.location.hostname : undefined;
    const canonicalOrigin = resolveCanonicalOrigin(rawOrigin, hostname);
    const canonicalUrl = resolveCanonicalUrl(seo, { origin: rawOrigin, hostname });
    const ogUrl = canonicalUrl ?? `${canonicalOrigin}${seo.canonicalPath}`;
    const absoluteOgImage = /^https?:\/\//i.test(seo.ogImage)
      ? seo.ogImage
      : `${canonicalOrigin}${seo.ogImage.startsWith('/') ? seo.ogImage : `/${seo.ogImage}`}`;

    document.title = seo.title;
    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let tag = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, key);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };
    upsertMeta('name', 'description', seo.description);
    upsertMeta('name', 'robots', seo.robots);
    upsertMeta('property', 'og:title', seo.title);
    upsertMeta('property', 'og:description', seo.description);
    upsertMeta('property', 'og:type', seo.ogType);
    upsertMeta('property', 'og:url', ogUrl);
    upsertMeta('property', 'og:image', absoluteOgImage);
    upsertMeta('property', 'og:image:alt', seo.ogImageAlt);
    upsertMeta('name', 'twitter:title', seo.title);
    upsertMeta('name', 'twitter:description', seo.description);
    upsertMeta('name', 'twitter:image', absoluteOgImage);

    const existingCanonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonicalUrl) {
      let canonicalTag = existingCanonical;
      if (!canonicalTag) {
        canonicalTag = document.createElement('link');
        canonicalTag.setAttribute('rel', 'canonical');
        document.head.appendChild(canonicalTag);
      }
      canonicalTag.setAttribute('href', canonicalUrl);
    } else if (existingCanonical) {
      existingCanonical.remove();
    }

    let jsonLdScript = document.getElementById(jsonLdScriptId) as HTMLScriptElement | null;
    if (!jsonLdScript) {
      jsonLdScript = document.createElement('script');
      jsonLdScript.id = jsonLdScriptId;
      jsonLdScript.type = 'application/ld+json';
      document.head.appendChild(jsonLdScript);
    }
    jsonLdScript.textContent = JSON.stringify(
      resolveJsonLd(db, activeRouteState, canonicalOrigin),
    );
  }, [
    articleCategorySlug,
    articleSlug,
    categorySlug,
    customPageSlug,
    db,
    jsonLdScriptId,
    requestedPath,
    resolveJsonLd,
    tenantSlug,
    view,
  ]);
}
