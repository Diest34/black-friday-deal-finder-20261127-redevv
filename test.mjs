// Local tests for the Black Friday deal finder. Run with:
//   node test.mjs
// Exits 0 only when every check passes. Checks the deal data, the discount
// math, the filter behaviour, the rendered pages and the determinism of main.ts
// (two runs must write identical bytes).

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { CHECKED_AT, deals } from "./app/data.js";
import {
  applyFilters,
  categories,
  maxDiscount,
  percentOff,
  saving,
  stores,
  totalSaving,
} from "./app/filters.js";
import { dealCard, dealPage, listPage } from "./app/views.js";

const here = fileURLToPath(new URL(".", import.meta.url));
let pass = 0;
function check(name, fn) {
  fn();
  pass += 1;
  console.log(`ok ${pass} - ${name}`);
}

// --- deal data integrity ---------------------------------------------------
check("35 deals", () => assert.equal(deals.length, 35));

check("every deal has all required fields", () => {
  for (const d of deals) {
    for (const key of ["id", "title", "store", "category", "price", "was", "url", "checked", "source", "verdict", "verdictNote"]) {
      assert.ok(d[key] !== undefined && d[key] !== "", `${d.id}: missing ${key}`);
    }
    assert.ok(["new-low", "strong", "routine"].includes(d.verdict), `${d.id}: bad verdict`);
  }
});

check("ids are unique", () => {
  assert.equal(new Set(deals.map((d) => d.id)).size, deals.length);
});

check("sale price is below usual price for every deal", () => {
  for (const d of deals) assert.ok(d.price < d.was, `${d.id}: ${d.price} !< ${d.was}`);
});

check("discount math: 40% off the AirPods is $100 saved", () => {
  const airpods = deals.find((d) => d.id === "apple-airpods-pro-3");
  assert.equal(percentOff(airpods), 40);
  assert.equal(saving(airpods), 100);
});

check("discounts range from 9% to 67%", () => {
  const offs = deals.map(percentOff);
  assert.equal(Math.min(...offs), 9); // Switch 2 bundle
  assert.equal(Math.max(...offs), 67); // Beats Studio Pro
  assert.equal(maxDiscount(deals), 67);
});

check("every store link is that store's own search URL", () => {
  const host = {
    Amazon: /^https:\/\/www\.amazon\.com\/s\?k=/,
    Walmart: /^https:\/\/www\.walmart\.com\/search\?q=/,
    "Best Buy": /^https:\/\/www\.bestbuy\.com\/site\/searchpage\.jsp\?st=/,
    Target: /^https:\/\/www\.target\.com\/s\?searchTerm=/,
  };
  for (const d of deals) {
    assert.match(d.url, host[d.store], `${d.id}: bad url ${d.url}`);
    // the link names the product: at least one long word of the title is in it
    const words = d.title.split(/[^A-Za-z0-9]+/).filter((w) => w.length >= 4);
    assert.ok(
      words.some((w) => d.url.toLowerCase().includes(w.toLowerCase())),
      `${d.id}: url does not name the product`,
    );
  }
});

check("every deal was checked today, 27 Nov 2026", () => {
  assert.equal(CHECKED_AT, "2026-11-27T08:15:00Z");
  for (const d of deals) assert.equal(d.checked, CHECKED_AT, d.id);
});

check("4 stores, 10 categories", () => {
  assert.deepEqual(stores(deals), ["Amazon", "Best Buy", "Target", "Walmart"]);
  assert.equal(categories(deals).length, 10);
});

check("verdict split is 7 new-low, 23 strong, 5 routine", () => {
  const count = (v) => deals.filter((d) => d.verdict === v).length;
  assert.equal(count("new-low"), 7);
  assert.equal(count("strong"), 23);
  assert.equal(count("routine"), 5);
});

check("total savings add up", () => {
  const sum = deals.reduce((s, d) => s + (d.was - d.price), 0);
  assert.ok(Math.abs(totalSaving(deals) - sum) < 0.01);
  assert.ok(totalSaving(deals) > 5000, `total saving ${totalSaving(deals)}`);
});

// --- filters ---------------------------------------------------------------
check("search 'dyson' finds exactly the 2 Dysons", () => {
  const found = applyFilters(deals, { q: "dyson" });
  assert.deepEqual(
    found.map((d) => d.id).sort(),
    ["dyson-v15-detect", "dyson-v9-motorbar"],
  );
});

check("search is case-insensitive and matches store too", () => {
  assert.equal(applyFilters(deals, { q: "LEGO" }).length, 3);
  assert.equal(applyFilters(deals, { q: "target" }).length, 4);
});

check("category filter: TVs returns 5", () => {
  assert.equal(applyFilters(deals, { category: "TVs" }).length, 5);
});

check("store filter: Walmart returns 10", () => {
  assert.equal(applyFilters(deals, { store: "Walmart" }).length, 10);
});

