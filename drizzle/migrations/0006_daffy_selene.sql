ALTER TABLE "vehicle_documents" ALTER COLUMN "document_type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."document_type";--> statement-breakpoint
CREATE TYPE "public"."document_type" AS ENUM('Registration Book', 'Police Clearance', 'Authorisation Letter', 'License Disc', 'TIP', 'IBDF');--> statement-breakpoint
ALTER TABLE "vehicle_documents" ALTER COLUMN "document_type" SET DATA TYPE "public"."document_type" USING "document_type"::"public"."document_type";--> statement-breakpoint
ALTER TABLE "service_logs" ADD COLUMN "file_key" text;--> statement-breakpoint
ALTER TABLE "service_logs" ADD COLUMN "file_name" text;