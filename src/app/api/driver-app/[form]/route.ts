import type { NextRequest } from "next/server";
import {
  submitCrossBorderDocument,
  submitServiceLog,
  submitTyreLog,
  submitVehicleIssue,
} from "@/app/driverinterface/actions";
import { respondToOutboxSubmission } from "@/lib/outbox-endpoint";

// Stable endpoints for the driver app's other forms when sent from the
// offline outbox (see src/lib/driver-app-outbox.ts) - same reasoning as
// /api/checklists. The body is the form's own FormData, unchanged.
const FORMS: Record<string, (formData: FormData) => Promise<void>> = {
  "report-issue": submitVehicleIssue,
  "log-service": submitServiceLog,
  "log-tyres": submitTyreLog,
  "cross-border-document": submitCrossBorderDocument,
};

export async function POST(request: NextRequest, { params }: { params: Promise<{ form: string }> }) {
  const submit = FORMS[(await params).form];
  if (!submit) {
    return Response.json({ error: "Unknown form." }, { status: 404 });
  }

  let body: FormData;
  try {
    body = await request.formData();
  } catch {
    return Response.json({ error: "Invalid form data." }, { status: 400 });
  }

  return respondToOutboxSubmission(() => submit(body));
}
