import { NextResponse, type NextRequest } from "next/server";
import { serverEnv } from "@/env/server";

// Temporarily disabled - manual edits/deletes on expeditions are being
// protected from being overwritten by a sync run. Restore the
// syncExpeditionsFromSheet() call below to re-enable.
export async function GET(request: NextRequest) {
  const secret = request.nextUrl.searchParams.get("secret");
  if (!serverEnv.CRON_SECRET || secret !== serverEnv.CRON_SECRET) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  return NextResponse.json({ ok: false, error: "Expedition sync is temporarily disabled." }, { status: 503 });
}
