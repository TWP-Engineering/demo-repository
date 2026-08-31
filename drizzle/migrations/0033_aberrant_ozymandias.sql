ALTER TYPE "public"."mileage_source" ADD VALUE 'Issue Report';--> statement-breakpoint
CREATE TABLE "vehicle_issues" (
	"id" serial PRIMARY KEY NOT NULL,
	"vehicle_id" integer NOT NULL,
	"driver_name" varchar(100) NOT NULL,
	"mileage" integer,
	"description" text NOT NULL,
	"reported_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "vehicle_issues" ADD CONSTRAINT "vehicle_issues_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;