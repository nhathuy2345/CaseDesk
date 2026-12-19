import "server-only";

import { promises as fs } from "node:fs";
import path from "node:path";

export type AnalyticsRank = "S" | "A" | "B" | "C";

export type AnalyticsData = {
  totalVisits: number;
  todayVisits: number;
  totalPlays: number;
  totalSolved: number;
  casePlays: Record<string, number>;
  caseSolved: Record<string, number>;
  caseRanks: Record<string, Record<AnalyticsRank, number>>;
  daily: Record<
    string,
    { visits: number; plays: number; solved: number }
  >;
  seen?: Record<string, boolean>;
};

export type AnalyticsEvent =
  | { event: "visit"; sessionId: string }
  | { event: "case_play"; slug: string }
  | { event: "case_solved"; slug: string; rank: AnalyticsRank };

export type AnalyticsStorageMode = "redis" | "local";

const EMPTY_ANALYTICS: AnalyticsData = {
  totalVisits: 0,
  todayVisits: 0,
  totalPlays: 0,
  totalSolved: 0,
  casePlays: {},
  caseSolved: {},
  caseRanks: {},
  daily: {},
};

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "casedesk-analytics.json");
let memoryData: AnalyticsData | null = null;
let localWriteQueue = Promise.resolve();

function cloneData(data: AnalyticsData): AnalyticsData {
  return JSON.parse(JSON.stringify(data)) as AnalyticsData;
}

function normalizeData(value: unknown): AnalyticsData {
  if (!value || typeof value !== "object") return cloneData(EMPTY_ANALYTICS);
  const raw = value as Partial<AnalyticsData>;
  return {
    totalVisits: Number(raw.totalVisits ?? 0),
    todayVisits: 0,
    totalPlays: Number(raw.totalPlays ?? 0),
    totalSolved: Number(raw.totalSolved ?? 0),
    casePlays:
      raw.casePlays && typeof raw.casePlays === "object"
        ? (raw.casePlays as Record<string, number>)
        : {},
    caseSolved:
      raw.caseSolved && typeof raw.caseSolved === "object"
        ? (raw.caseSolved as Record<string, number>)
        : {},
    caseRanks:
      raw.caseRanks && typeof raw.caseRanks === "object"
        ? (raw.caseRanks as Record<string, Record<AnalyticsRank, number>>)
        : {},
    daily:
      raw.daily && typeof raw.daily === "object"
        ? (raw.daily as AnalyticsData["daily"])
        : {},
    seen:
      raw.seen && typeof raw.seen === "object"
        ? (raw.seen as Record<string, boolean>)
        : {},
  };
}

async function readLocalData(): Promise<AnalyticsData> {
  if (memoryData) return cloneData(memoryData);
  try {
    const text = await fs.readFile(DATA_FILE, "utf8");
    memoryData = normalizeData(JSON.parse(text));
  } catch {
    memoryData = cloneData(EMPTY_ANALYTICS);
  }
  return cloneData(memoryData);
}

async function writeLocalData(data: AnalyticsData): Promise<void> {
  memoryData = cloneData(data);
  localWriteQueue = localWriteQueue.then(async () => {
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
    } catch {
      // The in-memory copy remains available if the filesystem is read-only.
    }
  });
  await localWriteQueue;
}

function getDateKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function addDays(dateKey: string, offset: number) {
  const [year, month, day] = dateKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + offset));
  return date.toISOString().slice(0, 10);
}

function redisUrl() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

