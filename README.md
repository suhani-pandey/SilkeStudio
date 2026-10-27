# Silke Studio

A booking website for a home studio that does two things: beauty treatments (nails, threading,
facials, hair, waxing) and clothing alterations (hemming, fittings, sari work, repairs).

Customers book either side online — or the owner books for them over the phone — and she manages
everything from one admin dashboard with real-time notifications.

Alterations can be booked two ways, because both happen in real life:

- **while you wait** — a normal appointment for the full working time
- **drop off & collect** — a short hand-over-and-measure slot, picked up once it's finished

The calendar only ever blocks the time she is actually working, so a drop-off doesn't tie up an
hour she could spend on someone's nails.

## Tech stack

- **Next.js** (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- **Supabase** — Postgres database, authentication, and realtime notifications
- **date-fns** for date/time handling
- **Claude** (Anthropic API) and **Voyage AI** embeddings for the optional chat assistant




## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run test` | Unit tests (Vitest) |
| `npm run typecheck` | TypeScript, no emit |
| `npm run lint` | ESLint |
| `npm run format` | Prettier across the repo |

## Continuous integration

Every push to `main` and every pull request runs typecheck, lint, formatting check, unit tests and
a production build (`.github/workflows/ci.yml`). It needs no secrets — every data-backed page is
server-rendered on demand, so nothing reaches Supabase during the build.

## How it's organized

- `src/app/(site)` — public customer-facing pages (home, services, booking flow, optional login)
- `src/app/admin` — owner-only dashboard (calendar, appointments, availability, services), protected by `src/middleware.ts`
- `src/lib/actions` — all server actions (data reads/writes) — the only place that talks to Supabase
- `src/lib/availability.ts` — the slot-computation logic shared by the customer booking flow and the owner's manual booking form
- `src/lib/availability.test.ts` — unit tests for the slot engine, including the timezone and daylight-saving cases
- `supabase/schema.sql` — full database schema, security rules, and seed data

## Notes

- Customers can book as a guest (name + phone) or optionally create an account to see booking history.
- The owner gets a real-time notification the moment someone books; customers with an account get notified if the owner cancels or reschedules them.
- The site is installable to a phone's home screen (Add to Home Screen) — there's no separate native app.
- Prices are set to current Copenhagen-area market rates for a home-based salon. Confirm them
  before launch — they're what customers are quoted. Change any of them under **Admin → Services**,
  or run `supabase/update-prices.sql` to reset the whole list at once.
- Reviews on the home page come from **Admin → Reviews**. Only add real ones you actually
  received, with the client's permission; the page presents them as genuine.
- Service names have separate Danish columns, editable in the admin. The English name stays the
  canonical key used for grouping and photos.

## Ask the studio (chat assistant)

A chat on every public page (except the booking flow) that answers questions from the studio's
own information and can look up free times. It's retrieval-augmented generation (RAG): Claude
writes the answers, but only from passages a search hands it, so it quotes the real price list and
terms instead of guessing.

```
 question ─▶ /api/assistant ─▶ Claude ──search_studio_info──▶ Voyage embedding of the query
                  ▲              │                               │
                  │              │                               ▼
             streamed answer     │                  match_assistant_chunks (Postgres)
             + sources           │                  meaning search + keyword search,
             + "Book a time"     │                  merged by reciprocal rank fusion
                                 │
                                 └──check_availability──▶ the same slot engine as /book
```

- **Knowledge** (`src/lib/assistant/knowledge.ts`): one short passage per service, design, rule
  and opening-hours table, built from the database and the site's own copy. Nothing is written
  separately for the bot, so editing a price or a term changes its answers too.
- **Index** (`supabase/add-assistant.sql`): passages and their embeddings live in Postgres with
  pgvector. Editing services, hours or designs refreshes it in the background; only passages whose
  text changed are re-embedded.
- **Agentic retrieval** (`src/app/api/assistant/route.ts`): Claude decides what to search for, so a
  follow-up like "how much is that one?" becomes a sensible search. Answers cite the passages
  they came from, and those citations become the links under each reply.
- **Limits**: 30 questions an hour per visitor and 1,000 a day site-wide, enforced in the
  database (visitors are counted by a daily-rotating hash of their IP address). Both numbers are
  at the top of `claim_assistant_turn` in the SQL file.

**Setup:** add `ANTHROPIC_API_KEY` and `VOYAGE_API_KEY`, run `supabase/add-assistant.sql` in the
Supabase SQL editor, then press **Build knowledge** on the admin dashboard.

## Going live

Deploy to Vercel (import the repo, it detects Next.js), and keep Supabase as the managed backend.


### What's already handled

- A nonce-based Content-Security-Policy (`src/lib/csp.ts`, applied in `src/proxy.ts`): only
  scripts carrying the request's nonce run. Plus `X-Frame-Options`, `nosniff`, `Referrer-Policy`,
  `Permissions-Policy`, HSTS, and no `X-Powered-By`.
- Booking abuse limits in the database (per phone, and a site-wide hourly cap), with optional
  Cloudflare Turnstile in front.
- Contact details checked without adding a step: phone numbers against the real numbering plan,
  email domains for a working mail server and against 120,000 throwaway-address services, with a
  "did you mean gmail.com?" nudge for typos.
- Online cancellation closes 24 hours before the appointment, enforced in the database for both
  guests and account holders. Customers can no longer update bookings directly at all.
- Server Actions return expected failures instead of throwing them, because Next.js hides thrown
  messages in production. Only messages written for customers reach the browser
  (`src/lib/action-result.ts`).
- Customer details anonymised 24 months after the appointment by the daily job.
- Google Maps loads only when the visitor asks for it, so nothing reaches Google by default.
- Row-level security on every table; customers can never read another customer's booking, and
  free/busy times are exposed through a `busy_intervals()` function that returns times only —
  no names, phone numbers or reasons.
- `error.tsx`, `global-error.tsx` and `not-found.tsx`, all in the salon's styling with a phone
  number as the fallback.
- Sitemap, robots, JSON-LD `BeautySalon` structured data, and a generated Open Graph share card.
- Installable as a PWA with an offline page.
