import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// CookForever no longer serves a public website.
// The only public surface is the JSON/API backend used by the native Android app.
export function middleware(_request: NextRequest) {
  return NextResponse.json(
    { error: 'Not found' },
    { status: 404, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } }
  );
}

export const config = {
  matcher: ['/((?!api/).*)'],
};
