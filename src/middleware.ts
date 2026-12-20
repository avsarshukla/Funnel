import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge middleware: cookie presence check ONLY.
 * Real session validation (hash lookup, expiry, isActive) happens in the
 * server component via getCurrentUser() — edge runtime has no Prisma client.
 *
 * Deliberately does NOT redirect /login → /dashboard: the login page does
 * that check server-side, which avoids the redirect-ping-pong that happened
 * when a revoked JWT was still "signature-valid" at the edge.
 */
export function middleware(req: NextRequest) {
  if (!req.cookies.get("pf_session")) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
