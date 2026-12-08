CREATE TABLE IF NOT EXISTS "somatic_card_completions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"card_id" uuid NOT NULL,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "somatic_card_completions" ADD CONSTRAINT "somatic_card_completions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "somatic_card_completions" ADD CONSTRAINT "somatic_card_completions_card_id_somatic_cards_id_fk" FOREIGN KEY ("card_id") REFERENCES "public"."somatic_cards"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_somatic_card_completions_user_card" ON "somatic_card_completions" USING btree ("user_id","card_id","completed_at");