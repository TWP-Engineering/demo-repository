import { NextResponse, type NextRequest } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { vehicleDocuments } from "@/db/schema";
import { s3, S3_BUCKET } from "@/lib/s3";

// Intentionally unauthenticated - backs the public /driverinterface page, the
// same trust model as the public /checklist page. Only serves already-issued
// document uploads via a short-lived signed URL, nothing else.
export async function GET(
  _request: NextRequest,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;
  const documentId = Number(id);
  if (!Number.isInteger(documentId)) {
    return NextResponse.json({ error: "Invalid document id" }, { status: 400 });
  }

  const [document] = await db
    .select()
    .from(vehicleDocuments)
    .where(eq(vehicleDocuments.id, documentId));

  if (!document) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const url = await getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: S3_BUCKET, Key: document.fileKey }),
    { expiresIn: 300 }
  );

  return NextResponse.redirect(url);
}
