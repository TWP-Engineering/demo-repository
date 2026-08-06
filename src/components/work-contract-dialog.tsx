"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { updateTeamMemberWorkContract } from "@/app/(protected)/team/actions";

export function WorkContractDialog({
  memberId,
  displayName,
  fileName,
  trigger,
}: {
  memberId: number;
  displayName: string;
  fileName: string | null;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signedDate, setSignedDate] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setSignedDate("");
      setFile(null);
      setError(null);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!signedDate) {
      setError("Enter the date of signage.");
      return;
    }
    if (!file) {
      setError("Choose the work contract file.");
      return;
    }

    const formData = new FormData();
    formData.set("memberId", String(memberId));
    formData.set("signedDate", signedDate);
    formData.set("file", file);

    startTransition(async () => {
      try {
        await updateTeamMemberWorkContract(formData);
        router.refresh();
        setOpen(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{displayName} - Work Contract</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          {fileName && (
            <a
              href={`/api/team-contracts/${memberId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground block truncate text-xs underline-offset-4 hover:underline"
            >
              Current file: {fileName}
            </a>
          )}
          <div className="space-y-1">
            <label className="text-muted-foreground text-xs">Date of Signage</label>
            <Input
              type="date"
              value={signedDate}
              onChange={(e) => setSignedDate(e.target.value)}
            />
          </div>
          <div className="space-y-1">
            <label className="text-muted-foreground text-xs">Work Contract File</label>
            <input
              type="file"
              className="block w-full text-xs"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
          {error && <p className="text-destructive text-sm">{error}</p>}
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Uploading..." : "Upload"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
