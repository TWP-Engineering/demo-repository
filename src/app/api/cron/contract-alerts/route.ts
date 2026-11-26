import { NextResponse, type NextRequest } from "next/server";
import { serverEnv } from "@/env/server";
import { checkAndSendContractAlerts } from "@/lib/contract-alerts";

export async function GET(request: NextRequest) {
  const secret = request.nextUrl.searchParams.get("secret");
  if (!serverEnv.CRON_SECRET || secret !== serverEnv.CRON_SECRET) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const result = await checkAndSendContractAlerts();
  return NextResponse.json({ ok: true, ...result });
}
