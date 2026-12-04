import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { publicCategories, publicTrips, resolveTrip, sanitizeAndSortHits, toAlgoliaRequest, validateSearchInput, type MoneyDemoFilters } from "@/lib/money-demo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const applicationId = "OKF83BFQS4";
const indexName = "transactions";
const agentId = "ba36635d-bfc3-489f-8ca7-d22d136f9419";
const maxBodyBytes = 8_192;
const maxRequestsPerMinute = 6;
const maxToolCalls = 6;
const timeoutMs = 25_000;
const maxAgentResponseBytes = 2_000_000;
const windows = new Map<string, { count: number; expiresAt: number }>();
const monthNames = new Map([
  ["june", "2026-06"], ["july", "2026-07"], ["august", "2026-08"],
  ["september", "2026-09"], ["october", "2026-10"], ["november", "2026-11"],
]);

type ToolPart = {
  type: string;
  toolCallId?: string;
  state?: string;
  input?: unknown;
  output?: unknown;
  [key: string]: unknown;
};
type Message = { role: "user" | "assistant"; parts: Array<Record<string, unknown>> };
type ClarificationSelection = { field: "trip" | "month" | "category"; choiceId: string; label: string };

function configured() {
  const localPreviewEnabled = isLocalPreviewEnabled();
  return process.env.MONEY_DEMO_APPLICATION_ID?.trim() === applicationId &&
    process.env.MONEY_DEMO_INDEX?.trim() === indexName &&
    Boolean(process.env.MONEY_DEMO_SEARCH_API_KEY?.trim()) &&
    process.env.MONEY_DEMO_AGENT_ID?.trim() === agentId &&
    (localPreviewEnabled || (
      process.env.MONEY_DEMO_SEARCH_RATE_LIMIT_VERIFIED === "true" &&
      process.env.MONEY_DEMO_GLOBAL_BUDGET_VERIFIED === "true" &&
      process.env.MONEY_DEMO_AGENT_TRANSPORT_VERIFIED === "true" &&
      process.env.MONEY_DEMO_AGENT_NATIVE_SEARCH_VERIFIED === "true" &&
      process.env.MONEY_DEMO_AGENT_INDEX_SCOPE_VERIFIED === "true" &&
      process.env.MONEY_DEMO_AGENT_RETENTION_VERIFIED === "true" &&
      process.env.MONEY_DEMO_AGENT_BUDGET_VERIFIED === "true"
    ));
}

function isLocalPreviewEnabled() {
  return process.env.NODE_ENV === "development" && process.env.MONEY_DEMO_LOCAL_UNCONTROLLED_PREVIEW === "true";
}

function allowedOrigin(request: Request, origin: string | null) {
  if (!origin) return true;
  const requestUrl = new URL(request.url);
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host") || requestUrl.host;
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || requestUrl.protocol.slice(0, -1);
  try {
    if (new URL(origin).origin === `${protocol}://${host}`) return true;
  } catch {
    return false;
  }
  return (process.env.MONEY_DEMO_ALLOWED_ORIGINS ?? "").split(",").map((item) => item.trim()).includes(origin);
}

function json(request: Request, body: unknown, status = 200, extra: Record<string, string> = {}) {
  const headers = new Headers({ "Cache-Control": "no-store", Vary: "Origin", ...extra });
  const origin = request.headers.get("origin");
  if (origin && allowedOrigin(request, origin)) headers.set("Access-Control-Allow-Origin", origin);
  return NextResponse.json(body, { status, headers });
}

function consumeRateLimit(request: Request) {
  const now = Date.now();
  for (const [key, value] of windows) if (value.expiresAt <= now) windows.delete(key);
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const current = windows.get(address) ?? { count: 0, expiresAt: now + 60_000 };
  if (current.count >= maxRequestsPerMinute) return false;
  if (!windows.has(address) && windows.size >= 5_000) windows.delete(windows.keys().next().value!);
  current.count += 1;
  windows.set(address, current);
  return true;
}

