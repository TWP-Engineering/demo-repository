ALTER TABLE "service_logs" ADD COLUMN "driver_name" varchar(100);--> statement-breakpoint
ALTER TABLE "service_logs" ADD COLUMN "service_book_file_key" text;--> statement-breakpoint
ALTER TABLE "service_logs" ADD COLUMN "service_book_file_name" text;