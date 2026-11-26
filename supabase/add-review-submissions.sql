-- =========================================================
--  REVIEW SUBMISSIONS — clients write reviews on the website
-- =========================================================
--  Run once, after schema.sql. Safe to re-run.
--
--  Anyone can send a review from the home page, but it arrives hidden. Nothing a visitor writes
--  reaches the page until the owner has read it and switched "Show on the website" on in
--  Admin → Reviews. That keeps spam, abuse and mistaken posts off the site, and means every
--  published review is one the owner has seen.
-- =========================================================

-- Where a review came from: typed in by the owner, or sent by a client through the website.
alter table public.testimonials add column if not exists source text not null default 'owner';

alter table public.testimonials drop constraint if exists testimonials_source_check;
alter table public.testimonials add constraint testimonials_source_check
  check (source in ('owner', 'website'));

-- Visitors (signed in or not) may only insert, only hidden, only marked as from the website, and
-- only within sensible lengths. They still can't read unpublished reviews, including their own.
drop policy if exists "testimonials_submit" on public.testimonials;
create policy "testimonials_submit" on public.testimonials
  for insert to anon, authenticated
  with check (
    is_published = false
    and source = 'website'
    and sort_order = 0
    and char_length(btrim(author_name)) between 1 and 60
    and char_length(btrim(quote)) between 10 and 800
    and (rating is null or rating between 1 and 5)
  );

-- A ceiling on website submissions, so a script can't bury the owner's review list. Real clients
-- never get near it; if it trips, the visitor is asked to try again later.
create or replace function public.limit_review_submissions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.source = 'website' and (
    select count(*) from public.testimonials
    where source = 'website' and created_at > now() - interval '1 hour'
  ) >= 20 then
    raise exception 'A lot of reviews have arrived in the last hour. Please try again a little later.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists testimonials_limit_submissions on public.testimonials;
create trigger testimonials_limit_submissions
  before insert on public.testimonials
  for each row execute function public.limit_review_submissions();
