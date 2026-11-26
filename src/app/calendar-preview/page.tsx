// TEMPORARY local-only preview - renders the calendar with sample data, no
// database or login required. Remove this route (and its proxy.ts exemption)
// before this feature is ready to share.
import type { CalendarEvent } from "@/components/expedition-calendar";
import { ExpeditionOverview } from "@/components/expedition-overview";

const today = new Date();
const y = today.getFullYear();
const m = today.getMonth();
const d = (offsetMonths: number, day: number) => {
  const date = new Date(Date.UTC(y, m + offsetMonths, day));
  return date.toISOString().slice(0, 10);
};

// The sheet-mirrored fields beyond the core ones - irrelevant to this
// sample page, so every sample event gets the same empty defaults.
const EXTRA_FIELDS_DEFAULT = {
  category: null,
  country: null,
  status: null,
  priorityRanking: null,
  estimatedDistance: null,
  typicalSeasonality: null,
  waterReliability: null,
  feasiblePeriod: null,
  optimalPeriod: null,
  riverHabitat: null,
  watercraft: null,
  wildlifeRating: null,
  maxAllocatedDays: null,
  permitsPermissions: null,
  prepPackDays: null,
  riverJustification: null,
  strategicReason: null,
  riverRecceDocuments: null,
  storytellingImportance: null,
  sendAutomatedEmails: false,
  preExpeditionEmailSentAt: null,
  postExpeditionEmailSentAt: null,
} as const;

const SAMPLE_TEAM_MEMBERS = [
  { id: 1, name: "Sample", surname: "Lead" },
  { id: 2, name: "Sample", surname: "Researcher" },
];

const SAMPLE_EVENTS: CalendarEvent[] = [
  {
    id: 1,
    type: "Expedition",
    title: "VAAL26",
    startDate: d(0, 10),
    endDate: d(0, 18),
    notes: "Sample expedition for preview purposes only.",
    code: "VAAL26",
    basin: "Orange-Senqu",
    river: "Vaal",
    color: null,
    relatedEventId: null,
    personnel: [
      { role: "Expedition Lead", rawName: "Sample Lead" },
      { role: "Research Lead", rawName: "Sample Researcher" },
      { role: "Captain/CM 1", rawName: "Sample Captain" },
    ],
    ...EXTRA_FIELDS_DEFAULT,
  },
  {
    id: 2,
    type: "Packing",
    title: "Pack vehicles for VAAL26",
    startDate: d(0, 8),
    endDate: d(0, 9),
    notes: null,
    code: null,
    basin: null,
    river: null,
    color: null,
    relatedEventId: 1,
    personnel: [{ role: "Land Support Lead", rawName: "Sample Support" }],
    ...EXTRA_FIELDS_DEFAULT,
  },
  {
    id: 3,
    type: "Expedition",
    title: "ZAMB26",
    startDate: d(1, 3),
    endDate: d(1, 14),
    notes: null,
    code: "ZAMB26",
    basin: "Zambezi",
    river: "Zambezi",
    color: null,
    relatedEventId: null,
    personnel: [{ role: "Expedition Lead", rawName: "Sample Lead 2" }],
    ...EXTRA_FIELDS_DEFAULT,
  },
  {
    id: 4,
    type: "Other",
    title: "TWP Workshop",
    startDate: d(0, 22),
    endDate: d(0, 22),
    notes: "All-hands planning session.",
    code: null,
    basin: null,
    river: null,
    color: null,
    relatedEventId: null,
    personnel: [],
    ...EXTRA_FIELDS_DEFAULT,
  },
];

export default function CalendarPreviewPage() {
  return (
    <div className="min-h-screen space-y-6 p-6 md:p-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Expedition Overview (Preview)</h1>
        <p className="text-muted-foreground text-sm">Sample data only - not connected to the real database.</p>
      </div>
      <ExpeditionOverview events={SAMPLE_EVENTS} isAdmin teamMembers={SAMPLE_TEAM_MEMBERS} />
    </div>
  );
}
