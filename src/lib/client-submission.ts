import "server-only";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { driverAppSubmissions } from "@/db/schema";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Fields the driver app's offline outbox adds to every submission (see
// src/lib/driver-app-outbox.ts). Both optional, so direct callers (e.g. the
// dashboard's Report Issue button) are unaffected.
export type SubmissionMeta = { clientSubmissionId: string | null; submittedAt: Date };

export function submissionMeta(formData: FormData): SubmissionMeta {
  const idRaw = formData.get("clientSubmissionId");
  const id = typeof idRaw === "string" && idRaw.trim() ? idRaw.trim() : null;
  const filledAtRaw = formData.get("filledAt");
  const filledAt = typeof filledAtRaw === "string" && filledAtRaw ? new Date(filledAtRaw) : null;
  // Trust the phone's clock only within sane bounds; otherwise fall back to
  // the time the server received it.
  const now = Date.now();
  const plausible =
    filledAt && !Number.isNaN(filledAt.getTime()) &&
    filledAt.getTime() <= now + 24 * 60 * 60 * 1000 &&
    filledAt.getTime() >= now - 90 * 24 * 60 * 60 * 1000;
  return {
    clientSubmissionId: id && id.length <= 64 ? id : null,
    submittedAt: plausible ? filledAt : new Date(),
  };
}

// Thrown when a submission turns out to be already recorded; the action's
// transaction rolls back and the outbox endpoint reports success.
export class DuplicateSubmissionError extends Error {}

// Checked before any uploads or validation, so a re-sent submission costs
// nothing and isn't rejected against data it already changed (e.g. mileage).
export async function isAlreadyRecorded(meta: SubmissionMeta): Promise<boolean> {
  if (!meta.clientSubmissionId) return false;
  const [row] = await db
    .select({ id: driverAppSubmissions.id })
    .from(driverAppSubmissions)
    .where(eq(driverAppSubmissions.id, meta.clientSubmissionId));
  return !!row;
}

// Records the submission inside the action's own transaction, so two copies
// racing each other can't both be recorded.
export async function claimSubmission(tx: Tx, meta: SubmissionMeta, form: string) {
  if (!meta.clientSubmissionId) return;
  const claimed = await tx
    .insert(driverAppSubmissions)
    .values({ id: meta.clientSubmissionId, form })
    .onConflictDoNothing()
    .returning({ id: driverAppSubmissions.id });
  if (claimed.length === 0) throw new DuplicateSubmissionError("Already recorded.");
}
