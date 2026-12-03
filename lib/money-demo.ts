import records from "@/data/money-search/algolia-records.json";
import tripContext from "@/data/money-search/trip-context.json";

type FixtureRecord = (typeof records)[number] & {
  tripKey?: string;
  tripLabel?: string;
};

export type MoneyDemoFilters = {
  tripKey?: string;
  month?: string;
  categoryId?: string;
  accountId?: string;
  currency?: string;
  minAmountMinor?: number;
  maxAmountMinor?: number;
};

export type MoneyDemoSearchInput = {
  query: string;
  filters: MoneyDemoFilters;
  sort: "date_asc" | "date_desc";
};

export type MoneyDemoHit = {
  fixtureId: string;
  date: string;
  merchant: string;
  category: string;
  currency: string;
  amountMinor: number;
};

export type Trip = (typeof tripContext.trips)[number];

const fixtureRecords = records as FixtureRecord[];
const trips = tripContext.trips as Trip[];
const categoryIds = new Set(fixtureRecords.map((record) => record.categoryId));
const accountIds = new Set(fixtureRecords.map((record) => record.canonicalAccountId));
const currencies = new Set(fixtureRecords.map((record) => record.currency));
const tripByKey = new Map(trips.map((trip) => [trip.tripKey, trip]));

export function normalizeName(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("en-US").trim();
}

export function resolveTrip(name: string) {
  const normalized = normalizeName(name);
  const exact = trips.filter((trip) => trip.aliases.some((alias) => normalizeName(alias) === normalized));
  if (exact.length === 1) return { status: "resolved" as const, trip: exact[0] };
  const partial = trips.filter((trip) => trip.aliases.some((alias) => normalizeName(alias).includes(normalized) || normalized.includes(normalizeName(alias))));
  if (partial.length === 1) return { status: "resolved" as const, trip: partial[0] };
  return { status: "no_match" as const, choices: partial.map(({ tripKey, tripLabel }) => ({ tripKey, tripLabel })) };
}

function monthBounds(month: string) {
  if (!/^2026-(0[6-9]|1[01])$/.test(month)) return null;
  const [year, monthNumber] = month.split("-").map(Number);
  const from = Math.floor(Date.UTC(year, monthNumber - 1, 1) / 1000);
  const through = Math.floor(Date.UTC(year, monthNumber, 1) / 1000);
  return { from, through };
}

export function validateSearchInput(value: unknown): MoneyDemoSearchInput {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Search request must be an object.");
  const input = value as Record<string, unknown>;
  if (Object.keys(input).some((key) => !["query", "filters", "sort"].includes(key))) throw new Error("Search request contains an unsupported field.");
  if (input.query !== undefined && typeof input.query !== "string") throw new Error("Search text must be a string.");
  const query = typeof input.query === "string" ? input.query.trim() : "";
  if (query.length > 120) throw new Error("Search text is too long.");
  if (input.filters !== undefined && (!input.filters || typeof input.filters !== "object" || Array.isArray(input.filters))) throw new Error("Filters must be an object.");
  const rawFilters = (input.filters ?? {}) as Record<string, unknown>;
  if (Object.keys(rawFilters).some((key) => !["tripKey", "month", "categoryId", "accountId", "currency", "minAmountMinor", "maxAmountMinor"].includes(key))) throw new Error("Filters contain an unsupported field.");
  const filters: MoneyDemoFilters = {};
  if (rawFilters.tripKey !== undefined) {
    if (typeof rawFilters.tripKey !== "string" || !tripByKey.has(rawFilters.tripKey)) throw new Error("Unknown trip filter.");
    filters.tripKey = rawFilters.tripKey;
  }
  if (rawFilters.month !== undefined) {
    if (typeof rawFilters.month !== "string" || !monthBounds(rawFilters.month)) throw new Error("Unknown month filter.");
    filters.month = rawFilters.month;
  }
  if (rawFilters.categoryId !== undefined) {
    if (typeof rawFilters.categoryId !== "string" || !categoryIds.has(rawFilters.categoryId)) throw new Error("Unknown category filter.");
    filters.categoryId = rawFilters.categoryId;
  }
  if (rawFilters.accountId !== undefined) {
    if (typeof rawFilters.accountId !== "string" || !accountIds.has(rawFilters.accountId)) throw new Error("Unknown account filter.");
    filters.accountId = rawFilters.accountId;
  }
  if (rawFilters.currency !== undefined) {
    if (typeof rawFilters.currency !== "string" || !currencies.has(rawFilters.currency)) throw new Error("Unknown currency filter.");
    filters.currency = rawFilters.currency;
  }
  for (const key of ["minAmountMinor", "maxAmountMinor"] as const) {
    const amount = rawFilters[key];
    if (amount !== undefined) {
      if (typeof amount !== "number" || !Number.isSafeInteger(amount) || Math.abs(amount) > 100_000_000) throw new Error(`${key} must be a bounded integer amount in minor units.`);
      filters[key] = Number(amount);
    }
  }
  if (filters.minAmountMinor !== undefined && filters.maxAmountMinor !== undefined && filters.minAmountMinor > filters.maxAmountMinor) throw new Error("Minimum amount must not exceed maximum amount.");
  const sort = input.sort === undefined ? "date_asc" : input.sort;
  if (sort !== "date_asc" && sort !== "date_desc") throw new Error("Unknown sort order.");
  return { query, filters, sort };
}

