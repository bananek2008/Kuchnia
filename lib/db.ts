import postgres from "postgres";

const url = process.env.DATABASE_URL;
export const sql = postgres(url ?? "postgres://placeholder:placeholder@localhost:5432/placeholder", {
  ssl: url ? "require" : false,
  max: 5,
  max_lifetime: 60,
  idle_timeout: 20,
});

let initialized: Promise<void> | undefined;

export function ensureSchema() {
  if (!url) throw new Error("Brak DATABASE_URL. Połącz Neon z projektem CookForever.");
  initialized ??= (async () => {
    await sql`CREATE TABLE IF NOT EXISTS categories (
      id BIGSERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS recipes (
      id BIGSERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      ingredients TEXT NOT NULL DEFAULT '',
      steps TEXT NOT NULL DEFAULT '',
      category_id BIGINT REFERENCES categories(id) ON DELETE SET NULL,
      published BOOLEAN NOT NULL DEFAULT FALSE,
      image_data TEXT,
      prep_minutes integer,
      cook_minutes integer,
      servings numeric,
      difficulty text,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`ALTER TABLE recipes ADD COLUMN IF NOT EXISTS image_data TEXT`;
    await sql`ALTER TABLE recipes ADD COLUMN IF NOT EXISTS prep_minutes integer`;
    await sql`ALTER TABLE recipes ADD COLUMN IF NOT EXISTS cook_minutes integer`;
    await sql`ALTER TABLE recipes ADD COLUMN IF NOT EXISTS servings numeric`;
    await sql`ALTER TABLE recipes ADD COLUMN IF NOT EXISTS difficulty text`;
    await sql`CREATE TABLE IF NOT EXISTS recipe_categories (
      recipe_id BIGINT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
      category_id BIGINT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      PRIMARY KEY(recipe_id,category_id)
    )`;
    await sql`INSERT INTO recipe_categories(recipe_id,category_id)
      SELECT id,category_id FROM recipes WHERE category_id IS NOT NULL ON CONFLICT DO NOTHING`;
    await sql`CREATE INDEX IF NOT EXISTS recipe_categories_category_idx ON recipe_categories(category_id)`;
    await sql`CREATE TABLE IF NOT EXISTS recipe_steps (
      id BIGSERIAL PRIMARY KEY,
      recipe_id BIGINT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
      step_number integer NOT NULL,
      description text NOT NULL,
      image_data text,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(recipe_id,step_number)
    )`;
    await sql`CREATE INDEX IF NOT EXISTS recipe_steps_recipe_idx ON recipe_steps(recipe_id,step_number)`;
    await sql`CREATE TABLE IF NOT EXISTS recipe_translations (
      recipe_id BIGINT NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
      language_code text NOT NULL,
      title text NOT NULL,
      description text NOT NULL DEFAULT '',
      ingredients text NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY(recipe_id,language_code)
    )`;
    await sql`CREATE TABLE IF NOT EXISTS site_settings (
      key text PRIMARY KEY,
      value text NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
  })().catch((error) => { initialized = undefined; throw error; });
  return initialized;
}
