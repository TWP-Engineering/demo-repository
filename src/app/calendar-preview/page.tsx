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
    relatedEventId: null,
    personnel: [
      { role: "Expedition Lead", rawName: "Sample Lead" },
      { role: "Research Lead", rawName: "Sample Researcher" },
      { role: "Captain/CM 1", rawName: "Sample Captain" },
    ],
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
    relatedEventId: 1,
    personnel: [{ role: "Land Support Lead", rawName: "Sample Support" }],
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
    relatedEventId: null,
    personnel: [{ role: "Expedition Lead", rawName: "Sample Lead 2" }],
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
    relatedEventId: null,
    personnel: [],
  },
];

export default function CalendarPreviewPage() {
  return (
    <div className="min-h-screen space-y-6 p-6 md:p-10">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Expedition Overview (Preview)</h1>
        <p className="text-muted-foreground text-sm">Sample data only - not connected to the real database.</p>
      </div>
      <ExpeditionOverview events={SAMPLE_EVENTS} />
    </div>
  );
}
