CREATE TYPE "public"."service_invoice_type" AS ENUM('Service', 'Repair');--> statement-breakpoint
ALTER TABLE "service_logs" ADD COLUMN "invoice_type" "service_invoice_type";