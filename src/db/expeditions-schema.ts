import { pgTable, serial, varchar, integer, timestamp, date, text, pgEnum, uniqueIndex, type AnyPgColumn } from "drizzle-orm/pg-core";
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

  // Lets a Packing/Other event reference the Expedition it belongs to
  // (e.g. a packing day ahead of a specific trip's departure).
  relatedEventId: integer("related_event_id").references((): AnyPgColumn => events.id, { onDelete: "set null" }),

  // Set only on rows synced from the Expeditions Plan sheet - the sheet row
  // number (e.g. "row_14"), never the expedition code alone, since the same
  // code can legitimately appear on two different real trips.
  sourceRowKey: text("source_row_key").unique(),
  lastSyncedAt: timestamp("last_synced_at"),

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
