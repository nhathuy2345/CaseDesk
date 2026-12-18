import { NextResponse } from "next/server";
import { z } from "zod";
import type { Rank } from "@/data/case";
import { getSupabaseSql } from "@/lib/supabase-sql";

export const dynamic = "force-dynamic";

export type CaseStatsRecord = {
  totalSolved: number;
  ranks: Record<Rank, number>;
  wrongByStep: Record<string, number>;
};

const EMPTY_STATS: CaseStatsRecord = {
  totalSolved: 0,
  ranks: { S: 0, A: 0, B: 0, C: 0 },
  wrongByStep: {},
};

let ensuredPromise: Promise<void> | null = null;

async function ensureCaseStatsTable() {
  if (!ensuredPromise) {
    const sql = getSupabaseSql();
    ensuredPromise = sql`
      create table if not exists public.case_stats (
        slug text primary key,
        total_solved integer not null default 0,
        ranks jsonb not null default '{"S":0,"A":0,"B":0,"C":0}'::jsonb,
        wrong_by_step jsonb not null default '{}'::jsonb,
        updated_at timestamptz not null default now()
      )
    `.then(() => undefined);
  }
  return ensuredPromise;
}

function parseJsonObject<T>(value: unknown, fallback: T): T {
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  if (typeof value === "object" && value !== null) {
    return value as T;
  }
  return fallback;
}

const postSchema = z.object({
  slug: z.string().min(1).max(120),
  rank: z.enum(["S", "A", "B", "C"]),
  wrongSteps: z.array(z.number().int().min(0).max(20)).optional(),
});

export async function GET(request: Request) {
  try {
    await ensureCaseStatsTable();
    const sql = getSupabaseSql();
    const url = new URL(request.url);
    const slug = url.searchParams.get("slug");

    if (slug) {
      const rows = await sql<
        { total_solved: number; ranks: unknown; wrong_by_step: unknown }[]
      >`
        select total_solved, ranks, wrong_by_step
        from public.case_stats
        where slug = ${slug}
        limit 1
      `;
      if (rows.length === 0) {
        return NextResponse.json({ stats: EMPTY_STATS });
      }
      const row = rows[0];
      return NextResponse.json({
        stats: {
          totalSolved: Number(row.total_solved ?? 0),
          ranks: parseJsonObject<Record<Rank, number>>(row.ranks, EMPTY_STATS.ranks),
          wrongByStep: parseJsonObject<Record<string, number>>(row.wrong_by_step, {}),
        },
      });
    }

    const rows = await sql<
      { slug: string; total_solved: number; ranks: unknown; wrong_by_step: unknown }[]
    >`
      select slug, total_solved, ranks, wrong_by_step
      from public.case_stats
    `;

    const statsBySlug: Record<string, CaseStatsRecord> = {};
    for (const row of rows) {
      statsBySlug[row.slug] = {
        totalSolved: Number(row.total_solved ?? 0),
        ranks: parseJsonObject<Record<Rank, number>>(row.ranks, EMPTY_STATS.ranks),
        wrongByStep: parseJsonObject<Record<string, number>>(row.wrong_by_step, {}),
      };
    }
    return NextResponse.json({ statsBySlug });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Không thể đọc thống kê.",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu thống kê không hợp lệ." }, { status: 400 });
  }

  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload thống kê không hợp lệ." }, { status: 400 });
  }

  const { slug, rank, wrongSteps = [] } = parsed.data;

  try {
    await ensureCaseStatsTable();
    const sql = getSupabaseSql();

    const updated = await sql.begin(async (tx) => {
      const existing = await tx<
        { total_solved: number; ranks: unknown; wrong_by_step: unknown }[]
      >`
        select total_solved, ranks, wrong_by_step
        from public.case_stats
        where slug = ${slug}
        for update
      `;

      const current: CaseStatsRecord =
        existing.length > 0
          ? {
              totalSolved: Number(existing[0].total_solved ?? 0),
              ranks: parseJsonObject<Record<Rank, number>>(
                existing[0].ranks,
                { S: 0, A: 0, B: 0, C: 0 },
              ),
              wrongByStep: parseJsonObject<Record<string, number>>(
                existing[0].wrong_by_step,
                {},
              ),
            }
          : {
              totalSolved: 0,
              ranks: { S: 0, A: 0, B: 0, C: 0 },
              wrongByStep: {},
            };

      current.totalSolved += 1;
      current.ranks[rank] = (current.ranks[rank] ?? 0) + 1;
      for (const step of wrongSteps) {
        const key = String(step);
        current.wrongByStep[key] = (current.wrongByStep[key] ?? 0) + 1;
      }

      await tx`
        insert into public.case_stats (slug, total_solved, ranks, wrong_by_step, updated_at)
        values (
          ${slug},
          ${current.totalSolved},
          ${JSON.stringify(current.ranks)}::jsonb,
          ${JSON.stringify(current.wrongByStep)}::jsonb,
          now()
        )
        on conflict (slug) do update set
          total_solved = excluded.total_solved,
          ranks = excluded.ranks,
          wrong_by_step = excluded.wrong_by_step,
          updated_at = now()
      `;

      return current;
    });

    return NextResponse.json({ stats: updated });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Không thể lưu thống kê.",
      },
      { status: 500 },
    );
  }
}
