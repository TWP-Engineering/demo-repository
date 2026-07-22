ALTER TABLE "service_logs" ADD COLUMN "notes" text;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "land_support_name" varchar(100);--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "source_label" text;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "master_key_tag" text;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "spare_keys" text;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "two_way_radio" text;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "traction_rope" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "long_range_fuel_tank" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "tyres_replaced_note" text;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "insurance_provider" text;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "checklist_notes" text;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "import_notes" text;