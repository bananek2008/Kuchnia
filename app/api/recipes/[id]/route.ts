import { NextResponse } from "next/server";
import { ensureSchema,sql } from "@/lib/db";

export const dynamic="force-dynamic";

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const {id:raw}=await params;
  const id=Number(raw);
  if(!Number.isSafeInteger(id)||id<1)return NextResponse.json({error:"Not found"},{status:404});
  try {
    await ensureSchema();
    const rows=await sql`SELECT id,title,description,ingredients,image_data AS image,prep_minutes,cook_minutes,servings,difficulty
      FROM recipes WHERE id=${id} AND published=TRUE LIMIT 1`;
    if(!rows.length)return NextResponse.json({error:"Not found"},{status:404});
    const [steps,categories]=await Promise.all([
      sql`SELECT step_number,description,image_data AS image FROM recipe_steps WHERE recipe_id=${id} ORDER BY step_number`,
      sql`SELECT c.id,c.name FROM recipe_categories rc JOIN categories c ON c.id=rc.category_id WHERE rc.recipe_id=${id} ORDER BY c.name`
    ]);
    return NextResponse.json({recipe:{...rows[0],steps,categories}});
  }catch(error){
    console.error("Recipe detail API:",error);
    return NextResponse.json({error:"Recipe service unavailable"},{status:503});
  }
}
