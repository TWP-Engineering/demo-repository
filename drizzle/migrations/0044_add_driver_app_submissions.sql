CREATE TABLE "driver_app_submissions" (
	"id" varchar(64) PRIMARY KEY NOT NULL,
	"form" varchar(40) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
