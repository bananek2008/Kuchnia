import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Brak DATABASE_URL. Podłącz bazę Neon do projektu Vercel.");
export const sql = postgres(url, { ssl: "require", max: 5, idle_timeout: 20 });

let initialized: Promise<void> | undefined;
export function ensureSchema() {
  initialized ??= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS categories (
      id BIGSERIAL PRIMARY KEY, name TEXT NOT NULL UNIQUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS recipes (
      id BIGSERIAL PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
      ingredients TEXT NOT NULL DEFAULT '', steps TEXT NOT NULL DEFAULT '',
      category_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
      published BOOLEAN NOT NULL DEFAULT FALSE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
  })();
  return initialized;
}
