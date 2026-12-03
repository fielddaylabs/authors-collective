# Synthetic Money transaction fixtures

**194 fictional USD transactions**, June 1–November 29, 2026 (the six complete calendar months before December 3). No values were read from private Conduit data. Brand names identify the products in the demo; amounts, bill days, product billing arrangements and account details are invented. The one-time Tally, Ho! Trip Pass is a demonstration fixture, **not** an offer or claim that it sells monthly subscriptions. Do not use these rows as price or financial evidence.

- [Conduit input](conduit-transactions.json): the application-facing `MoneyTransaction[]` contract from [types.ts](../../../src/lib/types.ts), not raw Plaid JSON or a direct SQL import.
- [Algolia output](algolia-records.json): the corresponding array of records for a dedicated, synthetic-only Algolia index. This is the concrete fixture format for the [proposed projection](../../money-algolia-search.md), not an already-shipped record schema. A connector implementation should produce these records from synthetic Neon input, not use this file to bypass the connector in the article. Direct import is useful only to develop the UI independently.

## Coverage

| Group | Base rows | Scenario extras | Conduit category |
| --- | ---: | ---: | --- |
| Food | 48 | 0 | Groceries (24) and Dining Out (24) |
| Gasoline | 30 | 2 | Transportation |
| Home improvement | 18 | 1 | Home Improvement |
| Fun | 24 | 2 | Entertainment |
| Recurring | 60 | 0 | Existing housing, household and studio categories |
| August trip and control | 0 | 9 | Trips, Transportation, Dining Out, Entertainment |

Every non-recurring row names a merchant and a specific purchase (e.g. unleaded gasoline, shelf brackets, or movie tickets). The 10 monthly series each appear six times on the same day of the month:

| Day | Bill or subscription |
| ---: | --- |
| 1 | Rent |
| 3 | Health insurance |
| 5 | Car insurance |
| 8 | Electric |
| 10 | Netflix |
| 12 | Disney Plus |
| 15 | Vercel |
| 17 | Neon |
| 19 | Load Calc Guru ($26.99) |
| 21 | MoveRoom monthly Pilates class (student, household card) |

Electric and Vercel have representative variable bills. The July–September 2026 synthetic Vercel rows exceed $50 so the reactive example “software renewals over $50 last quarter, excluding refunds” has meaningful results when the demo clock is December 3, 2026. Freeze the article replay clock or show explicit dates so it doesn't go stale.

## Mapping and seeding

Conduit maps the `money_transactions` row into `MoneyTransaction` in [repository/index.ts](../../../src/lib/repository/index.ts): date is `YYYY-MM-DD`, amount is signed currency units, charges are positive and refunds are negative in this fixture, and merchant text, display name, account ID, category and status remain separate. To seed Neon, create synthetic tenant/account rows in an isolated database using the current constraints and RLS path, then map the JSON through an adapter (for example `id → id`, `plaidTransactionId → plaid_transaction_id`, `accountId → account_id`, `date → transaction_date`, `categoryId → money_category_id`, `merchantName → merchant_name`). Set the synthetic database tenant on insertion; don't import into an account linked to Plaid. The fixture account table below is lookup context, not full SQL seed rows.

- `f17e0000-0000-4000-8000-000000000901`: Demo Household Checking, Example Community Bank (depository).
- `f17e0000-0000-4000-8000-000000000902`: Demo Everyday Card, Example Community Bank (credit).
- `f17e0000-0000-4000-8000-000000000903`: Demo Studio Card, Example Business Bank (credit).

The Algolia record omits provider IDs, notes, raw receipts, tokens and balances. It maps `id` to both stable `objectID` and `transactionId`, joins safe account/institution labels, stores `postedDay` as UTC-midnight Unix seconds (date-only encoding), and stores signed USD cents in `amountMinor`. Merchants use `merchantName` for display; `merchantAliases` holds allowlisted descriptors with the specific purchase labels in this synthetic dataset. Do not blindly copy live provider merchant descriptions. `isRefund` is an explicit fixture projection of the known refund, **not** a rule to infer from a negative amount alone. `scope: "spending"` follows the Money filter grouping of these synthetic rows, not a claim the refund itself is a charge. The fixture uses its stable, unique synthetic IDs and a fixed `tenantKey`; production scoping must follow the implementation spec, not this fixture identifier.

**Replay controls.** Keep the second Silver Kite charge (`f17e0000-0000-4000-8000-000000000188`) out of an initial seed when showing a live create; insert it after the first is indexed and check for one Command Center review item. The Anchor refund (`f17e0000-0000-4000-8000-000000000189`) must not be treated as a duplicate. For a real pending-to-posted replay, seed pending `f17e0000-0000-4000-8000-000000000190`, then replace it with posted `f17e0000-0000-4000-8000-000000000191` using the synthetic provider linkage and deletion path. Both rows are included as test inputs, not meant to be simultaneously current in a completed ledger. Mark historical backfill as non-triggering; isolate the replay index and reset it between sessions.

## Reactive example: Cancún trip

The one-time Tally, Ho! charge ($19.99, fictional) is the first August transaction and the first of eight Cancún charges. [Demo trip membership](trip-context.json) explicitly joins Conduit transaction IDs to the optional Algolia `tripKey` facet and display-only `tripLabel`. These are demo enrichment fields, not native MoneyTransaction properties or a production trip-classification feature. Reproduce the join in the synthetic connector rehearsal so the expected Algolia export matches. The train fare is a same-month travel control and has no trip tag.

Ask **“Show me the expenses for the Cancun trip in August.”** Normalize the named trip (accent-insensitive), resolve its key from the bounded demo catalog, and apply exact `tripKey = cancun-2026-08` plus August 2026 dates. Show both as inspectable chips. Expected: eight rows across four Conduit categories, no same-period groceries, rent, or unrelated travel. The fixed fixture checksum is $952.89; the match-summary component shows count, not model arithmetic. If the name is ambiguous, ask; never silently include every August transaction. A date-only query should visibly return a broader set.

## Article link placement

Put a short, editorially useful paragraph in the **article's own HTML next to the embed**, with one normal, descriptive HTTPS link per product. The context should be real (the demo uses product names as a memorable set of example charges) and the billing should be labeled fictional. Ideally publish only links the Algolia editor considers helpful. The interactive view can repeat them for humans in a static “Products in this demo” footer or an explicitly configured detail link, but it is not the primary SEO placement. Don't attach a link to every transaction row, bury the only links behind interaction or iframe, or put URLs in the search index. Keep the link allowlist in the embed or editorial template, not model output.

Suggested copy:

> The sample data includes fictional charges for three apps I’ve worked on: [Load Calc Guru](https://www.loadcalcguru.com/) for HVAC load calculations, [MoveRoom](https://moveroom.app/) for booking a monthly Pilates class as a student, and [Tally, Ho!](https://tallyhoplans.com/) for planning group trips. Billing and amounts are illustrative.

Preview the article's rendered HTML and verify that each link is a direct `<a href="…">` to the intended live canonical. Let Algolia apply its normal editorial and link-qualification policy, including `rel="sponsored"` where applicable. This improves discoverability; no ranking lift is guaranteed. See [Google’s crawlable link guidance](https://developers.google.com/search/docs/crawling-indexing/links-crawlable) and [link-spam policy](https://developers.google.com/search/docs/essentials/spam-policies#link-spam).
