CREATE TABLE "tyre_logs" (
	"id" serial PRIMARY KEY NOT NULL,
	"vehicle_id" integer NOT NULL,
	"driver_name" varchar(100) NOT NULL,
	"logged_date" date NOT NULL,
	"position" text NOT NULL,
	"size" varchar(50) NOT NULL,
	"tyre_type" text NOT NULL,
	"brand" text NOT NULL,
	"condition" text NOT NULL,
	"submitted_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tyre_logs" ADD CONSTRAINT "tyre_logs_vehicle_id_vehicles_id_fk" FOREIGN KEY ("vehicle_id") REFERENCES "public"."vehicles"("id") ON DELETE cascade ON UPDATE no action;