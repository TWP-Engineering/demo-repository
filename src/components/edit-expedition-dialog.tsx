"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { updateExpedition } from "@/app/(protected)/expeditions/actions";
import type { CalendarEvent } from "@/components/expedition-calendar";

type Personnel = { role: string; name: string };

export function EditExpeditionDialog({ event }: { event: CalendarEvent }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [basin, setBasin] = useState("");
  const [river, setRiver] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setCode(event.code ?? "");
      setBasin(event.basin ?? "");
      setRiver(event.river ?? "");
      setStartDate(event.startDate);
      setEndDate(event.endDate);
      setNotes(event.notes ?? "");
      setPersonnel(event.personnel.map((p) => ({ role: p.role, name: p.rawName })));
      setError(null);
    }
  }

  function updatePersonnelRow(index: number, field: keyof Personnel, value: string) {
    setPersonnel((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
  }

  function removePersonnelRow(index: number) {
    setPersonnel((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!startDate || !endDate) {
      setError("Enter a start and end date.");
      return;
    }
    if (endDate < startDate) {
      setError("End date can't be before the start date.");
      return;
    }
    if (personnel.some((p) => !p.role.trim() || !p.name.trim())) {
      setError("Fill in or remove any blank personnel rows.");
      return;
    }

    const formData = new FormData();
    formData.set("id", String(event.id));
    formData.set("startDate", startDate);
    formData.set("endDate", endDate);
    if (code.trim()) formData.set("code", code);
    if (basin.trim()) formData.set("basin", basin);
    if (river.trim()) formData.set("river", river);
    if (notes.trim()) formData.set("notes", notes);
    formData.set("personnel", JSON.stringify(personnel));

    startTransition(async () => {
      try {
        await updateExpedition(formData);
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
        <Button variant="ghost" size="sm" title="Edit expedition">
          <Pencil className="size-3.5" /> Edit
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Expedition</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-sm font-medium">Code</label>
            <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. VAAL26" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Basin</label>
              <Input value={basin} onChange={(e) => setBasin(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">River</label>
              <Input value={river} onChange={(e) => setRiver(e.target.value)} />
            </div>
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

          <div className="space-y-1">
            <label className="text-sm font-medium">Notes (optional)</label>
            <textarea
              className="h-20 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Personnel</label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPersonnel((prev) => [...prev, { role: "", name: "" }])}
              >
                <Plus className="size-3.5" /> Add
              </Button>
            </div>
            {personnel.length === 0 && <p className="text-muted-foreground text-sm">No personnel assigned.</p>}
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

          {error && <p className="text-destructive text-sm">{error}</p>}

          <Button type="submit" disabled={isPending} className="w-full">
            {isPending ? "Saving…" : "Save Changes"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
