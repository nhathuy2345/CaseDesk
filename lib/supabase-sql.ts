import "server-only";

import postgres, { type Sql } from "postgres";

const globalSql = globalThis as typeof globalThis & {
  __casedeskSql?: Sql;
};

export function getSupabaseSql(): Sql {
  if (globalSql.__casedeskSql) return globalSql.__casedeskSql;
  const databaseUrl = process.env.SUPABASE_DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("Chưa cấu hình SUPABASE_DATABASE_URL.");
  }
  globalSql.__casedeskSql = postgres(databaseUrl, {
    ssl: "require",
    max: 5,
    connect_timeout: 10,
  });
  return globalSql.__casedeskSql;
}
