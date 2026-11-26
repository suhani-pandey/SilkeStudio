"use client";

import { useId, useState, useTransition } from "react";
import { CheckCircle2, Loader2, PenLine, Star } from "lucide-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { TurnstileWidget, turnstileEnabled } from "@/components/booking/turnstile-widget";
import { submitReview } from "@/lib/actions/reviews";
import { REVIEW_LIMITS } from "@/lib/review-limits";
import type { Dictionary } from "@/lib/i18n/dictionaries";

type Field = "name" | "rating" | "quote";

/**
 * "Write a review": opens a short form in a dialog. Errors show beside the field they belong to,
 * once that field has been left or the form submitted, never while someone is still typing.
 * The review is saved hidden; the success screen says plainly that the studio reads it first.
 */
export function ReviewForm({
  t,
  variant = "default",
}: {
  t: Dictionary["testimonials"];
  variant?: "default" | "outline";
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [quote, setQuote] = useState("");
  const [touched, setTouched] = useState<Record<Field, boolean>>({
    name: false,
    rating: false,
    quote: false,
  });
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [isPending, startTransition] = useTransition();
  const id = useId();

  const trimmed = quote.trim();
  const errors: Partial<Record<Field, string>> = {
    name: anonymous || name.trim() ? undefined : t.nameError,
    rating: rating ? undefined : t.ratingError,
    quote:
      trimmed.length < REVIEW_LIMITS.quoteMin
        ? t.quoteShort
        : trimmed.length > REVIEW_LIMITS.quoteMax
          ? t.quoteLong
          : undefined,
  };
  const shown = (field: Field) => (touched[field] ? errors[field] : undefined);

  function reset() {
    setName("");
    setAnonymous(false);
    setRating(0);
    setHovered(0);
    setQuote("");
    setTouched({ name: false, rating: false, quote: false });
    setServerError(null);
    setSent(false);
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched({ name: true, rating: true, quote: true });
    setServerError(null);
    if (errors.name || errors.rating || errors.quote) {
      // Send focus to the first field that needs attention, for keyboard and screen reader users.
      const first = errors.name ? "name" : errors.rating ? "rating-1" : "quote";
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    if (turnstileEnabled && !token) {
      setServerError(t.botError);
      return;
    }

    startTransition(async () => {
      const result = await submitReview({
        name,
        anonymous,
        rating,
        quote,
        turnstileToken: token,
      });
      if (result.ok) {
        setSent(true);
        return;
      }
      // A token can only be spent once, so get a fresh one for the next try.
      setToken(null);
      setTurnstileReset((n) => n + 1);
      setServerError(
        result.code === "BOT_CHECK"
          ? t.botError
          : result.code === "INVALID"
            ? t.failed
            : result.error || t.failed,
      );
    });
  }

  const display = hovered || rating;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        // Clear the form after it has finished closing, so it doesn't visibly empty mid-fade.
        if (!next && sent) window.setTimeout(reset, 300);
      }}
    >
      <DialogTrigger
        render={
          <Button
            variant={variant}
            className={cn("h-11 px-6 text-sm font-semibold", variant === "default" && "btn-shine")}
          />
        }
      >
        <PenLine className="size-4" />
        {t.write}
      </DialogTrigger>

      <DialogContent className="gap-0 p-0 sm:max-w-md">
        {sent ? (
          <div className="flex flex-col items-center px-6 py-10 text-center" aria-live="polite">
            <CheckCircle2 className="text-highlight animate-in zoom-in-50 size-12 duration-500" />
            <DialogTitle className="font-heading mt-4 text-2xl font-medium">
              {t.successTitle}
            </DialogTitle>
            <DialogDescription className="text-muted-foreground mt-2 text-sm leading-relaxed">
              {t.successBody}
            </DialogDescription>
            <Button
              variant="outline"
              className="mt-7 h-11 px-6"
              onClick={() => {
                setOpen(false);
                window.setTimeout(reset, 300);
              }}
            >
              {t.close}
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 p-6">
            <div>
              <DialogTitle className="font-heading text-2xl font-medium">{t.formTitle}</DialogTitle>
              <DialogDescription className="text-muted-foreground mt-1 text-sm">
                {t.formIntro}
              </DialogDescription>
            </div>

            <fieldset>
              <legend className="text-sm font-medium">{t.ratingLabel}</legend>
              <div
                className="mt-2 flex gap-1"
                onMouseLeave={() => setHovered(0)}
                aria-describedby={shown("rating") ? `${id}-rating-error` : undefined}
              >
                {[1, 2, 3, 4, 5].map((value) => (
                  <label
                    key={value}
                    onMouseEnter={() => setHovered(value)}
                    className="has-[:focus-visible]:ring-ring/50 relative cursor-pointer rounded-md p-1 has-[:focus-visible]:ring-3"
                  >
                    <input
                      id={`${id}-rating-${value}`}
                      type="radio"
                      name={`${id}-rating`}
                      value={value}
                      checked={rating === value}
                      onChange={() => {
                        setRating(value);
                        setTouched((prev) => ({ ...prev, rating: true }));
                      }}
                      className="sr-only"
                    />
                    <span className="sr-only">{t.stars[value - 1]}</span>
                    <Star
                      aria-hidden
                      className={cn(
                        "size-8 transition-all duration-200",
                        value <= display
                          ? "fill-highlight text-highlight scale-105"
                          : "text-muted-foreground/50",
                      )}
                    />
                  </label>
                ))}
              </div>
              {shown("rating") && (
                <p id={`${id}-rating-error`} className="text-destructive mt-1.5 text-sm">
                  {shown("rating")}
                </p>
              )}
            </fieldset>

            <div>
              {/* The name field folds away when posting anonymously. `inert` takes it out of the
                  tab order and the accessibility tree while it's hidden. */}
              <div
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                  anonymous ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
                )}
                inert={anonymous}
              >
                <div className="overflow-hidden">
                  <Label htmlFor={`${id}-name`}>{t.nameLabel}</Label>
                  <Input
                    id={`${id}-name`}
                    value={name}
                    maxLength={REVIEW_LIMITS.nameMax}
                    autoComplete="given-name"
                    onChange={(event) => setName(event.target.value)}
                    onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                    aria-invalid={Boolean(shown("name"))}
                    aria-describedby={`${id}-name-hint`}
                    className="mt-1.5 h-11"
                  />
                  <p
                    id={`${id}-name-hint`}
                    className={cn(
                      "mt-1.5 mb-3 text-sm",
                      shown("name") ? "text-destructive" : "text-muted-foreground",
                    )}
                  >
                    {shown("name") ?? t.nameHint}
                  </p>
                </div>
              </div>

              <label
                htmlFor={`${id}-anonymous`}
                className="bg-muted/60 hover:bg-muted flex cursor-pointer items-center justify-between gap-4 rounded-lg px-3.5 py-3 transition-colors"
              >
                <span>
                  <span className="block text-sm font-medium">{t.anonymousLabel}</span>
                  <span className="text-muted-foreground block text-xs">{t.anonymousHint}</span>
                </span>
                <Switch
                  id={`${id}-anonymous`}
                  checked={anonymous}
                  onCheckedChange={(checked) => setAnonymous(checked)}
                />
              </label>
            </div>

            <div>
              <Label htmlFor={`${id}-quote`}>{t.quoteLabel}</Label>
              <Textarea
                id={`${id}-quote`}
                value={quote}
                rows={4}
                placeholder={t.quotePlaceholder}
                onChange={(event) => setQuote(event.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, quote: true }))}
                aria-invalid={Boolean(shown("quote"))}
                aria-describedby={`${id}-quote-meta`}
                className="mt-1.5 min-h-28 resize-y"
              />
              <div id={`${id}-quote-meta`} className="mt-1.5 flex justify-between gap-4 text-sm">
                <span className="text-destructive">{shown("quote")}</span>
                <span
                  className={cn(
                    "text-muted-foreground shrink-0 tabular-nums",
                    trimmed.length > REVIEW_LIMITS.quoteMax && "text-destructive",
                  )}
                >
                  {trimmed.length}/{REVIEW_LIMITS.quoteMax}
                </span>
              </div>
            </div>

            <TurnstileWidget onToken={setToken} resetSignal={turnstileReset} />

            {serverError && (
              <p role="alert" className="text-destructive text-sm">
                {serverError}
              </p>
            )}

            <Button type="submit" disabled={isPending} className="h-11 text-sm font-semibold">
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  {t.sending}
                </>
              ) : (
                t.submit
              )}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
