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
import { addTeamMember } from "@/app/(protected)/team/actions";

export function AddTeamMemberDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setName("");
      setSurname("");
      setError(null);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Enter a name.");
      return;
    }
    if (!surname.trim()) {
      setError("Enter a surname.");
      return;
    }

    const formData = new FormData();
    formData.set("name", name);
    formData.set("surname", surname);

    startTransition(async () => {
      try {
        await addTeamMember(formData);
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
        <Button variant="outline" size="sm">
          + Add New Team Member
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Team Member</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <label className="text-muted-foreground text-xs">Name</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. David" />
          </div>
          <div className="space-y-1">
            <label className="text-muted-foreground text-xs">Surname</label>
            <Input
              value={surname}
              onChange={(e) => setSurname(e.target.value)}
              placeholder="e.g. Garrett"
            />
          </div>
          <p className="text-muted-foreground text-xs">
            Department, role, and other details can be filled in afterward via Personal
            Information.
          </p>
          {error && <p className="text-destructive text-sm">{error}</p>}
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Adding..." : "Add Team Member"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
