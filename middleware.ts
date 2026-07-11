import { NextRequest, NextResponse } from "next/server";

// Simple password gate for /admin routes using a signed cookie.
// For production, consider Supabase Auth with an `is_admin` claim instead.
export function middleware(req: NextRequest) {
  const isAdminRoute = req.nextUrl.pathname.startsWith("/admin");
  const isLoginRoute = req.nextUrl.pathname === "/admin/login";

  if (isAdminRoute && !isLoginRoute) {
    const session = req.cookies.get("admin_session")?.value;
    if (session !== process.env.ADMIN_SESSION_SECRET) {
      const loginUrl = new URL("/admin/login", req.url);
      return NextResponse.redirect(loginUrl);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
