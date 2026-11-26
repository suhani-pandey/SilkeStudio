"use server";

import { createPublicClient } from "@/lib/supabase/public";
import { verifyTurnstile } from "@/lib/turnstile";
import { sendPushToOwners } from "@/lib/push";
import { isUserFacingDbError, runAction, UserError, type ActionResult } from "@/lib/action-result";
import { ANONYMOUS_AUTHOR, REVIEW_LIMITS } from "@/lib/review-limits";

export interface ReviewSubmission {
  name: string;
  /** Show the review without a name. The name field is then ignored. */
  anonymous?: boolean;
  rating: number;
  quote: string;
  turnstileToken?: string | null;
}

/** Failure codes the review form turns into a message in the visitor's language. */
export type ReviewErrorCode = "INVALID" | "BOT_CHECK";

/**
 * Saves a review sent from the home page. It goes in hidden: the owner reads it in Admin →
 * Reviews and decides whether it appears on the site. Nothing a visitor types is ever published
 * automatically.
 */
export async function submitReview(input: ReviewSubmission): Promise<ActionResult> {
  return runAction(async () => {
    const name = input.anonymous ? ANONYMOUS_AUTHOR : input.name.trim().replace(/\s+/g, " ");
    const quote = input.quote.trim();
    const rating = Math.round(input.rating);

    // The form checks all of this too; these are the checks that can't be skipped.
    if (
      name.length < 1 ||
      name.length > REVIEW_LIMITS.nameMax ||
      quote.length < REVIEW_LIMITS.quoteMin ||
      quote.length > REVIEW_LIMITS.quoteMax ||
      !(rating >= 1 && rating <= 5)
    ) {
      throw new UserError("Please check the form and try again.", "INVALID");
    }

    if (!(await verifyTurnstile(input.turnstileToken ?? undefined))) {
      throw new UserError("We couldn't confirm you're not a bot. Please try again.", "BOT_CHECK");
    }

    // Insert only, no select: visitors can't read hidden reviews, their own included.
    const supabase = createPublicClient();
    const { error } = await supabase.from("testimonials").insert({
      author_name: name,
      quote,
      rating,
      is_published: false,
      source: "website",
    });

    if (error) {
      if (isUserFacingDbError(error)) throw new UserError(error.message);
      throw new Error(`Review insert failed: ${error.code} ${error.message}`);
    }

    // A nudge to the owner's phone; never let a push failure lose the review.
    await sendPushToOwners(
      "New review to approve",
      `${input.anonymous ? "Someone (anonymous)" : name} left ${rating} star${rating === 1 ? "" : "s"}.`,
      "/admin/testimonials",
    ).catch((pushError) => console.error("Review push failed", pushError));

    return null;
  });
}
