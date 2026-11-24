"use client";

import { useCallback, useEffect, useState } from "react";
import { CloudUpload, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  OUTBOX_CHANGED_EVENT,
  deleteFromOutbox,
  flushOutbox,
  listOutbox,
  outboxMileage,
  outboxMileageField,
  requeue,
  type OutboxRecord,
} from "@/lib/driver-app-outbox";

// How often to retry while the app is open and the phone reports a connection
// (signal can be too weak to send even when "online").
const RETRY_INTERVAL_MS = 60_000;

// Shows driver app submissions saved on this phone that haven't been sent yet,
// and sends them whenever the app is open with signal - the only automatic
// path on iPhones, which don't support background sync.
export function OutboxStatus() {
  const [records, setRecords] = useState<OutboxRecord[]>([]);
  const [isSending, setIsSending] = useState(false);

  const refresh = useCallback(() => {
    listOutbox().then(setRecords).catch(() => {});
  }, []);

  const sendNow = useCallback(() => {
    if (!navigator.onLine) return;
    setIsSending(true);
    flushOutbox()
      .catch(() => {})
      .finally(() => {
        setIsSending(false);
        refresh();
      });
  }, [refresh]);

  useEffect(() => {
    refresh();
    // Deferred so the "Sending..." state update isn't synchronous in the effect.
    const initialSend = window.setTimeout(sendNow, 0);

    const onVisible = () => {
      if (document.visibilityState === "visible") sendNow();
    };
    // Phones often report "online" a moment before the connection can carry
    // anything, so try shortly after and once more a little later.
    const reconnectTimers: number[] = [];
    const onOnline = () => {
      reconnectTimers.push(window.setTimeout(sendNow, 2000), window.setTimeout(sendNow, 10000));
    };
    // The service worker's background sync may send (and remove) records
    // while this page is open.
    const onWorkerMessage = (event: MessageEvent) => {
      if (event.data === OUTBOX_CHANGED_EVENT) refresh();
    };
    const timer = window.setInterval(sendNow, RETRY_INTERVAL_MS);

    window.addEventListener(OUTBOX_CHANGED_EVENT, refresh);
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisible);
    navigator.serviceWorker?.addEventListener("message", onWorkerMessage);
    return () => {
      window.clearTimeout(initialSend);
      reconnectTimers.forEach((id) => window.clearTimeout(id));
      window.clearInterval(timer);
      window.removeEventListener(OUTBOX_CHANGED_EVENT, refresh);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
      navigator.serviceWorker?.removeEventListener("message", onWorkerMessage);
    };
  }, [refresh, sendNow]);

  const pending = records.filter((r) => r.status === "pending");
  const needsAttention = records.filter((r) => r.status === "attention");
  if (records.length === 0) return null;

  return (
    <div className="space-y-2">
      {pending.length > 0 && (
        <div className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          <p className="flex items-center gap-2 font-medium">
            <CloudUpload className="size-4 shrink-0" />
            {pending.length === 1 ? "1 item" : `${pending.length} items`} waiting to send
          </p>
          <ul className="list-inside list-disc text-xs">
            {pending.map((r) => (
              <li key={r.id}>{r.label}</li>
            ))}
          </ul>
          <p className="text-xs">
            Saved on this phone. They&apos;ll be sent automatically when the phone is back on
            network - keep the driver app open, or open it again once you have signal.
          </p>
          <Button size="sm" variant="outline" onClick={sendNow} disabled={isSending}>
            {isSending ? "Sending..." : "Send now"}
          </Button>
        </div>
      )}
      {needsAttention.map((record) => (
        <RejectedSubmission key={record.id} record={record} />
      ))}
    </div>
  );
}

// Confirmation shown by a driver app form whose submission was queued offline.
export function SavedOfflineNotice() {
  return (
    <p className="text-muted-foreground text-sm">
      There&apos;s no network right now. It&apos;s saved on this phone and will be sent
      automatically when the phone is back on network.
    </p>
  );
}

function RejectedSubmission({ record }: { record: OutboxRecord }) {
  const hasMileage = outboxMileageField(record) !== null;
  const [mileage, setMileage] = useState(outboxMileage(record));
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  async function resend() {
    await requeue(record.id, mileage.trim());
    flushOutbox().catch(() => {});
  }

  return (
    <div className="space-y-2 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-950">
      <p className="flex items-center gap-2 font-medium">
        <TriangleAlert className="size-4 shrink-0" />
        Not sent: {record.label}
      </p>
      <p className="text-xs">{record.error}</p>
      {hasMileage ? (
        <div className="flex items-center gap-2">
          <Input
            type="number"
            inputMode="numeric"
            value={mileage}
            onChange={(e) => setMileage(e.target.value)}
            className="h-8 w-32 bg-white"
            aria-label="Corrected mileage"
          />
          <span className="text-xs">km</span>
          <Button size="sm" onClick={resend} disabled={!mileage.trim()}>
            Resend
          </Button>
        </div>
      ) : (
        <p className="text-xs">Discard it and submit it again with the correct details.</p>
      )}
      {confirmingDiscard ? (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span>Discard this? It will be lost.</span>
          <Button size="sm" variant="destructive" onClick={() => deleteFromOutbox(record.id)}>
            Yes, discard
          </Button>
          <Button size="sm" variant="outline" onClick={() => setConfirmingDiscard(false)}>
            No
          </Button>
        </div>
      ) : (
        <button
          type="button"
          className="text-xs underline-offset-4 hover:underline"
          onClick={() => setConfirmingDiscard(true)}
        >
          Discard
        </button>
      )}
    </div>
  );
}
