CREATE TYPE "public"."team_document_type" AS ENUM('Performance Review', 'SOP', 'Health & Safety Policy', 'Other');--> statement-breakpoint
CREATE TABLE "team_member_documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"team_member_id" integer NOT NULL,
	"document_type" "team_document_type" NOT NULL,
	"file_key" text NOT NULL,
	"file_name" text NOT NULL,
	"uploaded_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "team_member_documents" ADD CONSTRAINT "team_member_documents_team_member_id_team_members_id_fk" FOREIGN KEY ("team_member_id") REFERENCES "public"."team_members"("id") ON DELETE cascade ON UPDATE no action;