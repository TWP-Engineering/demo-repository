import { pgTable, serial, varchar, integer, timestamp, date, text, boolean, pgEnum, uniqueIndex, type AnyPgColumn } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Enums for standardized fields
export const mileageSourceEnum = pgEnum('mileage_source', ['App Checklist', 'Manual Override', 'Service Invoice', 'Tyre Log', 'Issue Report']);
export const assetTypeEnum = pgEnum('asset_type', ['Vehicle', 'Trailer']);
export const documentTypeEnum = pgEnum('document_type', [
  'Registration Book',
  'Police Clearance',
  'Authorisation Letter',
  'License Disc',
  'TIP',
  'IBDF',
  'Carnet',
]);
export const checklistTypeEnum = pgEnum('checklist_type', ['Pre-Expedition', 'Post-Expedition']);
export const serviceInvoiceTypeEnum = pgEnum('service_invoice_type', ['Service', 'Repair']);
export const rescueCoPlanEnum = pgEnum('rescue_co_plan', ['All Africa', 'Southern Africa', 'East Africa', 'Kenya']);
export const rescueCoDurationEnum = pgEnum('rescue_co_duration', ['Annual', 'Short Term']);
export const alertTriggerEnum = pgEnum('alert_trigger', ['Checklists', 'Issues', 'License Discs', 'Service Due', 'Performance Reviews', 'Work Contracts', 'Rescue Insurance']);
export const issueSeverityEnum = pgEnum('issue_severity', ['Minor', 'Major']);
export type AlertTrigger = (typeof alertTriggerEnum.enumValues)[number];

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
  // Dedup for the "service due soon" alert email - stores the
  // nextServiceDueMileage value an alert was already sent for, so a new
  // logged service (which changes nextServiceDueMileage) allows alerting again.
  serviceAlertSentForMileage: integer('service_alert_sent_for_mileage'),

  // General Logistics
  insuranceDetails: text('insurance_details'),
  policeClearance: boolean('police_clearance').default(false),
  keyManagement: text('key_management'),
  equipment: text('equipment'),
  licenseDiscExpiry: date('license_disc_expiry'),
  // Dedup for the "license disc expiring soon" alert email - stores the
  // licenseDiscExpiry value an alert was already sent for, so renewing the
  // disc (which changes licenseDiscExpiry) allows alerting again next time.
  licenseDiscAlertSentForExpiry: date('license_disc_alert_sent_for_expiry'),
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

  // Staff marked it back from expedition ("Park") even though its latest
  // Pre-Expedition checklist has no Post yet. A Pre-Expedition submitted after
  // this puts it back on expedition automatically.
  parkedAt: timestamp('parked_at'),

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
  // Nullable - added after existing invoices were already logged, so
  // historical rows won't have it; new submissions require a selection.
  invoiceType: serviceInvoiceTypeEnum('invoice_type'),
  description: text('description'),
  notes: text('notes'),
  fileKey: text('file_key'),
  fileName: text('file_name'),
  // Only set for driver-submitted logs (Driver Interface "Log Service").
  driverName: varchar('driver_name', { length: 100 }),
  serviceBookFileKey: text('service_book_file_key'),
  serviceBookFileName: text('service_book_file_name'),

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
  // Generated on the phone, so a checklist re-sent from the driver app's
  // offline outbox (e.g. after a dropped connection) is only recorded once.
  clientSubmissionId: varchar('client_submission_id', { length: 64 }),

  submittedAt: timestamp('submitted_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('vehicle_checklists_client_submission_id_idx').on(table.clientSubmissionId),
]);

// 4b. Vehicle Checklist Items Table (one row per checklist item answered on a submission)
export const vehicleChecklistItems = pgTable('vehicle_checklist_items', {
  id: serial('id').primaryKey(),
  checklistId: integer('checklist_id').references(() => vehicleChecklists.id, { onDelete: 'cascade' }).notNull(),
  itemKey: text('item_key').notNull(),
  checked: boolean('checked').default(false).notNull(),
  comment: text('comment'),
  photoKey: text('photo_key'),
  photoName: text('photo_name'),
  // Soft-resolve, matching vehicleIssues.resolvedAt - lets staff dismiss a
  // "Not OK" checklist item from the Issues column without deleting the
  // original submission record.
  resolvedAt: timestamp('resolved_at'),
});

// 4b2. Vehicle Checklist Photos Table (general photos attached to a submission,
// separate from the windshield-cracks item-specific photo)
export const vehicleChecklistPhotos = pgTable('vehicle_checklist_photos', {
  id: serial('id').primaryKey(),
  checklistId: integer('checklist_id').references(() => vehicleChecklists.id, { onDelete: 'cascade' }).notNull(),
  fileKey: text('file_key').notNull(),
  fileName: text('file_name').notNull(),
  uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
});

