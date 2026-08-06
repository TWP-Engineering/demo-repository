"use client";

import { useState, useTransition } from "react";
import { Fragment } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, formatDisplayDate } from "@/lib/utils";
import { updateTeamMemberRescueCo } from "@/app/(protected)/team/actions";

const RESCUE_CO_PLANS = ["All Africa", "Southern Africa", "East Africa", "Kenya"] as const;
const RESCUE_CO_DURATIONS = ["Annual", "Short Term"] as const;

export type TeamMemberRescueCo = {
  id: number;
  rescueCoExpiryDate: string | null;
  rescueCoPlan: string | null;
  rescueCoDuration: string | null;
};

type FieldKey = keyof Omit<TeamMemberRescueCo, "id">;

const FIELDS: { key: FieldKey; label: string }[] = [
  { key: "rescueCoExpiryDate", label: "EXPIRY DATE" },
  { key: "rescueCoPlan", label: "PLAN" },
  { key: "rescueCoDuration", label: "DURATION" },
];

export function RescueCoDialog({
  member,
  displayName,
  trigger,
}: {
  member: TeamMemberRescueCo;
  displayName: string;
  trigger: React.ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState(member);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setEditing(false);
      setError(null);
      setValues(member);
    }
  }

  function updateField(key: FieldKey, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function handleCancelEdit() {
    setValues(member);
    setEditing(false);
    setError(null);
  }

  function handleSave() {
    setError(null);
    if (!values.rescueCoExpiryDate) {
      setError("Enter the expiry date.");
      return;
    }
    if (!values.rescueCoPlan) {
      setError("Select a plan.");
      return;
    }
    if (!values.rescueCoDuration) {
      setError("Select a duration.");
      return;
    }

    const formData = new FormData();
    formData.set("memberId", String(member.id));
    formData.set("expiryDate", values.rescueCoExpiryDate);
    formData.set("plan", values.rescueCoPlan);
    formData.set("duration", values.rescueCoDuration);

    startTransition(async () => {
      try {
        await updateTeamMemberRescueCo(formData);
        setEditing(false);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{displayName} - Rescue.co</DialogTitle>
        </DialogHeader>

        {editing ? (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Expiry Date</label>
              <Input
                type="date"
                value={values.rescueCoExpiryDate ?? ""}
                onChange={(e) => updateField("rescueCoExpiryDate", e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Plan</label>
              <div className="flex flex-wrap gap-2">
                {RESCUE_CO_PLANS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => updateField("rescueCoPlan", option)}
                    className={cn(
                      "rounded-md border px-2 py-1 text-xs transition-colors",
                      values.rescueCoPlan === option
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-transparent hover:bg-accent"
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-muted-foreground text-xs">Duration</label>
              <div className="flex flex-wrap gap-2">
                {RESCUE_CO_DURATIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => updateField("rescueCoDuration", option)}
                    className={cn(
                      "rounded-md border px-2 py-1 text-xs transition-colors",
                      values.rescueCoDuration === option
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-input bg-transparent hover:bg-accent"
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-destructive text-sm">{error}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={handleCancelEdit} disabled={isPending}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={isPending}>
                {isPending ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {FIELDS.map(({ key, label }) => (
                <Fragment key={key}>
                  <span className="text-muted-foreground font-medium">{label}</span>
                  {values[key] ? (
                    <span>
                      {key === "rescueCoExpiryDate" ? formatDisplayDate(values[key]) : values[key]}
                    </span>
                  ) : (
                    <span className="text-red-600">Not Added Yet</span>
                  )}
                </Fragment>
              ))}
            </div>
            <div className="flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                Edit
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
