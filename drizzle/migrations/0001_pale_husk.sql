CREATE TYPE "public"."asset_type" AS ENUM('Vehicle', 'Trailer');--> statement-breakpoint
ALTER TABLE "service_logs" ALTER COLUMN "mileage_at_service" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "vehicles" ADD COLUMN "asset_type" "asset_type" DEFAULT 'Vehicle' NOT NULL;