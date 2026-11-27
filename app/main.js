// The deal finder app: hash routing, live search and filters.
//
//   #/                                   the deal list
//   #/?q=dyson&cat=TVs&store=Amazon&min=40&sort=discount
//                                        the list, pre-filtered (so a link or a
//                                        screenshot can show a filter working)
//   #/deal/<id>                          one deal, with its verdict
//
// Filters update the list as you type or tap, and the address bar follows, so
// the back button and a shared link both keep the filter. The count line always
// says how many of the deals are showing.
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals } from "./data.js";
import {
  applyFilters,
  categories,
  maxDiscount,
  stores,
  totalSaving,
} from "./filters.js";
import { dealPage, dealRows, listPage, missingPage, usd } from "./views.js";

const app = document.getElementById("app");
const statsEl = document.getElementById("stats");

const counts = { categories: categories(deals), stores: stores(deals) };
const stats = {
  total: deals.length,
  stores: stores(deals).length,
  maxOff: maxDiscount(deals),
  totalSaving: totalSaving(deals),
};

function readFiltersFromHash() {
  const raw = location.hash.replace(/^#\/\?/, "");
  const params = new URLSearchParams(raw.startsWith("?") ? raw.slice(1) : raw);
  const min = Number(params.get("min") ?? 0);
  return {
    q: params.get("q") ?? "",
    category: params.get("cat") ?? "all",
    store: params.get("store") ?? "all",
    minDiscount: [0, 25, 40, 50].includes(min) ? min : 0,
    sort: params.get("sort") ?? "discount",
  };
}

function writeFiltersToHash(filters) {
  const params = new URLSearchParams();
  if (filters.q) params.set("q", filters.q);
  if (filters.category !== "all") params.set("cat", filters.category);
  if (filters.store !== "all") params.set("store", filters.store);
  if (filters.minDiscount !== 0) params.set("min", String(filters.minDiscount));
  if (filters.sort !== "discount") params.set("sort", filters.sort);
  const query = params.toString();
  const next = query ? `#/?${query}` : "#/";
  if (location.hash !== next) history.replaceState(null, "", next);
}

function updateCount(shown) {
  const count = document.getElementById("count");
  if (!count) return;
  count.textContent =
    shown.length === deals.length
      ? `Showing all ${deals.length} deals · total savings ${usd(stats.totalSaving)} · biggest cut ${stats.maxOff}% off`
      : `Showing ${shown.length} of ${deals.length} deals`;
}

function renderList(filters) {
  const shown = applyFilters(deals, filters);
  app.innerHTML = listPage(shown, filters, counts, stats);
  updateCount(shown);

  const search = document.getElementById("search");
  search.addEventListener("input", () => {
    // Re-render only the results and the count, keeping focus in the search box.
    filters.q = search.value;
    writeFiltersToHash(filters);
    const fresh = applyFilters(deals, filters);
    document.getElementById("results").innerHTML = dealRows(fresh);
    updateCount(fresh);
  });

  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      filters.category = chip.dataset.category;
      writeFiltersToHash(filters);
      renderList(filters);
    });
  });
  document.getElementById("store").addEventListener("change", (e) => {
    filters.store = e.target.value;
    writeFiltersToHash(filters);
    renderList(filters);
  });
  document.getElementById("min-discount").addEventListener("change", (e) => {
    filters.minDiscount = Number(e.target.value);
    writeFiltersToHash(filters);
    renderList(filters);
  });
  document.getElementById("sort").addEventListener("change", (e) => {
    filters.sort = e.target.value;
    writeFiltersToHash(filters);
    renderList(filters);
  });
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | Black Friday Deal Finder`;
    if (!found) {
      app.innerHTML = missingPage();
    } else {
      const similar = deals
        .filter((d) => d.category === found.category && d.id !== found.id)
        .slice(0, 3);
      app.innerHTML = dealPage(found, similar);
    }
  } else {
    document.title = "Black Friday Deal Finder — real deals, checked 27 Nov 2026";
    renderList(readFiltersFromHash());
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

if (statsEl) {
  statsEl.innerHTML =
    `<strong>${stats.total} deals</strong> · <strong>${stats.stores} stores</strong> · ` +
    `up to <strong>${stats.maxOff}% off</strong> · <strong>${usd(stats.totalSaving)}</strong> total savings`;
}

window.addEventListener("hashchange", render);
render();