function normalizePart(value: unknown): ToolPart | Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid_agent_message");
  const part = value as Record<string, unknown>;
  if (typeof part.type !== "string") throw new Error("invalid_agent_message");
  if (!part.type.startsWith("tool-")) return part;
  const toolCallId = typeof part.toolCallId === "string" ? part.toolCallId : part.tool_call_id;
  if (typeof toolCallId !== "string" || !toolCallId) throw new Error("invalid_agent_message");
  const normalized = { ...part };
  delete normalized.tool_call_id;
  return { ...normalized, toolCallId } as ToolPart;
}

function assistantMessage(payload: unknown): Message {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("invalid_agent_response");
  const body = payload as Record<string, unknown>;
  const candidate = body.message && typeof body.message === "object" ? body.message as Record<string, unknown> : body;
  const rawParts = Array.isArray(candidate.parts) ? candidate.parts : (typeof candidate.type === "string" ? [candidate] : null);
  if (!rawParts) throw new Error("invalid_agent_response");
  return { role: "assistant", parts: rawParts.map(normalizePart) };
}

function toolName(part: ToolPart) {
  return part.type.slice("tool-".length);
}

function searchOutput(part: ToolPart) {
  const name = toolName(part);
  if (name !== "algolia_search_index" && !name.startsWith("algolia_search_index_")) return null;
  if (part.state !== "output-available") return null;
  const output = part.output;
  if (!output || typeof output !== "object" || Array.isArray(output)) return null;
  const value = output as Record<string, unknown>;
  const nested = value.result && typeof value.result === "object" ? value.result as Record<string, unknown> : value;
  if (!Array.isArray(nested.hits)) return null;
  return { input: part.input, hits: nested.hits, nbHits: nested.nbHits, exhaustiveNbHits: nested.exhaustiveNbHits };
}

async function runAgentSearch(inputValue: unknown, signal: AbortSignal) {
  if (!inputValue || typeof inputValue !== "object" || Array.isArray(inputValue)) throw new Error("invalid_search_response");
  const candidate = inputValue as Record<string, unknown>;
  const filters = candidate.filters && typeof candidate.filters === "object" && !Array.isArray(candidate.filters)
    ? Object.fromEntries(Object.entries(candidate.filters as Record<string, unknown>).filter(([, value]) => value !== null))
    : candidate.filters;
  const input = validateSearchInput({ ...candidate, filters });
  const url = `https://${applicationId}-dsn.algolia.net/1/indexes/${encodeURIComponent(indexName)}/query`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-algolia-application-id": applicationId,
      "x-algolia-api-key": process.env.MONEY_DEMO_SEARCH_API_KEY!.trim(),
    },
    body: JSON.stringify({ ...toAlgoliaRequest(input), hitsPerPage: 250 }),
    signal,
    cache: "no-store",
  });
  if (!response.ok) throw new Error(response.status === 429 ? "agent_rate_limited" : "agent_search_unavailable");
  const payload = await response.json() as { hits?: unknown; nbHits?: unknown; exhaustiveNbHits?: unknown };
  const hits = sanitizeAndSortHits(payload.hits, input.sort);
  const nbHits = Number(payload.nbHits);
  if (!Number.isSafeInteger(nbHits) || nbHits < 0) throw new Error("invalid_search_response");
  const safeHits = hits.map((hit) => ({
    objectID: hit.fixtureId,
    postedDay: Math.floor(Date.parse(`${hit.date}T00:00:00Z`) / 1_000),
    merchant: hit.merchant,
    category: hit.category,
    currency: hit.currency,
    amountMinor: hit.amountMinor,
  }));
  return { input, safeHits, nbHits, exhaustiveNbHits: payload.exhaustiveNbHits };
}

