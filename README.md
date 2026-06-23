# Vizup · Visibility for Everyone

This repo is a small collection of example projects intended to demonstrate clean, copyable patterns for building modern, SEO-friendly, mobile-first websites. Each project is fully runnable on its own.

## Projects

### [`learnsanskrit/`](./learnsanskrit/)

A multilingual (English, Hindi, Sanskrit) learning site with:

- A structured Sanskrit curriculum (5 sections, 15+ seed lessons)
- A universal text translator (any language → Sanskrit)
- A document translator (Sanskrit `.txt` / `.md` / `.pdf` → English / Hindi)
- A teacher-curated **Daily Read** blog with a custom CMS (auth-protected)
- Mobile-first design with a bottom tab bar, accessible focus states, motion, and full SEO (sitemap, RSS, JSON-LD, hreflang)

Stack: Next.js 14 (App Router) · TypeScript · Tailwind · next-intl · NextAuth · Prisma + SQLite · framer-motion · Radix.

```bash
cd learnsanskrit
npm install
cp .env.example .env.local
npm run db:push && npm run db:seed
npm run dev
```

See [`learnsanskrit/AGENTS.md`](./learnsanskrit/AGENTS.md) and [`learnsanskrit/docs/FLOWS.md`](./learnsanskrit/docs/FLOWS.md) for the patterns this example documents.

### [`clayalternatives/`](./clayalternatives/)

An SEO/AEO-first static microsite for **clayalternatives.tech** — independent Clay alternative comparisons for GTM teams, with CTAs to Bitscale.ai:

- Pillar guide + hub-and-spoke comparison pages (Clay vs Bitscale, Clay vs Apollo, agencies, data enrichment)
- Neutral editorial tone with structured comparison tables and FAQ schema
- Full SEO: sitemap, robots.txt, JSON-LD (Article, FAQPage, BreadcrumbList, ItemList)
- Mobile-first CSS, no framework, zero JS required for content

Stack: Static HTML5 · hand-written CSS.

```bash
cd clayalternatives
python3 -m http.server 8080
# open http://localhost:8080
```

See [`clayalternatives/README.md`](./clayalternatives/README.md) for deploy steps and pre-publish pricing verification notes.

## Purpose

Every project in this repo doubles as a reference implementation for AI agents and human developers — designed so the structure, naming, and flow patterns are easy to copy into new projects.
