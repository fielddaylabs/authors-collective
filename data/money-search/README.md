# Money search applet data

`algolia-records.json` and `trip-context.json` are copied from the canonical synthetic fixtures in the Algolia Projects workspace at `fixtures/money-search/`. Keep the bytes and membership definitions aligned with those files. `trip-context.json` joins the eight Cancún records to the optional index fields `tripKey` and `tripLabel`; the applet does not infer membership from merchants or dates.

The applet uses only the Algolia projection and trip context. It does not import or ingest the Conduit fixture.

The applet's read-only search is allowlisted to the confirmed Algolia dev experience demo app `OKF83BFQS4` and its existing `transactions` index. It fails closed on any hit whose ID or displayed fields do not match the canonical synthetic fixture, so unrelated index records cannot appear. The index must contain exactly the 194 uploaded fixture records, with `tripKey` and `tripLabel` on the eight Cancún records and the matching category/account/currency facets. This repository does not seed records or change settings on `transactions`.

Run `npm run verify:money-demo` for a read-only check of the uploaded synthetic records, exact Cancún membership/checksum, and August negative controls. It requires only the server-side search key. The applet does not seed the index or change its settings.

The current Agent Studio configuration targets GPT-6 Luna. A live completion currently fails provider authentication (HTTP 401), including on an existing agent using the same shared OpenAI provider. The applet therefore reports AI as unavailable and keeps its AI action disabled; do not describe Luna as powering a working embed until a real tool call, tool-result continuation, and final result pass. The shared provider has not been modified.

Search also remains fail-closed until independent per-IP limits and a bounded global budget are actually configured and verified. See [`validation.md`](validation.md) for the evidence and remaining release checks.
