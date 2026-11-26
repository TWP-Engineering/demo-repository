"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Pencil, Plus, X } from "lucide-react";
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
import { updateExpedition } from "@/app/(protected)/expeditions/actions";
import type { CalendarEvent } from "@/components/expedition-calendar";
import { EventColorPicker } from "@/components/event-color-picker";

type Personnel = { role: string; name: string };

// The rest of the "2026 Expeditions Plan" sheet's columns - kept as plain
// strings in form state (including the two integer and one boolean field),
// parsed back out server-side. All optional, shown in a collapsed section.
type ExtraFields = {
  category: string;
  country: string;
  status: string;
  priorityRanking: string;
  estimatedDistance: string;
  typicalSeasonality: string;
  waterReliability: string;
  feasiblePeriod: string;
  optimalPeriod: string;
  riverHabitat: string;
  watercraft: string;
  wildlifeRating: string;
  maxAllocatedDays: string;
  permitsPermissions: string;
  prepPackDays: string;
  riverJustification: string;
  strategicReason: string;
  riverRecceDocuments: string;
  storytellingImportance: string;
};

const EXTRA_FIELDS_EMPTY: ExtraFields = {
  category: "",
  country: "",
  status: "",
  priorityRanking: "",
  estimatedDistance: "",
  typicalSeasonality: "",
  waterReliability: "",
  feasiblePeriod: "",
  optimalPeriod: "",
  riverHabitat: "",
  watercraft: "",
  wildlifeRating: "",
  maxAllocatedDays: "",
  permitsPermissions: "",
  prepPackDays: "",
  riverJustification: "",
  strategicReason: "",
  riverRecceDocuments: "",
  storytellingImportance: "",
};

const SELECT_CLASS =
  "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

