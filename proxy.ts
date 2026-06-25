import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Defense-in-depth gate: anonymous users hitting an app route are bounced to "/",
 * which renders the Google sign-in screen. The root path is intentionally allowed
 * so the sign-in screen itself can render. API routes do their own session checks.
 */
export function proxy(request: NextRequest) {
  const hasSession = getSessionCookie(request);

  if (!hasSession) {
    const signInUrl = new URL("/", request.url);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/record/:path*", "/memories/:path*", "/family-tree/:path*", "/design-system/:path*"],
};
