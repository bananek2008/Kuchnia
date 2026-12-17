import postgres from "postgres";

const url = process.env.DATABASE_URL;
export const sql = postgres(url ?? "postgres://placeholder:placeholder@localhost:5432/placeholder", { ssl: "require", max: 5, max_lifetime: 60, idle_timeout: 20 });

let initialized: Promise<void> | undefined;
export function ensureSchema() {
  if (!url) throw new Error("Neon nie jest jeszcze podłączony: brak DATABASE_URL w zmiennych Vercel.");
  initialized ??= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS categories (
      id BIGSERIAL PRIMARY KEY, name TEXT NOT NULL UNIQUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS recipes (
      id BIGSERIAL PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
      ingredients TEXT NOT NULL DEFAULT '', steps TEXT NOT NULL DEFAULT '',
      category_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
      published BOOLEAN NOT NULL DEFAULT FALSE, image_data TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`ALTER TABLE recipes ADD COLUMN IF NOT EXISTS image_data TEXT`;
  })().catch((error) => { initialized = undefined; throw error; });
  return initialized;
}
