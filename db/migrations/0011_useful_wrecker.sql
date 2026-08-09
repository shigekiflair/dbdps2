CREATE TABLE IF NOT EXISTS "plan_stages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"stage_order" integer NOT NULL,
	"title" text NOT NULL,
	"type" "plan_type" NOT NULL,
	"pool_config" jsonb
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "plan_stages" ADD CONSTRAINT "plan_stages_plan_id_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plans"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "plan_stages_plan_order_unique" ON "plan_stages" USING btree ("plan_id","stage_order");