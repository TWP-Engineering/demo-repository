"use client";

import { useRef, useState, useTransition } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { submitExpeditionChecklist } from "@/app/checklist/actions";

type VehicleOption = {
  id: number;
  registrationNumber: string;
  callsign: string | null;
};

const selectClassName =
  "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-muted-foreground text-xs">{label}</label>
      {children}
    </div>
  );
}

function SectionHeader({ children }: { children: ReactNode }) {
  return (
    <div className="bg-muted rounded-md px-3 py-1.5 text-sm font-medium">
      {children}
    </div>
  );
}

export function ExpeditionChecklistForm({
  vehicles,
}: {
  vehicles: VehicleOption[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      try {
        await submitExpeditionChecklist(formData);
        setSubmitted(true);
        formRef.current?.reset();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again."
        );
      }
    });
  }

  if (submitted) {
    return (
      <Card>
        <CardContent className="space-y-3 py-8 text-center">
          <p className="text-lg font-medium">Checklist submitted</p>
          <p className="text-muted-foreground text-sm">
            Thanks — the fleet overview has been updated.
          </p>
          <Button variant="outline" onClick={() => setSubmitted(false)}>
            Submit another
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
          <Field label="Driver">
            <Input name="driverName" required placeholder="Your name" />
          </Field>

          <Field label="Vehicle registration">
            <select
              name="vehicleId"
              required
              defaultValue=""
              className={selectClassName}
            >
              <option value="" disabled>
                Select a vehicle
              </option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registrationNumber}
                  {v.callsign ? ` - ${v.callsign}` : ""}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Expedition">
            <Input
              name="expeditionName"
              placeholder="e.g. Middle Zambezi Expedition (Zim)"
            />
          </Field>

          <SectionHeader>Pre-expedition</SectionHeader>
          <Field label="Date vehicle received">
            <Input name="preExpeditionDate" type="date" />
          </Field>
          <Field label="Mileage">
            <Input name="preMileage" type="number" min={0} placeholder="km" />
          </Field>
          <Field label="IBDF valid until">
            <Input name="preIbdfValidUntil" type="date" />
          </Field>

          <SectionHeader>Post-expedition</SectionHeader>
          <Field label="Date vehicle returned">
            <Input name="postExpeditionDate" type="date" required />
          </Field>
          <Field label="Mileage">
            <Input
              name="postMileage"
              type="number"
              min={0}
              required
              placeholder="km"
            />
          </Field>
          <Field label="IBDF valid until">
            <Input name="postIbdfValidUntil" type="date" />
          </Field>

          {error && <p className="text-destructive text-sm">{error}</p>}

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Submitting..." : "Submit Checklist"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
