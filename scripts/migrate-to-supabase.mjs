import { readFile } from "node:fs/promises";
import postgres from "postgres";

const databaseUrl = process.env.SUPABASE_DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "Thiếu SUPABASE_DATABASE_URL trong .env.",
  );
}

const sql = postgres(databaseUrl, {
  ssl: "require",
  max: 1,
  connect_timeout: 10,
});

try {
  await sql.file(
    new URL("../supabase/migrations/202612180001_create_cases.sql", import.meta.url),
  );
  await sql.file(
    new URL("../supabase/migrations/202612180002_create_feedback.sql", import.meta.url),
  );
  await sql.file(
    new URL("../supabase/migrations/202612180003_create_stats_and_coop.sql", import.meta.url),
  );

  const source = JSON.parse(
    await readFile(
      new URL("../data/admin-cases.json", import.meta.url),
      "utf8",
    ),
  );

  if (!Array.isArray(source)) {
    throw new Error("data/admin-cases.json phải chứa một mảng vụ án.");
  }

  await sql.begin(async (tx) => {
    for (const item of source) {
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

  console.log(`Đã migrate ${source.length} vụ án lên Supabase.`);
} finally {
  await sql.end({ timeout: 5 });
}
