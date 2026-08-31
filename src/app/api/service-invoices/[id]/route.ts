import { headers } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/db";
import { serviceLogs } from "@/db/schema";
import { s3, S3_BUCKET } from "@/lib/s3";

export async function GET(
  request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await ctx.params;
  const serviceLogId = Number(id);
  if (!Number.isInteger(serviceLogId)) {
    return NextResponse.json({ error: "Invalid service log id" }, { status: 400 });
  }

  const [log] = await db
    .select()
    .from(serviceLogs)
    .where(eq(serviceLogs.id, serviceLogId));

  const wantsServiceBook = request.nextUrl.searchParams.get("file") === "book";
  const fileKey = wantsServiceBook ? log?.serviceBookFileKey : log?.fileKey;

  if (!log || !fileKey) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const url = await getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: S3_BUCKET, Key: fileKey }),
    { expiresIn: 300 }
  );

  return NextResponse.redirect(url);
}
