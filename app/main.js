// main.js — renders the finder, runs its search and filters, and shows
// one deal's detail page on a hash route. No network: every deal comes
// from deals.js, every verdict from verdict.js, every icon from icons.js.
(function () {
  var grid = document.getElementById("grid");
  var detail = document.getElementById("detail");
  var empty = document.getElementById("empty");
  var countEl = document.getElementById("count");
  var activeEl = document.getElementById("activeFilters");
  var statsEl = document.getElementById("stats");
  var searchEl = document.getElementById("search");
  var catEl = document.getElementById("catFilter");
  var storeEl = document.getElementById("storeFilter");
  var minEl = document.getElementById("minFilter");
  var sortEl = document.getElementById("sortFilter");

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Fill the category and store selects from the data itself.
  var categories = [];
  var stores = [];
  DEALS.forEach(function (d) {
    if (categories.indexOf(d.category) === -1) categories.push(d.category);
    if (stores.indexOf(d.store) === -1) stores.push(d.store);
  });
  categories.sort();
  stores.sort();
  categories.forEach(function (c) {
    var o = document.createElement("option");
    o.value = c;
    o.textContent = c;
    catEl.appendChild(o);
  });
  stores.forEach(function (s) {
    var o = document.createElement("option");
    o.value = s;
    o.textContent = s;
    storeEl.appendChild(o);
  });

  // Stats strip: deals, stores, median discount, best discount.
  var pcts = DEALS.map(discountPct).sort(function (a, b) {
    return a - b;
  });
  var median = Math.round((pcts[8] + pcts[9]) / 2);
  var best = pcts[pcts.length - 1];
  statsEl.innerHTML =
    '<div class="stat"><b>' + DEALS.length + '</b><span>deals checked today</span></div>' +
    '<div class="stat"><b>' + stores.length + '</b><span>stores</span></div>' +
    '<div class="stat"><b>&minus;' + median + '%</b><span>median discount</span></div>' +
    '<div class="stat"><b>&minus;' + best + '%</b><span>best discount</span></div>';

  function cardHtml(d) {
    var v = verdictOf(d);
    var pct = discountPct(d);
    return (
      '<article class="card" data-id="' + d.id + '">' +
      '<div class="icon">' + (ICONS[d.icon] || "") + "</div>" +
      "<h3>" + esc(d.name) + "</h3>" +
      '<span class="store-pill">' + esc(d.store) + "</span>" +
      '<div class="prices"><span class="sale">' + formatPrice(d.sale) + "</span>" +
      '<span class="usual">' + formatPrice(d.usual) + "</span>" +
      '<span class="off">&minus;' + pct + "%</span></div>" +
      '<span class="verdict ' + v.cls + '">' + v.label + "</span>" +
      '<p class="reason">' + esc(d.reason) + "</p>" +
      (d.note ? '<p class="note">' + esc(d.note) + "</p>" : "") +
      "<p class=\"meta\">Checked " + esc(d.checked) + "<br>Source: " + esc(d.source) + "</p>" +
      '<a class="store-link" href="' + esc(d.url) + '" target="_blank" rel="noopener">View at ' + esc(d.store) + " &rarr;</a>" +
      "</article>"
    );
  }

  function compareHtml(d) {
    if (!d.compare) return "";
    var cheapest = Math.min.apply(
      null,
      d.compare.map(function (c) {
        return c.price;
      })
    );
    var rows = d.compare
      .map(function (c) {
        var best = c.price === cheapest ? ' class="best"' : "";
        return (
          "<tr><td>" + esc(c.store) + "</td><td" + best + ">" +
          formatPrice(c.price) + (c.price === cheapest ? " — lowest" : "") +
          "</td></tr>"
        );
      })
      .join("");
    return (
      '<table class="compare"><caption>Same product at other stores</caption>' +
      "<tr><th>Store</th><th>Price</th></tr>" +
      rows +
      "</table>"
    );
  }

  function showDetail(id) {
    var d = null;
    DEALS.forEach(function (x) {
      if (x.id === id) d = x;
    });
    if (!d) {
      detail.hidden = true;
      grid.hidden = false;
      return;
    }
    var v = verdictOf(d);
    var pct = discountPct(d);
    detail.innerHTML =
      '<a class="back" href="#">&larr; Back to all deals</a>' +
      '<span class="store-pill">' + esc(d.store) + " · " + esc(d.category) + "</span>" +
      "<h2>" + esc(d.name) + "</h2>" +
      '<div class="prices"><span class="sale">' + formatPrice(d.sale) + "</span>" +
      '<span class="usual">' + formatPrice(d.usual) + "</span>" +
      '<span class="off">&minus;' + pct + "%</span></div>" +
      '<span class="verdict ' + v.cls + '">' + v.label + "</span>" +
      '<p class="reason">' + esc(d.reason) + "</p>" +
      (d.note ? '<p class="note">' + esc(d.note) + "</p>" : "") +
      compareHtml(d) +
      "<p class=\"meta\">Checked " + esc(d.checked) + "<br>Source: " + esc(d.source) +
      "<br>Usual price is the store's own list price unless the reason says otherwise. " +
      "Prices change — verify at the store before you buy.</p>" +
      '<a class="store-link" href="' + esc(d.url) + '" target="_blank" rel="noopener">View at ' + esc(d.store) + " &rarr;</a>";
    detail.hidden = false;
    grid.hidden = true;
    empty.hidden = true;
    window.scrollTo(0, 0);
  }

  function readParams() {
    var p = new URLSearchParams(window.location.search);
    return {
      q: p.get("q") || "",
      cat: p.get("category") || "",
      store: p.get("store") || "",
      min: parseInt(p.get("min") || "0", 10) || 0,
      sort: p.get("sort") || "verdict",
    };
  }

  function applyFilters() {
    var q = searchEl.value.trim().toLowerCase();
    var cat = catEl.value;
    var store = storeEl.value;
    var min = parseInt(minEl.value, 10) || 0;
    var sort = sortEl.value;

    var list = DEALS.filter(function (d) {
      if (q) {
        var hay = (d.name + " " + d.store + " " + d.category).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      if (cat && d.category !== cat) return false;
      if (store && d.store !== store) return false;
      if (discountPct(d) < min) return false;
      return true;
    });

    list.sort(function (a, b) {
      if (sort === "discount") return discountPct(b) - discountPct(a);
      if (sort === "saving") return dollarsSaved(b) - dollarsSaved(a);
      if (sort === "price") return a.sale - b.sale;
      var r = verdictOf(a).rank - verdictOf(b).rank;
      return r !== 0 ? r : discountPct(b) - discountPct(a);
    });

    grid.innerHTML = list.map(cardHtml).join("");
    empty.hidden = list.length !== 0;
    countEl.textContent =
      list.length + " of " + DEALS.length + " deals" +
      (sort === "verdict" ? " — best verdict first" : "") +
      (sort === "discount" ? " — biggest discount first" : "") +
      (sort === "saving" ? " — biggest saving first" : "") +
      (sort === "price" ? " — lowest price first" : "");

    var bits = [];
    if (q) bits.push('search "' + searchEl.value.trim() + '"');
    if (cat) bits.push("category " + cat);
    if (store) bits.push("store " + store);
    if (min) bits.push(min + "% off or more");
    activeEl.textContent = bits.length ? "Active filters: " + bits.join(" · ") : "";
    if (bits.length) {
      var clear = document.createElement("button");
      clear.textContent = "Clear all";
      clear.addEventListener("click", function () {
        searchEl.value = "";
        catEl.value = "";
        storeEl.value = "";
        minEl.value = "0";
        applyFilters();
      });
      activeEl.appendChild(clear);
    }
  }

  function route() {
    var m = window.location.hash.match(/^#\/deal\/([a-z0-9-]+)$/);
    if (m) showDetail(m[1]);
    else {
      detail.hidden = true;
      grid.hidden = false;
      applyFilters();
    }
  }

  grid.addEventListener("click", function (ev) {
    var link = ev.target.closest("a.store-link");
    if (link) return;
    var card = ev.target.closest(".card");
    if (card) window.location.hash = "#/deal/" + card.getAttribute("data-id");
  });
  detail.addEventListener("click", function (ev) {
    if (ev.target.closest("a.back")) {
      ev.preventDefault();
      window.location.hash = "";
    }
  });
  [searchEl, catEl, storeEl, minEl, sortEl].forEach(function (el) {
    el.addEventListener("input", applyFilters);
    el.addEventListener("change", applyFilters);
  });
  window.addEventListener("hashchange", route);

  // Deep-link a filtered view from the URL, e.g. ?q=headphones&store=best-buy.
  var params = readParams();
  if (params.q) searchEl.value = params.q;
  if (params.cat) catEl.value = params.cat;
  if (params.store) {
    var match = null;
    stores.forEach(function (s) {
      if (s.toLowerCase().replace(/[^a-z0-9]+/g, "-") === params.store) match = s;
    });
    if (match) storeEl.value = match;
  }
  if (params.min) minEl.value = String(params.min);
  if (params.sort) sortEl.value = params.sort;
  route();
})();