function promptContext(prompt: string) {
  const normalized = prompt.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("en-US");
  const tripMatches = publicTrips().filter((trip) => trip.aliases.some((alias) => {
    const value = alias.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("en-US");
    return value.length > 2 && normalized.includes(value);
  }));
  const months = [...monthNames].filter(([name]) => new RegExp(`\\b${name}\\b`, "i").test(normalized)).map(([, value]) => value);
  const resolution = tripMatches.length === 1 ? resolveTrip(tripMatches[0].tripKey) : null;
  const trip = resolution?.status === "resolved" ? resolution.trip : null;
  return { trip, month: months.length === 1 ? months[0] : null };
}

function matchInputToIndex(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  const value = input as Record<string, unknown>;
  return value.index === undefined || value.index === indexName;
}

function validateComponents(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("invalid_view_composition");
  const value = input as Record<string, unknown>;
  if (value.resultSetRef !== "current") throw new Error("invalid_view_composition");
  if (!Array.isArray(value.components) || value.components.length < 1 || value.components.length > 3) throw new Error("invalid_view_composition");
  const allowed = new Set(["filterChips", "matchSummary", "transactionTable"]);
  const unique = new Set(value.components);
  if (unique.size !== value.components.length || value.components.some((part) => typeof part !== "string" || !allowed.has(part))) throw new Error("invalid_view_composition");
  if (!unique.has("transactionTable")) throw new Error("invalid_view_composition");
  return value.components as string[];
}

async function completion(messages: Message[], conversationId: string, signal: AbortSignal) {
  const url = `https://${applicationId}.algolia.net/agent-studio/1/agents/${agentId}/completions?stream=true&compatibilityMode=ai-sdk-5&analytics=false&memory=false`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-algolia-application-id": applicationId,
      "x-algolia-api-key": process.env.MONEY_DEMO_SEARCH_API_KEY!.trim(),
    },
    body: JSON.stringify({ id: conversationId, messages }),
    signal,
    cache: "no-store",
  });
  if (!response.ok) throw new Error(response.status === 429 ? "agent_rate_limited" : "agent_unavailable");
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/event-stream")) return assistantMessage(await response.json());
  if (!response.body) throw new Error("invalid_agent_response");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const toolParts = new Map<string, ToolPart>();
  const parts: Array<Record<string, unknown>> = [];
  let currentText: Record<string, unknown> | null = null;
  let buffer = "";
  let byteCount = 0;

  const consumeEvent = (event: string) => {
    const data = event.split(/\r?\n/).filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trimStart()).join("\n");
    if (!data || data === "[DONE]") return;
    let chunk: Record<string, unknown>;
    try { chunk = JSON.parse(data) as Record<string, unknown>; } catch { throw new Error("invalid_agent_response"); }
    if (chunk.type === "error") throw new Error("agent_unavailable");
    if (chunk.type === "text-start" && typeof chunk.id === "string") {
      currentText = { type: "text", text: "", state: "streaming", id: chunk.id };
      parts.push(currentText);
      return;
    }
    if (chunk.type === "text-delta" && typeof chunk.delta === "string") {
      if (!currentText) {
        currentText = { type: "text", text: "", state: "streaming" };
        parts.push(currentText);
      }
      currentText.text = String(currentText.text ?? "") + chunk.delta;
      return;
    }
    if (chunk.type === "text-end") {
      if (currentText) currentText.state = "done";
      currentText = null;
      return;
    }
    if (chunk.type === "tool-input-available" && typeof chunk.toolCallId === "string" && typeof chunk.toolName === "string") {
      const part: ToolPart = { type: `tool-${chunk.toolName}`, toolCallId: chunk.toolCallId, state: "input-available", input: chunk.input };
      toolParts.set(chunk.toolCallId, part);
      parts.push(part);
      return;
    }
    if (chunk.type === "tool-output-available" && typeof chunk.toolCallId === "string") {
      const part = toolParts.get(chunk.toolCallId);
      if (part) {
        part.state = "output-available";
        part.output = chunk.output;
        if (chunk.providerExecuted === true) part.providerExecuted = true;
      } else if (typeof chunk.toolName === "string") {
        const outputPart: ToolPart = { type: `tool-${chunk.toolName}`, toolCallId: chunk.toolCallId, state: "output-available", output: chunk.output, ...(chunk.providerExecuted === true ? { providerExecuted: true } : {}) };
        toolParts.set(chunk.toolCallId, outputPart);
        parts.push(outputPart);
      }
      return;
    }
    if (typeof chunk.type === "string" && chunk.type.startsWith("tool-") && chunk.toolCallId) {
      const part = normalizePart(chunk) as ToolPart;
      if (part.state === "output-available") toolParts.set(part.toolCallId!, part);
      else if (part.state === "input-available") toolParts.set(part.toolCallId!, part);
      parts.push(part);
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    byteCount += value.byteLength;
    if (byteCount > maxAgentResponseBytes) {
      await reader.cancel();
      throw new Error("invalid_agent_response");
    }
    buffer += decoder.decode(value, { stream: true });
    const events = buffer.split(/\r?\n\r?\n/);
    buffer = events.pop() ?? "";
    for (const event of events) consumeEvent(event);
  }
  buffer += decoder.decode();
  if (buffer.trim()) consumeEvent(buffer);
  if (!parts.length) throw new Error("invalid_agent_response");
  return { role: "assistant" as const, parts };
}

