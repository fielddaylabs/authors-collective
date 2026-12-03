# Money search applet

This is a classic, Shadow DOM applet served from `public/applets/v1/money-search.js`. It initializes an explicit `[data-ac-applet="money-search"]` mount and does not use a framework runtime. `money-search-preview.html` is the separate preview route.

## Article embed

Keep the caption and editorial links in the article HTML beside the mount. The caption remains visible if the script is blocked or fails.

```html
<figure>
  <div data-ac-applet="money-search">
    <p>Search a fictional ledger of 194 transactions from June–November 2026. Example: “Show me the expenses for the Cancún trip in August.” Use the sample data only. <a href="https://authorscollective.org/applets/v1/money-search-preview.html">Open the standalone demo</a>.</p>
  </div>
  <figcaption>
    <p>The sample data includes fictional charges for three apps I’ve worked on: <a href="https://www.loadcalcguru.com/">Load Calc Guru</a> for HVAC load calculations, <a href="https://moveroom.app/">MoveRoom</a> for booking a monthly Pilates class as a student, and <a href="https://tallyhoplans.com/">Tally, Ho!</a> for planning group trips. Billing and amounts are illustrative.</p>
    <small>Interactive demo by <a href="https://authorscollective.org">Authors Collective</a> · Development by <a href="https://fieldday.dev">Field Day Labs</a>.</small>
  </figcaption>
</figure>
<script defer src="https://authorscollective.org/applets/v1/money-search.js"></script>
```

## Data and endpoints

See [`data/money-search/README.md`](../../data/money-search/README.md) for the synthetic fixture provenance and seed prerequisites. The applet sends only structured requests to `/api/money-demo/search` or, when Agent Studio has passed the account and safety gates, `/api/money-demo/agent`. It has no index-write path. Search responses are rebuilt from an allowlisted field set; raw provider records and visitor text are not logged.

The search route remains unavailable until the dedicated project, an independent per-IP search limit, and a bounded global provider budget are verified. The Agent Studio route is intentionally unavailable until the exact `gpt-6-luna` tool loop, provider retention controls, and agent usage limits have also been verified. Keep “Try the example without AI” available. Never create an AI trace for that fallback.

## Preview and validation

Run the Authors Collective app with the demo-only environment values configured, then open `/applets/v1/money-search-preview.html`. At article publication, confirm the CMS preserves the mount, script, caption and origin policy, both with scripts allowed and blocked. Do not describe GPT-6 Luna as powering the public applet until an actual successful tool loop has been reproduced and recorded.
