/** Shared by the review form and the server, and mirrored in supabase/add-review-submissions.sql. */
export const REVIEW_LIMITS = {
  nameMax: 60,
  quoteMin: 10,
  quoteMax: 800,
} as const;

/**
 * Stored as the author when a client posts anonymously. The page swaps it for the word in the
 * visitor's language, so it reads "Anonym" on the Danish site.
 */
export const ANONYMOUS_AUTHOR = "Anonymous";