function withDeadline<T>(operation: Promise<T>, deadlineAt: number, controller: AbortController) {
  const remaining = deadlineAt - Date.now();
  if (remaining <= 0) {
    controller.abort();
    const error = new Error("agent_timeout");
    error.name = "AbortError";
    return Promise.reject(error);
  }
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise<T>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      const error = new Error("agent_timeout");
      error.name = "AbortError";
      reject(error);
    }, remaining);
  });
  return Promise.race([operation, deadline]).finally(() => clearTimeout(timer));
}

function tripOutput(name: string) {
  const resolved = resolveTrip(name);
  if (resolved.status === "no_match") return { status: "no_match", choices: resolved.choices };
  const { tripKey, tripLabel, dateFrom, dateThrough } = resolved.trip;
  return { status: "resolved", trip: { tripKey, tripLabel, dateFrom, dateThrough } };
}

function clarificationChoices(field: string, choiceIds: string[]) {
  const trips = publicTrips();
  const categories = publicCategories();
  return choiceIds.map((id) => {
    const trip = trips.find((item) => item.tripKey === id);
    if (trip) return { id, label: trip.tripLabel };
    const category = categories.find((item) => item.id === id);
    if (category) return { id, label: category.label };
    const month = [...monthNames].find(([, value]) => value === id);
    if (month) return { id, label: `${month[0][0].toLocaleUpperCase("en-US")}${month[0].slice(1)} 2026` };
    return null;
  }).filter((value): value is { id: string; label: string } => value !== null);
}

function validateClarificationSelection(value: unknown, prompt: string): ClarificationSelection | null {
  if (value === undefined) return null;
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("invalid_clarification_choice");
  const candidate = value as Record<string, unknown>;
  if (Object.keys(candidate).some((key) => key !== "field" && key !== "choiceId") ||
    (candidate.field !== "trip" && candidate.field !== "month" && candidate.field !== "category") ||
    typeof candidate.choiceId !== "string") throw new Error("invalid_clarification_choice");
  const field = candidate.field;
  const choiceId = candidate.choiceId;
  const choices = clarificationChoices(field, [choiceId]);
  if (choices.length !== 1) throw new Error("invalid_clarification_choice");
  if (field === "month") {
    const normalized = prompt.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("en-US");
    const mentionedMonths = [...monthNames].filter(([name]) => new RegExp(`\\b${name}\\b`, "i").test(normalized)).map(([, month]) => month);
    if (mentionedMonths.length < 2 || !mentionedMonths.includes(choiceId)) throw new Error("invalid_clarification_choice");
  }
  return { field, choiceId, label: choices[0].label };
}

function clarificationPrompt(field: string, choices: Array<{ id: string; label: string }>) {
  const context = field === "trip" ? "Which sample trip did you mean?" : field === "month" ? "Which month in 2026 should I use?" : "Which category should I use?";
  return choices.length ? `${context} Select a choice to continue.` : "I couldn't match that request to the sample ledger. Try the Cancún trip or a month from June through November 2026.";
}

