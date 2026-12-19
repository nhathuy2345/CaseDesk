import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getAnalyticsData,
  getAnalyticsDateKeys,
  recordAnalyticsEvent,
  type AnalyticsData,
} from "@/lib/analytics-store";
import { getServerCases } from "@/lib/server-case-store";

export const dynamic = "force-dynamic";

const eventSchema = z.discriminatedUnion("event", [
  z.object({
    event: z.literal("visit"),
    sessionId: z.string().min(1).max(160),
  }),
  z.object({
    event: z.literal("case_play"),
    slug: z.string().min(1).max(120),
  }),
  z.object({
    event: z.literal("case_solved"),
    slug: z.string().min(1).max(120),
    rank: z.enum(["S", "A", "B", "C"]),
  }),
]);

function normalizeCaseRanks(
  data: AnalyticsData,
  slug: string,
): Record<"S" | "A" | "B" | "C", number> {
  const ranks = data.caseRanks[slug];
  return {
    S: Number(ranks?.S ?? 0),
    A: Number(ranks?.A ?? 0),
    B: Number(ranks?.B ?? 0),
    C: Number(ranks?.C ?? 0),
  };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu thống kê không hợp lệ." }, { status: 400 });
  }

  const parsed = eventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Sự kiện thống kê không hợp lệ." }, { status: 400 });
  }

  try {
    const storageMode = await recordAnalyticsEvent(parsed.data);
    return NextResponse.json({ ok: true, storageMode });
  } catch {
    return NextResponse.json(
      { error: "Không thể ghi nhận thống kê." },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const { data, storageMode } = await getAnalyticsData();
    let titles: Record<string, string> = {};
    try {
      const cases = await getServerCases();
      titles = Object.fromEntries(cases.map((item) => [item.id, item.title]));
    } catch {
      // Analytics remains available even when the case database is unavailable.
    }

    const slugs = Array.from(
      new Set([
        ...Object.keys(data.casePlays),
        ...Object.keys(data.caseSolved),
        ...Object.keys(data.caseRanks),
      ]),
    );
    const cases = slugs.map((slug) => {
      const plays = Number(data.casePlays[slug] ?? 0);
      const solved = Number(data.caseSolved[slug] ?? 0);
      return {
        slug,
        title: titles[slug] ?? slug,
        plays,
        solved,
        completionRate: plays > 0 ? Math.round((solved / plays) * 100) : 0,
        ranks: normalizeCaseRanks(data, slug),
      };
    });

    const daily = getAnalyticsDateKeys().map((date) => ({
      date,
      visits: data.daily[date]?.visits ?? 0,
      plays: data.daily[date]?.plays ?? 0,
      solved: data.daily[date]?.solved ?? 0,
    }));

    return NextResponse.json({
      totalVisits: data.totalVisits,
      todayVisits: data.todayVisits,
      totalPlays: data.totalPlays,
      totalSolved: data.totalSolved,
      completionRate:
        data.totalPlays > 0
          ? Math.round((data.totalSolved / data.totalPlays) * 100)
          : 0,
      cases,
      daily,
      storageMode,
    });
  } catch {
    return NextResponse.json(
      { error: "Không thể tải dữ liệu thống kê." },
      { status: 500 },
    );
  }
}
