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
        postLabel: "Retrieve spare keys and store in the centre console",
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
        label: "No cracks on windshield",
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
      { key: "no_bolts_missing", label: "No bolts were missing" },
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
        label: "Vehicle Registration Book - certified copy",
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
      label: "Trailer Registration paper - certified copy",
    },
    {
      key: "trailer_license_disc_copy",
      label: "Trailer License Disc copy - license up to date",
    },
    {
      key: "trailer_canoe_mekoro_permits",
      label: "Permits for canoes / mekoros",
    },
  ],
};

export const TRAILER_BODY_SECTION: ChecklistSectionDef = {
  key: "trailer_body",
  label: "Trailer Body",
  items: [
    { key: "trailer_body_ubolts", label: "Tighten 8x u-bolts on suspension" },
    { key: "trailer_hook_bolts", label: "Tighten all bolts on trailer hook" },
    { key: "trailer_blade_springs", label: "All blade springs aligned?" },
    { key: "trailer_wheel_bearings", label: "Check 2x wheel bearings" },
    { key: "trailer_body_cracks", label: "No cracks on the trailer body" },
  ],
};

export const TRAILER_LIGHTS_SECTION: ChecklistSectionDef = {
  key: "trailer_lights",
  label: "Trailer Lights",
  items: [
    {
      key: "trailer_indicator_lights",
      label: "Trailer indicator lights working?",
    },
    { key: "trailer_hazard_lights", label: "Trailer hazard lights working?" },
    { key: "trailer_brake_lights", label: "Trailer brake lights working?" },
  ],
};

export const TRAILER_SECTIONS: ChecklistSectionDef[] = [
  TRAILER_FOLDER_SECTION,
  TRAILER_BODY_SECTION,
  TRAILER_LIGHTS_SECTION,
];

export function checklistItemFieldName(itemKey: string, field: "checked" | "comment" | "photo") {
  return `item_${itemKey}_${field}`;
}

export function resolveItemLabel(itemKey: string, checklistType: string): string {
  const allSections = [...VEHICLE_CHECKLIST_SECTIONS, ...TRAILER_SECTIONS];
  for (const section of allSections) {
    const item = section.items.find((i) => i.key === itemKey);
    if (item) {
      return checklistType === "Post-Expedition" && item.postLabel
        ? item.postLabel
        : item.label;
    }
  }
  return itemKey;
}

export type ChecklistItemAnswer = {
  id: number;
  itemKey: string;
  checked: boolean;
  comment: string | null;
  photoKey?: string | null;
  photoName?: string | null;
};

export type ChecklistAnswerGroup = {
  sectionLabel: string;
  entries: Array<{
    itemKey: string;
    id: number;
    label: string;
    checked: boolean;
    comment: string | null;
    photoKey?: string | null;
    photoName?: string | null;
  }>;
};

export function groupChecklistAnswers(
  items: ChecklistItemAnswer[],
  checklistType: string,
  sections: ChecklistSectionDef[] = [...VEHICLE_CHECKLIST_SECTIONS, ...TRAILER_SECTIONS]
): ChecklistAnswerGroup[] {
  const byKey = new Map(items.map((i) => [i.itemKey, i]));
  const groups: ChecklistAnswerGroup[] = [];

  for (const section of sections) {
    const entries: ChecklistAnswerGroup["entries"] = [];
    for (const item of section.items) {
      const answer = byKey.get(item.key);
      if (!answer) continue;
      entries.push({
        itemKey: item.key,
        id: answer.id,
        label:
          checklistType === "Post-Expedition" && item.postLabel
            ? item.postLabel
            : item.label,
        checked: answer.checked,
        comment: answer.comment,
        photoKey: answer.photoKey,
        photoName: answer.photoName,
      });
    }
    if (entries.length > 0) {
      groups.push({ sectionLabel: section.label, entries });
    }
  }

  return groups;
}
