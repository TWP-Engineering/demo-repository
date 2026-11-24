import type { NextRequest } from "next/server";
import { submitVehicleAndToolkitChecklist } from "@/app/checklist/actions";
import { respondToOutboxSubmission } from "@/lib/outbox-endpoint";

// Stable endpoint for checklists sent from the driver app's offline outbox
// (see src/lib/driver-app-outbox.ts and public/sw.js). A plain route rather
// than the server action, because server action IDs change on every deploy
// and a checklist saved offline may only be sent after one.
//
// Body: multipart form data whose fields are the vehicle and toolkit checklist
// forms, prefixed "vehicle." and "toolkit." respectively. Responses: see
// respondToOutboxSubmission. Public like the /checklist page itself;
// validation happens in the action.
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

  return respondToOutboxSubmission(() => submitVehicleAndToolkitChecklist(vehicleFormData, toolkitFormData));
}