async function redisCommand(command: unknown[]): Promise<unknown> {
  const config = redisUrl();
  if (!config) throw new Error("Redis chưa được cấu hình.");
  const response = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Redis trả về ${response.status}.`);
  const payload = (await response.json()) as { result?: unknown; error?: string };
  if (payload.error) throw new Error(payload.error);
  return payload.result;
}

function parseRedisArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

function redisHashToRecord(value: unknown): Record<string, number> {
  const values = parseRedisArray(value);
  const result: Record<string, number> = {};
  for (let index = 0; index + 1 < values.length; index += 2) {
    result[values[index]] = Number(values[index + 1] ?? 0);
  }
  return result;
}

function redisDailyToRecord(value: unknown): AnalyticsData["daily"] {
  const values = parseRedisArray(value);
  const result: AnalyticsData["daily"] = {};
  for (let index = 0; index + 1 < values.length; index += 2) {
    const [date, field] = values[index].split(":");
    if (!date || !field) continue;
    result[date] ??= { visits: 0, plays: 0, solved: 0 };
    if (field === "visits" || field === "plays" || field === "solved") {
      result[date][field] = Number(values[index + 1] ?? 0);
    }
  }
  return result;
}

async function readRedisData(dateKey: string): Promise<AnalyticsData> {
  const [totals, casePlays, caseSolved, caseRanks, daily] = await Promise.all([
    redisCommand(["HGETALL", "casedesk:analytics:totals"]),
    redisCommand(["HGETALL", "casedesk:analytics:case_plays"]),
    redisCommand(["HGETALL", "casedesk:analytics:case_solved"]),
    redisCommand(["HGETALL", "casedesk:analytics:ranks"]),
    redisCommand(["HGETALL", "casedesk:analytics:daily"]),
  ]);

  const totalMap = redisHashToRecord(totals);
  const dailyMap = redisDailyToRecord(daily);
  const ranksBySlug: Record<
    string,
    Record<AnalyticsRank, number>
  > = {};
  for (const [key, value] of Object.entries(redisHashToRecord(caseRanks))) {
    const [slug, rank] = key.split(":");
    if (!slug || !rank) continue;
    ranksBySlug[slug] ??= { S: 0, A: 0, B: 0, C: 0 };
    if (rank === "S" || rank === "A" || rank === "B" || rank === "C") {
      ranksBySlug[slug][rank] = value;
    }
  }

  return {
    totalVisits: totalMap.totalVisits ?? 0,
    todayVisits: dailyMap[dateKey]?.visits ?? 0,
    totalPlays: totalMap.totalPlays ?? 0,
    totalSolved: totalMap.totalSolved ?? 0,
    casePlays: redisHashToRecord(casePlays),
    caseSolved: redisHashToRecord(caseSolved),
    caseRanks: ranksBySlug,
    daily: dailyMap,
  };
}

async function writeRedisEvent(
  event: AnalyticsEvent,
  dateKey: string,
): Promise<void> {
  if (event.event === "visit") {
    const script = `
      if redis.call("SISMEMBER", KEYS[1], ARGV[1]) == 1 then
        return 0
      end
      redis.call("SADD", KEYS[1], ARGV[1])
      redis.call("HINCRBY", KEYS[2], "totalVisits", 1)
      redis.call("HINCRBY", KEYS[3], ARGV[2] .. ":visits", 1)
      return 1
    `;
    await redisCommand([
      "EVAL",
      script,
      "3",
      `casedesk:analytics:visitors:${dateKey}`,
      "casedesk:analytics:totals",
      "casedesk:analytics:daily",
      event.sessionId,
      dateKey,
    ]);
    return;
  }

  if (event.event === "case_play") {
    const script = `
      redis.call("HINCRBY", KEYS[1], ARGV[1], 1)
      redis.call("HINCRBY", KEYS[2], "totalPlays", 1)
      redis.call("HINCRBY", KEYS[3], ARGV[2] .. ":plays", 1)
      return 1
    `;
    await redisCommand([
      "EVAL",
      script,
      "3",
      "casedesk:analytics:case_plays",
      "casedesk:analytics:totals",
      "casedesk:analytics:daily",
      event.slug,
      dateKey,
    ]);
    return;
  }

  const script = `
    redis.call("HINCRBY", KEYS[1], ARGV[1], 1)
    redis.call("HINCRBY", KEYS[2], "totalSolved", 1)
    redis.call("HINCRBY", KEYS[3], ARGV[1] .. ":" .. ARGV[2], 1)
    redis.call("HINCRBY", KEYS[4], ARGV[3] .. ":solved", 1)
    return 1
  `;
  await redisCommand([
    "EVAL",
    script,
    "4",
    "casedesk:analytics:case_solved",
    "casedesk:analytics:totals",
    "casedesk:analytics:ranks",
    "casedesk:analytics:daily",
    event.slug,
    event.rank,
    dateKey,
  ]);
}

async function writeLocalEvent(
  event: AnalyticsEvent,
  dateKey: string,
): Promise<void> {
  const data = await readLocalData();
  data.daily[dateKey] ??= { visits: 0, plays: 0, solved: 0 };

  if (event.event === "visit") {
    const seenKey = `seen:${dateKey}:${event.sessionId}`;
    data.seen ??= {};
    if (data.seen[seenKey]) return;
    data.seen[seenKey] = true;
    data.totalVisits += 1;
    data.daily[dateKey].visits += 1;
  } else if (event.event === "case_play") {
    data.casePlays[event.slug] = (data.casePlays[event.slug] ?? 0) + 1;
    data.totalPlays += 1;
    data.daily[dateKey].plays += 1;
  } else {
    data.caseSolved[event.slug] = (data.caseSolved[event.slug] ?? 0) + 1;
    data.totalSolved += 1;
    data.daily[dateKey].solved += 1;
    data.caseRanks[event.slug] ??= { S: 0, A: 0, B: 0, C: 0 };
    data.caseRanks[event.slug][event.rank] += 1;
  }
  await writeLocalData(data);
}

export async function recordAnalyticsEvent(
  event: AnalyticsEvent,
): Promise<AnalyticsStorageMode> {
  const dateKey = getDateKey();
  if (redisUrl()) {
    try {
      await writeRedisEvent(event, dateKey);
      return "redis";
    } catch {
      // Fall through to the local persistent/in-memory store.
    }
  }
  await writeLocalEvent(event, dateKey);
  return "local";
}

export async function getAnalyticsData(): Promise<{
  data: AnalyticsData;
  storageMode: AnalyticsStorageMode;
}> {
  const dateKey = getDateKey();
  if (redisUrl()) {
    try {
      const data = await readRedisData(dateKey);
      return { data, storageMode: "redis" };
    } catch {
      // Fall through to the local persistent/in-memory store.
    }
  }
  const data = await readLocalData();
  data.todayVisits = data.daily[dateKey]?.visits ?? 0;
  return { data, storageMode: "local" };
}

export function getAnalyticsDateKeys(): string[] {
  const today = getDateKey();
  return Array.from({ length: 7 }, (_, index) =>
    addDays(today, index - 6),
  );
}
