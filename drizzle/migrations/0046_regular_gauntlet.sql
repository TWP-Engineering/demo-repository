CREATE TYPE "public"."expedition_feedback_role" AS ENUM('Expedition Lead', 'Research Lead');--> statement-breakpoint
CREATE TABLE "expedition_feedback" (
	"id" serial PRIMARY KEY NOT NULL,
	"team_member_id" integer,
	"raw_name" varchar(200) NOT NULL,
	"rated_role" "expedition_feedback_role" NOT NULL,
	"expedition_name" varchar(200) NOT NULL,
	"rating" integer,
	"positive_comments" text,
	"improvement_comments" text,
	"respondent_email" varchar(200),
	"respondent_role" varchar(100),
	"submitted_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "expedition_feedback" ADD CONSTRAINT "expedition_feedback_team_member_id_team_members_id_fk" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON DELETE cascade ON UPDATE no action;