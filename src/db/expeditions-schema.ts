import { pgTable, serial, varchar, integer, timestamp, date, text, boolean, pgEnum, uniqueIndex, type AnyPgColumn } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { teamMembers } from "./schema";

export const eventTypeEnum = pgEnum("event_type", ["Expedition", "Packing", "Other"]);

// 1. Events Table (expeditions, packing days, and anything else on the calendar)
export const events = pgTable("events", {
  id: serial("id").primaryKey(),

  type: eventTypeEnum("type").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  notes: text("notes"),

  // Expedition-specific fields - left null for Packing/Other events.
  code: varchar("code", { length: 50 }),
  basin: varchar("basin", { length: 100 }),
  river: varchar("river", { length: 100 }),

  // User-chosen hex display color for an Expedition event (see
  // EventColorPicker) - null falls back to the default color. Packing/Other
  // have a fixed look instead, so this is always null for those.
  color: varchar("color", { length: 20 }),

  // The rest of the "2026 Expeditions Plan" sheet's columns, beyond what's
  // above - carried through as-is (mostly free text) since the sheet itself
  // isn't consistently formatted (e.g. "Est dist" holds values like "aprox
  // 700" and "N/A" alongside plain numbers). Expedition-specific; left null
  // for Packing/Other events.
  category: varchar("category", { length: 100 }), // sheet's own "Type" column (e.g. "River expedition", "Recce")
  country: varchar("country", { length: 100 }),
  status: varchar("status", { length: 100 }),
  priorityRanking: varchar("priority_ranking", { length: 20 }),
  estimatedDistance: varchar("estimated_distance", { length: 50 }),
  typicalSeasonality: text("typical_seasonality"),
  waterReliability: varchar("water_reliability", { length: 100 }),
  feasiblePeriod: varchar("feasible_period", { length: 200 }),
  optimalPeriod: varchar("optimal_period", { length: 200 }),
  riverHabitat: text("river_habitat"),
  watercraft: varchar("watercraft", { length: 200 }),
  wildlifeRating: varchar("wildlife_rating", { length: 200 }),
  maxAllocatedDays: integer("max_allocated_days"),
  permitsPermissions: boolean("permits_permissions"),
  prepPackDays: integer("prep_pack_days"),
  riverJustification: text("river_justification"),
  strategicReason: text("strategic_reason"),
  riverRecceDocuments: text("river_recce_documents"),
  storytellingImportance: varchar("storytelling_importance", { length: 50 }),

  // Lets a Packing/Other event reference the Expedition it belongs to
  // (e.g. a packing day ahead of a specific trip's departure).
  relatedEventId: integer("related_event_id").references((): AnyPgColumn => events.id, { onDelete: "set null" }),

  // Set only on rows synced from the Expeditions Plan sheet - the sheet row
  // number (e.g. "row_14"), never the expedition code alone, since the same
  // code can legitimately appear on two different real trips.
  sourceRowKey: text("source_row_key").unique(),
  lastSyncedAt: timestamp("last_synced_at"),

  // Opt-in automated pre/post-expedition emails to the assigned personnel.
  // The *SentAt timestamps double as the "already sent" guard for the
  // scheduler (see expedition-email-scheduler.ts) and an audit trail -
  // toggling sendAutomatedEmails back on after a send doesn't resend.
  sendAutomatedEmails: boolean("send_automated_emails").default(false).notNull(),
  preExpeditionEmailSentAt: timestamp("pre_expedition_email_sent_at"),
  postExpeditionEmailSentAt: timestamp("post_expedition_email_sent_at"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// 2. Event Personnel Table (who's on a given event)
export const eventPersonnel = pgTable(
  "event_personnel",
  {
    id: serial("id").primaryKey(),
    eventId: integer("event_id").references(() => events.id, { onDelete: "cascade" }).notNull(),

    // Matched against team_members by name when synced from the sheet.
    // Nullable so a sheet entry with no matching team member still shows up
    // (via rawName) instead of silently being dropped.
    teamMemberId: integer("team_member_id").references(() => teamMembers.id, { onDelete: "set null" }),
    rawName: varchar("raw_name", { length: 200 }).notNull(),
    role: varchar("role", { length: 100 }).notNull(),
  },
  (table) => [uniqueIndex("event_personnel_event_role_idx").on(table.eventId, table.role)]
);

// Relations Setup (For easy querying in Drizzle)
export const eventsRelations = relations(events, ({ many }) => ({
  personnel: many(eventPersonnel),
}));

export const eventPersonnelRelations = relations(eventPersonnel, ({ one }) => ({
  event: one(events, {
    fields: [eventPersonnel.eventId],
    references: [events.id],
  }),
  teamMember: one(teamMembers, {
    fields: [eventPersonnel.teamMemberId],
    references: [teamMembers.id],
  }),
}));
