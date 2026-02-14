ALTER TABLE "shifts" ADD COLUMN "reminder_sent_at" timestamp;--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "clock_in_latitude" numeric(10, 7);--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "clock_in_longitude" numeric(10, 7);--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "clock_out_latitude" numeric(10, 7);--> statement-breakpoint
ALTER TABLE "time_entries" ADD COLUMN "clock_out_longitude" numeric(10, 7);