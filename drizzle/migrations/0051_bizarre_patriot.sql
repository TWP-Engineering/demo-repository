ALTER TYPE "public"."alert_trigger" ADD VALUE 'Work Contracts';--> statement-breakpoint
ALTER TABLE "team_members" ADD COLUMN "contract_alert_sent_for_due_date" date;