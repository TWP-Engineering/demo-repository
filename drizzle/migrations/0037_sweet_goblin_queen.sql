CREATE TABLE "toolkit_checklist_photos" (
	"id" serial PRIMARY KEY NOT NULL,
	"checklist_id" integer NOT NULL,
	"file_key" text NOT NULL,
	"file_name" text NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehicle_checklist_photos" (
	"id" serial PRIMARY KEY NOT NULL,
	"checklist_id" integer NOT NULL,
	"file_key" text NOT NULL,
	"file_name" text NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "toolkit_checklist_photos" ADD CONSTRAINT "toolkit_checklist_photos_checklist_id_toolkit_checklists_id_fk" FOREIGN KEY ("checklist_id") REFERENCES "public"."toolkit_checklists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vehicle_checklist_photos" ADD CONSTRAINT "vehicle_checklist_photos_checklist_id_vehicle_checklists_id_fk" FOREIGN KEY ("checklist_id") REFERENCES "public"."vehicle_checklists"("id") ON DELETE cascade ON UPDATE no action;