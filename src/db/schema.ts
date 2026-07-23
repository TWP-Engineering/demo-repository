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

// 1. Vehicles Table
export const vehicles = pgTable('vehicles', {
  id: serial('id').primaryKey(),

  assetType: assetTypeEnum('asset_type').default('Vehicle').notNull(),

  // Basic Info
  registrationNumber: varchar('registration_number', { length: 50 }).notNull().unique(),
  makeModel: varchar('make_model', { length: 100 }).notNull(),
  color: varchar('color', { length: 50 }),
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
  insuranceProvider: text('insurance_provider'),
  checklistNotes: text('checklist_notes'),
  importNotes: text('import_notes'),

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

// 4. Expedition Checklists Table (Driver-submitted pre/post trip form)
export const expeditionChecklists = pgTable('expedition_checklists', {
  id: serial('id').primaryKey(),
  vehicleId: integer('vehicle_id').references(() => vehicles.id, { onDelete: 'cascade' }).notNull(),
  driverName: varchar('driver_name', { length: 100 }).notNull(),
  expeditionName: varchar('expedition_name', { length: 200 }),

  preExpeditionDate: date('pre_expedition_date'),
  preMileage: integer('pre_mileage'),
  preIbdfValidUntil: date('pre_ibdf_valid_until'),

  postExpeditionDate: date('post_expedition_date').notNull(),
  postMileage: integer('post_mileage').notNull(),
  postIbdfValidUntil: date('post_ibdf_valid_until'),

  submittedAt: timestamp('submitted_at').defaultNow().notNull(),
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
  expeditionChecklists: many(expeditionChecklists),
}));

export const expeditionChecklistsRelations = relations(expeditionChecklists, ({ one }) => ({
  vehicle: one(vehicles, {
    fields: [expeditionChecklists.vehicleId],
    references: [vehicles.id],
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
