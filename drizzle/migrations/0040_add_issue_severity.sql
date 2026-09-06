CREATE TYPE "public"."issue_severity" AS ENUM('Minor', 'Major');--> statement-breakpoint
ALTER TABLE "vehicle_issues" ADD COLUMN "severity" "issue_severity" DEFAULT 'Minor' NOT NULL;--> statement-breakpoint
ALTER TABLE "vehicle_issues" ADD COLUMN "location" varchar(200);--> statement-breakpoint
ALTER TABLE "vehicle_issues" ADD COLUMN "incident_at" timestamp;--> statement-breakpoint
ALTER TABLE "vehicle_issues" ADD COLUMN "is_motor_vehicle_accident" boolean DEFAULT false NOT NULL;