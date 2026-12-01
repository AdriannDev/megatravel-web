import { type NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, validateSessionToken } from "./lib/auth/session";

export async function proxy(request: NextRequest) {
  if (
    (request.method === "GET" || request.method === "HEAD") &&
    request.nextUrl.pathname !== "/admin/login"
  ) {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    if (!token || (await validateSessionToken(token)) === null) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  return NextResponse.next();
}

export const config = { matcher: "/admin/:path*" };
