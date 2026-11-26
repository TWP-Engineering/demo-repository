import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

export async function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);

  if (!sessionCookie) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // TEMPORARY: calendar-preview added for local-only preview, remove before
    // this feature is ready to share (see src/app/calendar-preview/page.tsx).
    "/((?!$|checklist|driverinterface|reset-password|calendar-preview|api/auth|api/cron|api/public-documents|api/checklists|api/driver-app|sw\\.js|twp-safari-checklist\\.pdf|manifest.webmanifest|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico)$).*)",
  ],
};
