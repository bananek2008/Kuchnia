import { NextResponse } from "next/server";
import { ensureSchema, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSchema();
    const recipes = await sql`
      SELECT r.id,r.title,r.description,r.ingredients,r.image_data AS image,
        r.prep_minutes,r.cook_minutes,r.servings,r.difficulty,
        COALESCE(string_agg(DISTINCT c.name, ', '), '') AS category
      FROM recipes r
      LEFT JOIN recipe_categories rc ON rc.recipe_id=r.id
      LEFT JOIN categories c ON c.id=rc.category_id
      WHERE r.published=TRUE
      GROUP BY r.id
      ORDER BY r.created_at DESC
    `;
    return NextResponse.json({ recipes });
  } catch (error) {
    console.error("CookForever recipes API:", error);
    return NextResponse.json({ recipes: [], error: "Baza przepisów jest chwilowo niedostępna." }, { status: 503 });
  }
}
