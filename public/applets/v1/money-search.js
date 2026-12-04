(function () {
  "use strict";

  var script = document.currentScript;
  var apiOrigin = script && script.src ? new URL(script.src).origin : window.location.origin;
  var apiBase = apiOrigin + "/api/money-demo";
  var normalized = function (text) { return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("en-US"); };
  var esc = function (text) { return String(text == null ? "" : text).replace(/[&<>"']/g, function (char) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]; }); };
  var months = ["June", "July", "August", "September", "October", "November"];
  var monthValues = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
  var style = ":host{all:initial;display:block;color:#172521;font:15px/1.5 system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}*{box-sizing:border-box}.sr-only{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}button,input,select{font:inherit}button{cursor:pointer}.card{max-width:1020px;margin:auto;border:1px solid #dbe4df;border-radius:20px;background:#fff;box-shadow:0 12px 40px #19392f0c;overflow:hidden}.card-head{padding:24px 26px 20px;background:#f3f7f4;border-bottom:1px solid #e5ebe7}.head-row{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}.kicker{color:#577069;font-size:11px;font-weight:750;letter-spacing:.11em;text-transform:uppercase}.card h2{font-size:clamp(22px,3vw,29px);letter-spacing:-.035em;line-height:1.15;margin:5px 0 4px}.dataset{color:#586b64;font-size:13px}.hint{max-width:350px;margin:1px 0 0;color:#586b64;font-size:12px;text-align:right}.search-form{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:9px;margin-top:18px}.search-form input{width:100%;min-height:48px;padding:10px 13px;border:1px solid #bccbc4;border-radius:11px;background:#fff;color:#18251f}.button{min-height:42px;padding:9px 14px;border:1px solid #bbc9c2;border-radius:10px;background:#fff;color:#20332b;font-weight:650}.button.primary{background:#173f36;border-color:#173f36;color:#fff}.button:hover:not(:disabled){filter:brightness(.96)}.button:disabled{cursor:not-allowed;opacity:.55}.examples{display:flex;flex-wrap:wrap;gap:9px;align-items:center;margin-top:11px}.sample-label{color:#64736d;font-size:12px}.sample-button{border:0;background:transparent;padding:3px 0;color:#155b49;text-align:left;font-weight:700;text-decoration:underline;text-underline-offset:3px}.availability{padding:10px 26px;color:#53625d;font-size:12px;background:#fff}.availability[data-state=ready]{display:none}.availability strong{color:#273a33}.legal{padding:12px 26px 17px;border-top:1px solid #edf1ee;color:#697670;font-size:11px}.dialog{width:min(1050px,calc(100vw - 40px));max-width:none;max-height:min(90dvh,900px);padding:0;border:1px solid #dce4df;border-radius:20px;background:#fff;color:#172521;box-shadow:0 26px 90px #071b1766}.dialog::backdrop{background:#14241fc0;backdrop-filter:blur(3px)}.dialog-inner{display:flex;flex-direction:column;max-height:min(90dvh,900px)}.dialog-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:18px 22px;border-bottom:1px solid #e5ebe7}.dialog-head h2{margin:0;font-size:21px;letter-spacing:-.025em}.dialog-head p{margin:4px 0 0;color:#64736d;font-size:12px}.close{flex:none;min-width:42px;min-height:42px;border:1px solid #cad5cf;border-radius:50%;background:white;font-size:20px;line-height:1}.dialog-body{min-height:0;overflow:auto;padding:20px 22px 24px}.status{min-height:26px;margin:0 0 12px;color:#40574e;font-size:13px}.status[aria-busy=true]::before{content:'';display:inline-block;width:10px;height:10px;margin-right:8px;border:2px solid #9bb5a7;border-top-color:#164f3d;border-radius:50%;vertical-align:-1px;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.filter-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 14px}.chip{display:inline-flex;align-items:center;gap:7px;min-height:34px;padding:4px 10px;border:1px solid #c4d5cb;border-radius:999px;background:#eef5f0;color:#183f31;font-size:12px;font-weight:700}.chip button{width:20px;height:20px;padding:0;border:0;border-radius:50%;background:#d9e8de;color:#214c3b;font-weight:800;line-height:18px}.summary{display:flex;justify-content:space-between;gap:12px;align-items:center;margin:8px 0 12px;font-weight:750;font-size:15px}.summary-total{font-variant-numeric:tabular-nums;color:#183f31}.callout{margin:14px 0;padding:12px 14px;border-left:3px solid #76a88c;border-radius:0 9px 9px 0;background:#f2f7f3;color:#3b5148;font-size:13px}.table-wrap{overflow:auto;border:1px solid #e0e8e3;border-radius:12px}table{width:100%;border-collapse:collapse;font-size:13px;white-space:nowrap}th{padding:9px 12px;background:#f5f8f6;color:#586961;text-align:left;font-size:11px;letter-spacing:.04em;text-transform:uppercase}td{padding:10px 12px;border-top:1px solid #edf1ee}td.amount{text-align:right;font-variant-numeric:tabular-nums;font-weight:650}.filter-editor{display:flex;align-items:end;gap:10px;flex-wrap:wrap;margin:15px 0 0;padding:13px;border:1px solid #e0e8e3;border-radius:12px;background:#fbfcfb}.filter-editor label{display:flex;flex-direction:column;gap:4px;color:#5a6a62;font-size:11px;font-weight:700}.filter-editor select,.filter-editor input{min-height:37px;min-width:118px;padding:6px 9px;border:1px solid #cbd7d0;border-radius:8px;background:#fff;color:#20332b}.filter-editor input[type=number]{width:115px}.fallback{display:none;margin-top:14px;padding-top:13px;border-top:1px solid #e7ece8}.fallback[data-visible=true]{display:block}.fallback p{margin:0 0 8px;color:#64736d;font-size:13px}.clarify{padding:12px 14px;border:1px solid #e7d4ad;border-radius:10px;background:#fff9eb;color:#624b1d}.empty{padding:18px;border:1px dashed #ccd8d0;border-radius:12px;color:#63746b;text-align:center;font-size:13px}.footnote{margin:12px 0 0;color:#75817b;font-size:11px}.focus:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #d98926;outline-offset:3px}@media(max-width:620px){.card{border-radius:14px}.card-head{padding:19px 16px 16px}.head-row{display:block}.hint{max-width:none;margin-top:8px;text-align:left}.availability{padding:10px 16px}.legal{padding:12px 16px 15px}.search-form{grid-template-columns:1fr}.search-form .button{width:100%}.dialog{width:100vw;height:100dvh;max-height:100dvh;margin:0;border:0;border-radius:0}.dialog-inner{height:100dvh;max-height:100dvh}.dialog-head{padding:14px 16px}.dialog-body{padding:14px 14px 24px}.summary{align-items:flex-start;flex-direction:column}.filter-editor{display:grid;grid-template-columns:1fr 1fr}.filter-editor label{min-width:0}.filter-editor select,.filter-editor input{width:100%;min-width:0}.table-wrap{margin-inline:-1px}table{font-size:12px}td,th{padding:9px 8px}}@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;scroll-behavior:auto!important}}";
  var mounted = new WeakSet();
  style += ".summary{display:block}.trace{margin-top:14px;padding-top:12px;border-top:1px solid #edf1ee;color:#52645b;font-size:12px}.trace summary{width:fit-content;cursor:pointer;font-weight:700}.trace ol{margin:9px 0 0;padding-left:20px}.trace li+li{margin-top:4px}";
  style += "@media(max-width:620px){.table-wrap{overflow-x:visible}table{table-layout:fixed;white-space:normal;min-width:0;font-size:11px}th,td{padding:8px 5px}td:nth-child(2),td:nth-child(3){overflow-wrap:anywhere}td.amount{white-space:nowrap}}";
  var examplePrompt = "Show me the expenses for the Cancún trip in August";

  function mount(host) {
    if (mounted.has(host) || !host.attachShadow) return;
    mounted.add(host);
    var shadow = host.shadowRoot || host.attachShadow({ mode: "open" });
    var state = { caps: null, query: "", filters: {}, hits: [], run: 0, controller: null, trigger: null, steps: [], components: ["filterChips", "matchSummary", "transactionTable"], method: "", title: "Transaction results", clarification: "", coverageComplete: false, totalMinor: null, currency: null };
    shadow.innerHTML = "<style>" + style + "</style><section class='card' aria-labelledby='money-title'><div class='card-head'><div class='head-row'><div><div class='kicker'>Synthetic ledger · sample data only</div><h2 id='money-title'>Search a sample ledger</h2><div class='dataset'>194 fictional transactions · June–November 2026</div></div><p class='hint'>Turn a request into a report you can edit. Adjusting filters runs regular search.</p></div><form class='search-form' novalidate><label class='sr-only' for='money-query'>Ask for a transaction view</label><input id='money-query' name='query' maxlength='120' placeholder='Ask for a slice of the sample ledger' autocomplete='off'><button class='button primary' type='submit'>Build a view</button></form><div class='examples'><span class='sample-label'>Try the example:</span><button class='sample-button' type='button' data-example>Show me the expenses for the Cancún trip in August</button></div></div><div class='availability' role='status' aria-live='polite' data-state='loading'>Preparing the sample search…</div><div class='legal'>Use the sample data only. All names and charges are fictional. This is not financial advice.</div></section><template id='money-dialog-template'><dialog class='dialog' aria-labelledby='dialog-title'><div class='dialog-inner'><header class='dialog-head'><div><h2 id='dialog-title'>Transaction results</h2><p>Fictional sample ledger · changes here only update this view</p></div><button class='button cancel' type='button' hidden>Cancel</button><button class='close' type='button' aria-label='Close results'>×</button></header><div class='dialog-body'><p class='status' role='status' aria-live='polite' aria-atomic='true'></p><div class='clarify' hidden></div><div class='results' hidden></div><div class='fallback' data-visible='false'><p>Agent Studio isn't available for this view. You can try the example with regular Algolia search.</p><button class='button primary' type='button' data-fallback>Try the example without AI</button></div></div></div></dialog></template>";
    var dialog = null;
    var form = shadow.querySelector("form");
    var query = shadow.querySelector("#money-query");
    var submit = shadow.querySelector(".search-form button[type=submit]");
    var exampleButton = shadow.querySelector("[data-example]");
    var status = null;
    var results = null;
    var clarification = null;
    var fallback = null;
    var availability = shadow.querySelector(".availability");
    var close = null;
    var cancel = null;
    submit.disabled = true;
    exampleButton.disabled = true;

    function ensureDialog() {
      if (dialog) return;
      var template = shadow.querySelector("#money-dialog-template");
      dialog = template.content.firstElementChild.cloneNode(true);
      template.remove();
      shadow.appendChild(dialog);
      status = dialog.querySelector(".status");
      results = dialog.querySelector(".results");
      clarification = dialog.querySelector(".clarify");
      fallback = dialog.querySelector(".fallback");
      close = dialog.querySelector(".close");
      cancel = dialog.querySelector(".cancel");
      dialog.querySelector("[data-fallback]").addEventListener("click", handleFallback);
      close.addEventListener("click", function () { dialog.close(); });
      cancel.addEventListener("click", function () {
        if (state.controller) state.controller.abort();
        state.run += 1;
        state.controller = null;
        setStatus("Request canceled.", false);
      });
      dialog.addEventListener("close", function () {
        state.run += 1;
        if (state.controller) state.controller.abort();
        state.controller = null;
        done();
      });
      dialog.addEventListener("cancel", function () { if (state.controller) state.controller.abort(); });
    }

    function setStatus(message, busy) {
      status.textContent = message;
      status.setAttribute("aria-busy", busy ? "true" : "false");
      cancel.hidden = !busy;
    }
    function showDialog(trigger, title) {
      ensureDialog();
      state.trigger = trigger;
      state.title = title || "Transaction results";
      shadow.querySelector("#dialog-title").textContent = state.title;
      fallback.dataset.visible = "false";
      clarification.hidden = true;
      clarification.replaceChildren();
      results.hidden = true;
      setStatus("Preparing your transaction view…", true);
      if (!dialog.open) dialog.showModal();
      close.focus({ preventScroll: true });
    }
    function done() {
      setStatus("", false);
      if (state.trigger && state.trigger.isConnected) state.trigger.focus({ preventScroll: true });
    }
    function monthLabel(value) {
      var index = monthValues.indexOf(value);
      return index < 0 ? value : months[index] + " 2026";
    }
    function money(minor, currency) {
      try { return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD" }).format(minor / 100); }
      catch { return (minor < 0 ? "−" : "") + "$" + (Math.abs(minor) / 100).toFixed(2); }
    }
    function tripForKey(key) {
      return state.caps && (state.caps.trips || []).find(function (trip) { return trip.tripKey === key; });
    }
    function render() {
      if (!state.hits.length) {
        results.innerHTML = "<div class='empty'>No matching sample transactions. Try changing or removing a filter.</div>";
        if (state.components.indexOf("matchSummary") >= 0 && state.coverageComplete && state.totalMinor !== null) results.innerHTML += "<p class='summary'>" + state.matchCount + " transactions · <span class='summary-total'>" + esc(money(state.totalMinor, state.currency)) + "</span></p>";
        results.hidden = false;
        return;
      }
      var trip = state.filters.tripKey ? tripForKey(state.filters.tripKey) : null;
      var chips = [];
      if (trip) chips.push("<span class='chip'>" + esc(trip.tripLabel) + " <button type='button' data-remove='tripKey' aria-label='Remove trip filter " + esc(trip.tripLabel) + "'>×</button></span>");
      if (state.filters.month) chips.push("<span class='chip'>" + esc(monthLabel(state.filters.month)) + " <button type='button' data-remove='month' aria-label='Remove date filter " + esc(monthLabel(state.filters.month)) + "'>×</button></span>");
      if (state.filters.categoryId) {
        var category = (state.caps.categories || []).find(function (item) { return item.id === state.filters.categoryId; });
        if (category) chips.push("<span class='chip'>" + esc(category.label) + " <button type='button' data-remove='categoryId' aria-label='Remove category filter " + esc(category.label) + "'>×</button></span>");
      }
      if (state.filters.minAmountMinor !== undefined) chips.push("<span class='chip'>At least " + esc(money(state.filters.minAmountMinor, "USD")) + " <button type='button' data-remove='minAmountMinor' aria-label='Remove minimum amount filter'>×</button></span>");
      if (state.filters.maxAmountMinor !== undefined) chips.push("<span class='chip'>Up to " + esc(money(state.filters.maxAmountMinor, "USD")) + " <button type='button' data-remove='maxAmountMinor' aria-label='Remove maximum amount filter'>×</button></span>");
      var rows = state.hits.map(function (hit) { return "<tr><td>" + esc(hit.date) + "</td><td>" + esc(hit.merchant) + "</td><td>" + esc(hit.category) + "</td><td class='amount'>" + esc(money(hit.amountMinor, hit.currency)) + "</td></tr>"; }).join("");
      var summary = esc(String(state.matchCount)) + " transaction" + (state.matchCount === 1 ? "" : "s");
      var total = state.coverageComplete && state.totalMinor !== null && state.currency ? "<span class='summary-total'>" + esc(money(state.totalMinor, state.currency)) + "</span>" : "";
      var callout = trip && state.filters.month === "2026-08" && state.components.indexOf("filterChips") >= 0 ? "<p class='callout'><strong>August is the date range. Cancún is the trip filter.</strong> Remove the trip chip to compare with other August expenses, then restore it with the editor.</p>" : "";
      var categories = "<option value=''>Any category</option>" + (state.caps.categories || []).map(function (item) { return "<option value='" + esc(item.id) + "' " + (state.filters.categoryId === item.id ? "selected" : "") + ">" + esc(item.label) + "</option>"; }).join("");
      var monthOptions = "<option value=''>Any month</option>" + months.map(function (label, index) { return "<option value='" + monthValues[index] + "' " + (state.filters.month === monthValues[index] ? "selected" : "") + ">" + label + " 2026</option>"; }).join("");
      var chipSection = state.components.indexOf("filterChips") >= 0 ? "<div class='filter-row'>" + (chips.join("") || "<span class='sample-label'>No active filters</span>") + "</div>" : "";
      var summarySection = state.components.indexOf("matchSummary") >= 0 ? "<div class='summary'><span>" + summary + (total ? " · " + total : "") + "</span></div>" : "";
      var trace = state.method === "agent-studio" && state.steps.length ? "<details class='trace'><summary>How this view was built</summary><ol>" + state.steps.slice(0, 6).map(function (step) { return "<li>" + esc(step) + "</li>"; }).join("") + "</ol></details>" : "";
      var methodNote = state.method === "regular-search" ? "<p class='footnote'>This view was built or updated with regular Algolia search, without another AI run.</p>" : "";
      results.innerHTML = chipSection + summarySection + callout + "<div class='table-wrap'><table><caption class='sr-only'>Matching fictional transactions</caption><thead><tr><th scope='col'>Date</th><th scope='col'>Merchant</th><th scope='col'>Category</th><th scope='col'>Amount</th></tr></thead><tbody>" + rows + "</tbody></table></div><form class='filter-editor' data-edit><label>Month<select name='month'>" + monthOptions + "</select></label><label>Category<select name='categoryId'>" + categories + "</select></label><label>Minimum amount<input name='minAmount' type='number' min='-1000000' max='1000000' step='0.01' placeholder='Any' value='" + (state.filters.minAmountMinor !== undefined ? (state.filters.minAmountMinor / 100).toFixed(2) : "") + "'></label><label>Maximum amount<input name='maxAmount' type='number' min='-1000000' max='1000000' step='0.01' placeholder='Any' value='" + (state.filters.maxAmountMinor !== undefined ? (state.filters.maxAmountMinor / 100).toFixed(2) : "") + "'></label><button class='button' type='submit'>Update search</button><button class='button' type='button' data-restore-trip " + (state.caps.trips?.length && !state.filters.tripKey ? "" : "hidden") + ">Restore Cancún trip</button><button class='button' type='button' data-reset>Reset example</button></form><p class='footnote'>All listed transactions and amounts are fictional sample data.</p>";
      results.insertAdjacentHTML("beforeend", trace + methodNote);
      results.hidden = false;
      results.querySelectorAll("[data-remove]").forEach(function (button) {
        button.addEventListener("click", function () { delete state.filters[button.dataset.remove]; runSearch("Filter removed. Updating sample search…"); });
      });
      var editor = results.querySelector("[data-edit]");
      editor.addEventListener("submit", function (event) {
        event.preventDefault();
        var data = new FormData(editor);
        state.filters.month = String(data.get("month") || "") || undefined;
        state.filters.categoryId = String(data.get("categoryId") || "") || undefined;
        var min = String(data.get("minAmount") || "").trim();
        var max = String(data.get("maxAmount") || "").trim();
        state.filters.minAmountMinor = min ? Math.round(Number(min) * 100) : undefined;
        state.filters.maxAmountMinor = max ? Math.round(Number(max) * 100) : undefined;
        Object.keys(state.filters).forEach(function (key) { if (state.filters[key] === undefined) delete state.filters[key]; });
        runSearch("Updating sample search…");
      });
      results.querySelector("[data-restore-trip]").addEventListener("click", function () {
        var trip = (state.caps.trips || [])[0];
        if (!trip) return;
        state.filters.tripKey = trip.tripKey;
        runSearch("Restoring the trip filter…");
      });
      results.querySelector("[data-reset]").addEventListener("click", function () {
        state.components = ["filterChips", "matchSummary", "transactionTable"];
        state.filters = { tripKey: state.caps.trips?.[0]?.tripKey, month: "2026-08" };
        state.query = "";
        runSearch("Resetting the example with regular search…");
      });
      results.querySelectorAll("button,select,input").forEach(function (item) { item.addEventListener("focus", function () { item.classList.add("focus"); }); });
    }
    function addStep(step) { if (state.steps.indexOf(step) < 0) state.steps.push(step); }
    async function runSearch(message, recordedSteps) {
      var run = ++state.run;
      if (state.controller) state.controller.abort();
      state.controller = new AbortController();
      setStatus(message, true);
      state.method = "regular-search";
      state.steps = ["Used regular search without AI"].concat(recordedSteps || []);
      try {
        var response = await fetch(apiBase + "/search", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: state.query, filters: state.filters, sort: "date_asc" }), signal: state.controller.signal, cache: "no-store" });
        var payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "search_unavailable");
        if (run !== state.run) return;
        state.hits = Array.isArray(payload.hits) ? payload.hits : [];
        state.matchCount = Number(payload.matchCount) || 0;
        state.coverageComplete = payload.coverageComplete === true;
        state.totalMinor = Number.isSafeInteger(payload.totalMinor) ? payload.totalMinor : null;
        state.currency = typeof payload.currency === "string" ? payload.currency : null;
        state.clarification = "";
        addStep("Searched Algolia → " + state.matchCount + " hit" + (state.matchCount === 1 ? "" : "s"));
        addStep("Rendered filters, summary, and transaction table");
        setStatus(state.matchCount ? "Sample results are ready. Filters use regular search; no additional agent run is needed." : "No matching sample transactions.", false);
        render();
      } catch (error) {
        if (run !== state.run || error.name === "AbortError") return;
        state.hits = [];
        state.coverageComplete = false;
        state.totalMinor = null;
        state.currency = null;
        results.innerHTML = "<div class='empty'>The sample search is unavailable right now. The static explanation remains available above.</div>";
        results.hidden = false;
        setStatus("Search is unavailable. Try again later.", false);
      }
    }
    function exampleFilters(prompt) {
      var text = normalized(prompt);
      var trip = (state.caps?.trips || []).find(function (item) { return item.aliases.some(function (alias) { return text.indexOf(normalized(alias)) >= 0; }); });
      var matchedMonths = months.map(function (month, index) { return new RegExp("\\b" + month.toLocaleLowerCase("en-US") + "\\b", "i").test(prompt) ? index : -1; }).filter(function (index) { return index >= 0; });
      var monthIndex = matchedMonths.length === 1 ? matchedMonths[0] : -1;
      var tripMentioned = /\btrip\b/i.test(prompt);
      var requestedYear = text.match(/\b(20\d{2})\b/);
      if (requestedYear && requestedYear[1] !== "2026" && (tripMentioned || monthIndex >= 0)) return { clarification: "This sample only covers June through November 2026. Choose a month in that range." };
      if (tripMentioned && !trip) return { clarification: "I can’t identify that trip from the sample data. Try the Cancún trip, or search by merchant or category." };
      if (matchedMonths.length > 1) return { clarification: "I found more than one month in that request. Choose one month from June through November 2026." };
      if (trip && monthIndex < 0) return { clarification: "Which month in 2026 should I use? The sample covers June through November." };
      if (trip && monthIndex >= 0) return { trip: trip, filters: { tripKey: trip.tripKey, month: monthValues[monthIndex] }, query: "" };
      if (monthIndex >= 0 && /\b(expenses|spending|transactions|charges)\b/i.test(prompt)) return { filters: { month: monthValues[monthIndex] }, query: "" };
      return { filters: {}, query: prompt.trim() };
    }
    async function runAgent(prompt, trigger, choice) {
      if (state.controller) state.controller.abort();
      var run = ++state.run;
      state.controller = null;
      query.removeAttribute("aria-invalid");
      availability.dataset.state = "ready";
      availability.textContent = "";
      state.query = prompt;
      showDialog(trigger, /canc[uú]n/i.test(prompt) ? "Cancún trip expenses" : "Generated transaction view");
      if (!state.caps || !state.caps.agentReady) {
        if (state.caps && state.caps.searchReady) {
          setStatus("Agent Studio isn't available for this view. You can try regular sample search instead.", false);
          fallback.dataset.visible = "true";
        } else {
          setStatus("The sample search is unavailable right now. The static explanation remains available above.", false);
          fallback.dataset.visible = "false";
        }
        return;
      }
      setStatus("Building your view with Agent Studio…", true);
      state.controller = new AbortController();
      try {
        var requestBody = { query: prompt };
        if (choice) requestBody.choice = choice;
        var response = await fetch(apiBase + "/agent", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(requestBody), signal: state.controller.signal, cache: "no-store" });
        var payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "agent_unavailable");
        if (run !== state.run) return;
        state.method = "agent-studio";
        state.title = typeof payload.title === "string" ? payload.title : "Transaction view";
        shadow.querySelector("#dialog-title").textContent = state.title;
        state.filters = payload.filters || {};
        state.hits = Array.isArray(payload.hits) ? payload.hits : [];
        state.matchCount = Number(payload.matchCount) || 0;
        state.coverageComplete = payload.coverageComplete === true;
        state.totalMinor = Number.isSafeInteger(payload.totalMinor) ? payload.totalMinor : null;
        state.currency = payload.currency || null;
        state.steps = Array.isArray(payload.steps) ? payload.steps.filter(function (step) { return typeof step === "string"; }).slice(0, 6) : [];
        state.components = Array.isArray(payload.components) ? payload.components.filter(function (name) { return ["filterChips", "matchSummary", "transactionTable"].indexOf(name) >= 0; }) : ["filterChips", "matchSummary", "transactionTable"];
        if (payload.clarification && typeof payload.clarification.text === "string") {
          clarification.textContent = payload.clarification.text;
          clarification.hidden = false;
          results.hidden = true;
          var choiceField = ["trip", "month", "category"].indexOf(payload.clarification.field) >= 0 ? payload.clarification.field : "";
          (Array.isArray(payload.clarification.choices) ? payload.clarification.choices : []).forEach(function (choice) {
            if (!choiceField || !choice || typeof choice.id !== "string" || typeof choice.label !== "string") return;
            var button = document.createElement("button");
            button.type = "button";
            button.className = "button";
            button.textContent = choice.label;
            button.addEventListener("click", function () {
              runAgent(state.query, state.trigger || submit, { field: choiceField, choiceId: choice.id });
            });
            clarification.appendChild(button);
          });
          setStatus("Choose an option to continue.", false);
          return;
        }
        state.query = payload.query || "";
        clarification.hidden = true;
        clarification.replaceChildren();
        setStatus("Your view is ready. Editing filters uses search only.", false);
        render();
      } catch (error) {
        if (error.name === "AbortError") return;
        setStatus("Agent Studio is unavailable for this request. You can use the regular sample search.", false);
        fallback.dataset.visible = "true";
      }
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var prompt = query.value.trim();
      if (!prompt) {
        query.setAttribute("aria-invalid", "true");
        availability.dataset.state = "validation";
        availability.textContent = "Enter a request, or choose the Cancún example.";
        query.focus();
        return;
      }
      if (prompt.length > 120) {
        query.setAttribute("aria-invalid", "true");
        availability.dataset.state = "validation";
        availability.textContent = "Keep your request to 120 characters or fewer.";
        query.focus();
        return;
      }
      runAgent(prompt, submit);
    });
    exampleButton.addEventListener("click", function (event) {
      query.value = examplePrompt;
      runAgent(examplePrompt, event.currentTarget);
    });
    function handleFallback() {
      var parsed = exampleFilters(state.query || examplePrompt);
      fallback.dataset.visible = "false";
      state.components = ["filterChips", "matchSummary", "transactionTable"];
      state.filters = parsed.filters || {};
      state.query = parsed.query || "";
      state.steps = [];
      state.hits = [];
      state.coverageComplete = false;
      state.totalMinor = null;
      if (parsed.clarification) {
        state.clarification = parsed.clarification;
        clarification.textContent = parsed.clarification;
        clarification.hidden = false;
        results.hidden = true;
        setStatus("A clarification is needed before searching.", false);
        return;
      }
      state.title = parsed.trip ? "Cancún trip expenses" : "Sample transactions";
      shadow.querySelector("#dialog-title").textContent = state.title;
      var recordedSteps = parsed.trip ? ["Resolved the sample trip name → " + parsed.trip.tripLabel] : [];
      runSearch("Searching the sample ledger without AI…", recordedSteps);
    }
    fetch(apiBase + "/search", { method: "GET", cache: "no-store", headers: { accept: "application/json" } }).then(function (response) { return response.json(); }).then(function (data) {
      state.caps = data;
      submit.disabled = false;
      exampleButton.disabled = false;
      availability.dataset.state = data.searchReady ? "ready" : "unavailable";
      availability.innerHTML = data.searchReady ? "" : "<strong>Live sample search is not configured yet.</strong> The static explanation remains visible.";
    }).catch(function () {
      state.caps = { searchReady: false, agentReady: false, trips: [], categories: [] };
      submit.disabled = false;
      exampleButton.disabled = false;
      availability.dataset.state = "unavailable";
      availability.innerHTML = "<strong>The sample service could not be reached.</strong> The static explanation remains visible.";
    });
  }

  function start() {
    var warning = "__acAppletMissing_money_search";
    function scan() {
      var nodes = Array.prototype.slice.call(document.querySelectorAll('[data-ac-applet="money-search"]'));
      if (!nodes.length && script && script.dataset.target) {
        var target = document.querySelector(script.dataset.target);
        if (target) {
          var mountPoint = document.createElement("div");
          mountPoint.setAttribute("data-ac-applet", "money-search");
          target.parentNode.insertBefore(mountPoint, target.nextSibling);
          nodes = [mountPoint];
        }
      }
      nodes.forEach(mount);
      if (!nodes.length && !window[warning]) {
        window[warning] = true;
        console.warn("Money Search applet: add a [data-ac-applet=money-search] mount or explicit script data-target selector.");
      }
      return nodes.length > 0;
    }
    if (scan()) return;
    if (!window.MutationObserver) return;
    var observer = new MutationObserver(function () { if (scan()) observer.disconnect(); });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    window.setTimeout(function () { observer.disconnect(); }, 15_000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true }); else start();
})();
