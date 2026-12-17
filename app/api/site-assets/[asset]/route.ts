import { NextResponse } from "next/server";
import { ensureSchema, sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ asset:string }> }) {
  const { asset } = await params;
  const key = asset === "logo" ? "logo" : asset === "app-icon" ? "app_icon" : null;
  if (!key) return new NextResponse(null, { status:404 });
  try {
    await ensureSchema();
    const rows = await sql`SELECT value FROM site_settings WHERE key=${key} LIMIT 1`;
    const value = rows.length ? String(rows[0].value) : "/cookforever-logo.webp";
    if (value.startsWith("/")) {
      // Only allow static files from this project's public brand assets.
      if (value !== "/cookforever-logo.webp") return new NextResponse(null,{status:404});
      return NextResponse.redirect(new URL(value, request.url), 307);
    }
    const match = value.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return NextResponse.redirect(new URL("/cookforever-logo.webp", request.url), 307);
    return new NextResponse(Buffer.from(match[2],"base64"), {
      headers: { "Content-Type":match[1], "Cache-Control":"public, max-age=300, stale-while-revalidate=3600" }
    });
  } catch (error) {
    console.error("CookForever image asset:",error);
    return new NextResponse(null,{status:503});
  }
}
