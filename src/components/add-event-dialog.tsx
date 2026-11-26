"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { createEvent } from "@/app/(protected)/expeditions/actions";
import type { CalendarEvent } from "@/components/expedition-calendar";
import { EventColorPicker } from "@/components/event-color-picker";

type Personnel = { role: string; name: string };

const SELECT_CLASS =
  "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

export function AddEventDialog({ expeditionOptions }: { expeditionOptions: CalendarEvent[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [type, setType] = useState<CalendarEvent["type"]>("Packing");
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [basin, setBasin] = useState("");
  const [river, setRiver] = useState("");
  const [color, setColor] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [relatedEventId, setRelatedEventId] = useState("");
  const [notes, setNotes] = useState("");
  const [sendAutomatedEmails, setSendAutomatedEmails] = useState(false);
  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setConfirming(false);
      setType("Packing");
      setTitle("");
      setCode("");
      setBasin("");
      setRiver("");
      setColor("");
      setStartDate("");
      setEndDate("");
      setRelatedEventId("");
      setNotes("");
      setSendAutomatedEmails(false);
      setPersonnel([]);
      setError(null);
    }
  }

  function updatePersonnelRow(index: number, field: keyof Personnel, value: string) {
    setPersonnel((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
  }

  function removePersonnelRow(index: number) {
    setPersonnel((prev) => prev.filter((_, i) => i !== index));
  }

  function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (startDate && endDate && endDate < startDate) {
      setError("End date can't be before the start date.");
      return;
    }
    if (personnel.some((p) => !p.role.trim() || !p.name.trim())) {
      setError("Fill in or remove any blank personnel rows.");
      return;
    }

    setConfirming(true);
  }

  function handleConfirm(e: React.MouseEvent) {
    e.preventDefault();
    const formData = new FormData();
    formData.set("type", type);
    if (title.trim()) formData.set("title", title);
    if (code.trim()) formData.set("code", code);
    if (basin.trim()) formData.set("basin", basin);
    if (river.trim()) formData.set("river", river);
    if (type === "Expedition") formData.set("color", color);
    if (startDate) formData.set("startDate", startDate);
    if (endDate) formData.set("endDate", endDate);
    if (relatedEventId) formData.set("relatedEventId", relatedEventId);
    if (notes.trim()) formData.set("notes", notes);
    if (type === "Expedition" && sendAutomatedEmails) formData.set("sendAutomatedEmails", "true");
    formData.set("personnel", JSON.stringify(personnel));

    startTransition(async () => {
      try {
        await createEvent(formData);
        setConfirming(false);
        setOpen(false);
        router.refresh();
      } catch (err) {
        setConfirming(false);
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
        <form onSubmit={handleReviewSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-sm font-medium">Type</label>
            <select className={SELECT_CLASS} value={type} onChange={(e) => setType(e.target.value as CalendarEvent["type"])}>
              <option value="Packing">Packing</option>
              <option value="Other">Other</option>
              <option value="Expedition">Expedition</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">Title (optional)</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Pack vehicles for VAAL26" />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">Code (optional)</label>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. VAAL26" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Basin (optional)</label>
              <Input value={basin} onChange={(e) => setBasin(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">River (optional)</label>
              <Input value={river} onChange={(e) => setRiver(e.target.value)} />
            </div>
          </div>

          {type === "Expedition" && (
            <div className="space-y-1">
              <label className="text-sm font-medium">Color</label>
              <EventColorPicker value={color} onChange={setColor} />
            </div>
          )}

          {type === "Expedition" && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={sendAutomatedEmails}
                onChange={(e) => setSendAutomatedEmails(e.target.checked)}
              />
              Send automated pre/post-expedition emails to personnel
            </label>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Start date (optional)</label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">End date (optional)</label>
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
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Personnel (optional)</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPersonnel((prev) => [...prev, { role: "", name: "" }])}
              >
                <Plus className="size-3.5" /> Add
              </Button>
            </div>
            {personnel.map((p, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input
                  className="w-2/5"
                  placeholder="Role (e.g. Expedition Lead)"
                  value={p.role}
                  onChange={(e) => updatePersonnelRow(i, "role", e.target.value)}
                />
                <Input
                  className="flex-1"
                  placeholder="Name"
                  value={p.name}
                  onChange={(e) => updatePersonnelRow(i, "name", e.target.value)}
                />
                <Button type="button" variant="ghost" size="icon-sm" className="shrink-0" onClick={() => removePersonnelRow(i)}>
                  <X className="size-4" />
                </Button>
              </div>
            ))}
          </div>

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

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Add this event?</AlertDialogTitle>
            <AlertDialogDescription>
              {title.trim() || code.trim() || river.trim() || "This event"} will be added to the calendar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={isPending} onClick={handleConfirm}>
              {isPending ? "Adding…" : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
