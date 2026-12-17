import { NextResponse } from "next/server";
import { ensureSchema, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSchema();
    const rows=await sql`
      SELECT c.id,c.name,COUNT(DISTINCT r.id)::int AS recipe_count
      FROM categories c
      LEFT JOIN recipe_categories rc ON rc.category_id=c.id
      LEFT JOIN recipes r ON r.id=rc.recipe_id AND r.published=TRUE
      GROUP BY c.id
      HAVING COUNT(DISTINCT r.id)>0
      ORDER BY c.name
    `;
    return NextResponse.json({categories:rows});
  } catch(error) {
    console.error("CookForever categories API:",error);
    return NextResponse.json({categories:[]},{status:503});
  }
}