// 4c. Toolkit Checklists Table (Driver-submitted onboard tools/spares inventory check)
export const toolkitChecklists = pgTable('toolkit_checklists', {
  id: serial('id').primaryKey(),
  vehicleId: integer('vehicle_id').references(() => vehicles.id, { onDelete: 'cascade' }).notNull(),
  driverName: varchar('driver_name', { length: 100 }).notNull(),
  checklistDate: date('checklist_date').notNull(),
  notes: text('notes'),
  // See vehicleChecklists.clientSubmissionId.
  clientSubmissionId: varchar('client_submission_id', { length: 64 }),

  submittedAt: timestamp('submitted_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('toolkit_checklists_client_submission_id_idx').on(table.clientSubmissionId),
]);

// 4d. Toolkit Checklist Items Table (one row per item answered on a submission)
export const toolkitChecklistItems = pgTable('toolkit_checklist_items', {
  id: serial('id').primaryKey(),
  checklistId: integer('checklist_id').references(() => toolkitChecklists.id, { onDelete: 'cascade' }).notNull(),
  itemKey: text('item_key').notNull(),
  checked: boolean('checked').default(false).notNull(),
  comment: text('comment'),
});

// 4d2. Toolkit Checklist Photos Table (general photos attached to a submission)
export const toolkitChecklistPhotos = pgTable('toolkit_checklist_photos', {
  id: serial('id').primaryKey(),
  checklistId: integer('checklist_id').references(() => toolkitChecklists.id, { onDelete: 'cascade' }).notNull(),
  fileKey: text('file_key').notNull(),
  fileName: text('file_name').notNull(),
  uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
});

// 4e. Tyre Logs Table (one row per physical tyre logged when fitted - driver-submitted from the Driver Interface)
export const tyreLogs = pgTable('tyre_logs', {
  id: serial('id').primaryKey(),
  vehicleId: integer('vehicle_id').references(() => vehicles.id, { onDelete: 'cascade' }).notNull(),
  driverName: varchar('driver_name', { length: 100 }).notNull(),
  loggedDate: date('logged_date').notNull(),
  position: text('position').notNull(),
  size: varchar('size', { length: 50 }).notNull(),
  tyreType: text('tyre_type').notNull(),
  brand: text('brand').notNull(),
  condition: text('condition').notNull(),
  // Nullable because rows logged before this column existed have no recorded
  // mileage; the app layer requires it for all new submissions.
  mileage: integer('mileage'),

  submittedAt: timestamp('submitted_at').defaultNow().notNull(),
});

// 4f. Vehicle Issues Table (Driver-reported vehicle/trailer issues from the Driver Interface)
export const vehicleIssues = pgTable('vehicle_issues', {
  id: serial('id').primaryKey(),
  vehicleId: integer('vehicle_id').references(() => vehicles.id, { onDelete: 'cascade' }).notNull(),
  driverName: varchar('driver_name', { length: 100 }).notNull(),
  // Nullable - trailers have no mileage reading to record, matching tyreLogs.mileage.
  mileage: integer('mileage'),
  description: text('description').notNull(),
  severity: issueSeverityEnum('severity').notNull().default('Minor'),
  // The following three are only collected/shown for Major issues.
  location: varchar('location', { length: 200 }),
  incidentAt: timestamp('incident_at'),
  isMotorVehicleAccident: boolean('is_motor_vehicle_accident').notNull().default(false),
  // Soft-resolve, not deleted - resolved issues are filtered out of the
  // Fleet Overview but the record is kept.
  resolvedAt: timestamp('resolved_at'),

  reportedAt: timestamp('reported_at').defaultNow().notNull(),
});

// 4f2. Vehicle Issue Photos Table (photos attached to a reported issue)
export const vehicleIssuePhotos = pgTable('vehicle_issue_photos', {
  id: serial('id').primaryKey(),
  issueId: integer('issue_id').references(() => vehicleIssues.id, { onDelete: 'cascade' }).notNull(),
  fileKey: text('file_key').notNull(),
  fileName: text('file_name').notNull(),
  uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
});

// 4f3. Driver App Submissions Table - one row per form submitted from the
// driver app's offline outbox (Report Issue, Log Service, Log Tyres, IBDF/TIP/
// Carnet), keyed by the ID generated on the phone, so a re-sent submission is
// only recorded once. Checklists track this on their own tables instead.
export const driverAppSubmissions = pgTable('driver_app_submissions', {
  id: varchar('id', { length: 64 }).primaryKey(),
  form: varchar('form', { length: 40 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4g. Alert Recipients Table (per-trigger-type mailing list, managed from the dashboard)
export const alertRecipients = pgTable('alert_recipients', {
  id: serial('id').primaryKey(),
  triggerType: alertTriggerEnum('trigger_type').notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('alert_recipients_trigger_type_email_idx').on(table.triggerType, table.email),
]);

// 5. Vehicle Documents Table (One current file per document type per vehicle)
export const vehicleDocuments = pgTable('vehicle_documents', {
  id: serial('id').primaryKey(),
  vehicleId: integer('vehicle_id').references(() => vehicles.id, { onDelete: 'cascade' }).notNull(),
  documentType: documentTypeEnum('document_type').notNull(),
  fileKey: text('file_key').notNull(),
  fileName: text('file_name').notNull(),
  // Only set for TIP/IBDF uploads submitted from the Driver Interface.
  expiryDate: date('expiry_date'),
  driverName: varchar('driver_name', { length: 100 }),
  uploadedAt: timestamp('uploaded_at').defaultNow().notNull(),
}, (table) => [
  uniqueIndex('vehicle_documents_vehicle_id_document_type_idx').on(table.vehicleId, table.documentType),
]);

// 6. Team Members Table (Team Overview - imported from the "TWP Team List"
// spreadsheet's "Team database 2026" tab, columns D-T). All fields besides
// name/surname are free text and nullable - the source spreadsheet itself is
// inconsistently formatted (mixed date/text/number cells), and these are
// display/edit fields rather than ones driving calculations or alerts.
export const teamMembers = pgTable('team_members', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  surname: varchar('surname', { length: 100 }).notNull(),
  // Shown instead of the first name in the compact table view (e.g. "Albert"
  // for someone whose given names are "Jacobus Albertus").
  nickname: text('nickname'),

  team: text('team'),
  role: text('role'),
  employmentStatus: text('employment_status'),
  gender: text('gender'),
  dateOfBirth: text('date_of_birth'),
  identityNumber: text('identity_number'),
  passportNationality: text('passport_nationality'),
  passportNumber: text('passport_number'),
  passportDateOfIssue: text('passport_date_of_issue'),
  passportExpiry: text('passport_expiry'),
  phoneNumber: text('phone_number'),
  email: text('email'),
  marriage: text('marriage'),
  address: text('address'),
  contract: text('contract'),
  nextOfKin: text('next_of_kin'),
  contactKin: text('contact_kin'),
  medicalAid: text('medical_aid'),
  bankDetails: text('bank_details'),

  // Work Contract tracking - renewal date shown in the Team Overview table is
  // derived as signedDate + 12 months, not stored directly, so re-signing
  // (which updates signedDate) always recomputes it correctly.
  workContractSignedDate: date('work_contract_signed_date'),
  workContractFileKey: text('work_contract_file_key'),
  workContractFileName: text('work_contract_file_name'),

  // Rescue.co personal medical evacuation/rescue insurance.
  rescueCoExpiryDate: date('rescue_co_expiry_date'),
  rescueCoPlan: rescueCoPlanEnum('rescue_co_plan'),
  rescueCoDuration: rescueCoDurationEnum('rescue_co_duration'),

  divvyCardExpiryDate: date('divvy_card_expiry_date'),

  // Wildmedix First Aid refresher course - imported from the spreadsheet's
  // "Wildmedix First Aid" tab, month/year precision only (stored as the
  // last day of the due month).
  wildmedixRefresherDueDate: date('wildmedix_refresher_due_date'),

  // Performance review cadence override, in months. Null means "use the
  // default" (see REVIEW_CADENCE_MONTHS_DEFAULT in review-status.ts).
  reviewCadenceMonths: integer('review_cadence_months'),

  // Dedup guard for review-reminder emails (see review-alerts.ts) - stores
  // the due date a reminder was already sent for, same pattern as
  // vehicles.licenseDiscAlertSentForExpiry. Logging a new review moves the
  // due date forward, naturally re-arming the next reminder.
  reviewAlertSentForDueDate: date('review_alert_sent_for_due_date'),

  // Same dedup pattern as reviewAlertSentForDueDate, for the work contract
  // renewal reminder (see contract-alerts.ts) - re-signing the contract
  // moves the renewal date forward, naturally re-arming the next reminder.
  contractAlertSentForDueDate: date('contract_alert_sent_for_due_date'),

  // Same dedup pattern, for the Rescue.co insurance expiry reminder (see
  // rescue-insurance-alerts.ts) - renewing the policy moves the expiry
  // forward, naturally re-arming the next reminder.
  rescueCoAlertSentForExpiry: date('rescue_co_alert_sent_for_expiry'),

  // This person's performance manager, for scoped Reviews access: a logged-in
  // user whose own team_members.email matches their login email sees only
  // the people where managerId points back to their own row (see
  // src/lib/reviewer-scope.ts). Null means nobody has scoped access to them
  // yet beyond full admins.
  managerId: integer('manager_id').references((): AnyPgColumn => teamMembers.id, { onDelete: 'set null' }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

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

export const teamMembersRelations = relations(teamMembers, ({ one, many }) => ({
  manager: one(teamMembers, {
    fields: [teamMembers.managerId],
    references: [teamMembers.id],
    relationName: 'manager',
  }),
  reports: many(teamMembers, { relationName: 'manager' }),
}));
