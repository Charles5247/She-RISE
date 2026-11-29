import { NextRequest, NextResponse } from "next/server";

/**
 * Enforces the two-deployment separation described in the build prompt:
 * one Vercel/Render deployment serves participants at sherise.com with
 * NEXT_PUBLIC_APP_SURFACE=participant, a second serves admins at
 * sherise-admin.com with NEXT_PUBLIC_APP_SURFACE=admin. Locally/preview
 * (surface="both") everything is reachable so you can demo both sides.
 * Both deployments serve the public landing page at /.
 */
export function proxy(req: NextRequest) {
  const surface = process.env.NEXT_PUBLIC_APP_SURFACE;
  const { pathname } = req.nextUrl;

  const isAdminPath = pathname.startsWith("/admin");
  const isTrainerPath =
    pathname === "/trainer" || pathname.startsWith("/trainer/");
  const isSponsorPath = pathname.startsWith("/sponsor");
  const isStaffPath = isAdminPath || isTrainerPath || isSponsorPath;
  const isApiAdminPath = pathname.startsWith("/api/admin");
  const isApiStaffPath =
    isApiAdminPath ||
    (pathname.startsWith("/api/trainer/") &&
      !pathname.startsWith("/api/trainer/chat/")) ||
    pathname.startsWith("/api/sponsor/dashboard");
  const isChatPath = pathname.startsWith("/trainer-chat/");
  const isMarketingOrApp =
    !isChatPath &&
    !isStaffPath &&
    !pathname.startsWith("/api/") &&
    !pathname.startsWith("/_next");

  if (surface === "participant" && (isStaffPath || isApiStaffPath)) {
    return NextResponse.rewrite(new URL("/404", req.url));
  }

  if (
    surface === "admin" &&
    isMarketingOrApp &&
    pathname !== "/" &&
    pathname !== "/demo/dashboard" &&
    pathname !== "/inbox" &&
    pathname !== "/refer" &&
    pathname !== "/community"
  ) {
    // Staff deployment: protected participant app routes bounce to admin login.
    return NextResponse.redirect(new URL("/admin/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon|opengraph-image|twitter-image|robots.txt|sitemap.xml|icons/|sponsors/|manifest.json|sw.js).*)",
  ],
};
