CREATE TABLE "vehicle_issue_photos" (
	"id" serial PRIMARY KEY NOT NULL,
	"issue_id" integer NOT NULL,
	"file_key" text NOT NULL,
	"file_name" text NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "vehicle_issue_photos" ADD CONSTRAINT "vehicle_issue_photos_issue_id_vehicle_issues_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."vehicle_issues"("id") ON DELETE cascade ON UPDATE no action;