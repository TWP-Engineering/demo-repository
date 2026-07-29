CREATE TYPE "public"."checklist_type" AS ENUM('Pre-Expedition', 'Post-Expedition');--> statement-breakpoint
CREATE TABLE "vehicle_checklist_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"checklist_id" integer NOT NULL,
	"item_key" text NOT NULL,
	"checked" boolean DEFAULT false NOT NULL,
	"comment" text,
	"photo_key" text,
	"photo_name" text
);
--> statement-breakpoint
CREATE TABLE "vehicle_checklists" (
	"id" serial PRIMARY KEY NOT NULL,
	"vehicle_id" integer NOT NULL,
	"driver_name" varchar(100) NOT NULL,
	"trip_name" varchar(200),
	"checklist_type" "checklist_type" NOT NULL,
	"mileage" integer NOT NULL,
	"checklist_date" date NOT NULL,
	"towing_trailer" boolean DEFAULT false NOT NULL,
	"damages_notes" text,
	"signature_name" varchar(100),
	"submitted_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "vehicle_checklist_items" ADD CONSTRAINT "vehicle_checklist_items_checklist_id_vehicle_checklists_id_fk" FOREIGN KEY ("checklist_id") REFERENCES "public"."vehicle_checklists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_checklists" ADD CONSTRAINT "vehicle_checklists_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;