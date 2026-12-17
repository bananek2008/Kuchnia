import { NextResponse } from "next/server";
import { ensureSchema, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSchema();
    const rows = await sql`SELECT key,value FROM site_settings WHERE key IN ('logo','app_icon')`;
    const settings = Object.fromEntries(rows.map(row=>[String(row.key),String(row.value)]));
    return NextResponse.json({logo:settings.logo??null,appIcon:settings.app_icon??null},{
      headers:{"Cache-Control":"no-store, max-age=0"}
    });
  } catch (error) {
    console.error("CookForever site assets:",error);
    return NextResponse.json({logo:null,appIcon:null},{status:200,headers:{"Cache-Control":"no-store"}});
  }
}
