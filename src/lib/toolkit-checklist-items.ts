import type { ChecklistSectionDef } from "@/lib/vehicle-checklist-items";

export const TOOLKIT_CHECKLIST_SECTIONS: ChecklistSectionDef[] = [
  {
    key: "standard_tools",
    label: "Standard Vehicle Tools Onboard",
    note: "All must be secured, not rolling around.",
    items: [
      { key: "highlift_jack", label: "Highlift Jack (Mounted & Secured)", note: "Qty: 1" },
      { key: "jacking_block", label: "Jacking Block", note: "Qty: 1" },
      { key: "wheel_spanner", label: "Wheel Spanner", note: "Qty: 1" },
      { key: "warning_triangles", label: "Warning Triangles", note: "Qty: 2" },
      { key: "fire_extinguisher", label: "Fire Extinguisher", note: "Qty: 1" },
      {
        key: "spare_wheels",
        label: "Spare Wheels (Check Tyre Pressure and Thread)",
        note: "Qty: 2",
      },
      { key: "jumper_leads", label: "Jumper Leads/Cables", note: "Qty: 1" },
    ],
  },
  {
    key: "toolbox_contents",
    label: "Tool Crate Contents",
    items: [
      { key: "toolbox_mcafriq", label: "Tool Box Blue McAfriq", note: "Qty: 1" },
      { key: "rubber_mallet", label: "Rubber Mallet", note: "Qty: 1" },
      { key: "deadblow_mallet", label: "Deadblow Unicast Mallet", note: "Qty: 1" },
      { key: "hammer_4lb", label: "Hammer 4 Pound", note: "Qty: 1" },
      { key: "claw_hammer", label: "Claw Hammer", note: "Qty: 1" },
      { key: "ball_hammer", label: "Ball Hammer Large", note: "Qty: 1" },
      { key: "shifting_spanner", label: "Shifting Spanner", note: "Qty: 1" },
      { key: "side_cutter", label: "Side Cutter Heavy Duty", note: "Qty: 1" },
      { key: "heavy_duty_pliers", label: "Heavy Duty Pliers", note: "Qty: 1" },
      { key: "vice_grip", label: "Vice Grip", note: "Qty: 1" },
      { key: "bow_saw", label: "Bow Saw", note: "Qty: 1" },
      { key: "bow_saw_blades", label: "Bow Saw Blades", note: "Qty: 2" },
      { key: "hack_saw_blades", label: "Hack Saw Blades", note: "Qty: 2" },
      { key: "hack_saw", label: "Hack Saw", note: "Qty: 1" },
      { key: "wire_stripper", label: "Wire Stripper", note: "Qty: 1" },
    ],
  },
  {
    key: "general_equipment",
    label: "General Equipment",
    items: [
      { key: "tow_rope", label: "Tow Rope 10m - 30m", note: "Qty: 1" },
      { key: "tyre_pressure_gauge", label: "Tyre Pressure Gauge", note: "Qty: 1" },
      { key: "air_compressor", label: "Air Compressor", note: "Qty: 1" },
      {
        key: "first_aid_kit",
        label: "First Aid Peli (Yellow)",
        note: "Qty: 1",
      },
      { key: "panga", label: "Panga/Machete", note: "Qty: 1" },
      { key: "spade_shovel", label: "Spade/Shovel", note: "Qty: 1" },
      { key: "jerry_can_20l", label: "Jerry Can 20 Litre", note: "Qty: 4" },
      {
        key: "jerry_can_spout",
        label: "Jerry Can Spout/Syphering Pipe",
        note: "Qty: 1",
      },
      { key: "water_can_20l", label: "Water Can 20 Litre", note: "Qty: 2" },
      { key: "axe", label: "Axe", note: "Qty: 1" },
      { key: "winch_controller", label: "Winch Controller", note: "Qty: 1" },
      { key: "multimeter", label: "MultiMeter / Voltmeter", note: "Qty: 1" },
      {
        key: "reflective_strips",
        label: "ZA + White/Red/Yellow Reflective Stickers",
        note: "Qty: 1",
      },
      { key: "tyre_repair_kit", label: "Tyre Repair Kit", note: "Qty: 1" },
      { key: "q20_wd40", label: "Q20/WD40", note: "Qty: 1" },
      { key: "duct_tape", label: "Duct Tape Rolls", note: "Qty: 2" },
      { key: "electrical_tape", label: "Electrical Tape", note: "Qty: 1" },
      { key: "buff_tape", label: "50mm Buff Tape", note: "Qty: 1" },
      { key: "soft_wire_roll", label: "Soft Wire Roll", note: "Qty: 1" },
      { key: "pvc_weld", label: "PVC Weld", note: "Qty: 1" },
      { key: "cable_ties", label: "Cable Ties Long and Short", note: "Qty: 2 packets" },
      { key: "rags", label: "Rags", note: "Qty: 1 roll" },
    ],
  },
  {
    key: "spare_parts_fluids",
    label: "Spare Parts & Fluids",
    items: [
      { key: "transmission_oil", label: "Transmission/Gear Oil", note: "5lt per vehicle" },
      { key: "engine_oil", label: "Engine/Motor Oil", note: "5lt per vehicle" },
      { key: "brake_fluid", label: "Brake Fluid", note: "5lt per vehicle" },
      { key: "air_filter", label: "Air Filter (Model Specific)", note: "Qty: 1" },
      { key: "diesel_filter", label: "Diesel Filter (Model Specific)", note: "Qty: 1" },
      { key: "fan_belt", label: "Fan Belt Spare (Model Specific)", note: "Qty: 1" },
    ],
  },
  {
    key: "communications",
    label: "Communications",
    items: [
      { key: "satphone", label: "Satphone", note: "Qty: 1" },
      { key: "vehicle_tracker", label: "Vehicle Tracker + Batteries/Charger", note: "Qty: 1" },
      { key: "two_way_radio", label: "2 Way Radio + Charger", note: "Qty: 1" },
      { key: "cig_usb_splitter", label: "Cig Lighter to USB Splitter", note: "Qty: 1" },
      { key: "small_inverter", label: "Small Inverter 220V", note: "Qty: 1" },
      { key: "multi_plug", label: "Multi Plug", note: "Qty: 1" },
    ],
  },
];

export function resolveToolkitItemLabel(itemKey: string): string {
  for (const section of TOOLKIT_CHECKLIST_SECTIONS) {
    const item = section.items.find((i) => i.key === itemKey);
    if (item) return item.label;
  }
  return itemKey;
}