function validClarificationChoices(field: string, choiceIds: unknown[]) {
  const allowed = field === "trip"
    ? new Set(publicTrips().map((trip) => trip.tripKey))
    : field === "month"
      ? new Set([...monthNames.values()])
      : new Set(publicCategories().map((category) => category.id));
  return choiceIds.every((id) => typeof id === "string" && allowed.has(id));
}

export async function OPTIONS(request: Request) {
  const origin = request.headers.get("origin");
  if (!allowedOrigin(request, origin)) return json(request, { error: "origin_not_allowed" }, 403);
  return new Response(null, { status: 204, headers: {
    "Access-Control-Allow-Origin": origin || new URL(request.url).origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Max-Age": "600",
    "Cache-Control": "no-store",
    Vary: "Origin",
  } });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!allowedOrigin(request, origin)) return json(request, { error: "origin_not_allowed" }, 403);
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > maxBodyBytes) return json(request, { error: "request_too_large" }, 413);
  if (!configured()) return json(request, { error: "agent_not_configured" }, 503);
  if (!isLocalPreviewEnabled() && !consumeRateLimit(request)) return json(request, { error: "rate_limited" }, 429, { "Retry-After": "60" });

  const controller = new AbortController();
  const deadlineAt = Date.now() + timeoutMs;
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  request.signal.addEventListener("abort", () => controller.abort(), { once: true });
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > maxBodyBytes) return json(request, { error: "request_too_large" }, 413);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return json(request, { error: "invalid_request" }, 400); }
    if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((key) => key !== "query" && key !== "choice")) return json(request, { error: "invalid_request" }, 400);
    const input = body as Record<string, unknown>;
    if (typeof input.query !== "string") return json(request, { error: "invalid_request" }, 400);
    let prompt: string;
    try { prompt = validateSearchInput({ query: input.query, filters: {}, sort: "date_asc" }).query; }
    catch { return json(request, { error: "invalid_request" }, 400); }
    if (!prompt) return json(request, { error: "invalid_request" }, 400);
    let choice: ClarificationSelection | null;
    try { choice = validateClarificationSelection(input.choice, prompt); }
    catch { return json(request, { error: "invalid_request" }, 400); }

    const conversationId = `alg_cnv_${randomUUID()}`;
    const selectedInstruction = choice?.field === "month"
      ? `Search every transaction in the selected month ${choice.label} (${choice.choiceId}) with an empty keyword query and the complete month date range. Ignore any other month mentioned in the original request.`
      : choice?.field === "trip"
        ? `Search only the selected allowlisted trip ${choice.label} (${choice.choiceId}) with an empty keyword query and its date context. Ignore any unresolved destination in the original request.`
        : choice?.field === "category"
          ? `Search every transaction in the selected category ${choice.label} (${choice.choiceId}) with an empty keyword query and that exact category filter.`
          : "";
    const agentPrompt = choice
      ? `${prompt}\n\nThe visitor explicitly selected ${choice.field}: ${choice.label}. Apply this choice to the original request; it resolves the earlier clarification. ${selectedInstruction}`
      : prompt;
    const userMessage: Message = { role: "user", parts: [{ type: "text", text: agentPrompt }] };
    const messages: Message[] = [userMessage];
    const trace: string[] = [];
    const context = promptContext(prompt);
    if (choice?.field === "month") {
      context.month = choice.choiceId;
      trace.push(`Applied clarification → ${choice.label}`);
    }
    if (choice?.field === "trip") {
      const trip = publicTrips().find((item) => item.tripKey === choice.choiceId);
      const resolved = trip ? resolveTrip(trip.tripLabel) : null;
      if (!resolved || resolved.status !== "resolved") return json(request, { error: "invalid_request" }, 400);
      context.trip = resolved.trip;
      trace.push(`Applied clarification → ${resolved.trip.tripLabel}`);
    }
    if (choice?.field === "category") trace.push(`Applied clarification → ${choice.label}`);
    let nativeSearch: ReturnType<typeof searchOutput> = null;
    let components: string[] | null = null;
    let clarification: { text: string; field: string; choices: Array<{ id: string; label: string }> } | null = null;
    let resolutionConfirmed = choice?.field === "trip";
    let completed = false;
    let toolCount = 0;

    for (let turn = 0; turn < maxToolCalls; turn += 1) {
      const assistant = await withDeadline(completion(messages, conversationId, controller.signal), deadlineAt, controller);
      messages.push(assistant);
      const parts = assistant.parts as ToolPart[];
      for (const part of parts) {
        const result = searchOutput(part);
        if (result) {
          if (!matchInputToIndex(result.input)) throw new Error("agent_index_scope_violation");
          nativeSearch = result;
          const count = Number(result.nbHits);
          trace.push(`Searched Algolia → ${Number.isSafeInteger(count) && count >= 0 ? count : result.hits.length} hits`);
          continue;
        }
      }
      const pending = parts.filter((part) => part.type.startsWith("tool-") && part.state === "input-available");
      if (!pending.length) {
        completed = true;
        break;
      }
      for (const part of pending) {
        toolCount += 1;
        if (toolCount > maxToolCalls) throw new Error("agent_iteration_limit");
        const name = toolName(part);
        if (!part.toolCallId) throw new Error("invalid_agent_message");
        if (name === "resolve_demo_trip") {
          const value = part.input && typeof part.input === "object" ? part.input as Record<string, unknown> : {};
          if (typeof value.name !== "string" || value.name.length > 80) throw new Error("invalid_agent_tool_input");
          const resolved = resolveTrip(value.name);
          const output = tripOutput(value.name);
          if (resolved.status === "resolved") {
            resolutionConfirmed = true;
            trace.push(`Resolved trip → ${resolved.trip.tripLabel}`);
          }
          part.state = "output-available";
          part.output = output;
        } else if (name === "compose_view") {
          if (!nativeSearch) throw new Error("agent_composed_without_search");
          components = validateComponents(part.input);
          part.state = "output-available";
          part.output = { accepted: components };
        } else if (name === "preview_transaction_search") {
          const result = await withDeadline(runAgentSearch(part.input, controller.signal), deadlineAt, controller);
          nativeSearch = { input: { index: indexName }, hits: result.safeHits, nbHits: result.nbHits, exhaustiveNbHits: result.exhaustiveNbHits };
          part.state = "output-available";
          part.output = { resultSetRef: "current", hits: result.safeHits, nbHits: result.nbHits, exhaustiveNbHits: result.exhaustiveNbHits };
          trace.push(`Searched Algolia → ${result.nbHits} hits`);
        } else if (name === "request_clarification") {
          const value = part.input && typeof part.input === "object" ? part.input as Record<string, unknown> : {};
          if (typeof value.field !== "string" || !["trip", "month", "category"].includes(value.field) || !Array.isArray(value.choiceIds) || value.choiceIds.length > 12 || !validClarificationChoices(value.field, value.choiceIds)) throw new Error("invalid_agent_tool_input");
          const choices = clarificationChoices(value.field, value.choiceIds as string[]);
          clarification = { text: clarificationPrompt(value.field, choices), field: value.field, choices };
          trace.push(`Requested clarification → ${value.field}`);
          part.state = "output-available";
          part.output = { status: "clarification_required", field: value.field, choiceIds: value.choiceIds };
        } else {
          throw new Error("unexpected_agent_tool");
        }
      }
      if (clarification) break;
    }
    if (clarification) return json(request, { clarification, steps: trace.slice(0, 6) });
    if (!completed || !nativeSearch || !components) throw new Error("incomplete_agent_run");

    const hits = sanitizeAndSortHits(nativeSearch.hits, "date_asc");
    const nbHits = Number(nativeSearch.nbHits);
    if (!Number.isSafeInteger(nbHits) || nbHits < 0) throw new Error("invalid_search_response");
    if (context.trip && !resolutionConfirmed) throw new Error("agent_trip_not_resolved");
    const filters: MoneyDemoFilters = {};
    if (context.trip) filters.tripKey = context.trip.tripKey;
    if (context.month) filters.month = context.month;
    if (choice?.field === "category") filters.categoryId = choice.choiceId;
    if (filters.tripKey && filters.month) {
      const fixtureIds = new Set(context.trip?.transactionIds ?? []);
      const returnedIds = new Set(hits.map((hit) => hit.fixtureId));
      const [year, monthNumber] = filters.month.split("-").map(Number);
      const monthStart = new Date(Date.UTC(year, monthNumber - 1, 1)).toISOString().slice(0, 10);
      const monthEnd = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 10);
      const inRequestedMonth = hits.every((hit) => hit.date >= monthStart && hit.date < monthEnd);
      if (returnedIds.size !== fixtureIds.size || [...fixtureIds].some((id) => !returnedIds.has(id)) || !inRequestedMonth) throw new Error("agent_results_do_not_match_filters");
    } else if (filters.month) {
      const [year, monthNumber] = filters.month.split("-").map(Number);
      const monthStart = new Date(Date.UTC(year, monthNumber - 1, 1)).toISOString().slice(0, 10);
      const monthEnd = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 10);
      if (hits.some((hit) => hit.date < monthStart || hit.date >= monthEnd)) throw new Error("agent_results_do_not_match_filters");
    }
    if (filters.categoryId) {
      const category = publicCategories().find((item) => item.id === filters.categoryId);
      if (!category || hits.some((hit) => hit.category !== category.label)) throw new Error("agent_results_do_not_match_filters");
    }
    if (filters.tripKey && !filters.month) {
      const fixtureIds = new Set(context.trip?.transactionIds ?? []);
      if (hits.some((hit) => !fixtureIds.has(hit.fixtureId))) throw new Error("agent_results_do_not_match_filters");
    }
    const coverageComplete = hits.length === nbHits && nativeSearch.exhaustiveNbHits !== false;
    const currencies = new Set(hits.map((hit) => hit.currency));
    const sum = coverageComplete && currencies.size === 1 ? hits.reduce((total, hit) => total + hit.amountMinor, 0) : null;
    const totalMinor = sum !== null && Number.isSafeInteger(sum) ? sum : null;
    if (context.trip && context.month && hits.length === 8) {
      if (!coverageComplete || hits[0]?.merchant !== "Tally, Ho!" || totalMinor !== 95_289 || currencies.size !== 1 || hits[0]?.currency !== "USD") throw new Error("agent_example_checksum_mismatch");
    }
    trace.push(`Rendered ${components.join(", ")}`);
    return json(request, {
      title: context.trip ? `${context.trip.tripLabel} expenses` : "Generated transaction view",
      query: "",
      filters,
      hits,
      matchCount: nbHits,
      coverageComplete,
      totalMinor,
      currency: currencies.size === 1 ? hits[0]?.currency ?? null : null,
      steps: trace.slice(0, 6),
      components,
      sampleOnly: true,
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") return json(request, { error: "agent_timeout" }, 504);
    const code = error instanceof Error ? error.message : "agent_unavailable";
    if (code === "agent_rate_limited") return json(request, { error: "rate_limited" }, 429, { "Retry-After": "60" });
    if (code === "invalid_agent_message" || code === "invalid_agent_response" || code === "invalid_agent_tool_input" || code === "invalid_view_composition" || code === "invalid_search_response" || code === "agent_results_do_not_match_filters" || code === "agent_example_checksum_mismatch" || code === "agent_index_scope_violation" || code === "agent_composed_without_search" || code === "unexpected_agent_tool" || code === "agent_iteration_limit" || code === "incomplete_agent_run") {
      return json(request, { error: "agent_unavailable" }, 502);
    }
    return json(request, { error: "agent_unavailable" }, 503);
  } finally {
    clearTimeout(timeout);
  }
}
