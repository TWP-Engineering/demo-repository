import "server-only";

import { DuplicateSubmissionError } from "@/lib/client-submission";

// Shared response contract for the endpoints the driver app's offline outbox
// posts to (/api/checklists, /api/driver-app/[form]):
//   200 { ok: true }  recorded, or already recorded (a re-sent copy)
//   422 { error }     validation rejected it (e.g. the mileage check) - the
//                     outbox keeps it and shows the message to the driver
//   500 { error }     anything else (database blip etc.) - the outbox retries
export async function respondToOutboxSubmission(record: () => Promise<void>): Promise<Response> {
  try {
    await record();
    return Response.json({ ok: true });
  } catch (err) {
    // Two copies of the same submission racing each other: the loser hits the
    // already-claimed submission ID - it's recorded, so report success.
    if (err instanceof DuplicateSubmissionError || isUniqueViolation(err)) {
      return Response.json({ ok: true });
    }
    // The actions' validation throws plain Errors with driver-facing messages;
    // anything else (e.g. a database error) may carry internals - don't echo it.
    if (err instanceof Error && err.constructor === Error) {
      return Response.json({ error: err.message }, { status: 422 });
    }
    console.error("Driver app submission failed:", err);
    return Response.json({ error: "It could not be saved. It will be retried." }, { status: 500 });
  }
}

function isUniqueViolation(err: unknown): boolean {
  for (let e: unknown = err; e && typeof e === "object"; e = (e as { cause?: unknown }).cause) {
    if ((e as { code?: unknown }).code === "23505") return true;
  }
  return false;
}
