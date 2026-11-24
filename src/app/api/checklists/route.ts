import type { NextRequest } from "next/server";
import { submitVehicleAndToolkitChecklist } from "@/app/checklist/actions";

// Stable endpoint for the driver app's checklist outbox (see
// src/lib/checklist-outbox.ts and public/sw.js). A plain route rather than the
// server action, because server action IDs change on every deploy and a
// checklist saved offline may only be sent after one.
//
// Body: multipart form data whose fields are the vehicle and toolkit checklist
// forms, prefixed "vehicle." and "toolkit." respectively.
//
// Responses: 200 { ok: true } when recorded (or already recorded); 422 { error }
// when validation rejected it (e.g. the mileage check) - the outbox keeps it and
// shows the message for the driver to fix; 500 for anything else (database
// blip etc.), which the outbox simply retries later.
// Public like the /checklist page itself; validation happens in the action.
export async function POST(request: NextRequest) {
  let body: FormData;
  try {
    body = await request.formData();
  } catch {
    return Response.json({ error: "Invalid checklist data." }, { status: 400 });
  }

  const vehicleFormData = new FormData();
  const toolkitFormData = new FormData();
  for (const [key, value] of body.entries()) {
    if (key.startsWith("vehicle.")) vehicleFormData.append(key.slice("vehicle.".length), value);
    else if (key.startsWith("toolkit.")) toolkitFormData.append(key.slice("toolkit.".length), value);
  }

  try {
    await submitVehicleAndToolkitChecklist(vehicleFormData, toolkitFormData);
    return Response.json({ ok: true });
  } catch (err) {
    // Two deliveries of the same checklist racing each other: the loser hits
    // the unique submission ID - it's recorded, so report success.
    if (isUniqueViolation(err)) return Response.json({ ok: true });

    // The action's validation throws plain Errors with driver-facing messages;
    // anything else (e.g. a database error) may carry internals - don't echo it.
    if (err instanceof Error && err.constructor === Error) {
      return Response.json({ error: err.message }, { status: 422 });
    }
    console.error("Checklist submission failed:", err);
    return Response.json({ error: "The checklist could not be saved. It will be retried." }, { status: 500 });
  }
}

function isUniqueViolation(err: unknown): boolean {
  for (let e: unknown = err; e && typeof e === "object"; e = (e as { cause?: unknown }).cause) {
    if ((e as { code?: unknown }).code === "23505") return true;
  }
  return false;
}
