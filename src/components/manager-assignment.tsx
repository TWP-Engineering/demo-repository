"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setTeamMemberManager } from "@/app/(protected)/reviews/actions";

const SELECT_CLASS =
  "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

export function ManagerAssignment({
  teamMemberId,
  managerId,
  options,
}: {
  teamMemberId: number;
  managerId: number | null;
  options: Array<{ id: number; name: string; surname: string }>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleChange(value: string) {
    setError(null);
    const nextManagerId = value ? Number(value) : null;

    startTransition(async () => {
      try {
        await setTeamMemberManager(teamMemberId, nextManagerId);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    });
  }

  return (
    <div className="space-y-1">
      <label className="text-sm font-medium">Performance manager</label>
      <select
        className={SELECT_CLASS}
        value={managerId ?? ""}
        disabled={isPending}
        onChange={(e) => handleChange(e.target.value)}
      >
        <option value="">No manager assigned</option>
        {options
          .filter((o) => o.id !== teamMemberId)
          .map((o) => (
            <option key={o.id} value={o.id}>
              {o.name} {o.surname}
            </option>
          ))}
      </select>
      {error && <p className="text-destructive text-sm">{error}</p>}
      <p className="text-muted-foreground text-xs">
        Review reminders for this person, and access to their review data, go to whoever is set here.
      </p>
    </div>
  );
}
