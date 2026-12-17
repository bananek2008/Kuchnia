import { NextResponse } from "next/server";
import { ensureSchema, sql } from "@/lib/db";

export const dynamic = "force-dynamic";
const DEFAULT_BRAND_ASSET = "https://cookforever-pl.vercel.app/cookforever-logo.webp";

export async function GET() {
  try {
    await ensureSchema();
    const rows = await sql`SELECT key,value FROM site_settings WHERE key IN ('logo','app_icon')`;
    const settings = Object.fromEntries(rows.map(row=>[String(row.key),String(row.value)]));
    return NextResponse.json({
      logo: settings.logo ?? DEFAULT_BRAND_ASSET,
      appIcon: settings.app_icon ?? DEFAULT_BRAND_ASSET
    }, { headers: { "Cache-Control": "no-store, max-age=0" } });
  } catch (error) {
    console.error("CookForever site assets:", error);
    return NextResponse.json({
      logo: DEFAULT_BRAND_ASSET,
      appIcon: DEFAULT_BRAND_ASSET
    }, { status: 200, headers: { "Cache-Control": "no-store" } });
  }
}
