CREATE TYPE "public"."event_type" AS ENUM('Expedition', 'Packing', 'Other');--> statement-breakpoint
CREATE TABLE "event_personnel" (
	"id" serial PRIMARY KEY NOT NULL,
	"event_id" integer NOT NULL,
	"team_member_id" integer,
	"raw_name" varchar(200) NOT NULL,
	"role" varchar(100) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" serial PRIMARY KEY NOT NULL,
	"type" "event_type" NOT NULL,
	"title" varchar(200) NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"notes" text,
	"code" varchar(50),
	"basin" varchar(100),
	"river" varchar(100),
	"related_event_id" integer,
	"source_row_key" text,
	"last_synced_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "events_source_row_key_unique" UNIQUE("source_row_key")
);
--> statement-breakpoint
ALTER TABLE "event_personnel" ADD CONSTRAINT "event_personnel_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_personnel" ADD CONSTRAINT "event_personnel_team_member_id_team_members_id_fk" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_related_event_id_events_id_fk" FOREIGN KEY ("related_event_id") REFERENCES "public"."events"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "event_personnel_event_role_idx" ON "event_personnel" USING btree ("event_id","role");