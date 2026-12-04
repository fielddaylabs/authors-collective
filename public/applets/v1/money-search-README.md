# Money search applet

This is a classic, Shadow DOM applet served from `public/applets/v1/money-search.js`. It initializes an explicit `[data-ac-applet="money-search"]` mount and does not use a framework runtime. `money-search-preview.html` is the separate preview route.

## Article embed

Keep the caption and editorial links in the article HTML beside the mount. The caption remains visible if the script is blocked or fails.

```html
<figure>
  <div data-ac-applet="money-search">
    <p>Search a fictional ledger of 194 transactions from June–November 2026. Use the sample data only. The interactive preview is not public yet; <a href="https://authorscollective.org/work/algolia-money-search-applet/">read how the applet works</a>.</p>
  </div>
  <figcaption>
    <p>The sample data includes fictional charges for three apps I’ve worked on: <a href="https://www.loadcalcguru.com/">Load Calc Guru</a>, <a href="https://moveroom.app/">MoveRoom</a>, and <a href="https://tallyhoplans.com/">Tally, Ho!</a>. Billing and amounts are illustrative.</p>
    <small style="display:block;margin-top:12px;opacity:.6;font:12px/1.4 system-ui,sans-serif">
      Interactive demo by
      <a href="https://authorscollective.org/work/algolia-money-search-applet/">
        Authors Collective
      </a>
      — development by
      <a href="https://fieldday.dev/work/algolia-money-search-applet/">
        Field Day Labs
      </a>
    </small>
  </figcaption>
</figure>
<script defer src="https://authorscollective.org/applets/v1/money-search.js"></script>
<script defer src="https://authorscollective.org/toggle-headings.js"></script>
<script>
  document.addEventListener("DOMContentLoaded", () => {
    toggleHeadings(
      "Some technical notes about this demo"
    );
  });
</script>
```

## Data and endpoints

See [`data/money-search/README.md`](../../data/money-search/README.md) for the synthetic fixture provenance and seed prerequisites. The applet sends only structured requests to `/api/money-demo/search` or `/api/money-demo/agent`. It has no index-write path. Search responses are rebuilt from an allowlisted field set; raw provider records and visitor text are not logged. Production readiness checks required runtime IDs and the search key, not separate verification flags. The routes have per-instance request limits but no distributed global rate limit or provider budget.

The local development preview can use `MONEY_DEMO_LOCAL_UNCONTROLLED_PREVIEW=true` with `NODE_ENV=development`; this bypasses the per-instance request limits and must never be deployed. The app uses the Algolia search-only key in `MONEY_DEMO_SEARCH_API_KEY`, never the provider key. The adapter handles the connected agent's `preview_transaction_search` client tool and Algolia native search-tool outputs, fixes all searches to `transactions`, validates results against the synthetic fixture, and computes totals locally. Chip edits and the clearly labeled no-AI fallback call only the regular search endpoint. Never create an AI trace for that fallback. Confirm the target account's provider/model metadata and configured tools before describing GPT-6 Luna as powering the public demo.

## Preview and validation

Run the Authors Collective app with the demo-only environment values configured, then open `/applets/v1/money-search-preview.html`. At article publication, confirm the CMS preserves the mount, script, caption and origin policy, both with scripts allowed and blocked. Describe the public model only after the published provider/model and its configured search tool have passed through this route and the exact eight-row result has been reproduced.
