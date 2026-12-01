ALTER TABLE "users" ADD COLUMN "password_hash" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "updated" timestamp with time zone DEFAULT now() NOT NULL;