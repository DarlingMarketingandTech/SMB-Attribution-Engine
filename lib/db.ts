import { sql } from '@vercel/postgres'

export async function initDb() {
  await sql`
    CREATE TABLE IF NOT EXISTS sessions (
      id          TEXT PRIMARY KEY,
      ga4_token   TEXT,
      touchpoints JSONB,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    )
  `
}

export async function upsertSession(
  id: string,
  data: { ga4Token?: string; touchpoints?: object },
) {
  await sql`
    INSERT INTO sessions (id, ga4_token, touchpoints)
    VALUES (
      ${id},
      ${data.ga4Token ?? null},
      ${data.touchpoints ? JSON.stringify(data.touchpoints) : null}
    )
    ON CONFLICT (id) DO UPDATE
      SET ga4_token   = COALESCE(EXCLUDED.ga4_token,   sessions.ga4_token),
          touchpoints = COALESCE(EXCLUDED.touchpoints, sessions.touchpoints)
  `
}

export async function getSession(id: string) {
  const result = await sql`SELECT * FROM sessions WHERE id = ${id}`
  return result.rows[0] ?? null
}
