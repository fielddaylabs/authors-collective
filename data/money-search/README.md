# Money search applet data

`algolia-records.json` and `trip-context.json` are copied from the canonical synthetic fixtures in the Algolia Projects workspace at `fixtures/money-search/`. Keep the bytes and membership definitions aligned with those files. `trip-context.json` joins the eight Cancún records to the optional index fields `tripKey` and `tripLabel`; the applet does not infer membership from merchants or dates.

The applet uses only the Algolia projection and trip context. It does not import or ingest the Conduit fixture.

The applet's read-only search is allowlisted to the confirmed Algolia dev experience demo app `OKF83BFQS4` and its existing `transactions` index. It fails closed on any hit whose ID or displayed fields do not match the canonical synthetic fixture, so unrelated index records cannot appear. The index must contain exactly the 194 uploaded fixture records, with `tripKey` and `tripLabel` on the eight Cancún records and the matching category/account/currency facets. This repository does not seed records or change settings on `transactions`.

Run `npm run verify:money-demo` for a read-only check of the uploaded synthetic records, exact Cancún membership/checksum, and August negative controls. It requires only the server-side search key. The applet does not seed the index or change its settings.

The Agent Studio applet route calls only Algolia's completions endpoint. The provider credential stays configured in Agent Studio; the app uses the server-side Algolia search key from `MONEY_DEMO_SEARCH_API_KEY`. The adapter supports both Algolia's native `algolia_search_index` output and the configured client tool `preview_transaction_search`. In either flow, the agent selects structured search inputs for the fixed `transactions` index; the adapter validates them and returns only fixture-verified fields to the current run. The agent then calls `compose_view` for native components. The application computes totals in integer cents. Chip edits and the no-AI fallback use the regular read-only Algolia search endpoint without another agent run.

For a local preview only, `NODE_ENV=development` plus `MONEY_DEMO_LOCAL_UNCONTROLLED_PREVIEW=true` enables both endpoints without the publication-control flags. This intentionally bypasses the route's in-process rate limits and is not a deployment setting. Keep it unset outside local development. Publication still requires independently configured limits and budget controls.

Outside the explicitly enabled local development preview, the route remains disabled until the selected search-tool response, index scoping, no-persistence behavior, distributed rate limits, and bounded provider budget are independently verified. Set the `MONEY_DEMO_AGENT_*_VERIFIED` and shared search-limit flags only after those checks pass. See [`validation.md`](validation.md) for the evidence and remaining release checks.
