import "server-only";

import postgres, { type Sql } from "postgres";
import {
  adminCaseSchema,
  type AdminCase,
} from "./admin-case-schema";

let sqlClient: Sql | null = null;

function getSqlClient() {
  if (sqlClient) return sqlClient;

  const databaseUrl = process.env.SUPABASE_DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("Chưa cấu hình SUPABASE_DATABASE_URL.");
  }

  sqlClient = postgres(databaseUrl, {
    ssl: "require",
    max: 10,
    idle_timeout: 20,
    connect_timeout: 10,
  });
  return sqlClient;
}

function parseCases(rows: { data: unknown }[]): AdminCase[] {
  return rows.map((row) => adminCaseSchema.parse(row.data));
}

export async function getServerCases(): Promise<AdminCase[]> {
  const sql = getSqlClient();
  const rows = await sql<{ data: unknown }[]>`
    select data
    from public.cases
    order by created_at asc
  `;
  return parseCases(rows);
}

export async function saveServerCases(cases: AdminCase[]) {
  const parsed = cases.map((item) => adminCaseSchema.parse(item));
  const ids = parsed.map((item) => item.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error("ID vụ án phải là duy nhất.");
  }

  const sql = getSqlClient();
  await sql.begin(async (tx) => {
    for (const item of parsed) {
      await tx`
        insert into public.cases (id, code, title, status, deleted_at, data)
        values (
          ${item.id},
          ${item.code},
          ${item.title},
          ${item.status},
          ${item.deletedAt ?? null},
          ${tx.json(item)}
        )
        on conflict (id) do update set
          code = excluded.code,
          title = excluded.title,
          status = excluded.status,
          deleted_at = excluded.deleted_at,
          data = excluded.data
      `;
    }
  });
}

export async function upsertServerCase(caseData: AdminCase) {
  const parsed = adminCaseSchema.parse(caseData);
  const sql = getSqlClient();
  await sql`
    insert into public.cases (id, code, title, status, deleted_at, data)
    values (
      ${parsed.id},
      ${parsed.code},
      ${parsed.title},
      ${parsed.status},
      ${parsed.deletedAt ?? null},
      ${sql.json(parsed)}
    )
    on conflict (id) do update set
      code = excluded.code,
      title = excluded.title,
      status = excluded.status,
      deleted_at = excluded.deleted_at,
      data = excluded.data
  `;
}

export async function softDeleteServerCase(id: string) {
  const sql = getSqlClient();
  const rows = await sql<{ data: unknown }[]>`
    select data
    from public.cases
    where id = ${id}
    limit 1
  `;
  if (rows.length === 0) return false;

  const parsed = adminCaseSchema.parse(rows[0].data);
  const deletedAt = new Date().toISOString();
  const updated = { ...parsed, deletedAt };

  await sql`
    update public.cases
    set
      status = ${updated.status},
      deleted_at = ${deletedAt},
      data = ${sql.json(updated)}
    where id = ${id}
  `;
  return true;
}
