ALTER TYPE "public"."mileage_source" ADD VALUE 'Tyre Log';--> statement-breakpoint
ALTER TABLE "tyre_logs" ADD COLUMN "mileage" integer;