// main.js — one job: render the deal finder and make its search and filters work.
// All numbers come from verdict.js, all cross-store rows from compare.js, all
// deals from deals.js. Nothing is fetched from the network; the site is its
// own files. Filter state lives in the URL so a view can be linked to:
//   ?q=…&tier=…&cat=…&store=…&min=…&sort=…   and   #/deal/<id>

import { DEALS, CHECKED, CHECKED_DATE } from "./deals.js";
import {
  TIERS,
  dollarsSaved,
  pctOff,
  money,
  tierCounts,
  totalSavings,
  medianPct,
  bestPct,
  storeCount,
  topSavings,
  biggestSave,
  categoryMedians,
  tierClass,
} from "./verdict.js";
import { compareRows, bestPriceLine, moreLikeThis } from "./compare.js";

const app = document.getElementById("app");

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function readState() {
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash || "";
  const dealId = hash.startsWith("#/deal/") ? hash.slice(7) : "";
  return {
    q: params.get("q") || "",
    tier: params.get("tier") || "",
    cat: params.get("cat") || "",
    store: params.get("store") || "",
    min: parseInt(params.get("min") || "0", 10) || 0,
    sort: params.get("sort") || "save",
    dealId,
  };
}

function writeState(state) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.tier) params.set("tier", state.tier);
  if (state.cat) params.set("cat", state.cat);
  if (state.store) params.set("store", state.store);
  if (state.min) params.set("min", String(state.min));
  if (state.sort && state.sort !== "save") params.set("sort", state.sort);
  const query = params.toString();
  const url = window.location.pathname + (query ? "?" + query : "") + window.location.hash;
  window.history.replaceState(null, "", url);
}

