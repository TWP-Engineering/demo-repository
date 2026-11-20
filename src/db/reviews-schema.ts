import { pgTable, serial, integer, varchar, date, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { teamMembers } from "./schema";

export const developmentPlanStatusEnum = pgEnum("development_plan_status", ["Open", "Complete"]);

// 1. Reviews Table (performance review history, one row per review held)
export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  teamMemberId: integer("team_member_id").references(() => teamMembers.id, { onDelete: "cascade" }).notNull(),
  reviewDate: date("review_date").notNull(),
  reviewerName: varchar("reviewer_name", { length: 100 }).notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 2. Development Plans Table
export const developmentPlans = pgTable("development_plans", {
  id: serial("id").primaryKey(),
  teamMemberId: integer("team_member_id").references(() => teamMembers.id, { onDelete: "cascade" }).notNull(),
  description: text("description").notNull(),
  targetDate: date("target_date"),
  status: developmentPlanStatusEnum("status").default("Open").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations Setup (For easy querying in Drizzle)
export const reviewsRelations = relations(reviews, ({ one }) => ({
  teamMember: one(teamMembers, {
    fields: [reviews.teamMemberId],
    references: [teamMembers.id],
  }),
}));

export const developmentPlansRelations = relations(developmentPlans, ({ one }) => ({
  teamMember: one(teamMembers, {
    fields: [developmentPlans.teamMemberId],
    references: [teamMembers.id],
  }),
}));
