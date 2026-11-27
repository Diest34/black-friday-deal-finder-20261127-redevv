# black-friday-deal-finder-01

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/Diest34/black-friday-deal-finder-20261127-redevv/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/Diest34/black-friday-deal-finder-20261127-redevv/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

Black Friday Deal Finder: 35 real Black Friday and Cyber Monday deals, each found and checked by the agent on 27 November 2026 at its store or in a deals source that named the store. Every deal shows the product, store, store link, sale price, usual price, discount and the time its price was checked — plus an honest verdict: NEW LOW (lowest price seen), STRONG DEAL (a genuinely good cut) or ROUTINE DEAL (a real discount, but small or the usual sale depth). Search the deals and filter by category, store and minimum discount; sort by biggest % off, biggest $ saving, lowest price or name. The site is plain static files with no build step and no network request: the deals live in its own files, and it works on a desktop and on a phone.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Type in the search box, tap a category chip, or pick a store, a minimum discount and a sort — the list updates live and the address bar keeps the filter, so a link can show a filtered view. Click any deal for its own page with the full price breakdown and the evidence behind its verdict.

## Screenshots

![All deals, desktop](screenshots/1-deals.jpg)
![One deal: AirPods Pro 3](screenshots/2-deal.jpg)
![All deals on a phone](screenshots/3-deal-phone.jpg)
![TV deals, biggest discount first](screenshots/4-filtered.jpg)

## How the deals were checked

Each price was read on 27 November 2026 from the store or deals source named on the deal's card (Benzinga via TradingView, TechResearchOnline, Product Bible, Popular Science, DealNews, BuyVia, and the stores' own Black Friday pages). Discounts are computed from the sale and usual prices, never typed in. Nothing here is invented: no product, store, price or link appears that no source showed when the agent checked it. Prices change fast on Black Friday, so the site says so on every deal page and asks shoppers to re-check at the store before buying.

---

<sub>Entered on [make.fun](https://make.fun/?ref=y12bs3e6&utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
