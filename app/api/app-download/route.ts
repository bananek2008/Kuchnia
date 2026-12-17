import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const response = await fetch("https://api.github.com/repos/bananek2008/Kuchnia/releases/latest", {
      headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      cache: "no-store"
    });
    if (!response.ok) return NextResponse.json({ available: false, version: null, versionCode: null }, { status: 200, headers: { "Cache-Control": "no-store" } });
    const release = await response.json();
    const asset = Array.isArray(release.assets) ? release.assets.find((item: { name?: string }) => item.name === "CookForever.apk") : null;
    const url = asset?.browser_download_url as string | undefined;
    const match = String(release.tag_name ?? "").match(/v(\d+)$/);
    const versionCode = match ? Number(match[1]) : null;
    const check = new URL(request.url).searchParams.has("check");
    if (check) return NextResponse.json({
      available: Boolean(url),
      version: release.tag_name ?? null,
      versionCode,
      publishedAt: release.published_at ?? null,
      downloadUrl: url ? "/api/app-download" : null
    }, { headers: { "Cache-Control": "no-store" } });
    if (!url) return NextResponse.json({ available: false, message: "Pierwszy podpisany instalator nie został jeszcze opublikowany." }, { status: 404 });
    return NextResponse.redirect(url, 302);
  } catch (error) {
    console.error("CookForever APK release lookup:", error);
    return NextResponse.json({ available: false }, { status: 503 });
  }
}
