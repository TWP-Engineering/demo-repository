"use client";

import { useState, useTransition } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  VEHICLE_CHECKLIST_SECTIONS,
  TRAILER_SECTIONS,
  checklistItemFieldName,
  type ChecklistSectionDef,
} from "@/lib/vehicle-checklist-items";
import { COUNTRY_OPTIONS } from "@/lib/countries";
import { formatDisplayDate } from "@/lib/utils";
import { ToolkitChecklistForm } from "@/components/toolkit-checklist-form";
import { submitVehicleChecklist } from "@/app/checklist/actions";

export type VehicleOption = {
  id: number;
  registrationNumber: string;
  callsign: string | null;
};

export type ChecklistType = "Pre-Expedition" | "Post-Expedition";

export type ItemState = { checked: boolean; comment: string };

export const selectClassName =
  "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

export function todayIsoDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function emptyItemStates(sections: ChecklistSectionDef[]): Record<string, ItemState> {
  const states: Record<string, ItemState> = {};
  for (const section of sections) {
    for (const item of section.items) {
      states[item.key] = { checked: false, comment: "" };
    }
  }
  return states;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-muted-foreground text-xs">{label}</label>
      {children}
    </div>
  );
}

export function SectionHeader({ children }: { children: ReactNode }) {
  return (
    <div className="bg-muted rounded-md px-3 py-1.5 text-sm font-medium">
      {children}
    </div>
  );
}

