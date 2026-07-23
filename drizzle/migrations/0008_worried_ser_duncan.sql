CREATE TABLE "expedition_checklists" (
	"id" serial PRIMARY KEY NOT NULL,
	"vehicle_id" integer NOT NULL,
	"driver_name" varchar(100) NOT NULL,
	"expedition_name" varchar(200),
	"pre_expedition_date" date,
	"pre_mileage" integer,
	"pre_ibdf_valid_until" date,
	"post_expedition_date" date NOT NULL,
	"post_mileage" integer NOT NULL,
	"post_ibdf_valid_until" date,
	"submitted_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "expedition_checklists" ADD CONSTRAINT "expedition_checklists_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;