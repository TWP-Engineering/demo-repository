CREATE TYPE "public"."rescue_co_duration" AS ENUM('Annual', 'Short Term');--> statement-breakpoint
CREATE TYPE "public"."rescue_co_plan" AS ENUM('All Africa', 'Southern Africa', 'East Africa', 'Kenya');--> statement-breakpoint
ALTER TABLE "team_members" ADD COLUMN "rescue_co_expiry_date" date;--> statement-breakpoint
ALTER TABLE "team_members" ADD COLUMN "rescue_co_plan" "rescue_co_plan";--> statement-breakpoint
ALTER TABLE "team_members" ADD COLUMN "rescue_co_duration" "rescue_co_duration";