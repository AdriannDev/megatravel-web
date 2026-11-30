import { type NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  if (
    (request.method === "GET" || request.method === "HEAD") &&
    request.nextUrl.pathname !== "/admin/login" &&
    !request.cookies.has("__Host-session")
  ) {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }

  return NextResponse.next();
}

export const config = { matcher: "/admin/:path*" };
