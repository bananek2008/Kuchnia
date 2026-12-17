import { NextResponse } from "next/server";
import { ensureSchema, sql } from "@/lib/db";

export const dynamic = "force-dynamic";
const DEFAULT_LOGO = "/cookforever-logo.webp";

export async function GET(request: Request) {
  try {
    await ensureSchema();
    const rows = await sql`SELECT key,value FROM site_settings WHERE key IN ('logo','app_icon')`;
    const settings = Object.fromEntries(rows.map(row=>[String(row.key),String(row.value)]));
    const absolute = (value: string | null | undefined) => {
      if (!value) return null;
      if (value.startsWith("/")) return new URL(value, request.url).toString();
      return value;
    };
    return NextResponse.json({
      logo: absolute(settings.logo) ?? new URL(DEFAULT_LOGO, request.url).toString(),
      appIcon: absolute(settings.app_icon) ?? new URL(DEFAULT_LOGO, request.url).toString(),
    }, { headers: { "Cache-Control":"no-store, max-age=0" } });
  } catch (error) {
    console.error("CookForever site assets:", error);
    return NextResponse.json({
      logo: new URL(DEFAULT_LOGO, request.url).toString(),
      appIcon: new URL(DEFAULT_LOGO, request.url).toString(),
    }, { status:200, headers:{"Cache-Control":"no-store"} });
  }
}
