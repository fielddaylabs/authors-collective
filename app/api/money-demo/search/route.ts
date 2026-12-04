import { NextResponse } from "next/server";
import { publicCategories, publicTrips, sanitizeAndSortHits, toAlgoliaRequest, validateSearchInput } from "@/lib/money-demo";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const timeoutMs = 5_000;
const maxBodyBytes = 8_192;
const maxRequestsPerMinute = 30;
const allowedDemoApplicationId = "OKF83BFQS4";
const allowedDemoIndex = "transactions";
const windows = new Map<string, { count: number; expiresAt: number }>();

function configured() {
  const applicationId = process.env.MONEY_DEMO_APPLICATION_ID?.trim() ?? "";
  const searchKey = process.env.MONEY_DEMO_SEARCH_API_KEY?.trim() ?? "";
  const index = process.env.MONEY_DEMO_INDEX?.trim() ?? "";
  const localPreviewEnabled = process.env.NODE_ENV === "development" && process.env.MONEY_DEMO_LOCAL_UNCONTROLLED_PREVIEW === "true";
  return Boolean(
    applicationId === allowedDemoApplicationId &&
    searchKey &&
    index === allowedDemoIndex &&
    (localPreviewEnabled || (
      process.env.MONEY_DEMO_SEARCH_RATE_LIMIT_VERIFIED === "true" &&
      process.env.MONEY_DEMO_GLOBAL_BUDGET_VERIFIED === "true"
    )),
  );
}

function localPreviewEnabled() {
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
  return (process.env.MONEY_DEMO_ALLOWED_ORIGINS ?? "").split(",").map((value) => value.trim()).includes(origin);
}

function response(request: Request, body: unknown, status = 200, extra: Record<string, string> = {}) {
  const headers = new Headers({ "Cache-Control": "no-store", Vary: "Origin", ...extra });
  const origin = request.headers.get("origin");
  if (origin && allowedOrigin(request, origin)) headers.set("Access-Control-Allow-Origin", origin);
  return NextResponse.json(body, { status, headers });
}

function consumeRateLimit(request: Request) {
  // Defense in depth only; the verified edge/key limit is a separate publish gate.
  const now = Date.now();
  for (const [key, value] of windows) if (value.expiresAt <= now) windows.delete(key);
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const address = forwarded || request.headers.get("x-real-ip") || "unknown";
  const current = windows.get(address) ?? { count: 0, expiresAt: now + 60_000 };
  if (current.count >= maxRequestsPerMinute) return false;
  if (!windows.has(address) && windows.size >= 5_000) windows.delete(windows.keys().next().value!);
  current.count += 1;
  windows.set(address, current);
  return true;
}

async function search(body: unknown, signal: AbortSignal) {
  const input = validateSearchInput(body);
  const applicationId = process.env.MONEY_DEMO_APPLICATION_ID!.trim();
  const index = process.env.MONEY_DEMO_INDEX!.trim();
  const url = `https://${applicationId}-dsn.algolia.net/1/indexes/${encodeURIComponent(index)}/query`;
  const result = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-algolia-application-id": applicationId,
      "x-algolia-api-key": process.env.MONEY_DEMO_SEARCH_API_KEY!.trim(),
    },
    body: JSON.stringify(toAlgoliaRequest(input)),
    signal,
    cache: "no-store",
  });
  if (!result.ok) throw new Error(result.status === 429 ? "rate_limited" : "search_unavailable");
  const payload = await result.json() as { hits?: unknown; nbHits?: unknown; exhaustiveNbHits?: unknown };
  const hits = sanitizeAndSortHits(payload.hits, input.sort);
  const nbHits = Number(payload.nbHits);
  if (!Number.isSafeInteger(nbHits) || nbHits < 0) throw new Error("invalid_search_response");
  const complete = hits.length === nbHits && payload.exhaustiveNbHits !== false;
  const currencies = new Set(hits.map((hit) => hit.currency));
  const computedTotal = complete && currencies.size === 1 ? hits.reduce((sum, hit) => sum + hit.amountMinor, 0) : null;
  const totalMinor = computedTotal !== null && Number.isSafeInteger(computedTotal) ? computedTotal : null;
  return { hits, matchCount: nbHits, coverageComplete: complete, totalMinor, currency: currencies.size === 1 ? hits[0]?.currency ?? null : null };
}

export async function OPTIONS(request: Request) {
  const origin = request.headers.get("origin");
  if (!allowedOrigin(request, origin)) return response(request, { error: "origin_not_allowed" }, 403);
  return new Response(null, { status: 204, headers: {
    "Access-Control-Allow-Origin": origin || new URL(request.url).origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Max-Age": "600",
    "Cache-Control": "no-store",
    Vary: "Origin",
  } });
}

export async function GET(request: Request) {
  const origin = request.headers.get("origin");
  if (!allowedOrigin(request, origin)) return response(request, { error: "origin_not_allowed" }, 403);
  const agentReady = configured() &&
    process.env.MONEY_DEMO_AGENT_ID?.trim() === "ba36635d-bfc3-489f-8ca7-d22d136f9419" &&
    (localPreviewEnabled() || (
      process.env.MONEY_DEMO_AGENT_TRANSPORT_VERIFIED === "true" &&
      process.env.MONEY_DEMO_AGENT_NATIVE_SEARCH_VERIFIED === "true" &&
      process.env.MONEY_DEMO_AGENT_INDEX_SCOPE_VERIFIED === "true" &&
      process.env.MONEY_DEMO_AGENT_RETENTION_VERIFIED === "true" &&
      process.env.MONEY_DEMO_AGENT_BUDGET_VERIFIED === "true"
    ));
  return response(request, { searchReady: configured(), agentReady, sampleOnly: true, categories: publicCategories(), trips: publicTrips() });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!allowedOrigin(request, origin)) return response(request, { error: "origin_not_allowed" }, 403);
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > maxBodyBytes) return response(request, { error: "request_too_large" }, 413);
  if (!configured()) return response(request, { error: "search_not_configured" }, 503);
  if (!localPreviewEnabled() && !consumeRateLimit(request)) return response(request, { error: "rate_limited" }, 429, { "Retry-After": "60" });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  request.signal.addEventListener("abort", () => controller.abort(), { once: true });
  try {
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > maxBodyBytes) return response(request, { error: "request_too_large" }, 413);
    let body: unknown;
    try { body = JSON.parse(rawBody); } catch { return response(request, { error: "invalid_request" }, 400); }
    return response(request, await search(body, controller.signal));
  } catch (error) {
    if ((error as Error).name === "AbortError") return response(request, { error: "search_timeout" }, 504);
    const message = error instanceof Error ? error.message : "search_unavailable";
    const invalidRequest = /request|filter|month|trip|amount|sort|category|account|currency|text|object|unsupported|unknown/i.test(message);
    if (invalidRequest) return response(request, { error: "invalid_request" }, 400);
    if (message === "rate_limited") return response(request, { error: "rate_limited" }, 429, { "Retry-After": "60" });
    const safeError = message === "invalid_search_response" ? message : "search_unavailable";
    return response(request, { error: safeError }, 503);
  } finally {
    clearTimeout(timeout);
  }
}
