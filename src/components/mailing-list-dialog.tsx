"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AlertTrigger } from "@/db/schema";
import { addAlertRecipient, removeAlertRecipient } from "@/app/(protected)/dashboard/mailing-list-actions";

export type AlertRecipientEntry = {
  id: number;
  triggerType: AlertTrigger;
  email: string;
};

const TRIGGER_ORDER: AlertTrigger[] = [
  "Checklists",
  "Issues",
  "License Discs",
  "Service Due",
  "Performance Reviews",
  "Work Contracts",
  "Rescue Insurance",
];

function TriggerSection({
  trigger,
  recipients,
}: {
  trigger: AlertTrigger;
  recipients: AlertRecipientEntry[];
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await addAlertRecipient(trigger, email);
        setEmail("");
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to add.");
      }
    });
  }

  function handleRemove(id: number) {
    startTransition(async () => {
      await removeAlertRecipient(id);
      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">{trigger}</div>
      <div className="space-y-1">
        {recipients.length === 0 ? (
          <p className="text-muted-foreground text-xs">No recipients yet.</p>
        ) : (
          recipients.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between gap-2 rounded-md border px-2 py-1 text-sm"
            >
              <span>{r.email}</span>
              <button
                type="button"
                onClick={() => handleRemove(r.id)}
                disabled={isPending}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="size-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
      <form onSubmit={handleAdd} className="flex gap-2">
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Add email address"
          className="h-8 text-sm"
        />
        <Button type="submit" size="sm" disabled={isPending || !email.trim()}>
          Add
        </Button>
      </form>
      {error && <p className="text-destructive text-xs">{error}</p>}
    </div>
  );
}

export function MailingListDialog({ recipients }: { recipients: AlertRecipientEntry[] }) {
  const [open, setOpen] = useState(false);

  const byTrigger = new Map<AlertTrigger, AlertRecipientEntry[]>();
  for (const r of recipients) {
    const list = byTrigger.get(r.triggerType) ?? [];
    list.push(r);
    byTrigger.set(r.triggerType, list);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">Mailing List</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Mailing List</DialogTitle>
        </DialogHeader>
        <div className="space-y-5">
          {TRIGGER_ORDER.map((trigger) => (
            <TriggerSection
              key={trigger}
              trigger={trigger}
              recipients={byTrigger.get(trigger) ?? []}
            />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
