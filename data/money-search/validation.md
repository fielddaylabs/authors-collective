# Money applet validation record

## Confirmed against the existing index

- Target: Algolia application `OKF83BFQS4`, index `transactions`; read-only search only.
- The uploaded fixture contains 194 synthetic records and the exact fixture ID set.
- Querying `tripKey:cancun-2026-08` with `postedDay >= 2026-08-01T00:00:00Z` and `postedDay < 2026-09-01T00:00:00Z` returned the eight expected member IDs.
- Date-ascending order put the fictional Tally, Ho! transaction first. Summing the eight signed integer-cent amounts produced 95,289 cents ($952.89).
- August-only search included unrelated groceries, rent, and the untagged rail fare.
- Reproduce with `npm run verify:money-demo` after setting `MONEY_DEMO_APPLICATION_ID=OKF83BFQS4`, `MONEY_DEMO_INDEX=transactions`, and a server-side search-only `MONEY_DEMO_SEARCH_API_KEY`. The script performs searches only; it has no index write operation.

## Agent Studio status

- Agent configuration selects GPT-6 Luna and the current OpenAI provider in the Algolia DX demo application.
- The completion API returned HTTP 401 with `Authentication failed for the model provider. Please check your API credentials.` An existing GPT-6 Luna agent on that same provider returned the same error, which points to shared provider authentication rather than this applet's tool schema.
- The applet has no live agent route and reports `agentReady: false`. Do not replace the model, invent a trace, or claim the tool loop works. The provider is shared, so this work did not change its credentials.

## Not yet verified

- No local `MONEY_DEMO_*` runtime values are configured in this checkout. Search is therefore unavailable in the local preview.
- There is no configured distributed per-IP limiter or bounded global search/provider budget. The API remains fail-closed until those controls are independently deployed and verified.
- Live data and AI browser acceptance remain incomplete because search and the Agent Studio route are unavailable. Local UI acceptance used the configured Chrome for Testing binary with a fresh temporary profile. On load it requested the preview, applet script, and capability endpoint, with no agent call; the “agent” request filter remained empty through unavailable-state interactions. Blank submission showed inline validation. The example opened the expected dialog and showed the search-unavailable status; Escape and Close both dismissed it and restored focus. Tab reached Build a view and then the example button with a visible 3px focus ring. At 390×844, the card had no horizontal overflow and the dialog filled the viewport with an internal results region. With scripts blocked, the static explanation and editorial links remained visible. The screenshots below show only these unconfigured states, not transaction results. The browser CLI reported Chrome 153 while its current stable warning named 158, so this is local UI evidence rather than a release security signoff.

  - [Unconfigured desktop shell](evidence/preview-unconfigured-desktop.png)
  - [Unconfigured mobile shell](evidence/preview-unconfigured-mobile.png)
  - [Mobile with scripts blocked](evidence/preview-scripts-blocked-mobile.png)
  - [Mobile dialog while search is unavailable](evidence/dialog-search-unavailable-mobile.png)
- The Notion draft “Postgres, Neon, Conduit” remains at `Outlining`. Its reactive sequence now uses the Cancún example and its embed block specifies the existing pre-seeded `transactions` index, distinguishes that dataset from any connector rehearsal, and keeps GPT-6 Luna claims gated on a passing tool loop. Both edits were read back. No rendered article CMS page or CSP evidence is available yet, so loaded and script-blocked article checks remain outstanding.

## Local checks

- `npm run lint` passed with three existing warnings in `app/page.tsx`, `app/team/page.tsx`, and `public/dynamic-index-routing.js`.
- `npm run build` completed successfully and included `/api/money-demo/search`. The restricted first attempt could not fetch the existing Google Fonts; the network-enabled retry compiled and generated the application. Next.js also logged a JSON parse error from the repository's already-invalid tracked `package-lock.json`; that file matches `HEAD` and was not changed here.
- Local production-server smoke check: preview HTML and applet script returned HTTP 200; static sample-data copy was present; capabilities returned `searchReady: false` and `agentReady: false`; search POST returned 503 `search_not_configured`; disallowed CORS preflight returned 403.
- The served fallback parser resolved accentless “Cancun” plus August to the allowlisted Cancún trip and `2026-08`, and requested clarification for both a Tokyo trip and an August-or-September request.
- `git diff --check`, `node --check` for the applet and verifier, and JSON parsing for all three applet data/config files passed.
