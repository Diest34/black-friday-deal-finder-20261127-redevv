// Pure search / filter / sort logic for the deal finder. No DOM here, so the same
// code can be tested in Node: every function takes deals and a filter object and
// returns a new array. Discounts are always computed from price/was.

export function percentOff(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function saving(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

export function categories(deals) {
  return [...new Set(deals.map((d) => d.category))].sort();
}

export function stores(deals) {
  return [...new Set(deals.map((d) => d.store))].sort();
}

export function maxDiscount(deals) {
  return Math.max(...deals.map(percentOff));
}

export function totalSaving(deals) {
  return Math.round(deals.reduce((sum, d) => sum + (d.was - d.price), 0) * 100) / 100;
}

export function verdictLabel(verdict) {
  if (verdict === "new-low") return "NEW LOW";
  if (verdict === "strong") return "STRONG DEAL";
  return "ROUTINE DEAL";
}

// Filters: { q, category, store, minDiscount, sort }
//   q — free text matched against title, store and category (case-insensitive)
//   category — exact category name, or "all"
//   store — exact store name, or "all"
//   minDiscount — 0, 25, 40 or 50 (percent)
//   sort — "discount" (biggest % off), "saving" (biggest $ saved),
//          "price" (lowest sale price) or "name" (A-Z)
export function applyFilters(deals, filters) {
  const f = {
    q: "",
    category: "all",
    store: "all",
    minDiscount: 0,
    sort: "discount",
    ...(filters ?? {}),
  };
  const q = String(f.q ?? "").trim().toLowerCase();
  let shown = deals.filter((d) => {
    if (q !== "" && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    if (f.category !== "all" && d.category !== f.category) return false;
    if (f.store !== "all" && d.store !== f.store) return false;
    if (percentOff(d) < Number(f.minDiscount)) return false;
    return true;
  });
  const by = {
    discount: (a, b) => percentOff(b) - percentOff(a) || saving(b) - saving(a),
    saving: (a, b) => saving(b) - saving(a) || percentOff(b) - percentOff(a),
    price: (a, b) => a.price - b.price || percentOff(b) - percentOff(a),
    name: (a, b) => a.title.localeCompare(b.title),
  };
  shown = [...shown].sort(by[f.sort] ?? by.discount);
  return shown;
}
