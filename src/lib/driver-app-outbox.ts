// Browser-only. The driver app's offline outbox: every submission (checklists,
// Report Issue, Log Service, Log Tyres, IBDF/TIP/Carnet) is saved to the phone
// (IndexedDB, photos included) before it's sent, so nothing is lost when
// there's no signal. Queued submissions are sent by flushOutbox() - when the
// app is open and back online (all phones) - and by the service worker's
// background sync (Android/Chrome, even with the app closed).
//
// The storage format and send logic are mirrored in public/sw.js - keep both
// in sync. The database/store/tag names still say "checklist" because
// checklists came first and phones may hold records saved under them.

const DB_NAME = "twp-driver-app";
const STORE = "checklist-outbox";
export const OUTBOX_SYNC_TAG = "checklist-outbox";
export const OUTBOX_CHANGED_EVENT = "checklist-outbox-changed";
// Records saved before other forms joined the outbox have no endpoint.
const DEFAULT_ENDPOINT = "/api/checklists";
const DEFAULT_MILEAGE_FIELD = "vehicle.mileage";

export type OutboxEntry = [name: string, value: string | File];

export type OutboxRecord = {
  id: string;
  createdAt: string;
  // Shown in the outbox banner, e.g. "Log Service - KJJ406EC".
  label: string;
  // Where it's posted: /api/checklists or /api/driver-app/<form>.
  endpoint?: string;
  // The field holding the odometer reading, so a rejected mileage can be
  // corrected from the banner; null when the form has none to correct.
  mileageField?: string | null;
  entries: OutboxEntry[];
  // "attention": the server rejected it (e.g. the mileage check); it waits for
  // the driver to correct it instead of being retried as-is.
  status: "pending" | "attention";
  error?: string;
};

export type SubmitResult = { status: "sent" } | { status: "queued" } | { status: "rejected"; error: string };

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = run(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function listOutbox(): Promise<OutboxRecord[]> {
  const records = await withStore("readonly", (store) => store.getAll() as IDBRequest<OutboxRecord[]>);
  return records.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

async function putRecord(record: OutboxRecord) {
  await withStore("readwrite", (store) => store.put(record));
  notifyChanged();
}

export async function deleteFromOutbox(id: string) {
  await withStore("readwrite", (store) => store.delete(id));
  notifyChanged();
}

function notifyChanged() {
  window.dispatchEvent(new Event(OUTBOX_CHANGED_EVENT));
}

export function newSubmissionId(): string {
  return typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function checklistOutboxEntries(vehicleFormData: FormData, toolkitFormData: FormData): OutboxEntry[] {
  const prefixed = (prefix: string, formData: FormData) =>
    [...formData.entries()].map(([name, value]): OutboxEntry => [`${prefix}${name}`, value]);
  return [...prefixed("vehicle.", vehicleFormData), ...prefixed("toolkit.", toolkitFormData)];
}

type SendOutcome = "sent" | "offline" | "retry" | { rejected: string };

async function send(record: OutboxRecord): Promise<SendOutcome> {
  const body = new FormData();
  for (const [name, value] of record.entries) {
    if (typeof value === "string") body.append(name, value);
    else body.append(name, value, value.name);
  }

  let response: Response;
  try {
    response = await fetch(record.endpoint ?? DEFAULT_ENDPOINT, { method: "POST", body });
  } catch {
    return "offline";
  }
  if (response.ok) return "sent";
  if (response.status === 422) {
    const { error } = (await response.json().catch(() => ({}))) as { error?: string };
    return { rejected: error ?? "It was rejected." };
  }
  return "retry";
}

export function requestBackgroundSync() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.ready
    .then((registration) =>
      (registration as ServiceWorkerRegistration & { sync?: { register(tag: string): Promise<void> } })
        .sync?.register(OUTBOX_SYNC_TAG)
    )
    .catch(() => {});
}

// Saves first, then tries to send straight away. A rejection while the driver
// is still in the form is handed back (and dropped from the outbox) so they can
// fix it there; no signal leaves it queued.
export async function submitThroughOutbox(record: Omit<OutboxRecord, "status">): Promise<SubmitResult> {
  const saved: OutboxRecord = { ...record, status: "pending" };
  await putRecord(saved);

  const outcome = navigator.onLine ? await send(saved) : "offline";
  if (outcome === "sent") {
    await deleteFromOutbox(saved.id);
    return { status: "sent" };
  }
  if (typeof outcome === "object") {
    await deleteFromOutbox(saved.id);
    return { status: "rejected", error: outcome.rejected };
  }
  requestBackgroundSync();
  return { status: "queued" };
}

// For the single-form driver app dialogs: tags the form with a submission ID
// and fill-in time, then saves and sends it through the outbox.
export function submitFormThroughOutbox({
  form,
  label,
  formData,
  mileageField = null,
}: {
  form: "report-issue" | "log-service" | "log-tyres" | "cross-border-document";
  label: string;
  formData: FormData;
  mileageField?: string | null;
}): Promise<SubmitResult> {
  const id = newSubmissionId();
  formData.set("clientSubmissionId", id);
  formData.set("filledAt", new Date().toISOString());
  return submitThroughOutbox({
    id,
    createdAt: new Date().toISOString(),
    label,
    endpoint: `/api/driver-app/${form}`,
    mileageField,
    entries: [...formData.entries()],
  });
}

let flushing: Promise<void> | null = null;

// Sends every pending submission. Safe to call often; concurrent calls share
// one run. Records needing attention are left for the driver.
export function flushOutbox(): Promise<void> {
  flushing ??= (async () => {
    try {
      for (const record of await listOutbox()) {
        if (record.status !== "pending") continue;
        // One unreadable record must not hold up the ones queued behind it;
        // skip it this round and try again next time.
        const outcome = await send(record).catch((): SendOutcome => "retry");
        if (outcome === "offline") break;
        if (outcome === "sent") await deleteFromOutbox(record.id);
        else if (typeof outcome === "object") await putRecord({ ...record, status: "attention", error: outcome.rejected });
      }
    } finally {
      flushing = null;
    }
  })();
  return flushing;
}

export function outboxMileageField(record: OutboxRecord): string | null {
  return record.mileageField === undefined ? DEFAULT_MILEAGE_FIELD : record.mileageField;
}

export function outboxMileage(record: OutboxRecord): string {
  const field = outboxMileageField(record);
  const entry = field ? record.entries.find(([name]) => name === field) : undefined;
  return typeof entry?.[1] === "string" ? entry[1] : "";
}

// Puts a rejected submission back in the queue, with the driver's corrected
// mileage when the form has one.
export async function requeue(id: string, correctedMileage?: string) {
  const record = (await listOutbox()).find((r) => r.id === id);
  if (!record) return;
  const field = outboxMileageField(record);
  const entries = record.entries.map(([name, value]): OutboxEntry =>
    field && name === field && correctedMileage !== undefined ? [name, correctedMileage] : [name, value]
  );
  await putRecord({ ...record, entries, status: "pending", error: undefined });
}
