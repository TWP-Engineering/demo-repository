import { pgTable, serial, integer, varchar, date, text, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { teamMembers } from "./schema";

export const developmentPlanStatusEnum = pgEnum("development_plan_status", ["Open", "Complete"]);
export const teamDocumentTypeEnum = pgEnum("team_document_type", [
  "Performance Review",
  "SOP",
  "Health & Safety Policy",
  "Other",
]);
export const expeditionFeedbackRoleEnum = pgEnum("expedition_feedback_role", ["Expedition Lead", "Research Lead"]);

// Matches the tiers actually used across real TWP review documents
// (donor-side and operations-side), normalized to a consistent casing.
export const reviewRatingEnum = pgEnum("review_rating", [
  "Excellent",
  "Very Good",
  "Good",
  "Mixed",
  "Significant Issues",
]);

// 1. Reviews Table (performance review history, one row per review held)
export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  teamMemberId: integer("team_member_id").references(() => teamMembers.id, { onDelete: "cascade" }).notNull(),
  reviewDate: date("review_date").notNull(),
  reviewerName: varchar("reviewer_name", { length: 100 }).notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// 1b. Review Line Items - the Category > Competency > Rating > Comments
// structure from the real review templates. Categories/competencies aren't
// a fixed org-wide list (a researcher's review and a finance lead's review
// use entirely different ones), so this is a free-form repeatable list per
// review rather than a fixed schema of columns.
export const reviewLineItems = pgTable("review_line_items", {
  id: serial("id").primaryKey(),
  reviewId: integer("review_id").references(() => reviews.id, { onDelete: "cascade" }).notNull(),
  category: varchar("category", { length: 150 }).notNull(),
  competency: varchar("competency", { length: 150 }).notNull(),
  rating: reviewRatingEnum("rating"),
  comments: text("comments"),
  sortOrder: integer("sort_order").default(0).notNull(),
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

// 3. Team Member Documents (contracts aside - those have their own dedicated
// fields on teamMembers - this covers SOPs, health & safety policies, filed
// performance review documents, and anything else linked to a profile).
export const teamMemberDocuments = pgTable("team_member_documents", {
  id: serial("id").primaryKey(),
  teamMemberId: integer("team_member_id").references(() => teamMembers.id, { onDelete: "cascade" }).notNull(),
  documentType: teamDocumentTypeEnum("document_type").notNull(),
  fileKey: text("file_key").notNull(),
  fileName: text("file_name").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull(),
});

// 4. Expedition Feedback (per-person ratings extracted from the Post
// Expedition Review form - one row per rated role per submission, so the
// same person can hold separate Expedition Lead and Research Lead ratings
// from the same trip). Only the two roles with a reliable name field in the
// form are modeled here; team-level ratings (land support, boat captains)
// aren't attributed to one person and are left out rather than guessed at.
export const expeditionFeedback = pgTable("expedition_feedback", {
  id: serial("id").primaryKey(),
  teamMemberId: integer("team_member_id").references(() => teamMembers.id, { onDelete: "cascade" }),
  rawName: varchar("raw_name", { length: 200 }).notNull(),
  ratedRole: expeditionFeedbackRoleEnum("rated_role").notNull(),
  expeditionName: varchar("expedition_name", { length: 200 }).notNull(),
  rating: integer("rating"),
  positiveComments: text("positive_comments"),
  improvementComments: text("improvement_comments"),
  respondentEmail: varchar("respondent_email", { length: 200 }),
  respondentRole: varchar("respondent_role", { length: 100 }),
  submittedAt: timestamp("submitted_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations Setup (For easy querying in Drizzle)
export const reviewsRelations = relations(reviews, ({ one, many }) => ({
  teamMember: one(teamMembers, {
    fields: [reviews.teamMemberId],
    references: [teamMembers.id],
  }),
  lineItems: many(reviewLineItems),
}));

export const reviewLineItemsRelations = relations(reviewLineItems, ({ one }) => ({
  review: one(reviews, {
    fields: [reviewLineItems.reviewId],
    references: [reviews.id],
  }),
}));

export const developmentPlansRelations = relations(developmentPlans, ({ one }) => ({
  teamMember: one(teamMembers, {
    fields: [developmentPlans.teamMemberId],
    references: [teamMembers.id],
  }),
}));

export const teamMemberDocumentsRelations = relations(teamMemberDocuments, ({ one }) => ({
  teamMember: one(teamMembers, {
    fields: [teamMemberDocuments.teamMemberId],
    references: [teamMembers.id],
  }),
}));

export const expeditionFeedbackRelations = relations(expeditionFeedback, ({ one }) => ({
  teamMember: one(teamMembers, {
    fields: [expeditionFeedback.teamMemberId],
    references: [teamMembers.id],
  }),
}));
