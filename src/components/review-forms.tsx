"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createReview, createDevelopmentPlan } from "@/app/(protected)/reviews/actions";

export const REVIEW_RATINGS = ["Excelling", "Good", "Underperforming", "Significant Issues"] as const;

type LineItem = { category: string; competency: string; rating: string; comments: string };

const SELECT_CLASS =
  "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

export function AddReviewForm({ teamMemberId }: { teamMemberId: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reviewDate, setReviewDate] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [notes, setNotes] = useState("");
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setReviewDate("");
      setReviewerName("");
      setNotes("");
      setLineItems([]);
      setError(null);
    }
  }

  function addLineItem() {
    setLineItems((prev) => [...prev, { category: "", competency: "", rating: "Good", comments: "" }]);
  }

  function updateLineItem(index: number, field: keyof LineItem, value: string) {
    setLineItems((prev) => prev.map((item, i) => (i === index ? { ...item, [field]: value } : item)));
  }

  function removeLineItem(index: number) {
    setLineItems((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!reviewDate || !reviewerName.trim()) {
      setError("Enter a review date and reviewer name.");
      return;
    }
    if (lineItems.some((item) => !item.category.trim() || !item.competency.trim())) {
      setError("Fill in or remove any blank category/competency rows.");
      return;
    }

    const formData = new FormData();
    formData.set("teamMemberId", String(teamMemberId));
    formData.set("reviewDate", reviewDate);
    formData.set("reviewerName", reviewerName);
    if (notes.trim()) formData.set("notes", notes);
    formData.set("lineItems", JSON.stringify(lineItems));

    startTransition(async () => {
      try {
        await createReview(formData);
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
        <Button size="sm" className="mt-2">
          + Add Review
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Performance Review</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-sm font-medium">Review date</label>
              <Input type="date" value={reviewDate} onChange={(e) => setReviewDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Reviewer name</label>
              <Input value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">Overall notes (optional)</label>
            <textarea
              className={`${SELECT_CLASS} h-16 py-2`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Categories (optional)</label>
              <Button type="button" variant="outline" size="sm" onClick={addLineItem}>
                <Plus className="size-3.5" /> Add Row
              </Button>
            </div>
            {lineItems.length === 0 && (
              <p className="text-muted-foreground text-sm">
                No categories yet - e.g. &quot;Research&quot; / &quot;Process&quot;, rated Good/Excelling/etc.
              </p>
            )}
            {lineItems.map((item, i) => (
              <div key={i} className="space-y-1 rounded-md border p-2">
                <div className="flex items-center gap-2">
                  <Input
                    className="flex-1"
                    placeholder="Category (e.g. Research)"
                    value={item.category}
                    onChange={(e) => updateLineItem(i, "category", e.target.value)}
                  />
                  <Input
                    className="flex-1"
                    placeholder="Competency (e.g. Process)"
                    value={item.competency}
                    onChange={(e) => updateLineItem(i, "competency", e.target.value)}
                  />
                  <select
                    className={`${SELECT_CLASS} w-40`}
                    value={item.rating}
                    onChange={(e) => updateLineItem(i, "rating", e.target.value)}
                  >
                    {REVIEW_RATINGS.map((rating) => (
                      <option key={rating} value={rating}>
                        {rating}
                      </option>
                    ))}
                  </select>
                  <Button type="button" variant="ghost" size="icon-sm" className="shrink-0" onClick={() => removeLineItem(i)}>
                    <X className="size-4" />
                  </Button>
                </div>
                <Input
                  placeholder="Comments (optional)"
                  value={item.comments}
                  onChange={(e) => updateLineItem(i, "comments", e.target.value)}
                />
              </div>
            ))}
          </div>

          {error && <p className="text-destructive text-sm">{error}</p>}

          <Button type="submit" disabled={isPending} className="w-full">
            {isPending ? "Adding…" : "Add Review"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddDevelopmentPlanForm({ teamMemberId }: { teamMemberId: number }) {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!description.trim()) {
      setError("Enter a description.");
      return;
    }

    const formData = new FormData();
    formData.set("teamMemberId", String(teamMemberId));
    formData.set("description", description);
    if (targetDate) formData.set("targetDate", targetDate);

    startTransition(async () => {
      try {
        await createDevelopmentPlan(formData);
        router.refresh();
        setDescription("");
        setTargetDate("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-2 pt-2">
      <Input className="col-span-2" placeholder="Development goal" value={description} onChange={(e) => setDescription(e.target.value)} />
      <Input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
      {error && <p className="text-destructive col-span-2 text-sm">{error}</p>}
      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Adding…" : "Add Plan"}
      </Button>
    </form>
  );
}
