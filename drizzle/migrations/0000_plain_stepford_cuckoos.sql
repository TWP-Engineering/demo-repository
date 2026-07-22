CREATE TYPE "public"."mileage_source" AS ENUM('App Checklist', 'Manual Override', 'Service Invoice');--> statement-breakpoint
CREATE TABLE "mileage_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"vehicle_id" integer NOT NULL,
	"mileage_recorded" integer NOT NULL,
	"date_recorded" timestamp DEFAULT now() NOT NULL,
	"source" "mileage_source" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"vehicle_id" integer NOT NULL,
	"service_date" date NOT NULL,
	"mileage_at_service" integer NOT NULL,
	"description" text,
	"invoice_url" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vehicles" (
	"id" serial PRIMARY KEY NOT NULL,
	"registration_number" varchar(50) NOT NULL,
	"make_model" varchar(100) NOT NULL,
	"color" varchar(50),
	"callsign" varchar(50),
	"current_location" text,
	"current_mileage" integer DEFAULT 0 NOT NULL,
	"last_service_date" date,
	"last_service_mileage" integer,
	"next_service_due_mileage" integer,
	"insurance_details" text,
	"police_clearance" boolean DEFAULT false,
	"key_management" text,
	"equipment" text,
	"license_disc_expiry" date,
	"general_notes" text,
	"aa_carnet_expiry" date,
	"tip" varchar(100),
	"ibdf" varchar(100),
	"carnet" varchar(100),
	"assigned_driver_id" integer,
	"visas" text,
	"next_destination" varchar(100),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "vehicles_registration_number_unique" UNIQUE("registration_number"),
	CONSTRAINT "vehicles_callsign_unique" UNIQUE("callsign")
);
--> statement-breakpoint
ALTER TABLE "mileage_history" ADD CONSTRAINT "mileage_history_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_logs" ADD CONSTRAINT "service_logs_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;