export type ChecklistItemDef = {
  key: string;
  label: string;
  postLabel?: string;
  note?: string;
  photo?: boolean;
};

export type ChecklistSectionDef = {
  key: string;
  label: string;
  note?: string;
  items: ChecklistItemDef[];
};

export const VEHICLE_CHECKLIST_SECTIONS: ChecklistSectionDef[] = [
  {
    key: "vehicle_checklist",
    label: "Vehicle Checklist",
    items: [
      {
        key: "battery",
        label: "Is the battery connected and secured?",
        postLabel: "Is the battery disconnected and secured?",
      },
      {
        key: "spare_keys_swap",
        label: "Check Spare Keys and swap between vehicles",
      },
      { key: "indicators", label: "Indicators working?" },
      { key: "brake_lights", label: "Brake lights working?" },
      { key: "reverse_light", label: "Reverse lights working?" },
      { key: "head_lights", label: "Head lights working?" },
      { key: "hazard_lights", label: "Hazard lights working?" },
      { key: "tyres", label: "All tyres thread and pressure OK?" },
      { key: "oil_level", label: "Oil level OK?" },
      { key: "cooling_water", label: "Cooling water level OK?" },
      { key: "brake_fluid", label: "Brake Fluid level OK?" },
      { key: "windshield_water", label: "Windshield water sufficient?" },
      {
        key: "windshield_cracks",
        label: "Any cracks on windshield?",
        note: "If cracked, send a photo",
        photo: true,
      },
    ],
  },
  {
    key: "bolts",
    label: "Bolts",
    note: "Please make a note if any of these bolts are missing.",
    items: [
      { key: "bullbar", label: "Tighten 10x bullbar bolts" },
      { key: "ubolts", label: "Tighten 8x u-bolts on suspension" },
      { key: "shock_absorber_bolts", label: "Tighten 4x shock absorber bolts" },
      { key: "tow_bar", label: "Tighten 8x tow bar bolts" },
    ],
  },
  {
    key: "vehicle_folder",
    label: "Vehicle Folder",
    items: [
      {
        key: "driver_list_passports",
        label: "Driver list updated and passport copies of drivers",
      },
      { key: "wbt_authorization_letter", label: "WBT Authorization letter" },
      { key: "police_clearance", label: "Police clearance" },
      { key: "satib_insurance_letters", label: "SATIB/Insurance letters" },
      {
        key: "vehicle_registration_certified_copy",
        label: "Vehicle Registration - certified copy",
      },
      {
        key: "license_disc_copy",
        label: "Vehicle License Disc copy - license up to date?",
      },
      {
        key: "emergency_comms_plan",
        label: "Emergency communications plan per expedition",
      },
    ],
  },
];

export const TRAILER_FOLDER_SECTION: ChecklistSectionDef = {
  key: "trailer_folder",
  label: "Trailer Folder",
  items: [
    {
      key: "trailer_driver_list_passports",
      label: "Driver list updated and passport copies of drivers",
    },
    {
      key: "trailer_wbt_authorization_letter",
      label: "WBT Authorization letter",
    },
    { key: "trailer_police_clearance", label: "Police clearance" },
    {
      key: "trailer_satib_insurance_letters",
      label: "SATIB/Insurance letters",
    },
    {
      key: "trailer_vehicle_registration_paper_certified_copy",
      label: "Vehicle Registration paper - certified copy",
    },
    {
      key: "trailer_license_disc_copy",
      label: "Vehicle License Disc copy - license up to date",
    },
    {
      key: "trailer_emergency_comms_plan",
      label: "Emergency communications plan per expedition",
    },
    {
      key: "trailer_canoe_mekoro_permits",
      label: "Permits for canoes / mekoros",
    },
    {
      key: "trailer_ibdf_expiry",
      label: "IBDF expiry (if different to vehicle)",
    },
  ],
};

export function checklistItemFieldName(itemKey: string, field: "checked" | "comment" | "photo") {
  return `item_${itemKey}_${field}`;
}
