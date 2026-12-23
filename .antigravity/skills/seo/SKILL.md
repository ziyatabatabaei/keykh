---
name: seo
description: Technical SEO, semantic Persian headings, OpenGraph/Twitter social cards, image alt text, and Schema.org JSON-LD standards for KeyKhalie.
---

# SEO & Structured Data — KeyKhalie

## When to use
Use whenever creating or updating pages, metadata, headings, business profile templates, images, or marketing copy.

## Checklist
1. **Title & Description**: Unique branded `<title>` (30–60 chars) and natural Persian `<meta name="description">` (120–160 chars) with clear action phrasing.
2. **Social Cards, Canonicals & Indexing**: Complete `og:title`, `og:description`, `og:type`, `og:url`, `og:image`, `og:image:alt`, `og:site_name`, `og:locale="fa_IR"`, Twitter Cards (`summary_large_image`), dynamic `<link rel="canonical">`, `robots.txt` & `sitemap.xml`, and `robots` (`index, follow` public vs `noindex, nofollow` panels).
3. **Heading Hierarchy & Semantic Landmarks**: Strict `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<footer>` structure with exactly one semantic `<h1>` per page followed by unbroken `<h2>` -> `<h3>` order (never pick heading tags for font size).
4. **Images, Buttons & Links**: Descriptive Persian `alt` text on every meaningful image (`alt=""` + `aria-hidden="true"` only on decorative elements), `loading="eager"` for hero/profile banners and `loading="lazy"` below the fold, plus clear text or `aria-label` on every button, link, and clickable card.
5. **Structured Data (JSON-LD)**: `WebApplication` + `Organization` + `FAQPage` on Home; `LocalBusiness` + `OfferCatalog` + `AggregateRating` per business profile; `CollectionPage` on directory; `AboutPage` / `ContactPage` / `WebPage` across both SPA and Next.js SSR.
