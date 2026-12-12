ALTER TABLE "somatic_cards" ADD COLUMN "is_free" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Approved model (12 Dec 2026): the first Card of each Series is free, every other Card is paid.
-- Sanity `freeAccess` is the source of truth and is set to match; this backfill only makes the
-- column correct immediately, before the next webhook sync.
UPDATE "somatic_cards" AS c SET "is_free" = true
WHERE c."card_number" = (
  SELECT MIN(c2."card_number") FROM "somatic_cards" AS c2 WHERE c2."series_id" = c."series_id"
);
