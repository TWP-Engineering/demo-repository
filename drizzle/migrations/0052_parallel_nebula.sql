ALTER TYPE "public"."alert_trigger" ADD VALUE 'Rescue Insurance';--> statement-breakpoint
ALTER TABLE "team_members" ADD COLUMN "rescue_co_alert_sent_for_expiry" date;