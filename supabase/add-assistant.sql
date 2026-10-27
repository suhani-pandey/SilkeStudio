-- =========================================================
--  ASK THE STUDIO — the chat assistant's knowledge and limits
-- =========================================================
--  Run once, after add-hardening.sql. Safe to re-run.
--
--  The assistant answers from what the site already says: the service menu, opening hours, nail
--  designs and booking terms. Each of those is stored here as a short passage plus an embedding
--  (1024 numbers describing what the passage means), so a question can be matched to the
--  passages that answer it even when the two share no words.
--
--  Nothing here is typed in by hand. The rows are rebuilt from the live data whenever the owner
--  edits services, hours or designs, or presses "Rebuild" on the admin dashboard.
-- =========================================================

-- pgvector: the column type and the distance operator (<=>) used below.
create extension if not exists vector with schema extensions;

-- ---------- 1. Knowledge passages ----------
create table if not exists public.assistant_chunks (
  -- What the passage describes, stable across rebuilds: 'service:<uuid>', 'terms:cancellation'.
  id text primary key,
  kind text not null,
  title text not null,
  -- The page a customer can open to read more; shown under the answer as its source.
  url text not null,
  content text not null,
  -- Hash of title, url and content, so a rebuild only re-embeds passages that changed.
  content_hash text not null,
  embedding extensions.vector(1024) not null,
  -- Words, for the keyword half of the search. Catches exact names the meaning search can blur.
  search_text tsvector generated always as (to_tsvector('english', title || ' ' || content)) stored,
  updated_at timestamptz not null default now()
);

-- At a few dozen rows Postgres scans the lot in well under a millisecond; these keep it that way
-- if the knowledge grows.
create index if not exists assistant_chunks_embedding_idx
  on public.assistant_chunks using hnsw (embedding extensions.vector_cosine_ops);
create index if not exists assistant_chunks_search_idx
  on public.assistant_chunks using gin (search_text);

alter table public.assistant_chunks enable row level security;

-- Everything in here is already public on the site, so anyone may read it.
drop policy if exists "assistant_chunks_select" on public.assistant_chunks;
create policy "assistant_chunks_select" on public.assistant_chunks
  for select using (true);

drop policy if exists "assistant_chunks_write" on public.assistant_chunks;
create policy "assistant_chunks_write" on public.assistant_chunks
  for all using (public.is_owner()) with check (public.is_owner());

-- ---------- 2. Hybrid search ----------
-- Two searches, merged. The meaning search finds "something for my eyebrows" → threading; the
-- keyword search makes sure "gel" finds the passages that actually say gel. Each ranks its own
-- results, and reciprocal rank fusion adds 1/(60 + rank) from each list, so a passage both
-- searches rate highly comes first without having to compare their incompatible scores.
create or replace function public.match_assistant_chunks(
  p_query_embedding extensions.vector(1024),
  p_query_text text,
  p_match_count int default 5
)
returns table (
  id text,
  kind text,
  title text,
  url text,
  content text,
  similarity double precision,
  score double precision
)
language sql
stable
set search_path = public, extensions
as $$
  with params as (
    select least(greatest(p_match_count, 1), 20) as k
  ),
  semantic as (
    select c.id, row_number() over (order by c.embedding <=> p_query_embedding) as rank
    from public.assistant_chunks c
    order by c.embedding <=> p_query_embedding
    limit (select k * 4 from params)
  ),
  query as (
    -- Any of the words rather than all of them: a question rarely repeats a passage word for
    -- word. Quotes and dashes are dropped first because websearch syntax treats them as
    -- operators; it never raises on odd input, so a strange question can't break the search.
    select websearch_to_tsquery(
      'english',
      regexp_replace(
        trim(regexp_replace(coalesce(p_query_text, ''), '["-]', ' ', 'g')),
        '\s+', ' or ', 'g'
      )
    ) as q
  ),
  keyword as (
    select c.id, row_number() over (order by ts_rank_cd(c.search_text, query.q) desc) as rank
    from public.assistant_chunks c, query
    where c.search_text @@ query.q
    order by ts_rank_cd(c.search_text, query.q) desc
    limit (select k * 4 from params)
  )
  select
    c.id,
    c.kind,
    c.title,
    c.url,
    c.content,
    1 - (c.embedding <=> p_query_embedding) as similarity,
    coalesce(1.0 / (60 + s.rank), 0) + coalesce(1.0 / (60 + kw.rank), 0) as score
  from semantic s
  full outer join keyword kw on kw.id = s.id
  join public.assistant_chunks c on c.id = coalesce(s.id, kw.id)
  order by score desc
  limit (select k from params);
$$;

grant execute on function public.match_assistant_chunks(extensions.vector, text, int)
  to anon, authenticated;

-- ---------- 3. Usage limits ----------
-- Every question costs a little to answer, and the chat is open to anyone, so it is capped the
-- same way bookings are: generously per visitor, and with a site-wide ceiling that bounds the
-- worst day. Past either limit the chat asks people to call instead.
--
-- Visitors are counted by a hash of their IP address (made by the server, never stored raw), and
-- the counts are thrown away after a day.
create table if not exists public.assistant_requests (
  id bigint generated always as identity primary key,
  client_hash text not null,
  created_at timestamptz not null default now()
);

create index if not exists assistant_requests_client_idx
  on public.assistant_requests (client_hash, created_at);

-- No policies: only the function below touches this table.
alter table public.assistant_requests enable row level security;

create or replace function public.claim_assistant_turn(p_client_hash text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  per_visitor_per_hour constant int := 30;
  site_per_day constant int := 1000;
begin
  delete from public.assistant_requests where created_at < now() - interval '1 day';

  if (
    select count(*) from public.assistant_requests
    where client_hash = p_client_hash and created_at > now() - interval '1 hour'
  ) >= per_visitor_per_hour then
    return false;
  end if;

  if (select count(*) from public.assistant_requests) >= site_per_day then
    return false;
  end if;

  insert into public.assistant_requests (client_hash) values (left(p_client_hash, 128));
  return true;
end;
$$;

revoke all on function public.claim_assistant_turn(text) from public;
grant execute on function public.claim_assistant_turn(text) to anon, authenticated;

select 'assistant installed' as result;
