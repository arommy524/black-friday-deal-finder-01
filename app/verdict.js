// verdict.js — one job: turn deal prices into honest verdict numbers.
// Everything here is computed from the deals data, never hard-coded, so the
// numbers the site shows always match the deals it lists.

export const TIERS = ["TRUE DEAL", "Good", "Modest", "Routine"];

export function dollarsSaved(deal) {
  return Math.round((deal.usual - deal.sale) * 100) / 100;
}

export function pctOff(deal) {
  if (deal.usual <= 0) return 0;
  return Math.round(((deal.usual - deal.sale) / deal.usual) * 100);
}

export function money(n) {
  const v = Math.round(n * 100) / 100;
  const s = v.toFixed(2);
  return "$" + (s.endsWith(".00") ? s.slice(0, -3) : s);
}

export function tierCounts(deals) {
  const counts = {};
  for (const t of TIERS) counts[t] = 0;
  for (const d of deals) {
    if (counts[d.verdict] === undefined) counts[d.verdict] = 0;
    counts[d.verdict] += 1;
  }
  return counts;
}

export function totalSavings(deals) {
  let sum = 0;
  for (const d of deals) sum += dollarsSaved(d);
  return Math.round(sum * 100) / 100;
}

export function medianPct(deals) {
  const pcts = deals.map(pctOff).sort((a, b) => a - b);
  if (pcts.length === 0) return 0;
  const mid = Math.floor(pcts.length / 2);
  if (pcts.length % 2 === 1) return pcts[mid];
  return Math.round((pcts[mid - 1] + pcts[mid]) / 2);
}

export function bestPct(deals) {
  let best = 0;
  for (const d of deals) best = Math.max(best, pctOff(d));
  return best;
}

export function storeCount(deals) {
  return new Set(deals.map((d) => d.store)).size;
}

export function topSavings(deals, n) {
  return [...deals]
    .sort((a, b) => dollarsSaved(b) - dollarsSaved(a))
    .slice(0, n);
}

export function biggestSave(deals) {
  return topSavings(deals, 1)[0];
}

export function categoryMedians(deals) {
  const byCat = {};
  for (const d of deals) {
    if (!byCat[d.category]) byCat[d.category] = [];
    byCat[d.category].push(pctOff(d));
  }
  const rows = [];
  for (const [cat, pcts] of Object.entries(byCat)) {
    pcts.sort((a, b) => a - b);
    const mid = Math.floor(pcts.length / 2);
    const med =
      pcts.length % 2 === 1
        ? pcts[mid]
        : Math.round((pcts[mid - 1] + pcts[mid]) / 2);
    rows.push({ category: cat, median: med, count: pcts.length });
  }
  rows.sort((a, b) => b.median - a.median);
  return rows;
}

export function tierLabel(verdict) {
  return verdict;
}

export function tierClass(verdict) {
  if (verdict === "TRUE DEAL") return "tier-true";
  if (verdict === "Good") return "tier-good";
  if (verdict === "Modest") return "tier-modest";
  return "tier-routine";
}
