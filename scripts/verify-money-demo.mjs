import { readFileSync } from "node:fs";
import nextEnv from "@next/env";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const sourceRecords = JSON.parse(readFileSync(new URL("../data/money-search/algolia-records.json", import.meta.url), "utf8"));
const context = JSON.parse(readFileSync(new URL("../data/money-search/trip-context.json", import.meta.url), "utf8"));

const applicationId = required("MONEY_DEMO_APPLICATION_ID");
const searchKey = required("MONEY_DEMO_SEARCH_API_KEY");
const index = required("MONEY_DEMO_INDEX");
const expectedApplicationId = "OKF83BFQS4";
const expectedIndex = "transactions";

if (applicationId !== expectedApplicationId || index !== expectedIndex) {
  throw new Error(`Read-only verification is allowlisted to ${expectedApplicationId}/${expectedIndex}.`);
}

const base = `https://${applicationId}-dsn.algolia.net`;
const recordsById = new Map(sourceRecords.map((record) => [record.objectID, record]));
const expectedIds = new Set(recordsById.keys());

async function search(body) {
  const result = await fetch(`${base}/1/indexes/${encodeURIComponent(index)}/query`, {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "x-algolia-application-id": applicationId,
      "x-algolia-api-key": searchKey,
    },
    body: JSON.stringify({ analytics: false, ...body }),
  });
  if (!result.ok) throw new Error(`Algolia search verification failed with HTTP ${result.status}.`);
  return result.json();
}

const all = await search({
  query: "",
  page: 0,
  hitsPerPage: 250,
  attributesToRetrieve: ["objectID", "transactionId", "postedDay", "merchant", "currency", "amountMinor", "tripKey", "category"],
});
const allHits = all.hits ?? [];
if (all.nbHits !== sourceRecords.length || allHits.length !== sourceRecords.length) {
  throw new Error(`Expected ${sourceRecords.length} fixture records in the dedicated demo index; received ${allHits.length} of ${all.nbHits ?? "unknown"}.`);
}
const unexpectedIds = allHits.map((hit) => hit.objectID).filter((id) => !expectedIds.has(id));
const seenIds = new Set(allHits.map((hit) => hit.objectID));
if (unexpectedIds.length || seenIds.size !== expectedIds.size || [...expectedIds].some((id) => !seenIds.has(id))) {
  throw new Error("The synthetic tenant's visible object IDs do not exactly match the expected fixture.");
}

const trip = context.trips[0];
const augustFrom = Math.floor(Date.UTC(2026, 7, 1) / 1000);
const septemberFrom = Math.floor(Date.UTC(2026, 8, 1) / 1000);
const tripResult = await search({
  query: "",
  page: 0,
  hitsPerPage: 250,
  facetFilters: [[`tripKey:${trip.tripKey}`]],
  numericFilters: [`postedDay >= ${augustFrom}`, `postedDay < ${septemberFrom}`],
  attributesToRetrieve: ["objectID", "transactionId", "postedDay", "merchant", "currency", "amountMinor", "tripKey"],
});
const hits = tripResult.hits ?? [];
const expectedTripIds = new Set(trip.transactionIds);
if (tripResult.nbHits !== expectedTripIds.size || hits.length !== expectedTripIds.size || hits.some((hit) => !expectedTripIds.has(hit.transactionId) || hit.tripKey !== trip.tripKey) || new Set(hits.map((hit) => hit.transactionId)).size !== expectedTripIds.size) {
  throw new Error("The exact trip and August filters did not return the expected membership.");
}
hits.sort((left, right) => left.postedDay - right.postedDay || left.objectID.localeCompare(right.objectID));
if (hits[0]?.merchant !== "Tally, Ho!" || hits.some((hit) => hit.currency !== trip.currency || !Number.isSafeInteger(hit.amountMinor))) {
  throw new Error("The chronological first merchant or signed integer currency data did not match the fixture.");
}
const sum = hits.reduce((total, hit) => total + hit.amountMinor, 0);
if (sum !== trip.expectedAmountMinor) throw new Error(`Expected fixture checksum ${trip.expectedAmountMinor} cents; received ${sum}.`);

const augustResult = await search({
  query: "",
  page: 0,
  hitsPerPage: 250,
  numericFilters: [`postedDay >= ${augustFrom}`, `postedDay < ${septemberFrom}`],
  attributesToRetrieve: ["objectID", "transactionId", "tripKey", "category"],
});
const augustHits = augustResult.hits ?? [];
if (augustResult.nbHits !== augustHits.length) throw new Error("August date filtering returned incomplete coverage.");
if (!augustHits.some((hit) => hit.tripKey === undefined && hit.transactionId === "f17e0000-0000-4000-8000-000000000199")) {
  throw new Error("The unrelated August rail fare was not visible without the trip filter.");
}
if (!["Rent", "Groceries"].every((category) => augustHits.some((hit) => hit.category === category && hit.tripKey === undefined))) {
  throw new Error("August-only results did not include the rent and groceries negative controls.");
}

console.log(`Read-only verification passed for ${applicationId}/${index}: ${allHits.length} synthetic records; Cancún trip + August: ${hits.length} hits, ${sum} USD cents; August alone: ${augustHits.length} hits including unrelated rail, rent, and groceries.`);

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment value: ${name}`);
  return value;
}
