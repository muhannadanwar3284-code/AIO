import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Middleware runs on the Edge before any route handler.
 * For /experience routes, we confirm a Whop user token is present.
 * Full token verification happens inside the route itself (server component),
 * because the Whop SDK needs the Node.js runtime.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/experience")) {
    // Whop passes `token` as a query param when loading the iframe experience
    const token = request.nextUrl.searchParams.get("token");

    if (!token) {
      // No token → redirect to a friendly "access denied" page
      const url = request.nextUrl.clone();
      url.pathname = "/access-denied";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/experience/:path*"],
};
