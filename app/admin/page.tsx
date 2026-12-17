import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ensureSchema, sql } from "@/lib/db";
import AdminCenter from "./AdminCenter";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (session?.user?.email?.toLowerCase() !== "bartoszekyt79@gmail.com" ||
      (session.user as { role?: string }).role !== "admin") redirect("/logowanie");

  await ensureSchema();
  const recipeRows = await sql`
    SELECT r.id,r.title,r.description,r.ingredients,r.steps,r.published,r.image_data,
      r.prep_minutes,r.cook_minutes,r.servings,r.difficulty,
      COALESCE(array_agg(DISTINCT rc.category_id) FILTER (WHERE rc.category_id IS NOT NULL), ARRAY[]::bigint[]) AS category_ids,
      COALESCE(array_agg(DISTINCT c.name) FILTER (WHERE c.name IS NOT NULL), ARRAY[]::text[]) AS category_names
    FROM recipes r
    LEFT JOIN recipe_categories rc ON rc.recipe_id=r.id
    LEFT JOIN categories c ON c.id=rc.category_id
    GROUP BY r.id
    ORDER BY r.created_at DESC
  `;
  const categoryRows = await sql`SELECT id,name FROM categories ORDER BY name`;
  const recipeIds = recipeRows.map(row => Number(row.id));
  const stepRows = recipeIds.length
    ? await sql`SELECT id,recipe_id,step_number,description,(image_data IS NOT NULL) AS has_image FROM recipe_steps WHERE recipe_id=ANY(${recipeIds}::bigint[]) ORDER BY recipe_id,step_number`
    : [];
  const recipes = recipeRows.map(row => ({
    id: Number(row.id),
    title: row.title as string,
    description: row.description as string,
    ingredients: row.ingredients as string,
    published: Boolean(row.published),
    image: Boolean(row.image_data),
    prep_minutes: row.prep_minutes === null ? null : Number(row.prep_minutes),
    cook_minutes: row.cook_minutes === null ? null : Number(row.cook_minutes),
    servings: row.servings === null ? null : Number(row.servings),
    difficulty: row.difficulty as string | null,
    category_ids: (row.category_ids as (string|number)[]).map(Number),
    category_names: row.category_names as string[],
    steps: stepRows.filter(step => Number(step.recipe_id) === Number(row.id)).map(step => ({
      id: Number(step.id), description: step.description as string, hasImage: Boolean(step.has_image)
    })).length ? stepRows.filter(step => Number(step.recipe_id) === Number(row.id)).map(step => ({
      id: Number(step.id), description: step.description as string, hasImage: Boolean(step.has_image)
    })) : String(row.steps ?? "").split(/\r?\n/).map((description: string) => description.trim()).filter(Boolean).map((description: string) => ({description,hasImage:false}))
  }));
  const categories = categoryRows.map(row => ({ id: Number(row.id), name: row.name as string }));
  const brandingRows = await sql`SELECT key,value FROM site_settings WHERE key IN ('logo','app_icon')`;
  const branding = Object.fromEntries(brandingRows.map(row=>[String(row.key),String(row.value)]));

  return <AdminCenter categories={categories} recipes={recipes} email={session.user.email ?? ""}
    logoData={branding.logo ?? "/cookforever-logo.webp"} appIconData={branding.app_icon ?? "/cookforever-logo.webp"} />;
}
