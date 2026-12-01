ALTER TABLE "chat_members" ADD COLUMN "is_admin" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "chats" ADD COLUMN "type" text DEFAULT 'direct' NOT NULL;--> statement-breakpoint
ALTER TABLE "chats" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_type_check" CHECK ("type" IN ('direct', 'group'));--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_group_name_check" CHECK ("type" = 'direct' OR ("name" IS NOT NULL AND length(trim("name")) > 0));