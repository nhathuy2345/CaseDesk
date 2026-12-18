import { NextResponse } from "next/server";
import { z } from "zod";
import type { Clue, Rank } from "@/data/case";
import { getSupabaseSql } from "@/lib/supabase-sql";

export const dynamic = "force-dynamic";

type CoopRole = "ALL" | "FIELD" | "ARCHIVE";
type MemberMap = Record<string, { role: CoopRole; lastSeen: number }>;

let ensuredPromise: Promise<void> | null = null;

async function ensureCoopRoomsTable() {
  if (!ensuredPromise) {
    const sql = getSupabaseSql();
    ensuredPromise = sql`
      create table if not exists public.coop_rooms (
        room_code text primary key,
        slug text not null default '',
        pinned jsonb not null default '[]'::jsonb,
        current_step integer not null default 0,
        solved boolean not null default false,
        rank text,
        members jsonb not null default '{}'::jsonb,
        updated_at timestamptz not null default now()
      )
    `.then(() => undefined);
  }
  return ensuredPromise;
}

function parseJson<T>(value: unknown, fallback: T): T {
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

function pruneMembers(members: MemberMap): MemberMap {
  const cutoff = Date.now() - 25_000;
  const next: MemberMap = {};
  for (const [clientId, info] of Object.entries(members)) {
    if (info && typeof info.lastSeen === "number" && info.lastSeen >= cutoff) {
      next[clientId] = info;
    }
  }
  return next;
}

const postSchema = z.object({
  slug: z.string().min(1).max(120),
  clientId: z.string().min(1).max(80),
  role: z.enum(["ALL", "FIELD", "ARCHIVE"]).optional(),
  pinned: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        detail: z.string(),
      }),
    )
    .optional(),
  currentStep: z.number().int().min(0).max(20).optional(),
  solved: z.boolean().optional(),
  rank: z.enum(["S", "A", "B", "C"]).optional(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ roomCode: string }> },
) {
  const { roomCode } = await context.params;
  const url = new URL(request.url);
  const slug = url.searchParams.get("slug") ?? "";
  const clientId = url.searchParams.get("clientId") ?? "";
  const roleParam = url.searchParams.get("role");
  const role: CoopRole =
    roleParam === "FIELD" || roleParam === "ARCHIVE" ? roleParam : "ALL";

  try {
    await ensureCoopRoomsTable();
    const sql = getSupabaseSql();

    const room = await sql.begin(async (tx) => {
      const rows = await tx<
        {
          room_code: string;
          slug: string;
          pinned: unknown;
          current_step: number;
          solved: boolean;
          rank: Rank | null;
          members: unknown;
          updated_at: Date | string;
        }[]
      >`
        select room_code, slug, pinned, current_step, solved, rank, members, updated_at
        from public.coop_rooms
        where room_code = ${roomCode}
        for update
      `;

      const existing = rows[0];
      const members = pruneMembers(
        existing ? parseJson<MemberMap>(existing.members, {}) : {},
      );
      if (clientId) {
        members[clientId] = { role, lastSeen: Date.now() };
      }

      const nextSlug = existing?.slug || slug;
      const pinned = existing ? parseJson<Clue[]>(existing.pinned, []) : [];
      const currentStep = Number(existing?.current_step ?? 0);
      const solved = Boolean(existing?.solved);
      const rank = existing?.rank ?? undefined;

      await tx`
        insert into public.coop_rooms (room_code, slug, pinned, current_step, solved, rank, members, updated_at)
        values (
          ${roomCode},
          ${nextSlug},
          ${JSON.stringify(pinned)}::jsonb,
          ${currentStep},
          ${solved},
          ${rank ?? null},
          ${JSON.stringify(members)}::jsonb,
          now()
        )
        on conflict (room_code) do update set
          members = excluded.members,
          updated_at = now()
      `;

      return {
        roomCode,
        slug: nextSlug,
        pinned,
        currentStep,
        solved,
        rank,
        onlineCount: Math.max(1, Object.keys(members).length),
        roles: Object.values(members).map((m) => m.role),
        updatedAt: Date.now(),
      };
    });

    return NextResponse.json({ room });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Không thể đồng bộ phòng Co-op.",
      },
      { status: 500 },
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ roomCode: string }> },
) {
  const { roomCode } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ." }, { status: 400 });
  }

  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload Co-op không hợp lệ." }, { status: 400 });
  }

  const data = parsed.data;

  try {
    await ensureCoopRoomsTable();
    const sql = getSupabaseSql();

    const room = await sql.begin(async (tx) => {
      const rows = await tx<
        {
          slug: string;
          pinned: unknown;
          current_step: number;
          solved: boolean;
          rank: Rank | null;
          members: unknown;
        }[]
      >`
        select slug, pinned, current_step, solved, rank, members
        from public.coop_rooms
        where room_code = ${roomCode}
        for update
      `;

      const existing = rows[0];
      const members = pruneMembers(
        existing ? parseJson<MemberMap>(existing.members, {}) : {},
      );
      members[data.clientId] = {
        role: data.role ?? members[data.clientId]?.role ?? "ALL",
        lastSeen: Date.now(),
      };

      const nextSlug = existing?.slug || data.slug;
      const pinned =
        data.pinned !== undefined
          ? data.pinned
          : existing
            ? parseJson<Clue[]>(existing.pinned, [])
            : [];
      const existingStep = Number(existing?.current_step ?? 0);
      const currentStep =
        data.currentStep !== undefined && data.currentStep >= existingStep
          ? data.currentStep
          : existingStep;
      const solved =
        data.solved !== undefined ? data.solved : Boolean(existing?.solved);
      const rank =
        data.rank !== undefined ? data.rank : (existing?.rank ?? undefined);

      await tx`
        insert into public.coop_rooms (room_code, slug, pinned, current_step, solved, rank, members, updated_at)
        values (
          ${roomCode},
          ${nextSlug},
          ${JSON.stringify(pinned)}::jsonb,
          ${currentStep},
          ${solved},
          ${rank ?? null},
          ${JSON.stringify(members)}::jsonb,
          now()
        )
        on conflict (room_code) do update set
          slug = excluded.slug,
          pinned = excluded.pinned,
          current_step = excluded.current_step,
          solved = excluded.solved,
          rank = excluded.rank,
          members = excluded.members,
          updated_at = now()
      `;

      return {
        roomCode,
        slug: nextSlug,
        pinned,
        currentStep,
        solved,
        rank,
        onlineCount: Math.max(1, Object.keys(members).length),
        roles: Object.values(members).map((m) => m.role),
        updatedAt: Date.now(),
      };
    });

    return NextResponse.json({ room });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Không thể cập nhật phòng Co-op.",
      },
      { status: 500 },
    );
  }
}
