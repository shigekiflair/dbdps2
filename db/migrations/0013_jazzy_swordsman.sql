ALTER TABLE "user" ADD COLUMN "is_verified_creator" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "youtube_url" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "twitch_url" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "x_url" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "instagram_url" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "other_url" text;