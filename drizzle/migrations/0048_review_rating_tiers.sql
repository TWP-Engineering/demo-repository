ALTER TABLE "review_line_items" ALTER COLUMN "rating" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."review_rating";--> statement-breakpoint
CREATE TYPE "public"."review_rating" AS ENUM('Excellent', 'Very Good', 'Good', 'Mixed', 'Significant Issues');--> statement-breakpoint
ALTER TABLE "review_line_items" ALTER COLUMN "rating" SET DATA TYPE "public"."review_rating" USING (
  CASE "rating"
    WHEN 'Excelling' THEN 'Excellent'
    WHEN 'Underperforming' THEN 'Mixed'
    WHEN 'Good' THEN 'Good'
    WHEN 'Significant Issues' THEN 'Significant Issues'
    ELSE NULL
  END
)::"public"."review_rating";