# SEO Playbook

Pyar is built SEO-first. This document lists everything already wired up and the editorial habits to keep rankings healthy.

## What ships

| Capability                 | Where it lives                                                   |
| -------------------------- | ---------------------------------------------------------------- |
| Canonical URL on every page| `buildMetadata()` in [`src/lib/seo.ts`](../apps/web/src/lib/seo.ts) → used by every page |
| OG + Twitter card          | Same `buildMetadata()`                                           |
| Dynamic `sitemap.xml`      | [`src/app/sitemap.ts`](../apps/web/src/app/sitemap.ts) — pulls products, collections, pages |
| `robots.txt`               | [`src/app/robots.ts`](../apps/web/src/app/robots.ts)             |
| Structured data: Organization + WebSite | Root layout                                        |
| Structured data: Product + Offer + AggregateRating | Product page                          |
| Structured data: BreadcrumbList | Product + collection pages                                  |
| ISR with 5-min cache       | Every shop page uses `export const revalidate = 300`             |
| Image optimisation         | `next/image` + CloudFront + 30-day cache                         |
| HSTS + TLS 1.3             | ALB + CloudFront                                                 |
| Pre-connect to media CDN   | Root `<head>`                                                    |
| Semantic URLs              | `/product/<slug>`, `/collections/<handle>`, `/pages/<slug>`      |
| HTTP→HTTPS redirect        | ALB listener on :80                                              |
| Mobile-first layout        | Tailwind breakpoints, no horizontal scroll                       |

## Writing product content

For every product:

1. **Title** — brand-first, then descriptor. `Zara — Maroon Zardozi Lehenga`.
2. **Subtitle** — collection or occasion. Keeps the H1 clean.
3. **Description** — 120–250 words, first sentence sets the benefit, remaining paragraphs cover fabric, craft, dimensions, styling. Google rewards specificity.
4. **metaTitle** — ≤ 60 chars. Include primary keyword early.
5. **metaDescription** — 140–160 chars. Must include a price or occasion signal.
6. **ogImage** — 1200×630, text-safe, brand palette. A separate crop from the hero.
7. **altText on every media** — describes what's shown and the garment type. Screen readers + Google Images care.
8. **Attributes (`fabric`, `workType`, `occasion`)** — these feed the Product JSON-LD and site filters.

## Collections

- Give each collection a hero image **and** a one-paragraph description. Flat collections with no copy are an SEO liability.
- Use evergreen handles (`bridal`, `sarees`) — they accumulate backlinks. Seasonal handles (`festive-2026`) are fine but plan the 301 the following year.

## Pagination

Collection pages use `?page=N`. Google treats paginated content as distinct URLs. The canonical always points to the paged URL (default behaviour from `buildMetadata` reading `path`). If performance suffers later, move to a `rel=next/prev` hinting strategy via `<link>` tags.

## Core Web Vitals

| Metric | Target | How it's met                                                             |
| ------ | ------ | ------------------------------------------------------------------------ |
| LCP    | < 2.5s | `priority` on first product image; AVIF via `next/image`; ISR cache      |
| INP    | < 200ms| Server Components by default; interactions (`'use client'`) only where needed |
| CLS    | < 0.1  | Reserved `aspect-ratio` on media, explicit `width`/`height` on `<Image>` |

## Analytics & search

- Google Search Console — verify via `NEXT_PUBLIC_SITE_URL/dns-01` or an HTML meta tag; submit `sitemap.xml`.
- Google Analytics 4 — set `NEXT_PUBLIC_GA_MEASUREMENT_ID`; the snippet in [`layout.tsx`](../apps/web/src/app/layout.tsx) loads it with IP anonymisation.
- Meta Pixel — set `NEXT_PUBLIC_META_PIXEL_ID` (snippet to be added).
- Bing Webmaster Tools — same sitemap works.

## Monthly SEO review

- Search Console → top queries → look for high-impression / low-CTR pages → rewrite metaTitle/Description.
- Lighthouse on top 5 products + homepage. Keep scores ≥ 95 performance, 100 SEO/accessibility.
- Check Rich Results Test on 1 product URL — ensures Product schema still parses after any Schema changes.