check("min discount 50% returns only the deep cuts", () => {
  const found = applyFilters(deals, { minDiscount: 50 });
  assert.ok(found.length > 0);
  for (const d of found) assert.ok(percentOff(d) >= 50, d.id);
  assert.equal(found.length, 13);
});

check("combined filter: TVs at 40%+ returns 4", () => {
  const found = applyFilters(deals, { category: "TVs", minDiscount: 40 });
  assert.equal(found.length, 4);
});

check("no match returns an empty list", () => {
  assert.equal(applyFilters(deals, { q: "zzzz" }).length, 0);
});

check("default sort is biggest % off first", () => {
  const shown = applyFilters(deals, {});
  assert.equal(percentOff(shown[0]), 67);
  for (let i = 1; i < shown.length; i++) {
    assert.ok(percentOff(shown[i]) <= percentOff(shown[i - 1]));
  }
});

check("sort by lowest price starts at $10", () => {
  const shown = applyFilters(deals, { sort: "price" });
  assert.equal(shown[0].price, 10);
  assert.equal(shown[0].id, "barbie-snowboarder");
});

check("sort by biggest $ saving starts with the LG OLED", () => {
  const shown = applyFilters(deals, { sort: "saving" });
  assert.equal(shown[0].id, "lg-c6-65-oled");
});

// --- rendered pages --------------------------------------------------------
check("list page shows every deal with price, was, discount and check time", () => {
  const html = listPage(deals, { q: "", category: "all", store: "all", minDiscount: 0, sort: "discount" }, { categories: categories(deals), stores: stores(deals) }, { total: 35, stores: 4, maxOff: 67, totalSaving: totalSaving(deals) });
  assert.match(html, /Apple AirPods Pro 3/);
  assert.match(html, /\$149/);
  assert.match(html, /\$249/);
  assert.match(html, /40% off/);
  assert.match(html, /NEW LOW/);
  assert.match(html, /Checked/);
  assert.match(html, /View at Amazon/);
});

check("deal page shows verdict, breakdown and store link", () => {
  const d = deals.find((x) => x.id === "apple-airpods-pro-3");
  const html = dealPage(d, []);
  assert.match(html, /Is it really a deal\?/);
  assert.match(html, /lowest price of the year/);
  assert.match(html, /Save \$100/);
  assert.match(html, /Find it at Amazon/);
  assert.match(html, /re-check the price/);
});

check("deal page escapes HTML in data", () => {
  const evil = { ...deals[0], title: "<script>alert(1)</script>" };
  assert.doesNotMatch(dealCard(evil), /<script>alert/);
});

// --- the site loads nothing from the network --------------------------------
check("app source names no external resource except store links in data.js", () => {
  const files = ["index.html", "style.css", "main.js", "views.js", "filters.js"];
  for (const f of files) {
    const text = readFileSync(join(here, "app", f), "utf8");
    assert.doesNotMatch(text, /https?:\/\//, f);
    assert.doesNotMatch(text, /@import|url\(http/, f);
  }
  const data = readFileSync(join(here, "app", "data.js"), "utf8");
  const urls = [...data.matchAll(/https:\/\/[^\s"']+/g)].map((m) => m[0]);
  assert.ok(urls.length === deals.length);
  assert.ok(urls.every((u) => /amazon\.com|walmart\.com|bestbuy\.com|target\.com/.test(u)));
});

// --- main.ts determinism ----------------------------------------------------
check("main.ts runs twice and writes identical bytes", () => {
  const hashDir = (dir) => {
    const h = createHash("sha256");
    const walk = (d) => {
      for (const name of readdirSync(d).sort()) {
        const p = join(d, name);
        if (statSync(p).isDirectory()) walk(p);
        else h.update(name).update(readFileSync(p));
      }
    };
    walk(dir);
    return h.digest("hex");
  };
  for (const dir of ["out-test-1", "out-test-2"]) {
    rmSync(join(here, dir), { recursive: true, force: true });
    execFileSync(process.execPath, ["main.ts"], {
      cwd: here,
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: join(here, dir) },
      stdio: "pipe",
    });
  }
  assert.equal(hashDir(join(here, "out-test-1")), hashDir(join(here, "out-test-2")));
  const dossier = JSON.parse(readFileSync(join(here, "out-test-1", "dossier.json"), "utf8"));
  assert.ok(dossier, "dossier.json written");
  rmSync(join(here, "out-test-1"), { recursive: true, force: true });
  rmSync(join(here, "out-test-2"), { recursive: true, force: true });
});

check("screenshots exist, 4 of them, each under 256 KiB", () => {
  const shots = readdirSync(join(here, "screenshots")).filter((f) => /\.(jpg|jpeg|png)$/i.test(f));
  assert.equal(shots.length, 4);
  for (const f of shots) {
    const size = statSync(join(here, "screenshots", f)).size;
    assert.ok(size > 10000, `${f} suspiciously small: ${size}`);
    assert.ok(size <= 262144, `${f} over cap: ${size}`);
  }
  assert.ok(existsSync(join(here, "shots.json")));
});

console.log(`\n${pass} checks passed`);
