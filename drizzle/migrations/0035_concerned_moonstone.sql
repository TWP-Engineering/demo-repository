CREATE TYPE "public"."alert_trigger" AS ENUM('Checklists', 'Issues', 'License Discs', 'Service Due');--> statement-breakpoint
CREATE TABLE "alert_recipients" (
	"id" serial PRIMARY KEY NOT NULL,
	"trigger_type" "alert_trigger" NOT NULL,
	"email" varchar(255) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "alert_recipients_trigger_type_email_idx" ON "alert_recipients" USING btree ("trigger_type","email");