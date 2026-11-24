"use client";

import { useRef, useState, useTransition } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { MapPin, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  VEHICLE_CHECKLIST_SECTIONS,
  TRAILER_SECTIONS,
  checklistItemFieldName,
  resolveItemLabel,
  type ChecklistSectionDef,
} from "@/lib/vehicle-checklist-items";
import { TOOLKIT_CHECKLIST_SECTIONS, resolveToolkitItemLabel } from "@/lib/toolkit-checklist-items";
import { COUNTRY_OPTIONS } from "@/lib/countries";
import { compressImage, compressImages } from "@/lib/image-compression";
import { formatDisplayDate } from "@/lib/utils";
import { checklistOutboxEntries, newSubmissionId, submitThroughOutbox } from "@/lib/driver-app-outbox";
import { useDeviceTown } from "@/components/use-device-town";
import { mileageRangeError } from "@/lib/mileage-validation";

export type VehicleOption = {
  id: number;
  registrationNumber: string;
  callsign: string | null;
};

export type ChecklistType = "Pre-Expedition" | "Post-Expedition";

// Trip picker option for typing a trip name that isn't in the open trips list.
const OTHER_TRIP = "__other__";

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

export function PhotoAttachments({
  photos,
  onAdd,
  onRemove,
}: {
  photos: File[];
  onAdd: (files: File[]) => void;
  onRemove: (index: number) => void;
}) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setIsProcessing(true);
    try {
      onAdd(await compressImages(Array.from(fileList)));
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <div className="space-y-2">
      <SectionHeader>Photos</SectionHeader>
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={isProcessing}
        onClick={() => cameraInputRef.current?.click()}
      >
        {isProcessing ? "Processing..." : "Add Photos"}
      </Button>
      <button
        type="button"
        disabled={isProcessing}
        onClick={() => galleryInputRef.current?.click()}
        className="text-muted-foreground block w-full text-center text-xs underline-offset-4 hover:underline disabled:opacity-50"
      >
        Or choose from gallery
      </button>
      {photos.length > 0 && (
        <ul className="space-y-1">
          {photos.map((file, index) => (
            <li
              key={`${file.name}-${index}`}
              className="flex items-center justify-between gap-2 rounded-md border px-2 py-1 text-xs"
            >
              <span className="truncate">{file.name}</span>
              <button
                type="button"
                onClick={() => onRemove(index)}
                className="text-muted-foreground hover:text-destructive shrink-0"
              >
                <X className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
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
                    capture="environment"
                    className="block w-full text-xs"
                    onChange={(e) => {
                      const raw = e.target.files?.[0] ?? null;
                      if (!raw) {
                        onWindshieldPhotoChange(null);
                        return;
                      }
                      compressImage(raw).then(onWindshieldPhotoChange);
                    }}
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

function SummaryItemRow({
  label,
  checked,
  comment,
}: {
  label: string;
  checked: boolean;
  comment: string;
}) {
  return (
    <div className="border-b py-1.5 text-sm last:border-0">
      <div className="flex items-start justify-between gap-2">
        <span>{label}</span>
        <span
          className={
            checked ? "shrink-0 font-medium text-emerald-600" : "text-muted-foreground shrink-0"
          }
        >
          {checked ? "Yes" : "No"}
        </span>
      </div>
      {comment && <p className="text-muted-foreground mt-0.5 text-xs">Comment: {comment}</p>}
    </div>
  );
}

function SummarySectionBlock({
  section,
  itemStates,
  resolveLabel,
}: {
  section: ChecklistSectionDef;
  itemStates: Record<string, ItemState>;
  resolveLabel: (itemKey: string) => string;
}) {
  return (
    <div className="space-y-1">
      <SectionHeader>{section.label}</SectionHeader>
      <div>
        {section.items.map((item) => {
          const state = itemStates[item.key] ?? { checked: false, comment: "" };
          return (
            <SummaryItemRow
              key={item.key}
              label={resolveLabel(item.key)}
              checked={state.checked}
              comment={state.comment}
            />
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
  lastMileageByVehicleId,
  openTripsByVehicleId,
  onSubmitted,
  onCancel,
}: {
  vehicles?: VehicleOption[];
  trailers?: VehicleOption[];
  vehicleId?: number;
  // Optional: without it the mileage range is only checked on final submit.
  lastMileageByVehicleId?: Record<number, number>;
  // Optional: without it the trip name is always typed (see open-trips.ts).
  openTripsByVehicleId?: Record<number, string[]>;
  onSubmitted?: () => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<false | "sent" | "queued">(false);

  const [selectedVehicleId, setSelectedVehicleId] = useState("");
  const [driverName, setDriverName] = useState("");
  const [country, setCountry] = useState("");
  const [otherCountry, setOtherCountry] = useState("");
  const [tripName, setTripName] = useState("");
  const [tripChoice, setTripChoice] = useState("");
  const [mileage, setMileage] = useState("");
  const [checklistType, setChecklistType] = useState<ChecklistType>("Pre-Expedition");
  const [date, setDate] = useState(todayIsoDate());

  // A Post-Expedition checklist picks its trip from the vehicle's open trips
  // (falling back to typing via "Other trip"), so the Pre and Post trip names
  // match exactly. A choice left over from another vehicle/type doesn't count.
  const openTrips =
    checklistType === "Post-Expedition"
      ? (openTripsByVehicleId?.[fixedVehicleId ?? Number(selectedVehicleId)] ?? [])
      : [];
  const validTripChoice =
    tripChoice === OTHER_TRIP || openTrips.includes(tripChoice) ? tripChoice : "";
  const trip =
    openTrips.length > 0 && validTripChoice !== OTHER_TRIP ? validTripChoice : tripName.trim();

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
  const [vehiclePhotos, setVehiclePhotos] = useState<File[]>([]);

  const [toolkitDriverName, setToolkitDriverName] = useState("");
  const [toolkitDate, setToolkitDate] = useState("");
  const [toolkitItemStates, setToolkitItemStates] = useState<Record<string, ItemState>>(
    emptyItemStates(TOOLKIT_CHECKLIST_SECTIONS)
  );
  const [toolkitNotes, setToolkitNotes] = useState("");
  const [toolkitPhotos, setToolkitPhotos] = useState<File[]>([]);

  // Location comes from the device's GPS and can't be edited; the country
  // picker only appears when it can't be detected.
  const deviceTown = useDeviceTown();
  const location =
    deviceTown.status === "found"
      ? deviceTown.town
      : deviceTown.status === "positionOnly"
        ? ""
        : country === "Other"
          ? otherCountry.trim()
          : country;
  const locationLabel =
    deviceTown.status === "positionOnly" ? "GPS position recorded" : location;

  function resetAll() {
    setStep(1);
    setSelectedVehicleId("");
    setDriverName("");
    setCountry("");
    setOtherCountry("");
    setTripName("");
    setTripChoice("");
    setMileage("");
    setChecklistType("Pre-Expedition");
    setDate(todayIsoDate());
    setTowingTrailer(false);
    setTrailerId("");
    setItemStates(emptyItemStates(VEHICLE_CHECKLIST_SECTIONS));
    setTrailerItemStates(emptyItemStates(TRAILER_SECTIONS));
    setWindshieldPhoto(null);
    setDamagesNotes("");
    setVehiclePhotos([]);
    setToolkitDriverName("");
    setToolkitDate("");
    setToolkitItemStates(emptyItemStates(TOOLKIT_CHECKLIST_SECTIONS));
    setToolkitNotes("");
    setToolkitPhotos([]);
  }

  function handleContinueFromInfo() {
    if (vehicles && !selectedVehicleId) {
      setError("Choose a vehicle.");
      return;
    }
    if (!driverName.trim()) {
      setError("Enter the driver's name.");
      return;
    }
    if (deviceTown.status === "locating") {
      setError("Still finding your location - please wait a moment.");
      return;
    }
    if (deviceTown.status === "unavailable") {
      if (!country) {
        setError("Select the vehicle's current location.");
        return;
      }
      if (country === "Other" && !otherCountry.trim()) {
        setError("Enter the country name.");
        return;
      }
    }
    if (!trip) {
      setError(
        openTrips.length > 0 && validTripChoice !== OTHER_TRIP
          ? "Select the trip."
          : "Enter the trip name."
      );
      return;
    }
    if (mileage.trim() === "" || Number.isNaN(Number(mileage))) {
      setError("Enter the current mileage.");
      return;
    }
    const lastMileage = lastMileageByVehicleId?.[fixedVehicleId ?? Number(selectedVehicleId)];
    const rangeError = lastMileage !== undefined && mileageRangeError(Number(mileage), lastMileage);
    if (rangeError) {
      setError(rangeError);
      return;
    }
    setError(null);
    setStep(2);
  }

  function handleCancel() {
    setError(null);
    if (onCancel) {
      onCancel();
    } else {
      router.push("/driverinterface");
    }
  }

  function handleContinueToToolkit() {
    setError(null);
    if (!toolkitDriverName) setToolkitDriverName(driverName);
    if (!toolkitDate) setToolkitDate(date);
    setStep(3);
  }

  function handleContinueToSummary() {
    if (!toolkitDriverName.trim()) {
      setError("Enter the driver's name.");
      return;
    }
    setError(null);
    setStep(4);
  }

  function buildVehicleFormData(vehicleId: number) {
    const formData = new FormData();
    formData.set("vehicleId", String(vehicleId));
    formData.set("driverName", driverName);
    formData.set("currentLocation", location);
    if (deviceTown.status === "positionOnly") {
      formData.set("latitude", String(deviceTown.latitude));
      formData.set("longitude", String(deviceTown.longitude));
    }
    formData.set("tripName", trip);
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
    for (const photo of vehiclePhotos) {
      formData.append("photos", photo);
    }
    if (towingTrailer) {
      if (trailerId) formData.set("trailerId", trailerId);
      for (const [key, state] of Object.entries(trailerItemStates)) {
        if (state.checked) formData.set(checklistItemFieldName(key, "checked"), "on");
        formData.set(checklistItemFieldName(key, "comment"), state.comment);
      }
    }
    return formData;
  }

  function buildToolkitFormData(vehicleId: number) {
    const formData = new FormData();
    formData.set("vehicleId", String(vehicleId));
    formData.set("driverName", toolkitDriverName);
    formData.set("checklistDate", toolkitDate);
    formData.set("notes", toolkitNotes);
    for (const [key, state] of Object.entries(toolkitItemStates)) {
      if (state.checked) formData.set(checklistItemFieldName(key, "checked"), "on");
      formData.set(checklistItemFieldName(key, "comment"), state.comment);
    }
    for (const photo of toolkitPhotos) {
      formData.append("photos", photo);
    }
    return formData;
  }

  function handleFinalSubmit() {
    setError(null);

    const vehicleId = fixedVehicleId ?? Number(selectedVehicleId);
    if (!Number.isInteger(vehicleId)) {
      setError("Choose a vehicle.");
      return;
    }

    const vehicleFormData = buildVehicleFormData(vehicleId);
    vehicleFormData.set("clientSubmissionId", newSubmissionId());
    vehicleFormData.set("filledAt", new Date().toISOString());
    const toolkitFormData = buildToolkitFormData(vehicleId);
    const registration =
      vehicles?.find((v) => v.id === vehicleId)?.registrationNumber ?? "Vehicle";

    startTransition(async () => {
      try {
        // Saved on the phone first; sent now if there's signal, otherwise
        // automatically once there is.
        const result = await submitThroughOutbox({
          id: vehicleFormData.get("clientSubmissionId") as string,
          createdAt: new Date().toISOString(),
          label: `${registration} - ${checklistType}, ${formatDisplayDate(date)}`,
          endpoint: "/api/checklists",
          mileageField: "vehicle.mileage",
          entries: checklistOutboxEntries(vehicleFormData, toolkitFormData),
        });
        if (result.status === "rejected") {
          setError(result.error);
          return;
        }
        if (result.status === "sent") onSubmitted?.();
        setSubmitted(result.status);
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
        {submitted === "sent" ? (
          <>
            <p className="text-lg font-medium">Checklists submitted</p>
            <p className="text-muted-foreground text-sm">
              Thanks — the vehicle checklist and toolkit checklist have both been
              recorded, and the fleet overview has been updated.
            </p>
          </>
        ) : (
          <>
            <p className="text-lg font-medium">Saved on this phone</p>
            <p className="text-muted-foreground text-sm">
              There&apos;s no network right now. The checklists are saved and will be
              sent automatically when this phone is back on network.
            </p>
          </>
        )}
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
          {deviceTown.status === "locating" && (
            <p className="text-muted-foreground flex items-center gap-2 py-2 text-sm">
              <MapPin className="size-4 shrink-0" />
              Finding your location...
            </p>
          )}
          {deviceTown.status === "found" && (
            <p className="flex items-center gap-2 py-2 text-sm font-medium">
              <MapPin className="size-4 shrink-0" />
              {deviceTown.town}
            </p>
          )}
          {deviceTown.status === "positionOnly" && (
            <p className="flex items-center gap-2 py-2 text-sm font-medium">
              <MapPin className="size-4 shrink-0" />
              GPS position recorded - the town will be added when the checklist is sent.
            </p>
          )}
          {deviceTown.status === "unavailable" && (
            <>
              <p className="text-muted-foreground mb-2 text-xs">
                Your location couldn&apos;t be detected - select the country instead.
              </p>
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
            </>
          )}
        </Field>
        {/* Type comes before the trip: a Post-Expedition checklist picks its trip. */}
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
        <Field label="Trip Name">
          {openTrips.length > 0 && (
            <select
              value={validTripChoice}
              onChange={(e) => setTripChoice(e.target.value)}
              className={selectClassName}
            >
              <option value="" disabled>
                Select the trip
              </option>
              {openTrips.map((trip) => (
                <option key={trip} value={trip}>
                  {trip}
                </option>
              ))}
              <option value={OTHER_TRIP}>Other trip</option>
            </select>
          )}
          {(openTrips.length === 0 || validTripChoice === OTHER_TRIP) && (
            <Input
              value={tripName}
              onChange={(e) => setTripName(e.target.value)}
              placeholder="e.g. Middle Zambezi Expedition (Zim)"
              className={openTrips.length > 0 ? "mt-2" : undefined}
            />
          )}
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
        <Field label="Date">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>

        {error && <p className="text-destructive text-sm">{error}</p>}

        <Button className="w-full" onClick={handleContinueFromInfo}>
          Continue
        </Button>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="space-y-5">
        <div className="bg-muted space-y-1 rounded-md px-3 py-2 text-sm">
          <p>
            <span className="text-muted-foreground">Driver:</span> {driverName}
          </p>
          <p>
            <span className="text-muted-foreground">Location:</span>{" "}
            {locationLabel}
          </p>
          <p>
            <span className="text-muted-foreground">Trip:</span> {trip}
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
                      {t.callsign ? ` - Trailer ${t.callsign}` : ""}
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

        <PhotoAttachments
          photos={vehiclePhotos}
          onAdd={(files) => setVehiclePhotos((prev) => [...prev, ...files])}
          onRemove={(index) => setVehiclePhotos((prev) => prev.filter((_, i) => i !== index))}
        />

        {error && <p className="text-destructive text-sm">{error}</p>}

        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={handleCancel}>
            Cancel
          </Button>
          <Button className="flex-1" onClick={handleContinueToToolkit}>
            Continue
          </Button>
        </div>
      </div>
    );
  }

  if (step === 3) {
    return (
      <div className="space-y-5">
        <div className="bg-muted space-y-1 rounded-md px-3 py-2 text-sm">
          <p className="font-medium">Vehicle Checklist complete.</p>
          <p className="text-muted-foreground text-xs">
            Now complete the Toolkit Checklist for this vehicle.
          </p>
        </div>

        <Field label="Driver Name">
          <Input
            value={toolkitDriverName}
            onChange={(e) => setToolkitDriverName(e.target.value)}
            placeholder="Driver's name"
          />
        </Field>
        <Field label="Date">
          <Input
            type="date"
            value={toolkitDate}
            onChange={(e) => setToolkitDate(e.target.value)}
          />
        </Field>

        {TOOLKIT_CHECKLIST_SECTIONS.map((section) => (
          <ChecklistSection
            key={section.key}
            section={section}
            checklistType="Pre-Expedition"
            itemStates={toolkitItemStates}
            onItemChange={(key, state) =>
              setToolkitItemStates((prev) => ({ ...prev, [key]: state }))
            }
            windshieldPhoto={null}
            onWindshieldPhotoChange={() => {}}
          />
        ))}

        <div className="space-y-2">
          <SectionHeader>Notes</SectionHeader>
          <textarea
            value={toolkitNotes}
            onChange={(e) => setToolkitNotes(e.target.value)}
            rows={4}
            className="border-input min-h-20 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          />
        </div>

        <PhotoAttachments
          photos={toolkitPhotos}
          onAdd={(files) => setToolkitPhotos((prev) => [...prev, ...files])}
          onRemove={(index) => setToolkitPhotos((prev) => prev.filter((_, i) => i !== index))}
        />

        {error && <p className="text-destructive text-sm">{error}</p>}

        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>
            Back
          </Button>
          <Button className="flex-1" onClick={handleContinueToSummary}>
            View Summary
          </Button>
        </div>
      </div>
    );
  }

  // step === 4: final review before submitting either checklist.
  return (
    <div className="space-y-5">
      <h2 className="text-lg font-semibold">Review before submitting</h2>

      <div className="bg-muted space-y-1 rounded-md px-3 py-2 text-sm">
        <p className="font-medium">Vehicle Checklist</p>
        <p>
          <span className="text-muted-foreground">Driver:</span> {driverName}
        </p>
        <p>
          <span className="text-muted-foreground">Location:</span>{" "}
          {locationLabel}
        </p>
        <p>
          <span className="text-muted-foreground">Trip:</span> {trip}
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
        <SummarySectionBlock
          key={section.key}
          section={section}
          itemStates={itemStates}
          resolveLabel={(key) => resolveItemLabel(key, checklistType)}
        />
      ))}

      {windshieldPhoto && (
        <p className="text-muted-foreground text-xs">
          Windshield photo attached: {windshieldPhoto.name}
        </p>
      )}
      {vehiclePhotos.length > 0 && (
        <p className="text-muted-foreground text-xs">
          {vehiclePhotos.length} photo{vehiclePhotos.length === 1 ? "" : "s"} attached.
        </p>
      )}

      {towingTrailer && (
        <>
          <p className="text-sm font-medium">Trailer</p>
          {TRAILER_SECTIONS.map((section) => (
            <SummarySectionBlock
              key={section.key}
              section={section}
              itemStates={trailerItemStates}
              resolveLabel={(key) => resolveItemLabel(key, checklistType)}
            />
          ))}
        </>
      )}

      {damagesNotes && (
        <div className="space-y-1">
          <SectionHeader>Damages/defects noted</SectionHeader>
          <p className="text-sm">{damagesNotes}</p>
        </div>
      )}

      <div className="bg-muted space-y-1 rounded-md px-3 py-2 text-sm">
        <p className="font-medium">Toolkit Checklist</p>
        <p>
          <span className="text-muted-foreground">Driver:</span> {toolkitDriverName}
        </p>
        <p>
          <span className="text-muted-foreground">Date:</span>{" "}
          {formatDisplayDate(toolkitDate)}
        </p>
      </div>

      {TOOLKIT_CHECKLIST_SECTIONS.map((section) => (
        <SummarySectionBlock
          key={section.key}
          section={section}
          itemStates={toolkitItemStates}
          resolveLabel={resolveToolkitItemLabel}
        />
      ))}

      {toolkitNotes && (
        <div className="space-y-1">
          <SectionHeader>Toolkit notes</SectionHeader>
          <p className="text-sm">{toolkitNotes}</p>
        </div>
      )}
      {toolkitPhotos.length > 0 && (
        <p className="text-muted-foreground text-xs">
          {toolkitPhotos.length} photo{toolkitPhotos.length === 1 ? "" : "s"} attached.
        </p>
      )}

      {error && <p className="text-destructive text-sm">{error}</p>}

      <div className="flex gap-2">
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => setStep(3)}
          disabled={isPending}
        >
          Back
        </Button>
        <Button className="flex-1" onClick={handleFinalSubmit} disabled={isPending}>
          {isPending ? "Submitting..." : "Submit Checklist"}
        </Button>
      </div>
    </div>
  );
}