export function toAlgoliaRequest(input: MoneyDemoSearchInput) {
  const facetFilters: string[][] = [];
  const numericFilters: string[] = [];
  const { filters } = input;
  if (filters.tripKey) facetFilters.push([`tripKey:${filters.tripKey}`]);
  if (filters.categoryId) facetFilters.push([`categoryId:${filters.categoryId}`]);
  if (filters.accountId) facetFilters.push([`canonicalAccountId:${filters.accountId}`]);
  if (filters.currency) facetFilters.push([`currency:${filters.currency}`]);
  if (filters.month) {
    const bounds = monthBounds(filters.month)!;
    numericFilters.push(`postedDay >= ${bounds.from}`, `postedDay < ${bounds.through}`);
  }
  if (filters.tripKey && !filters.month) {
    const trip = tripByKey.get(filters.tripKey)!;
    const from = Math.floor(Date.parse(`${trip.dateFrom}T00:00:00Z`) / 1000);
    const through = Math.floor((Date.parse(`${trip.dateThrough}T00:00:00Z`) + 86_400_000) / 1000);
    numericFilters.push(`postedDay >= ${from}`, `postedDay < ${through}`);
  }
  if (filters.minAmountMinor !== undefined) numericFilters.push(`amountMinor >= ${filters.minAmountMinor}`);
  if (filters.maxAmountMinor !== undefined) numericFilters.push(`amountMinor <= ${filters.maxAmountMinor}`);
  return {
    query: input.query,
    page: 0,
    hitsPerPage: 250,
    analytics: false,
    clickAnalytics: false,
    attributesToRetrieve: ["objectID", "transactionId", "merchant", "category", "currency", "amountMinor", "postedDay"],
    ...(facetFilters.length ? { facetFilters } : {}),
    ...(numericFilters.length ? { numericFilters } : {}),
  };
}

export function sanitizeAndSortHits(rawHits: unknown, sort: MoneyDemoSearchInput["sort"]) {
  if (!Array.isArray(rawHits)) throw new Error("Search provider returned malformed hits.");
  const expectedById = new Map(fixtureRecords.map((record) => [record.objectID, record]));
  const hits: MoneyDemoHit[] = rawHits.map((raw) => {
    if (!raw || typeof raw !== "object") throw new Error("Search provider returned a malformed hit.");
    const hit = raw as Record<string, unknown>;
    if (typeof hit.objectID !== "string" || typeof hit.merchant !== "string" || typeof hit.category !== "string" || typeof hit.currency !== "string" || typeof hit.amountMinor !== "number" || !Number.isSafeInteger(hit.amountMinor) || typeof hit.postedDay !== "number" || !Number.isSafeInteger(hit.postedDay)) throw new Error("Search provider returned an invalid transaction hit.");
    const expected = expectedById.get(hit.objectID);
    if (!expected || hit.merchant !== expected.merchant || hit.category !== expected.category || hit.currency !== expected.currency || hit.amountMinor !== expected.amountMinor || hit.postedDay !== expected.postedDay) throw new Error("Search provider returned a record outside the verified synthetic fixture.");
    const date = new Date(Number(hit.postedDay) * 1000);
    if (!Number.isFinite(date.getTime())) throw new Error("Search provider returned an invalid transaction date.");
    return {
      fixtureId: hit.objectID,
      date: date.toISOString().slice(0, 10),
      merchant: hit.merchant.slice(0, 100),
      category: hit.category.slice(0, 60),
      currency: hit.currency.slice(0, 3),
      amountMinor: Number(hit.amountMinor),
    };
  });
  hits.sort((left, right) => {
    const date = left.date.localeCompare(right.date) * (sort === "date_asc" ? 1 : -1);
    return date || left.fixtureId.localeCompare(right.fixtureId);
  });
  return hits;
}

export function fixtureIndexRecords() {
  const tripMembership = new Map<string, Trip>();
  for (const trip of trips) for (const id of trip.transactionIds) tripMembership.set(id, trip);
  return fixtureRecords.map((record) => {
    const trip = tripMembership.get(record.transactionId);
    return { ...record, ...(trip ? { tripKey: trip.tripKey, tripLabel: trip.tripLabel } : {}) };
  });
}

export function publicCategories() {
  const labels = new Map<string, string>();
  for (const record of fixtureRecords) labels.set(record.categoryId, record.category);
  return [...labels].map(([id, label]) => ({ id, label })).sort((a, b) => a.label.localeCompare(b.label));
}

export function publicTrips() {
  return trips.map(({ tripKey, tripLabel, aliases, dateFrom, dateThrough }) => ({ tripKey, tripLabel, aliases, dateFrom, dateThrough }));
}
