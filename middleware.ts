import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// The public website is the APK installer only. App data and authentication
// remain available through /api; public Next pages are not exposed as a second web app.
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (
    pathname.startsWith('/api/') || pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico' || pathname === '/cookforever.svg' ||
    pathname === '/cookforever-logo.webp' || pathname === '/robots.txt' ||
    pathname === '/sitemap.xml'
  ) return NextResponse.next();
  if (pathname === '/' || pathname === '/pobierz') return NextResponse.next();
  return NextResponse.redirect(new URL('/', request.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
};
