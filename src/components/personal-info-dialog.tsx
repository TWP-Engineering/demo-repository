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
import { RoleBadges } from "@/components/role-badges";
import { ROLE_OPTIONS, roleParts } from "@/lib/team-roles";
import { cn } from "@/lib/utils";
import { updateTeamMemberPersonalInfo } from "@/app/(protected)/team/actions";

function isKnownRole(value: string): boolean {
  return (ROLE_OPTIONS as readonly string[]).includes(value);
}

// Uncontrolled-with-initial-value: internal state seeds once from `value`
// (on mount - RolePicker remounts fresh each time the dialog re-enters edit
// mode) and pushes combined changes up via onChange. A purely value-derived
// version breaks the moment "Other" is enabled with empty text, since an
// empty custom role contributes nothing to the serialized string and the
// toggle would appear to revert on the next render.
function RolePicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const initialParts = roleParts(value);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(initialParts.filter(isKnownRole))
  );
  const [otherEnabled, setOtherEnabled] = useState(() =>
    initialParts.some((part) => !isKnownRole(part))
  );
  const [otherText, setOtherText] = useState(() =>
    initialParts.filter((part) => !isKnownRole(part)).join("/")
  );

  function commit(nextSelected: Set<string>, nextOtherEnabled: boolean, nextOtherText: string) {
    const combined = ROLE_OPTIONS.filter((role) => nextSelected.has(role)) as string[];
    if (nextOtherEnabled && nextOtherText.trim()) combined.push(nextOtherText.trim());
    onChange(combined.join("/"));
  }

  function toggleRole(role: string) {
    const next = new Set(selected);
    if (next.has(role)) next.delete(role);
    else next.add(role);
    setSelected(next);
    commit(next, otherEnabled, otherText);
  }

  function toggleOther() {
    const next = !otherEnabled;
    setOtherEnabled(next);
    commit(selected, next, otherText);
  }

  function handleOtherTextChange(text: string) {
    setOtherText(text);
    commit(selected, true, text);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {ROLE_OPTIONS.map((role) => (
          <button
            key={role}
            type="button"
            onClick={() => toggleRole(role)}
            className={cn(
              "rounded-md border px-2 py-1 text-xs transition-colors",
              selected.has(role)
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input bg-transparent hover:bg-accent"
            )}
          >
            {role}
          </button>
        ))}
        <button
          type="button"
          onClick={toggleOther}
          className={cn(
            "rounded-md border px-2 py-1 text-xs transition-colors",
            otherEnabled
              ? "border-primary bg-primary text-primary-foreground"
              : "border-input bg-transparent hover:bg-accent"
          )}
        >
          Other
        </button>
      </div>
      {otherEnabled && (
        <Input
          value={otherText}
          onChange={(e) => handleOtherTextChange(e.target.value)}
          placeholder="Enter role"
        />
      )}
    </div>
  );
}

export type TeamMemberPersonalInfo = {
  id: number;
  name: string;
  surname: string;
  nickname: string | null;
  team: string | null;
  role: string | null;
  employmentStatus: string | null;
  dateOfBirth: string | null;
  passportNationality: string | null;
  phoneNumber: string | null;
  email: string | null;
  nextOfKin: string | null;
  contactKin: string | null;
  medicalAid: string | null;
};

type FieldKey = keyof Omit<TeamMemberPersonalInfo, "id">;

const FIELDS: { key: FieldKey; label: string }[] = [
  { key: "name", label: "NAME" },
  { key: "surname", label: "SURNAME" },
  { key: "nickname", label: "NICKNAME" },
  { key: "team", label: "DEPARTMENT" },
  { key: "role", label: "ROLE" },
  { key: "employmentStatus", label: "EMPLOYMENT STATUS" },
  { key: "dateOfBirth", label: "DATE OF BIRTH" },
  { key: "passportNationality", label: "NATIONALITY" },
  { key: "phoneNumber", label: "PHONE NUMBER" },
  { key: "email", label: "EMAIL" },
  { key: "nextOfKin", label: "NEXT OF KIN" },
  { key: "contactKin", label: "CONTACT KIN" },
  { key: "medicalAid", label: "MEDICAL AID" },
];

export function PersonalInfoDialog({
  member,
  displayName,
  trigger,
}: {
  member: TeamMemberPersonalInfo;
  displayName: string;
  trigger?: React.ReactNode;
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
        {trigger ?? (
          <button className="text-sm underline underline-offset-4 hover:no-underline">
            View
          </button>
        )}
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
                {key === "role" ? (
                  <RolePicker value={values.role ?? ""} onChange={(v) => updateField("role", v)} />
                ) : (
                  <Input
                    value={values[key] ?? ""}
                    onChange={(e) => updateField(key, e.target.value)}
                  />
                )}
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
              {FIELDS.map(({ key, label }) => {
                // No nickname is common and not worth flagging - unlike the
                // other fields, just omit the line rather than show "Not
                // Added Yet".
                if (key === "nickname" && !values.nickname) return null;
                return (
                  <Fragment key={key}>
                    <span className="text-muted-foreground font-medium">{label}</span>
                    {values[key] ? (
                      key === "role" ? (
                        <RoleBadges role={values.role!} />
                      ) : (
                        <span>{values[key]}</span>
                      )
                    ) : (
                      <span className="text-red-600">Not Added Yet</span>
                    )}
                  </Fragment>
                );
              })}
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
