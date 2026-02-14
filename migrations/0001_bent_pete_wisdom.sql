CREATE TABLE "payroll_exception_breakdown" (
	"id" serial PRIMARY KEY NOT NULL,
	"payroll_record_id" integer NOT NULL,
	"exception_id" integer NOT NULL,
	"exception_description" text NOT NULL,
	"exception_code" text,
	"rate" numeric(10, 2) NOT NULL,
	"rate_type" text NOT NULL,
	"hours" real DEFAULT 0 NOT NULL,
	"amount" real DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "payroll_exception_unique" UNIQUE("payroll_record_id","exception_id")
);
--> statement-breakpoint
ALTER TABLE "employees" ADD COLUMN "overtime_rate" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "employees" ADD COLUMN "holiday_rate" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "payroll_periods" ADD COLUMN "total_holiday_hours" real DEFAULT 0;--> statement-breakpoint
ALTER TABLE "payroll_periods" ADD COLUMN "total_exception_hours" real DEFAULT 0;--> statement-breakpoint
ALTER TABLE "payroll_records" ADD COLUMN "exception_hours" real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "payroll_records" ADD COLUMN "holiday_penalty_hours" real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "payroll_exception_breakdown" ADD CONSTRAINT "payroll_exception_breakdown_payroll_record_id_payroll_records_id_fk" FOREIGN KEY ("payroll_record_id") REFERENCES "public"."payroll_records"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payroll_exception_breakdown" ADD CONSTRAINT "payroll_exception_breakdown_exception_id_pay_rate_exceptions_id_fk" FOREIGN KEY ("exception_id") REFERENCES "public"."pay_rate_exceptions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payroll_records" DROP COLUMN "holiday_hours";