export function ChecklistSection({
  section,
  checklistType,
  itemStates,
  onItemChange,
  windshieldPhoto,
  onWindshieldPhotoChange,
}: {
  section: ChecklistSectionDef;
  checklistType: ChecklistType;
  itemStates: Record<string, ItemState>;
  onItemChange: (key: string, state: ItemState) => void;
  windshieldPhoto: File | null;
  onWindshieldPhotoChange: (file: File | null) => void;
}) {
  return (
    <div className="space-y-2">
      <SectionHeader>{section.label}</SectionHeader>
      {section.note && (
        <p className="text-muted-foreground text-xs">{section.note}</p>
      )}
      <div className="space-y-3">
        {section.items.map((item) => {
          const state = itemStates[item.key] ?? { checked: false, comment: "" };
          const label =
            checklistType === "Post-Expedition" && item.postLabel
              ? item.postLabel
              : item.label;
          return (
            <div key={item.key} className="space-y-1.5 border-b pb-2 last:border-0">
              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  className="mt-0.5 size-4 shrink-0"
                  checked={state.checked}
                  onChange={(e) =>
                    onItemChange(item.key, { ...state, checked: e.target.checked })
                  }
                />
                <div className="flex-1 text-sm">
                  {label}
                  {item.note && (
                    <span className="text-muted-foreground ml-1.5 text-xs">
                      ({item.note})
                    </span>
                  )}
                </div>
              </div>
              <Input
                value={state.comment}
                onChange={(e) =>
                  onItemChange(item.key, { ...state, comment: e.target.value })
                }
                placeholder="Comments"
                className="ml-6 w-[calc(100%-1.5rem)]"
              />
              {item.photo && (
                <div className="ml-6">
                  <input
                    type="file"
                    accept="image/*"
                    className="block w-full text-xs"
                    onChange={(e) =>
                      onWindshieldPhotoChange(e.target.files?.[0] ?? null)
                    }
                  />
                  {windshieldPhoto && (
                    <p className="text-muted-foreground mt-1 text-xs">
                      {windshieldPhoto.name}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function VehicleChecklistForm({
  vehicles,
  trailers,
  vehicleId: fixedVehicleId,
  onSubmitted,
}: {
  vehicles?: VehicleOption[];
  trailers?: VehicleOption[];
  vehicleId?: number;
  onSubmitted?: () => void;
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [driverName, setDriverName] = useState("");
  const [country, setCountry] = useState("");
  const [otherCountry, setOtherCountry] = useState("");
  const [tripName, setTripName] = useState("");
  const [mileage, setMileage] = useState("");
  const [checklistType, setChecklistType] = useState<ChecklistType>("Pre-Expedition");
  const [date, setDate] = useState(todayIsoDate());

  const [towingTrailer, setTowingTrailer] = useState(false);
  const [trailerId, setTrailerId] = useState("");
  const [itemStates, setItemStates] = useState<Record<string, ItemState>>(
    emptyItemStates(VEHICLE_CHECKLIST_SECTIONS)
  );
  const [trailerItemStates, setTrailerItemStates] = useState<Record<string, ItemState>>(
    emptyItemStates(TRAILER_SECTIONS)
  );
  const [windshieldPhoto, setWindshieldPhoto] = useState<File | null>(null);
  const [damagesNotes, setDamagesNotes] = useState("");

  function resetAll() {
    setStep(1);
    setSelectedVehicleId("");
    setDriverName("");
    setCountry("");
    setOtherCountry("");
    setTripName("");
    setMileage("");
    setChecklistType("Pre-Expedition");
    setDate(todayIsoDate());
    setTowingTrailer(false);
    setTrailerId("");
    setItemStates(emptyItemStates(VEHICLE_CHECKLIST_SECTIONS));
    setTrailerItemStates(emptyItemStates(TRAILER_SECTIONS));
    setWindshieldPhoto(null);
    setDamagesNotes("");
  }

  function handleContinue() {
    if (vehicles && !selectedVehicleId) {
      setError("Choose a vehicle.");
      return;
    }
    if (!driverName.trim()) {
      setError("Enter the driver's name.");
      return;
    }
    if (!country) {
      setError("Select the vehicle's current location.");
      return;
    }
    if (country === "Other" && !otherCountry.trim()) {
      setError("Enter the country name.");
      return;
    }
    if (!tripName.trim()) {
      setError("Enter the trip name.");
      return;
    }
    if (mileage.trim() === "" || Number.isNaN(Number(mileage))) {
      setError("Enter the current mileage.");
      return;
    }
    setError(null);
    setStep(2);
  }

  function handleSubmit() {
    setError(null);

    const vehicleId = fixedVehicleId ?? Number(selectedVehicleId);
    if (!Number.isInteger(vehicleId)) {
      setError("Choose a vehicle.");
      return;
    }

    const resolvedLocation = country === "Other" ? otherCountry.trim() : country;

    const formData = new FormData();
    formData.set("vehicleId", String(vehicleId));
    formData.set("driverName", driverName);
    formData.set("currentLocation", resolvedLocation);
    formData.set("tripName", tripName);
    formData.set("checklistType", checklistType);
    formData.set("mileage", mileage);
    formData.set("checklistDate", date);
    formData.set("towingTrailer", String(towingTrailer));
    formData.set("damagesNotes", damagesNotes);

    for (const [key, state] of Object.entries(itemStates)) {
      if (state.checked) formData.set(checklistItemFieldName(key, "checked"), "on");
      formData.set(checklistItemFieldName(key, "comment"), state.comment);
    }
    if (windshieldPhoto) {
      formData.set(checklistItemFieldName("windshield_cracks", "photo"), windshieldPhoto);
    }
    if (towingTrailer) {
      if (trailerId) formData.set("trailerId", trailerId);
      for (const [key, state] of Object.entries(trailerItemStates)) {
        if (state.checked) formData.set(checklistItemFieldName(key, "checked"), "on");
        formData.set(checklistItemFieldName(key, "comment"), state.comment);
      }
    }

    startTransition(async () => {
      try {
        await submitVehicleChecklist(formData);
        onSubmitted?.();
        setStep(3);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong. Please try again."
        );
      }
    });
  }

  if (submitted) {
    return (
      <div className="space-y-3 py-8 text-center">
        <p className="text-lg font-medium">Checklists submitted</p>
        <p className="text-muted-foreground text-sm">
          Thanks — the vehicle checklist and toolkit checklist have both been
          recorded, and the fleet overview has been updated.
        </p>
        <Button
          variant="outline"
          onClick={() => {
            setSubmitted(false);
            resetAll();
          }}
        >
          Submit another
        </Button>
      </div>
    );
  }

  if (step === 1) {
    return (
      <div className="space-y-4">
        {vehicles && (
          <Field label="Vehicle registration">
            <select
              value={selectedVehicleId}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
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
        )}
        <Field label="Driver Name">
          <Input
            value={driverName}
            onChange={(e) => setDriverName(e.target.value)}
            placeholder="Driver's name"
          />
        </Field>
        <Field label="Current Location">
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className={selectClassName}
          >
            <option value="" disabled>
              Select a country
            </option>
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {country === "Other" && (
            <Input
              value={otherCountry}
              onChange={(e) => setOtherCountry(e.target.value)}
              placeholder="Country name"
              className="mt-2"
            />
          )}
        </Field>
        <Field label="Trip Name">
          <Input
            value={tripName}
            onChange={(e) => setTripName(e.target.value)}
            placeholder="e.g. Middle Zambezi Expedition (Zim)"
          />
        </Field>
        <Field label="Current Mileage">
          <Input
            type="number"
            min={0}
            value={mileage}
            onChange={(e) => setMileage(e.target.value)}
            placeholder="km"
          />
        </Field>
        <Field label="Checklist Type">
          <select
            value={checklistType}
            onChange={(e) => setChecklistType(e.target.value as ChecklistType)}
            className={selectClassName}
          >
            <option value="Pre-Expedition">Pre-Expedition</option>
            <option value="Post-Expedition">Post-Expedition</option>
          </select>
        </Field>
        <Field label="Date">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>

        {error && <p className="text-destructive text-sm">{error}</p>}

        <Button className="w-full" onClick={handleContinue}>
          Continue
        </Button>
      </div>
    );
  }

  if (step === 3) {
    return (
      <div className="space-y-5">
        <div className="bg-muted space-y-1 rounded-md px-3 py-2 text-sm">
          <p className="font-medium">Vehicle Checklist submitted.</p>
          <p className="text-muted-foreground text-xs">
            Now complete the Toolkit Checklist for this vehicle.
          </p>
        </div>

        <ToolkitChecklistForm
          vehicleId={fixedVehicleId ?? Number(selectedVehicleId)}
          initialDriverName={driverName}
          initialDate={date}
          showOwnConfirmation={false}
          onSubmitted={() => setSubmitted(true)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-muted space-y-1 rounded-md px-3 py-2 text-sm">
        <p>
          <span className="text-muted-foreground">Driver:</span> {driverName}
        </p>
        <p>
          <span className="text-muted-foreground">Location:</span>{" "}
          {country === "Other" ? otherCountry : country}
        </p>
        <p>
          <span className="text-muted-foreground">Trip:</span> {tripName}
        </p>
        <p>
          <span className="text-muted-foreground">Mileage:</span> {mileage} km
        </p>
        <p>
          <span className="text-muted-foreground">Type:</span> {checklistType}
        </p>
        <p>
          <span className="text-muted-foreground">Date:</span> {formatDisplayDate(date)}
        </p>
      </div>

      {VEHICLE_CHECKLIST_SECTIONS.map((section) => (
        <ChecklistSection
          key={section.key}
          section={section}
          checklistType={checklistType}
          itemStates={itemStates}
          onItemChange={(key, state) =>
            setItemStates((prev) => ({ ...prev, [key]: state }))
          }
          windshieldPhoto={windshieldPhoto}
          onWindshieldPhotoChange={setWindshieldPhoto}
        />
      ))}

      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          className="size-4"
          checked={towingTrailer}
          onChange={(e) => setTowingTrailer(e.target.checked)}
        />
        <label className="text-sm">Towing a trailer?</label>
      </div>

      {towingTrailer && (
        <>
          {trailers && (
            <Field label="Trailer registration">
              <select
                value={trailerId}
                onChange={(e) => setTrailerId(e.target.value)}
                className={selectClassName}
              >
                <option value="" disabled>
                  Select a trailer
                </option>
                {trailers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.registrationNumber}
                    {t.callsign ? ` - ${t.callsign}` : ""}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {TRAILER_SECTIONS.map((section) => (
            <ChecklistSection
              key={section.key}
              section={section}
              checklistType={checklistType}
              itemStates={trailerItemStates}
              onItemChange={(key, state) =>
                setTrailerItemStates((prev) => ({ ...prev, [key]: state }))
              }
              windshieldPhoto={null}
              onWindshieldPhotoChange={() => {}}
            />
          ))}
        </>
      )}

      <div className="space-y-2">
        <SectionHeader>
          Any other damages/defects that were not listed above?
        </SectionHeader>
        <textarea
          value={damagesNotes}
          onChange={(e) => setDamagesNotes(e.target.value)}
          rows={4}
          className="border-input min-h-20 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
      </div>

      {error && <p className="text-destructive text-sm">{error}</p>}

      <div className="flex gap-2">
        <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>
          Back
        </Button>
        <Button className="flex-1" onClick={handleSubmit} disabled={isPending}>
          {isPending ? "Submitting..." : "Submit Checklist"}
        </Button>
      </div>
    </div>
  );
}