function applyFilters(deals, state) {
  const q = state.q.trim().toLowerCase();
  let list = deals.filter((d) => {
    if (state.tier && d.verdict !== state.tier) return false;
    if (state.cat && d.category !== state.cat) return false;
    if (state.store && d.store !== state.store) return false;
    if (state.min && pctOff(d) < state.min) return false;
    if (q) {
      const hay = (d.name + " " + d.category + " " + d.store + " " + d.verdict).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  const bySave = (a, b) => dollarsSaved(b) - dollarsSaved(a);
  const byPct = (a, b) => pctOff(b) - pctOff(a);
  const byLow = (a, b) => a.sale - b.sale;
  const byHigh = (a, b) => b.sale - a.sale;
  const byName = (a, b) => a.name.localeCompare(b.name);
  if (state.sort === "pct") list = [...list].sort(byPct);
  else if (state.sort === "low") list = [...list].sort(byLow);
  else if (state.sort === "high") list = [...list].sort(byHigh);
  else if (state.sort === "name") list = [...list].sort(byName);
  else list = [...list].sort(bySave);
  return list;
}

function badgeHTML(deal) {
  return (
    '<span class="badge ' +
    tierClass(deal.verdict) +
    '">' +
    esc(deal.verdict) +
    " · " +
    pctOff(deal) +
    "% off</span>"
  );
}

function cardHTML(deal) {
  return (
    '<article class="card">' +
    badgeHTML(deal) +
    '<h3><a href="#/deal/' +
    esc(deal.id) +
    '">' +
    esc(deal.name) +
    "</a></h3>" +
    '<p class="meta">' +
    esc(deal.category) +
    " · " +
    esc(deal.store) +
    " · " +
    esc(deal.checked) +
    "</p>" +
    '<p class="price"><strong>' +
    money(deal.sale) +
    "</strong> <s>was " +
    money(deal.usual) +
    "</s></p>" +
    '<p class="bottom"><span class="save">You save ' +
    money(dollarsSaved(deal)) +
    '</span><a class="view" href="' +
    esc(deal.url) +
    '" target="_blank" rel="noopener">View at ' +
    esc(deal.store) +
    " →</a></p>" +
    "</article>"
  );
}

function chartHTML() {
  const rows = categoryMedians(DEALS).slice(0, 6);
  let html = '<section class="chart"><h2>Where the discounts really are</h2>';
  for (const r of rows) {
    html +=
      '<div class="bar-row"><span class="bar-label">' +
      esc(r.category) +
      '</span><span class="bar-track"><span class="bar-fill" style="width:' +
      Math.min(100, Math.round((r.median / 70) * 100)) +
      '%"></span></span><span class="bar-value">' +
      r.median +
      "% median · " +
      r.count +
      (r.count === 1 ? " deal" : " deals") +
      "</span></div>";
  }
  html += "</section>";
  return html;
}

function spotlightHTML() {
  const d = biggestSave(DEALS);
  return (
    '<section class="spotlight"><h2>Biggest deal of the day</h2>' +
    '<p class="spot-name"><a href="#/deal/' +
    esc(d.id) +
    '">' +
    esc(d.name) +
    "</a></p>" +
    '<p class="spot-price"><strong>' +
    money(d.sale) +
    "</strong> <s>was " +
    money(d.usual) +
    '</s> <span class="save">You save ' +
    money(dollarsSaved(d)) +
    "</span></p>" +
    '<p class="spot-meta">' +
    esc(d.store) +
    " · checked " +
    esc(d.checked) +
    " · via " +
    esc(d.source) +
    "</p>" +
    '<a class="view" href="' +
    esc(d.url) +
    '" target="_blank" rel="noopener">View at ' +
    esc(d.store) +
    " →</a>" +
    "</section>"
  );
}

function topFiveHTML() {
  const top = topSavings(DEALS, 5);
  let html = '<section class="topfive"><h2>Top 5 biggest dollar savings</h2><p>';
  const items = top.map(
    (d) => esc(d.name) + " — " + money(dollarsSaved(d))
  );
  html += items.join(" · ");
  html += "</p></section>";
  return html;
}

function controlsHTML(state) {
  const cats = [...new Set(DEALS.map((d) => d.category))].sort();
  const stores = [...new Set(DEALS.map((d) => d.store))].sort();
  const counts = tierCounts(DEALS);
  let html = '<section class="controls">';
  html +=
    '<input id="q" type="search" placeholder="Search deals, stores, categories…" value="' +
    esc(state.q) +
    '" aria-label="Search deals">';
  html += '<select id="cat" aria-label="Category"><option value="">All categories</option>';
  for (const c of cats) {
    html +=
      '<option value="' +
      esc(c) +
      '"' +
      (state.cat === c ? " selected" : "") +
      ">" +
      esc(c) +
      "</option>";
  }
  html += '</select><select id="store" aria-label="Store"><option value="">All stores</option>';
  for (const s of stores) {
    html +=
      '<option value="' +
      esc(s) +
      '"' +
      (state.store === s ? " selected" : "") +
      ">" +
      esc(s) +
      "</option>";
  }
  html += '</select><select id="min" aria-label="Minimum discount">';
  const mins = [
    [0, "Any discount"],
    [20, "20% off or more"],
    [40, "40% off or more"],
    [50, "50% off or more"],
  ];
  for (const [v, label] of mins) {
    html +=
      '<option value="' +
      v +
      '"' +
      (state.min === v ? " selected" : "") +
      ">" +
      label +
      "</option>";
  }
  html += '</select><select id="sort" aria-label="Sort">';
  const sorts = [
    ["save", "Biggest $ saved"],
    ["pct", "Biggest % off"],
    ["low", "Lowest price"],
    ["high", "Highest price"],
    ["name", "Name A–Z"],
  ];
  for (const [v, label] of sorts) {
    html +=
      '<option value="' +
      v +
      '"' +
      (state.sort === v ? " selected" : "") +
      ">" +
      label +
      "</option>";
  }
  html += "</select></section>";
  html += '<div class="chips" role="group" aria-label="Verdict filter">';
  html +=
    '<button class="chip' +
    (state.tier === "" ? " active" : "") +
    '" data-tier="">All (' +
    DEALS.length +
    ")</button>";
  for (const t of TIERS) {
    html +=
      '<button class="chip' +
      (state.tier === t ? " active" : "") +
      '" data-tier="' +
      esc(t) +
      '">' +
      esc(t) +
      " (" +
      counts[t] +
      ")</button>";
  }
  html += "</div>";
  return html;
}

function renderList(state) {
  const counts = tierCounts(DEALS);
  const total = totalSavings(DEALS);
  const med = medianPct(DEALS);
  const best = bestPct(DEALS);
  let html = "<header>";
  html += "<h1>DealCheck</h1>";
  html +=
    "<p>Black Friday deals, checked by hand at the store or a named tracker. " +
    esc(CHECKED_DATE) +
    " · Prices checked " +
    esc(CHECKED) +
    " · " +
    DEALS.length +
    " deals · " +
    storeCount(DEALS) +
    " stores</p>";
  html += "</header>";
  html += '<section class="stats">';
  html += "<div><strong>" + DEALS.length + "</strong><span>deals</span></div>";
  html += "<div><strong>" + storeCount(DEALS) + "</strong><span>stores</span></div>";
  html += "<div><strong>" + money(total) + "</strong><span>total savings</span></div>";
  html += "<div><strong>−" + med + "%</strong><span>median discount</span></div>";
  html += "<div><strong>−" + best + "%</strong><span>best discount</span></div>";
  html += "</section>";
  html += '<div class="insights">' + chartHTML() + spotlightHTML() + "</div>";
  html += topFiveHTML();
  html += controlsHTML(state);
  html += '<p id="count" class="count"></p><div id="grid" class="grid"></div>';
  html +=
    '<footer><p>How we check prices: every price on this page was read from a named deals tracker that names the store, on the morning of ' +
    esc(CHECKED_DATE) +
    ". Store links go to each store's search for the product. No prices were invented; deals that could not be confirmed today were left out. Sources: 9to5Toys, 9to5Mac, 9to5Google, DealNews, PhoneArena, AppleInsider, CNN Underscored, The Shortcut, MacRumors, Tom's Guide, PopSci, Koupon, FlashDealFeed, Hunker.</p></footer>";
  app.innerHTML = html;
  bindControls(state);
  updateGrid(state);
}

function updateGrid(state) {
  const list = applyFilters(DEALS, state);
  const count = document.getElementById("count");
  const grid = document.getElementById("grid");
  if (!count || !grid) return;
  const tierNote = state.tier ? " — " + state.tier + " first" : "";
  count.textContent = list.length + " of " + DEALS.length + " deals" + tierNote;
  grid.innerHTML = list.map(cardHTML).join("");
}

function bindControls(state) {
  const q = document.getElementById("q");
  const cat = document.getElementById("cat");
  const store = document.getElementById("store");
  const min = document.getElementById("min");
  const sort = document.getElementById("sort");
  if (q) {
    q.addEventListener("input", () => {
      state.q = q.value;
      writeState(state);
      updateGrid(state);
    });
  }
  if (cat) {
    cat.addEventListener("change", () => {
      state.cat = cat.value;
      writeState(state);
      updateGrid(state);
    });
  }
  if (store) {
    store.addEventListener("change", () => {
      state.store = store.value;
      writeState(state);
      updateGrid(state);
    });
  }
  if (min) {
    min.addEventListener("change", () => {
      state.min = parseInt(min.value, 10) || 0;
      writeState(state);
      updateGrid(state);
    });
  }
  if (sort) {
    sort.addEventListener("change", () => {
      state.sort = sort.value;
      writeState(state);
      updateGrid(state);
    });
  }
  const chips = app.querySelectorAll(".chip");
  for (const chip of chips) {
    chip.addEventListener("click", () => {
      state.tier = chip.getAttribute("data-tier") || "";
      for (const c of chips) {
        c.classList.toggle("active", c === chip);
      }
      writeState(state);
      updateGrid(state);
    });
  }
}

function renderDetail(state) {
  const deal = DEALS.find((d) => d.id === state.dealId);
  if (!deal) {
    window.location.hash = "";
    renderList(state);
    return;
  }
  const rows = compareRows(deal);
  const more = moreLikeThis(deal, DEALS, 3);
  let html = '<p class="back"><a href="#">← All ' + DEALS.length + " deals</a></p>";
  html += '<article class="detail">';
  html += badgeHTML(deal);
  html += "<h2>" + esc(deal.name) + "</h2>";
  html +=
    '<p class="meta">' +
    esc(deal.category) +
    " · " +
    esc(deal.store) +
    " · checked " +
    esc(deal.checked) +
    " · via " +
    esc(deal.source) +
    "</p>";
  html +=
    '<p class="price big"><strong>' +
    money(deal.sale) +
    "</strong> <s>was " +
    money(deal.usual) +
    '</s></p><p class="save big">You save ' +
    money(dollarsSaved(deal)) +
    " (" +
    pctOff(deal) +
    "% off)</p>";
  html += "<p class=\"reason\">" + esc(deal.reason) + "</p>";
  html +=
    '<a class="cta" href="' +
    esc(deal.url) +
    '" target="_blank" rel="noopener">View at ' +
    esc(deal.store) +
    " →</a>";
  html += "<section class=\"how\"><h3>How this price was checked</h3><ul>";
  html += "<li>Source: " + esc(deal.source) + ", read on " + esc(CHECKED_DATE) + ".</li>";
  html += "<li>Checked: " + esc(deal.checked) + ", by reading the tracker report that names the store.</li>";
  html +=
    "<li>Usual price: " +
    money(deal.usual) +
    " — the store's own list or comparable value; the discount matches the two prices.</li>";
  html += "<li>Verdict: " + esc(deal.verdict) + " — " + esc(deal.reason) + "</li>";
  html += "</ul></section>";
  html += '<section class="compare"><h3>Same product at other stores</h3><table>';
  html += "<tr><th>Store</th><th>Price</th><th></th></tr>";
  for (const r of rows) {
    html +=
      "<tr><td>" +
      esc(r.store) +
      "</td><td>" +
      money(r.price) +
      "</td><td>" +
      (r.here ? "this deal" : "") +
      "</td></tr>";
  }
  html += "</table><p>" + esc(bestPriceLine(deal)) + "</p></section>";
  html += '<section class="more"><h3>More like this</h3><div class="mini-grid">';
  for (const m of more) {
    html += cardHTML(m);
  }
  html += "</div></section></article>";
  app.innerHTML = html;
  window.scrollTo(0, 0);
}

function route() {
  const state = readState();
  if (state.dealId) renderDetail(state);
  else renderList(state);
}

window.addEventListener("hashchange", route);
route();
