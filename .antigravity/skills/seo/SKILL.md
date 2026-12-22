---
name: seo
description: Technical SEO, semantic Persian headings, OpenGraph/Twitter social cards, image alt text, and Schema.org JSON-LD standards for KeyKhalie.
---

# SEO & Structured Data — KeyKhalie

## When to use
Use whenever creating or updating pages, metadata, headings, business profile templates, images, or marketing copy.

## Checklist
1. **Title & Description**: Unique branded `<title>` (30–60 chars) and natural Persian `<meta name="description">` (120–160 chars) with clear action phrasing.
2. **Social Share Cards**: Complete `og:title`, `og:description`, `og:type`, `og:site_name`, `og:locale="fa_IR"`, and `twitter:card` / `twitter:title` / `twitter:description`.
3. **Heading Hierarchy**: Exactly one semantic `<h1>` per page matching search intent, followed by ordered `<h2>` and `<h3>` headings (never pick heading tags just for font size).
4. **Images & Links**: Descriptive Persian `alt` text on every meaningful image; clean semantic buttons/links and indexable URLs (dynamic tenant routes in production Next.js).
5. **Structured Data (JSON-LD)**: `WebApplication` on the main landing page; `LocalBusiness` + `Service` + `Offer` per business subdomain once deployed on Next.js.
