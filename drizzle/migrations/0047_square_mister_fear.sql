CREATE TYPE "public"."event_type" AS ENUM('Expedition', 'Packing', 'Other');--> statement-breakpoint
CREATE TYPE "public"."development_plan_status" AS ENUM('Open', 'Complete');--> statement-breakpoint
CREATE TYPE "public"."expedition_feedback_role" AS ENUM('Expedition Lead', 'Research Lead');--> statement-breakpoint
CREATE TYPE "public"."review_rating" AS ENUM('Excelling', 'Good', 'Underperforming', 'Significant Issues');--> statement-breakpoint
CREATE TYPE "public"."team_document_type" AS ENUM('Performance Review', 'SOP', 'Health & Safety Policy', 'Other');--> statement-breakpoint
ALTER TYPE "public"."alert_trigger" ADD VALUE 'Performance Reviews';--> statement-breakpoint
ALTER TYPE "public"."alert_trigger" ADD VALUE 'Work Contracts';--> statement-breakpoint
ALTER TYPE "public"."alert_trigger" ADD VALUE 'Rescue Insurance';--> statement-breakpoint
CREATE TABLE "event_personnel" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_id" integer NOT NULL,
	"team_member_id" integer,
	"raw_name" varchar(200) NOT NULL,
	"role" varchar(100) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" serial PRIMARY KEY NOT NULL,
	"type" "event_type" NOT NULL,
	"title" varchar(200) NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"notes" text,
	"code" varchar(50),
	"basin" varchar(100),
	"river" varchar(100),
	"color" varchar(20),
	"category" varchar(100),
	"country" varchar(100),
	"status" varchar(100),
	"priority_ranking" varchar(20),
	"estimated_distance" varchar(50),
	"typical_seasonality" text,
	"water_reliability" varchar(100),
	"feasible_period" varchar(200),
	"optimal_period" varchar(200),
	"river_habitat" text,
	"watercraft" varchar(200),
	"wildlife_rating" varchar(200),
	"max_allocated_days" integer,
	"permits_permissions" boolean,
	"prep_pack_days" integer,
	"river_justification" text,
	"strategic_reason" text,
	"river_recce_documents" text,
	"storytelling_importance" varchar(50),
	"related_event_id" integer,
	"source_row_key" text,
	"last_synced_at" timestamp,
	"send_automated_emails" boolean DEFAULT false NOT NULL,
	"pre_expedition_email_sent_at" timestamp,
	"post_expedition_email_sent_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "events_source_row_key_unique" UNIQUE("source_row_key")
);
--> statement-breakpoint
CREATE TABLE "development_plans" (
	"id" serial PRIMARY KEY NOT NULL,
	"team_member_id" integer NOT NULL,
	"description" text NOT NULL,
	"target_date" date,
	"status" "development_plan_status" DEFAULT 'Open' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expedition_feedback" (
	"id" serial PRIMARY KEY NOT NULL,
	"team_member_id" integer,
	"raw_name" varchar(200) NOT NULL,
	"rated_role" "expedition_feedback_role" NOT NULL,
	"expedition_name" varchar(200) NOT NULL,
	"rating" integer,
	"positive_comments" text,
	"improvement_comments" text,
	"respondent_email" varchar(200),
	"respondent_role" varchar(100),
	"submitted_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "review_line_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"review_id" integer NOT NULL,
	"category" varchar(150) NOT NULL,
	"competency" varchar(150) NOT NULL,
	"rating" "review_rating",
	"comments" text,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"team_member_id" integer NOT NULL,
	"review_date" date NOT NULL,
	"reviewer_name" varchar(100) NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "team_member_documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"team_member_id" integer NOT NULL,
	"document_type" "team_document_type" NOT NULL,
	"file_key" text NOT NULL,
	"file_name" text NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "team_members" ADD COLUMN "review_cadence_months" integer;--> statement-breakpoint
ALTER TABLE "team_members" ADD COLUMN "review_alert_sent_for_due_date" date;--> statement-breakpoint
ALTER TABLE "team_members" ADD COLUMN "contract_alert_sent_for_due_date" date;--> statement-breakpoint
ALTER TABLE "team_members" ADD COLUMN "rescue_co_alert_sent_for_expiry" date;--> statement-breakpoint
ALTER TABLE "team_members" ADD COLUMN "manager_id" integer;--> statement-breakpoint
ALTER TABLE "event_personnel" ADD CONSTRAINT "event_personnel_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_personnel" ADD CONSTRAINT "event_personnel_team_member_id_team_members_id_fk" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_related_event_id_events_id_fk" FOREIGN KEY ("related_event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "development_plans" ADD CONSTRAINT "development_plans_team_member_id_team_members_id_fk" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expedition_feedback" ADD CONSTRAINT "expedition_feedback_team_member_id_team_members_id_fk" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_line_items" ADD CONSTRAINT "review_line_items_review_id_reviews_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_team_member_id_team_members_id_fk" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_member_documents" ADD CONSTRAINT "team_member_documents_team_member_id_team_members_id_fk" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "event_personnel_event_role_idx" ON "event_personnel" USING btree ("event_id","role");--> statement-breakpoint
ALTER TABLE "team_members" ADD CONSTRAINT "team_members_manager_id_team_members_id_fk" FOREIGN KEY ("manager_id") REFERENCES "public"."team_members"("id") ON DELETE set null ON UPDATE no action;