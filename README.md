# DealCheck — Black Friday Deal Finder (v3)

A deal finder for Black Friday 2026: **32 deals across 5 stores** (Amazon,
Best Buy, Walmart, Target, Home Depot), every price checked by hand on the
morning of Friday 28 November 2026 and rated honestly.

## What changed in v3

- 18 deals carried over from v2, all prices re-checked on 28 Nov 2026.
- 14 new deals added, each confirmed the same morning at a named tracker.
- Honest tiers: 14 TRUE DEAL / 11 Good / 5 Modest / 2 Routine. The 2
  Routine deals are there on purpose — a finder that calls everything a
  deal is not a finder.
- New: cross-store compare tables, a category discount chart, a biggest-deal
  spotlight, a top-5 dollar-savings list, and a dense deal detail page
  (how the price was checked, compare table, more like this).
- New: the total is **$10,554.47 in savings** across all 32 deals; the
  median discount is −37% and the best is −68%.

## How prices were checked

Every price was read from a named deals tracker that names the store
(9to5Toys, 9to5Mac, 9to5Google, DealNews, PhoneArena, AppleInsider, CNN
Underscored, The Shortcut, MacRumors, Tom's Guide, PopSci, Koupon,
FlashDealFeed, Hunker) on 28 November 2026, 10:15 WIB. Store links go to
each store's search for the product. No prices were invented.

Deals left out on purpose: the iPhone 17 Pro has no price cut anywhere
(Apple offers a gift card instead), and no Insignia TV or Crock-Pot price
could be confirmed today.

## Run it

Serve `app/` with any static server, for example:

```sh
cd app && python3 -m http.server 8080
```

Then open http://localhost:8080. No build step, no framework, no network
calls at run time — the site is its own files.

## Files

- `app/index.html` — page shell, loads the app.
- `app/main.js` — renders the list, the filters and the deal detail page.
- `app/deals.js` — the 32 deals: name, category, store, sale and usual
  prices, store link, source, check time, verdict, reason, icon and
  cross-store prices.
- `app/verdict.js` — the math: dollars saved, percent off, tier counts,
  total savings, median and best discounts, category medians, top saves.
- `app/compare.js` — cross-store compare tables, best-price line, and
  "more like this".
- `app/style.css` — all the styling, including the phone layout.
- `main.ts` — copies `app/` and `screenshots/` into the output dossier.
