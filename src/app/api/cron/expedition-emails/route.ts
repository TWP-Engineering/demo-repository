import { NextResponse, type NextRequest } from "next/server";
import { serverEnv } from "@/env/server";
import { checkAndSendExpeditionEmails } from "@/lib/expedition-email-alerts";

export async function GET(request: NextRequest) {
  const secret = request.nextUrl.searchParams.get("secret");
  if (!serverEnv.CRON_SECRET || secret !== serverEnv.CRON_SECRET) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const result = await checkAndSendExpeditionEmails();
  return NextResponse.json({ ok: true, ...result });
}
