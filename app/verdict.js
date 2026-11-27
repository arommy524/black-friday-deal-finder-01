// verdict.js — the "is it really a deal?" signal.
//
// The discount percent is always computed from the deal's own sale and
// usual prices, so the number on the card can never disagree with the
// prices beside it. The tier is the deal's own call in deals.js, made
// when the price was checked: a deep cut off a corroborated usual price
// earns REAL DEAL; a cut off a list price nobody can corroborate, or a
// small cut, earns a lower tier. Tiers sort best first.
const VERDICTS = {
  real: { label: "REAL DEAL", rank: 0, cls: "v-real" },
  good: { label: "GOOD DEAL", rank: 1, cls: "v-good" },
  modest: { label: "MODEST", rank: 2, cls: "v-modest" },
  routine: { label: "ROUTINE SALE", rank: 3, cls: "v-routine" },
};

function discountPct(deal) {
  return Math.round((1 - deal.sale / deal.usual) * 100);
}

function dollarsSaved(deal) {
  return deal.usual - deal.sale;
}

function formatPrice(n) {
  const s = n % 1 === 0 ? String(n) : n.toFixed(2);
  return "$" + s;
}

function verdictOf(deal) {
  return VERDICTS[deal.verdict];
}
