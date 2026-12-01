# BirdFeedersLab.com

Static site for birdfeederslab.com. No dependencies: Node 20+ only. Netlify runs `npm run build && npm run check` and publishes `dist/`.

## Add or edit a page

Each article is one Markdown file in `content/<hub>/<slug>.md` and builds to `/<hub>/<slug>/`.

```md
---
title: "SEO title (under ~60 characters)"
h1: "On-page heading"
card: "Short name for cards and breadcrumbs"
description: "Meta description, 120-160 characters."
cluster: seeds            # a cluster id from src/data/hubs.json
updated: 2026-12-01
answer: "2-3 sentence short answer shown at the top."
facts: Label=Value | Label=Value
related: /foods/safflower/, /birds/northern-cardinal/
sources: Name|https://url; Name|https://url
labnote: "Your own observation from the yard (shows as a Lab Note box)."
---
Body in Markdown. A "## Questions" section with "### question" headings
becomes the page FAQ and its FAQPage schema automatically.
```

- Hubs, their clusters and hub FAQs live in `src/data/hubs.json`. A hub page is built only once it has at least one article.
- Provinces: put them in `content/states/` with `folder: provinces` in the frontmatter so they build at `/provinces/<slug>/`.
- Static pages (about, disclosure, privacy, newsletter, how we test) are in `content/pages/`.
- Images: save to `public/images/<hub>/<slug>.webp` (or .jpg/.png) and the page uses it automatically. Hub banners: `public/images/hubs/<hub>.webp`; homepage: `public/images/home/hero.webp`. Alt text comes from `imageAlt:` in the frontmatter.
- Site settings (name, newsletter form URL, disclosure text) are in `src/data/site.json`. Paste the beehiiv form action into `newsletterFormAction` to turn on the sign-up form.

## Check before publishing

```
npm run build
npm run check
npm run serve      # preview at http://localhost:4173
```

`check` fails on broken internal links, wrong canonicals, duplicate titles, missing descriptions or bad JSON-LD. It also lists pages still waiting for a Lab Note, and thin pages.

## Rules (from the launch plan)

1. Answer first. 2. Every fact traced to a named source. 3. One real Lab element per page (photo, data or Lab Note). 4. Never invent test results, prices or quotes. 5. One owner page per keyword. 6. No Amazon links in ebooks, PDFs or printables.
