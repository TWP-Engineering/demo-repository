"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { deleteExpedition } from "@/app/(protected)/expeditions/actions";

export function DeleteExpeditionButton({ eventId }: { eventId: number }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleDelete() {
    setError(null);
    const formData = new FormData();
    formData.set("id", String(eventId));

    startTransition(async () => {
      try {
        await deleteExpedition(formData);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
        setConfirming(false);
      }
    });
  }

  if (confirming) {
    return (
      <div className="flex items-center gap-1">
        <Button variant="destructive" size="sm" disabled={isPending} onClick={handleDelete}>
          {isPending ? "Deleting…" : "Confirm"}
        </Button>
        <Button variant="ghost" size="sm" disabled={isPending} onClick={() => setConfirming(false)}>
          Cancel
        </Button>
        {error && <span className="text-destructive text-xs">{error}</span>}
      </div>
    );
  }

  return (
    <Button variant="ghost" size="sm" title="Delete expedition" onClick={() => setConfirming(true)}>
      <Trash2 className="size-3.5" /> Delete
    </Button>
  );
}
