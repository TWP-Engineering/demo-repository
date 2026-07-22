CREATE TYPE "public"."document_type" AS ENUM('Registration Book', 'Police Clearance', 'Authorisation Letter', 'License Disc', 'TIP', 'IBDF');--> statement-breakpoint
CREATE TABLE "vehicle_documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"vehicle_id" integer NOT NULL,
	"document_type" "document_type" NOT NULL,
	"file_key" text NOT NULL,
	"file_name" text NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "vehicle_documents" ADD CONSTRAINT "vehicle_documents_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "vehicle_documents_vehicle_id_document_type_idx" ON "vehicle_documents" USING btree ("vehicle_id","document_type");