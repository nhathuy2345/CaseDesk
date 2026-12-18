import "server-only";

import postgres, { type Sql } from "postgres";

export type FeedbackRecord = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt: string;
};

let sqlClient: Sql | null = null;

function getSqlClient() {
  if (sqlClient) return sqlClient;
  const databaseUrl = process.env.SUPABASE_DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("Chưa cấu hình SUPABASE_DATABASE_URL.");
  }
  sqlClient = postgres(databaseUrl, {
    ssl: "require",
    max: 5,
    connect_timeout: 10,
  });
  return sqlClient;
}

export async function createFeedback(input: {
  name: string;
  email: string;
  topic: string;
  message: string;
}) {
  const sql = getSqlClient();
  await sql`
    insert into public.feedback (name, email, topic, message)
    values (
      ${input.name},
      ${input.email},
      ${input.topic},
      ${input.message}
    )
  `;
}

export async function listFeedback(limit = 50): Promise<FeedbackRecord[]> {
  const sql = getSqlClient();
  const rows = await sql<
    {
      id: string | number;
      name: string;
      email: string;
      topic: string;
      message: string;
      created_at: Date | string;
    }[]
  >`
    select id, name, email, topic, message, created_at
    from public.feedback
    order by created_at desc
    limit ${limit}
  `;

  return rows.map((row) => ({
    id: String(row.id),
    name: row.name,
    email: row.email,
    topic: row.topic,
    message: row.message,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
  }));
}
