import { NextResponse } from "next/server";
import { ensureSchema,sql } from "@/lib/db";

export const dynamic="force-dynamic";

export async function GET(_request:Request,{params}:{params:Promise<{asset:string}>}) {
  const {asset}=await params;
  const key=asset==="logo"?"logo":asset==="app-icon"?"app_icon":null;
  if(!key)return new NextResponse(null,{status:404});
  try{
    await ensureSchema();
    const rows=await sql`SELECT value FROM site_settings WHERE key=${key} LIMIT 1`;
    if(!rows.length)return NextResponse.redirect(new URL("/cookforever-logo.webp",_request.url),302);
    const value=String(rows[0].value);
    const match=value.match(/^data:([^;]+);base64,(.+)$/);
    if(!match)return NextResponse.redirect(new URL("/cookforever-logo.webp",_request.url),302);
    return new NextResponse(Buffer.from(match[2],"base64"),{
      headers:{"Content-Type":match[1],"Cache-Control":"public, max-age=60, stale-while-revalidate=300"}
    });
  }catch(error){
    console.error("CookForever image asset:",error);
    return NextResponse.redirect(new URL("/cookforever-logo.webp",_request.url),302);
  }
}