export function EditExpeditionDialog({ event }: { event: CalendarEvent }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [code, setCode] = useState("");
  const [basin, setBasin] = useState("");
  const [river, setRiver] = useState("");
  const [color, setColor] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [notes, setNotes] = useState("");
  const [sendAutomatedEmails, setSendAutomatedEmails] = useState(false);
  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [extra, setExtra] = useState<ExtraFields>(EXTRA_FIELDS_EMPTY);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function updateExtra(field: keyof ExtraFields, value: string) {
    setExtra((prev) => ({ ...prev, [field]: value }));
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setConfirming(false);
      setCode(event.code ?? "");
      setBasin(event.basin ?? "");
      setRiver(event.river ?? "");
      setColor(event.color ?? "");
      setStartDate(event.startDate);
      setEndDate(event.endDate);
      setNotes(event.notes ?? "");
      setSendAutomatedEmails(event.sendAutomatedEmails);
      setPersonnel(event.personnel.map((p) => ({ role: p.role, name: p.rawName })));
      setExtra({
        category: event.category ?? "",
        country: event.country ?? "",
        status: event.status ?? "",
        priorityRanking: event.priorityRanking ?? "",
        estimatedDistance: event.estimatedDistance ?? "",
        typicalSeasonality: event.typicalSeasonality ?? "",
        waterReliability: event.waterReliability ?? "",
        feasiblePeriod: event.feasiblePeriod ?? "",
        optimalPeriod: event.optimalPeriod ?? "",
        riverHabitat: event.riverHabitat ?? "",
        watercraft: event.watercraft ?? "",
        wildlifeRating: event.wildlifeRating ?? "",
        maxAllocatedDays: event.maxAllocatedDays?.toString() ?? "",
        permitsPermissions: event.permitsPermissions === null ? "" : String(event.permitsPermissions),
        prepPackDays: event.prepPackDays?.toString() ?? "",
        riverJustification: event.riverJustification ?? "",
        strategicReason: event.strategicReason ?? "",
        riverRecceDocuments: event.riverRecceDocuments ?? "",
        storytellingImportance: event.storytellingImportance ?? "",
      });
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

    setConfirming(true);
  }

  function handleConfirm(e: React.MouseEvent) {
    e.preventDefault();

    const formData = new FormData();
    formData.set("id", String(event.id));
    formData.set("startDate", startDate);
    formData.set("endDate", endDate);
    if (code.trim()) formData.set("code", code);
    if (basin.trim()) formData.set("basin", basin);
    if (river.trim()) formData.set("river", river);
    formData.set("color", color);
    if (notes.trim()) formData.set("notes", notes);
    if (sendAutomatedEmails) formData.set("sendAutomatedEmails", "true");
    formData.set("personnel", JSON.stringify(personnel));
    for (const [field, value] of Object.entries(extra)) {
      if (value.trim()) formData.set(field, value.trim());
    }

    startTransition(async () => {
      try {
        await updateExpedition(formData);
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
        <Button variant="ghost" size="sm" title="Edit expedition">
          <Pencil className="size-3.5" /> Edit
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Expedition</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleReviewSubmit} className="space-y-3">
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

          <div className="space-y-1">
            <label className="text-sm font-medium">Color</label>
            <EventColorPicker value={color} onChange={setColor} />
          </div>

          <div className="space-y-1">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={sendAutomatedEmails}
                onChange={(e) => setSendAutomatedEmails(e.target.checked)}
              />
              Send automated pre/post-expedition emails to personnel
            </label>
            {(event.preExpeditionEmailSentAt || event.postExpeditionEmailSentAt) && (
              <p className="text-muted-foreground text-xs">
                {event.preExpeditionEmailSentAt && "Pre-expedition email sent. "}
                {event.postExpeditionEmailSentAt && "Post-expedition email sent."}
              </p>
            )}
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

          <details className="group space-y-3 rounded-md border p-3">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-medium">
              More fields
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" />
            </summary>
            <div className="grid grid-cols-2 gap-3 pt-3">
              <div className="space-y-1">
                <label className="text-sm font-medium">Category</label>
                <Input value={extra.category} onChange={(e) => updateExtra("category", e.target.value)} placeholder="e.g. River expedition" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Country</label>
                <Input value={extra.country} onChange={(e) => updateExtra("country", e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Status</label>
                <Input value={extra.status} onChange={(e) => updateExtra("status", e.target.value)} placeholder="e.g. Definite, Tentative" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Priority ranking</label>
                <Input value={extra.priorityRanking} onChange={(e) => updateExtra("priorityRanking", e.target.value)} placeholder="1-3" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Est. distance (km)</label>
                <Input value={extra.estimatedDistance} onChange={(e) => updateExtra("estimatedDistance", e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Typical seasonality</label>
                <Input value={extra.typicalSeasonality} onChange={(e) => updateExtra("typicalSeasonality", e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Water reliability</label>
                <Input value={extra.waterReliability} onChange={(e) => updateExtra("waterReliability", e.target.value)} placeholder="1-5" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Feasible period</label>
                <Input value={extra.feasiblePeriod} onChange={(e) => updateExtra("feasiblePeriod", e.target.value)} placeholder="e.g. Jan - April" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Optimal period</label>
                <Input value={extra.optimalPeriod} onChange={(e) => updateExtra("optimalPeriod", e.target.value)} placeholder="e.g. Feb" />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">River habitat</label>
                <Input value={extra.riverHabitat} onChange={(e) => updateExtra("riverHabitat", e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Watercraft</label>
                <Input value={extra.watercraft} onChange={(e) => updateExtra("watercraft", e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Wildlife rating</label>
                <Input value={extra.wildlifeRating} onChange={(e) => updateExtra("wildlifeRating", e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Max allocated days</label>
                <Input type="number" value={extra.maxAllocatedDays} onChange={(e) => updateExtra("maxAllocatedDays", e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Prep/pack days either side</label>
                <Input type="number" value={extra.prepPackDays} onChange={(e) => updateExtra("prepPackDays", e.target.value)} />
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Permits & permissions</label>
                <select
                  className={SELECT_CLASS}
                  value={extra.permitsPermissions}
                  onChange={(e) => updateExtra("permitsPermissions", e.target.value)}
                >
                  <option value="">Unknown</option>
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium">Storytelling importance</label>
                <Input value={extra.storytellingImportance} onChange={(e) => updateExtra("storytellingImportance", e.target.value)} />
              </div>
              <div className="col-span-2 space-y-1">
                <label className="text-sm font-medium">River Recce documents</label>
                <Input value={extra.riverRecceDocuments} onChange={(e) => updateExtra("riverRecceDocuments", e.target.value)} />
              </div>
              <div className="col-span-2 space-y-1">
                <label className="text-sm font-medium">River justification</label>
                <textarea
                  className={`${SELECT_CLASS} h-16 py-2`}
                  value={extra.riverJustification}
                  onChange={(e) => updateExtra("riverJustification", e.target.value)}
                />
              </div>
              <div className="col-span-2 space-y-1">
                <label className="text-sm font-medium">Strategic reason</label>
                <textarea
                  className={`${SELECT_CLASS} h-16 py-2`}
                  value={extra.strategicReason}
                  onChange={(e) => updateExtra("strategicReason", e.target.value)}
                />
              </div>
            </div>
          </details>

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

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Save these changes?</AlertDialogTitle>
            <AlertDialogDescription>
              This will update {code.trim() || river.trim() || event.title} in the plan and calendar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction disabled={isPending} onClick={handleConfirm}>
              {isPending ? "Saving…" : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
