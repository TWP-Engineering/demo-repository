"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createReview, createDevelopmentPlan } from "@/app/(protected)/reviews/actions";

export function AddReviewForm({ teamMemberId }: { teamMemberId: number }) {
  const router = useRouter();
  const [reviewDate, setReviewDate] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [notes, setNotes] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!reviewDate || !reviewerName.trim()) {
      setError("Enter a review date and reviewer name.");
      return;
    }

    const formData = new FormData();
    formData.set("teamMemberId", String(teamMemberId));
    formData.set("reviewDate", reviewDate);
    formData.set("reviewerName", reviewerName);
    if (notes.trim()) formData.set("notes", notes);

    startTransition(async () => {
      try {
        await createReview(formData);
        router.refresh();
        setReviewDate("");
        setReviewerName("");
        setNotes("");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-2 pt-2">
      <Input type="date" value={reviewDate} onChange={(e) => setReviewDate(e.target.value)} />
      <Input placeholder="Reviewer name" value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} />
      <textarea
        className="col-span-2 h-16 rounded-md border border-input bg-transparent px-3 py-1 text-sm outline-none"
        placeholder="Notes (optional)"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      {error && <p className="text-destructive col-span-2 text-sm">{error}</p>}
      <Button type="submit" size="sm" disabled={isPending} className="col-span-2">
        {isPending ? "Adding…" : "Add Review"}
      </Button>
    </form>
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
