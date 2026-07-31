import { pgTable, serial, varchar, integer, timestamp, date, text, boolean, pgEnum, uniqueIndex } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Enums for standardized fields
export const mileageSourceEnum = pgEnum('mileage_source', ['App Checklist', 'Manual Override', 'Service Invoice']);
export const assetTypeEnum = pgEnum('asset_type', ['Vehicle', 'Trailer']);
export const documentTypeEnum = pgEnum('document_type', [
  'Registration Book',
  'Police Clearance',
  'Authorisation Letter',
  'License Disc',
  'TIP',
  'IBDF',
]);
export const checklistTypeEnum = pgEnum('checklist_type', ['Pre-Expedition', 'Post-Expedition']);

// 1. Vehicles Table
export const vehicles = pgTable('vehicles', {
  id: serial('id').primaryKey(),

  assetType: assetTypeEnum('asset_type').default('Vehicle').notNull(),

  // Basic Info
  registrationNumber: varchar('registration_number', { length: 50 }).notNull().unique(),
  makeModel: varchar('make_model', { length: 100 }).notNull(),
  color: varchar('color', { length: 50 }),
  engine: varchar('engine', { length: 50 }),
  callsign: varchar('callsign', { length: 50 }).unique(),

  // Status & Location
  currentLocation: text('current_location'),
  currentMileage: integer('current_mileage').default(0).notNull(),

  // Service Data
  lastServiceDate: date('last_service_date'),
  lastServiceMileage: integer('last_service_mileage'),
  nextServiceDueMileage: integer('next_service_due_mileage'),

  // General Logistics
  insuranceDetails: text('insurance_details'),
  policeClearance: boolean('police_clearance').default(false),
  keyManagement: text('key_management'),
  equipment: text('equipment'),
  licenseDiscExpiry: date('license_disc_expiry'),
  generalNotes: text('general_notes'),

  // Cross-Border Integration (Toggleable in UI)
  aaCarnetExpiry: date('aa_carnet_expiry'),
  tip: varchar('tip', { length: 100 }), // Temporary Import Permit
  ibdf: varchar('ibdf', { length: 100 }), // Inter-Border Document Form
  carnet: varchar('carnet', { length: 100 }),
  assignedDriverId: integer('assigned_driver_id'),
  visas: text('visas'),
  nextDestination: varchar('next_destination', { length: 100 }),
  landSupportName: varchar('land_support_name', { length: 100 }),

  // Field Checklist Items (from vehicle service log)
  sourceLabel: text('source_label'),
  masterKeyTag: text('master_key_tag'),
  spareKeys: text('spare_keys'),
  twoWayRadio: text('two_way_radio'),
  tractionRope: boolean('traction_rope').default(false),
  longRangeFuelTank: boolean('long_range_fuel_tank').default(false),
  tyresReplacedNote: text('tyres_replaced_note'),
  frontTyreCondition: text('front_tyre_condition'),
  frontTyreType: text('front_tyre_type'),
  frontTyreBrand: text('front_tyre_brand'),
  frontTyresChangedDate: date('front_tyres_changed_date'),
  rearTyreCondition: text('rear_tyre_condition'),
  rearTyreType: text('rear_tyre_type'),
  rearTyreBrand: text('rear_tyre_brand'),
  rearTyresChangedDate: date('rear_tyres_changed_date'),
  insuranceProvider: text('insurance_provider'),
  checklistNotes: text('checklist_notes'),
  importNotes: text('import_notes'),

  // Archiving (removed from active lists/dropdowns, history preserved)
  archivedAt: timestamp('archived_at'),

  // Timestamps
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Mileage History Table (Append-only Log)
export const mileageHistory = pgTable('mileage_history', {
  id: serial('id').primaryKey(),
  vehicleId: integer('vehicle_id').references(() => vehicles.id, { onDelete: 'cascade' }).notNull(),
  mileageRecorded: integer('mileage_recorded').notNull(),
  dateRecorded: timestamp('date_recorded').defaultNow().notNull(),
  source: mileageSourceEnum('source').notNull(),
});

// 3. Service Logs Table (Chronological Maintenance)
export const serviceLogs = pgTable('service_logs', {
  id: serial('id').primaryKey(),
  vehicleId: integer('vehicle_id').references(() => vehicles.id, { onDelete: 'cascade' }).notNull(),
  serviceDate: date('service_date').notNull(),
  mileageAtService: integer('mileage_at_service'),
  description: text('description'),
  notes: text('notes'),
  fileKey: text('file_key'),
  fileName: text('file_name'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4. Vehicle Checklists Table (Driver-submitted pre/post expedition checklist)
export const vehicleChecklists = pgTable('vehicle_checklists', {
  id: serial('id').primaryKey(),
  vehicleId: integer('vehicle_id').references(() => vehicles.id, { onDelete: 'cascade' }).notNull(),
  driverName: varchar('driver_name', { length: 100 }).notNull(),
  currentLocation: text('current_location'),
  tripName: varchar('trip_name', { length: 200 }),
  checklistType: checklistTypeEnum('checklist_type').notNull(),
  mileage: integer('mileage').notNull(),
  checklistDate: date('checklist_date').notNull(),
  towingTrailer: boolean('towing_trailer').default(false).notNull(),
  trailerId: integer('trailer_id').references(() => vehicles.id, { onDelete: 'set null' }),
  damagesNotes: text('damages_notes'),
  signatureName: varchar('signature_name', { length: 100 }),

  submittedAt: timestamp('submitted_at').defaultNow().notNull(),
});

// 4b. Vehicle Checklist Items Table (one row per checklist item answered on a submission)
export const vehicleChecklistItems = pgTable('vehicle_checklist_items', {
  id: serial('id').primaryKey(),
  checklistId: integer('checklist_id').references(() => vehicleChecklists.id, { onDelete: 'cascade' }).notNull(),
  itemKey: text('item_key').notNull(),
  checked: boolean('checked').default(false).notNull(),
  comment: text('comment'),
  photoKey: text('photo_key'),
  photoName: text('photo_name'),
});

// 4c. Toolkit Checklists Table (Driver-submitted onboard tools/spares inventory check)
export const toolkitChecklists = pgTable('toolkit_checklists', {
  id: serial('id').primaryKey(),
  vehicleId: integer('vehicle_id').references(() => vehicles.id, { onDelete: 'cascade' }).notNull(),
  driverName: varchar('driver_name', { length: 100 }).notNull(),
  checklistDate: date('checklist_date').notNull(),
  notes: text('notes'),

  submittedAt: timestamp('submitted_at').defaultNow().notNull(),
});

// 4d. Toolkit Checklist Items Table (one row per item answered on a submission)
export const toolkitChecklistItems = pgTable('toolkit_checklist_items', {
  id: serial('id').primaryKey(),
  checklistId: integer('checklist_id').references(() => toolkitChecklists.id, { onDelete: 'cascade' }).notNull(),
  itemKey: text('item_key').notNull(),
  checked: boolean('checked').default(false).notNull(),
  comment: text('comment'),
});

// 5. Vehicle Documents Table (One current file per document type per vehicle)
export const vehicleDocuments = pgTable('vehicle_documents', {
  id: serial('id').primaryKey(),
  vehicleId: integer('vehicle_id').references(() => vehicles.id, { onDelete: 'cascade' }).notNull(),
  documentType: documentTypeEnum('document_type').notNull(),
  fileKey: text('file_key').notNull(),
  fileName: text('file_name').notNull(),
  uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('vehicle_documents_vehicle_id_document_type_idx').on(table.vehicleId, table.documentType),
]);

// Relations Setup (For easy querying in Drizzle)
export const vehiclesRelations = relations(vehicles, ({ many }) => ({
  mileageHistory: many(mileageHistory),
  serviceLogs: many(serviceLogs),
  documents: many(vehicleDocuments),
  vehicleChecklists: many(vehicleChecklists),
  toolkitChecklists: many(toolkitChecklists),
}));

export const vehicleChecklistsRelations = relations(vehicleChecklists, ({ one, many }) => ({
  vehicle: one(vehicles, {
    fields: [vehicleChecklists.vehicleId],
    references: [vehicles.id],
  }),
  items: many(vehicleChecklistItems),
}));

export const vehicleChecklistItemsRelations = relations(vehicleChecklistItems, ({ one }) => ({
  checklist: one(vehicleChecklists, {
    fields: [vehicleChecklistItems.checklistId],
    references: [vehicleChecklists.id],
  }),
}));

export const toolkitChecklistsRelations = relations(toolkitChecklists, ({ one, many }) => ({
  vehicle: one(vehicles, {
    fields: [toolkitChecklists.vehicleId],
    references: [vehicles.id],
  }),
  items: many(toolkitChecklistItems),
}));

export const toolkitChecklistItemsRelations = relations(toolkitChecklistItems, ({ one }) => ({
  checklist: one(toolkitChecklists, {
    fields: [toolkitChecklistItems.checklistId],
    references: [toolkitChecklists.id],
  }),
}));

export const vehicleDocumentsRelations = relations(vehicleDocuments, ({ one }) => ({
  vehicle: one(vehicles, {
    fields: [vehicleDocuments.vehicleId],
    references: [vehicles.id],
  }),
}));

export const mileageHistoryRelations = relations(mileageHistory, ({ one }) => ({
  vehicle: one(vehicles, {
    fields: [mileageHistory.vehicleId],
    references: [vehicles.id],
  }),
}));

export const serviceLogsRelations = relations(serviceLogs, ({ one }) => ({
  vehicle: one(vehicles, {
    fields: [serviceLogs.vehicleId],
    references: [vehicles.id],
  }),
}));
