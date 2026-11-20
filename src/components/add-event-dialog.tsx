"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createEvent } from "@/app/(protected)/expeditions/actions";
import type { CalendarEvent } from "@/components/expedition-calendar";

const SELECT_CLASS =
  "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

export function AddEventDialog({ expeditionOptions }: { expeditionOptions: CalendarEvent[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<CalendarEvent["type"]>("Packing");
  const [title, setTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [relatedEventId, setRelatedEventId] = useState("");
  const [notes, setNotes] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setType("Packing");
      setTitle("");
      setStartDate("");
      setEndDate("");
      setRelatedEventId("");
      setNotes("");
      setError(null);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Enter a title.");
      return;
    }
    if (!startDate || !endDate) {
      setError("Enter a start and end date.");
      return;
    }
    if (endDate < startDate) {
      setError("End date can't be before the start date.");
      return;
    }

    const formData = new FormData();
    formData.set("type", type);
    formData.set("title", title);
    formData.set("startDate", startDate);
    formData.set("endDate", endDate);
    if (relatedEventId) formData.set("relatedEventId", relatedEventId);
    if (notes.trim()) formData.set("notes", notes);

    startTransition(async () => {
      try {
        await createEvent(formData);
        setOpen(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm">+ Add Event</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Event</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-sm font-medium">Type</label>
            <select className={SELECT_CLASS} value={type} onChange={(e) => setType(e.target.value as CalendarEvent["type"])}>
              <option value="Packing">Packing</option>
              <option value="Other">Other</option>
              <option value="Expedition">Expedition</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">Title</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Pack vehicles for VAAL26" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Start date</label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">End date</label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>

          {type !== "Expedition" && expeditionOptions.length > 0 && (
            <div className="space-y-1">
              <label className="text-sm font-medium">Related expedition (optional)</label>
              <select className={SELECT_CLASS} value={relatedEventId} onChange={(e) => setRelatedEventId(e.target.value)}>
                <option value="">None</option>
                {expeditionOptions.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-sm font-medium">Notes (optional)</label>
            <textarea
              className={`${SELECT_CLASS} h-20 py-2`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {error && <p className="text-destructive text-sm">{error}</p>}

          <Button type="submit" disabled={isPending} className="w-full">
            {isPending ? "Adding…" : "Add Event"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
