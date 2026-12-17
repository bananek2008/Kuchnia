import { NextResponse } from "next/server";
import { ensureSchema, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSchema();
    const recipes = await sql`SELECT r.id,r.title,r.description,r.ingredients,r.steps,r.image_data AS image,c.name AS category FROM recipes r LEFT JOIN categories c ON c.id=r.category_id WHERE r.published=TRUE ORDER BY r.created_at DESC`;
    return NextResponse.json({ recipes });
  } catch (error) {
    console.error("CookForever recipes API:", error);
    return NextResponse.json({ recipes: [], error: "Baza przepisów jest chwilowo niedostępna." }, { status: 503 });
  }
}
