// HTML for the deal finder pages, built from the deal data. Every value is
// escaped before it goes into the page, so a deal's text can never break the
// markup. Money is always shown as sale price, struck-through usual price and
// a computed discount — the numbers always add up because they are computed
// from the same price/was pair.

import { percentOff, saving, verdictLabel } from "./filters.js";

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function usd(n) {
  return `$${Number(n).toLocaleString("en-US", {
    minimumFractionDigits: Number(n) % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function checkTime(iso) {
  const d = new Date(iso);
  return (
    d.toLocaleString("en-US", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "UTC",
    }) + " UTC"
  );
}

export function dealCard(d) {
  return `<article class="card">
  <div class="card-top">
    <span class="badge badge-${escape(d.verdict)}">${verdictLabel(d.verdict)}</span>
    <span class="off">${percentOff(d)}% off</span>
  </div>
  <h2><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h2>
  <p class="meta">${escape(d.store)} &middot; ${escape(d.category)}</p>
  <p class="price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s>
    <span class="save">Save ${usd(saving(d))}</span></p>
  <p class="checked">Checked ${checkTime(d.checked)}</p>
  <p class="source">Source: ${escape(d.source)}</p>
  <p><a class="store-link" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} &nearr;</a></p>
</article>`;
}

export function dealRows(deals) {
  if (deals.length === 0) {
    return `<p class="empty">No deal matches those filters. Clear the search or pick another category.</p>`;
  }
  return `<div class="grid">${deals.map(dealCard).join("")}</div>`;
}

export function filterBar(deals, filters, counts) {
  const cats = counts.categories;
  const stores = counts.stores;
  const chip = (cat) =>
    `<button type="button" class="chip${filters.category === cat ? " active" : ""}" data-category="${escape(cat)}">${escape(cat)}</button>`;
  return `<section class="controls" aria-label="Search and filter deals">
  <label class="search-label">Search deals
    <input id="search" type="search" placeholder="Try &ldquo;Dyson&rdquo;, &ldquo;TV&rdquo; or &ldquo;LEGO&rdquo;&hellip;" value="${escape(filters.q)}" autocomplete="off">
  </label>
  <div class="chips" role="group" aria-label="Category">
    <button type="button" class="chip${filters.category === "all" ? " active" : ""}" data-category="all">All categories</button>
    ${cats.map(chip).join("")}
  </div>
  <div class="selects">
    <label>Store
      <select id="store">
        <option value="all"${filters.store === "all" ? " selected" : ""}>All stores</option>
        ${stores.map((s) => `<option value="${escape(s)}"${filters.store === s ? " selected" : ""}>${escape(s)}</option>`).join("")}
      </select>
    </label>
    <label>Minimum discount
      <select id="min-discount">
        <option value="0"${filters.minDiscount === 0 ? " selected" : ""}>Any discount</option>
        <option value="25"${filters.minDiscount === 25 ? " selected" : ""}>25% off or more</option>
        <option value="40"${filters.minDiscount === 40 ? " selected" : ""}>40% off or more</option>
        <option value="50"${filters.minDiscount === 50 ? " selected" : ""}>50% off or more</option>
      </select>
    </label>
    <label>Sort by
      <select id="sort">
        <option value="discount"${filters.sort === "discount" ? " selected" : ""}>Biggest % off</option>
        <option value="saving"${filters.sort === "saving" ? " selected" : ""}>Biggest $ saving</option>
        <option value="price"${filters.sort === "price" ? " selected" : ""}>Lowest price</option>
        <option value="name"${filters.sort === "name" ? " selected" : ""}>Name A&ndash;Z</option>
      </select>
    </label>
  </div>
  <p class="count" id="count" aria-live="polite"></p>
</section>`;
}

export function listPage(deals, filters, counts, stats) {
  return `<h1>Black Friday deals, checked today</h1>
<p class="lede">${stats.total} real deals from ${stats.stores} stores, every price read from a store or deals source on <strong>27 November 2026</strong>. Each card shows the sale price, the usual price, the discount and when it was checked — plus an honest verdict on whether it is really a deal.</p>
${filterBar(deals, filters, counts)}
<div id="results">${dealRows(deals)}</div>`;
}

export function dealPage(d, similar) {
  return `<p><a href="#/" class="back">&larr; All deals</a></p>
<article class="detail">
  <span class="badge badge-${escape(d.verdict)} big">${verdictLabel(d.verdict)}</span>
  <h1>${escape(d.title)}</h1>
  <p class="meta">${escape(d.store)} &middot; ${escape(d.category)}</p>
  <p class="price big-price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s>
    <span class="off">${percentOff(d)}% off</span>
    <span class="save">Save ${usd(saving(d))}</span></p>
  <h2>Is it really a deal?</h2>
  <p>${escape(d.verdictNote)}</p>
  <dl>
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}</dd>
    <dt>Discount</dt><dd>${percentOff(d)}% off — you save ${usd(saving(d))}</dd>
    <dt>Price checked</dt><dd>${checkTime(d.checked)}</dd>
    <dt>Read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p><a class="store-link big" href="${escape(d.url)}" target="_blank" rel="noopener">Find it at ${escape(d.store)} &nearr;</a></p>
  <p class="note">Prices change fast on Black Friday — re-check the price at the store before you buy. This page records what the store or source showed when the agent checked it on 27 November 2026.</p>
</article>
${similar.length > 0 ? `<section class="similar"><h2>More ${escape(d.category)} deals</h2><div class="grid">${similar.map(dealCard).join("")}</div></section>` : ""}`;
}

export function missingPage() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
