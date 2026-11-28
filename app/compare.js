// compare.js — one job: compare the same product across stores.
// A deal's own store is always listed first with its sale price; every other
// store in compare[] follows, sorted cheapest first. Only prices a named
// tracker reported are listed — never a guessed price.

import { money } from "./verdict.js";

export function compareRows(deal) {
  const rows = [{ store: deal.store, price: deal.sale, here: true }];
  const others = [...(deal.compare || [])].sort((a, b) => a.price - b.price);
  for (const o of others) {
    rows.push({ store: o.store, price: o.price, here: false });
  }
  return rows;
}

export function bestPrice(deal) {
  let best = { store: deal.store, price: deal.sale };
  for (const o of deal.compare || []) {
    if (o.price < best.price) best = { store: o.store, price: o.price };
  }
  return best;
}

export function bestPriceLine(deal) {
  const best = bestPrice(deal);
  if (best.store === deal.store) {
    return "Lowest price we found: " + money(best.price) + " here at " + best.store + ".";
  }
  return (
    "Cheapest elsewhere: " +
    money(best.price) +
    " at " +
    best.store +
    " (" +
    money(deal.sale - best.price) +
    " less than here)."
  );
}

export function moreLikeThis(deal, deals, n) {
  const same = deals.filter(
    (d) => d.id !== deal.id && (d.category === deal.category || d.verdict === deal.verdict)
  );
  same.sort((a, b) => b.usual - b.sale - (a.usual - a.sale));
  const picked = [];
  const seen = new Set();
  for (const d of same) {
    if (picked.length >= n) break;
    if (seen.has(d.id)) continue;
    seen.add(d.id);
    picked.push(d);
  }
  if (picked.length < n) {
    for (const d of deals) {
      if (picked.length >= n) break;
      if (d.id === deal.id || seen.has(d.id)) continue;
      seen.add(d.id);
      picked.push(d);
    }
  }
  return picked;
}
