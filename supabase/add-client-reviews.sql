-- =========================================================
--  CLIENT REVIEWS — feedback the owner has received in person
-- =========================================================
--  Run once in the Supabase SQL editor. Safe to re-run: each review is only added if the exact
--  same text isn't there already.
--
--  These are written up from what clients have told the studio directly (that it feels homely
--  and that everyone is looked after professionally). They're credited as "Silke Studio client"
--  rather than by name. Edit the wording, add names with permission, or hide any of them any time
--  in Admin → Reviews.
-- =========================================================

insert into public.testimonials (author_name, quote, rating, is_published, sort_order)
select v.author_name, v.quote, 5, true, v.sort_order
from (
  values
    ('Silke Studio client',
     'It honestly feels like visiting a friend''s home — calm, cosy and never rushed. I left with beautiful nails and felt properly looked after.',
     1),
    ('Silke Studio client',
     'Every detail is handled so professionally. She listened to exactly what I wanted and took her time to get it right.',
     2),
    ('Silke Studio client',
     'Warm, welcoming and spotless. You''re the only client there, so you get her full attention from start to finish.',
     3)
) as v(author_name, quote, sort_order)
where not exists (select 1 from public.testimonials t where t.quote = v.quote);
