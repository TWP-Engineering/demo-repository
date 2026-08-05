"use client";

import { Fragment, useState, useTransition } from "react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateTeamMemberPersonalInfo } from "@/app/(protected)/team/actions";

export type TeamMemberPersonalInfo = {
  id: number;
  team: string | null;
  role: string | null;
  employmentStatus: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  identityNumber: string | null;
  passportNationality: string | null;
  passportNumber: string | null;
  passportDateOfIssue: string | null;
  passportExpiry: string | null;
  phoneNumber: string | null;
  email: string | null;
  marriage: string | null;
  address: string | null;
  contract: string | null;
  nextOfKin: string | null;
  contactKin: string | null;
  medicalAid: string | null;
  bankDetails: string | null;
};

type FieldKey = keyof Omit<TeamMemberPersonalInfo, "id">;

const FIELDS: { key: FieldKey; label: string }[] = [
  { key: "team", label: "DEPARTMENT" },
  { key: "role", label: "ROLE" },
  { key: "employmentStatus", label: "EMPLOYMENT STATUS" },
  { key: "gender", label: "GENDER" },
  { key: "dateOfBirth", label: "DATE OF BIRTH" },
  { key: "identityNumber", label: "IDENTITY #" },
  { key: "passportNationality", label: "PASSPORT NATIONALITY" },
  { key: "passportNumber", label: "PASSPORT #" },
  { key: "passportDateOfIssue", label: "PASSPORT DATE OF ISSUE" },
  { key: "passportExpiry", label: "PASSPORT EXPIRY" },
  { key: "phoneNumber", label: "PHONE NUMBER" },
  { key: "email", label: "EMAIL" },
  { key: "marriage", label: "MARRIAGE" },
  { key: "address", label: "ADDRESS" },
  { key: "contract", label: "CONTRACT" },
  { key: "nextOfKin", label: "NEXT OF KIN" },
  { key: "contactKin", label: "CONTACT KIN" },
  { key: "medicalAid", label: "MEDICAL AID" },
  { key: "bankDetails", label: "BANK DETAILS" },
];

export function PersonalInfoDialog({
  member,
  displayName,
}: {
  member: TeamMemberPersonalInfo;
  displayName: string;
}) {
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
    const formData = new FormData();
    for (const { key } of FIELDS) {
      formData.set(key, values[key] ?? "");
    }
    startTransition(async () => {
      try {
        await updateTeamMemberPersonalInfo(member.id, formData);
        setEditing(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <button className="text-sm underline underline-offset-4 hover:no-underline">
          View
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{displayName} - Personal Information</DialogTitle>
        </DialogHeader>

        {editing ? (
          <div className="space-y-3">
            {FIELDS.map(({ key, label }) => (
              <div key={key} className="space-y-1">
                <label className="text-muted-foreground text-xs">{label}</label>
                <Input value={values[key] ?? ""} onChange={(e) => updateField(key, e.target.value)} />
              </div>
            ))}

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
                    <span>{values[key]}</span>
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
