ALTER TABLE "toolkit_checklists" ADD COLUMN "client_submission_id" varchar(64);--> statement-breakpoint
ALTER TABLE "vehicle_checklists" ADD COLUMN "client_submission_id" varchar(64);--> statement-breakpoint
CREATE UNIQUE INDEX "toolkit_checklists_client_submission_id_idx" ON "toolkit_checklists" USING btree ("client_submission_id");--> statement-breakpoint
CREATE UNIQUE INDEX "vehicle_checklists_client_submission_id_idx" ON "vehicle_checklists" USING btree ("client_submission_id");