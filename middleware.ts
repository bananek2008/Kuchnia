import { NextRequest, NextResponse } from "next/server";

// Public pages, account routes, recipes and the administrator console all
// belong to the same CookForever website. Authentication and authorization
// are enforced by Better Auth on the relevant server routes.
export function middleware(_request: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
