CREATE TYPE "public"."review_rating" AS ENUM('Excelling', 'Good', 'Underperforming', 'Significant Issues');--> statement-breakpoint
ALTER TYPE "public"."alert_trigger" ADD VALUE 'Performance Reviews';--> statement-breakpoint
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
ALTER TABLE "team_members" ADD COLUMN "manager_id" integer;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "send_automated_emails" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "pre_expedition_email_sent_at" timestamp;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "post_expedition_email_sent_at" timestamp;--> statement-breakpoint
ALTER TABLE "review_line_items" ADD CONSTRAINT "review_line_items_review_id_reviews_id_fk" FOREIGN KEY ("review_id") REFERENCES "public"."reviews"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_members" ADD CONSTRAINT "team_members_manager_id_team_members_id_fk" FOREIGN KEY ("manager_id") REFERENCES "public"."team_members"("id") ON DELETE set null ON UPDATE no action;