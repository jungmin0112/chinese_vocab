-- 설계문서 12절: 표, 행 보안(RLS), DB 함수

create type public.card_direction as enum ('hanzi_meaning', 'pinyin_meaning', 'hanzi_pinyin');

create table public.units (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 40),
  created_at  timestamptz not null default now(),
  unique (user_id, name)
);

create table public.words (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  hanzi       text not null check (char_length(btrim(hanzi)) > 0),
  pinyin      text not null check (char_length(btrim(pinyin)) > 0),
  meanings    text[] not null check (cardinality(meanings) >= 1),
  created_at  timestamptz not null default now(),
  unique (user_id, hanzi, pinyin)
);

create table public.unit_words (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  unit_id     uuid not null references public.units(id) on delete cascade,
  word_id     uuid not null references public.words(id) on delete cascade,
  primary key (unit_id, word_id)
);

create table public.cards (
  word_id      uuid not null references public.words(id) on delete cascade,
  direction    public.card_direction not null,
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  card         jsonb,
  due          timestamptz,
  asked_count  int not null default 0 check (asked_count >= 0),
  asked_date   date,
  last_rating  text check (last_rating in ('again', 'hard', 'good', 'easy')),
  updated_at   timestamptz not null default now(),
  primary key (word_id, direction)
);

create index words_user_created_idx on public.words (user_id, created_at);
create index unit_words_word_idx on public.unit_words (word_id);
create index unit_words_user_idx on public.unit_words (user_id);
create index cards_user_dir_due_idx on public.cards (user_id, direction, due);

-- 행 보안
alter table public.units enable row level security;
alter table public.words enable row level security;
alter table public.unit_words enable row level security;
alter table public.cards enable row level security;

create policy units_own on public.units for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy words_own on public.words for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy cards_own on public.cards for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.words w where w.id = word_id and w.user_id = (select auth.uid()))
  );

create policy unit_words_own on public.unit_words for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.units u where u.id = unit_id and u.user_id = (select auth.uid()))
    and exists (select 1 from public.words w where w.id = word_id and w.user_id = (select auth.uid()))
  );

-- add_word: 새 단어면 단어 + 카드 3장, 있으면 새 뜻만 보탠다. 단원 소속을 추가한다.
create or replace function public.add_word(
  p_hanzi text,
  p_pinyin text,
  p_meanings text[],
  p_unit_ids uuid[] default '{}',
  p_user_id uuid default auth.uid()
) returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := coalesce(p_user_id, auth.uid());
  v_word public.words%rowtype;
  v_added text[] := '{}';
  v_status text;
  v_m text;
  v_unit uuid;
begin
  if v_uid is null then
    raise exception 'user id is required' using errcode = '22023';
  end if;
  if auth.uid() is not null and v_uid <> auth.uid() then
    raise exception 'cannot add words for another user' using errcode = '42501';
  end if;
  p_hanzi := btrim(p_hanzi);
  p_pinyin := btrim(p_pinyin);
  if coalesce(p_hanzi, '') = '' or coalesce(p_pinyin, '') = '' then
    raise exception 'hanzi and pinyin are required' using errcode = '22023';
  end if;

  select * into v_word from public.words
   where user_id = v_uid and hanzi = p_hanzi and pinyin = p_pinyin
   for update;

  -- 띄어쓰기를 무시하고 기존 뜻·입력 안에서 중복을 뺀다
  foreach v_m in array coalesce(p_meanings, '{}') loop
    v_m := btrim(v_m);
    continue when v_m = '';
    continue when exists (
      select 1 from unnest(coalesce(v_word.meanings, '{}') || v_added) e
       where regexp_replace(e, '\s', '', 'g') = regexp_replace(v_m, '\s', '', 'g'));
    v_added := v_added || v_m;
  end loop;

  if v_word.id is null then
    if cardinality(v_added) = 0 then
      raise exception 'at least one meaning is required' using errcode = '22023';
    end if;
    insert into public.words (user_id, hanzi, pinyin, meanings)
      values (v_uid, p_hanzi, p_pinyin, v_added) returning * into v_word;
    insert into public.cards (word_id, direction, user_id)
      select v_word.id, d, v_uid from unnest(enum_range(null::public.card_direction)) d;
    v_status := 'created';
  elsif cardinality(v_added) > 0 then
    update public.words set meanings = meanings || v_added where id = v_word.id;
    v_status := 'updated';
  else
    v_status := 'unchanged';
  end if;

  foreach v_unit in array coalesce(p_unit_ids, '{}') loop
    if not exists (select 1 from public.units where id = v_unit and user_id = v_uid) then
      raise exception 'unit % not found', v_unit using errcode = '22023';
    end if;
    insert into public.unit_words (user_id, unit_id, word_id)
      values (v_uid, v_unit, v_word.id) on conflict do nothing;
  end loop;

  return jsonb_build_object('status', v_status, 'word_id', v_word.id, 'added_meanings', to_jsonb(v_added));
end;
$$;

-- set_word_units: 단어의 단원 소속을 통째로 바꾼다
create or replace function public.set_word_units(p_word_id uuid, p_unit_ids uuid[])
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid;
begin
  select user_id into v_uid from public.words where id = p_word_id;
  if v_uid is null then
    raise exception 'word not found' using errcode = '22023';
  end if;
  if exists (
    select 1 from unnest(coalesce(p_unit_ids, '{}')) u
     where not exists (select 1 from public.units where id = u and user_id = v_uid)) then
    raise exception 'unit not found' using errcode = '22023';
  end if;
  delete from public.unit_words where word_id = p_word_id;
  insert into public.unit_words (user_id, unit_id, word_id)
    select distinct v_uid, u, p_word_id from unnest(coalesce(p_unit_ids, '{}')) u;
end;
$$;

revoke execute on function public.add_word(text, text, text[], uuid[], uuid) from public, anon;
revoke execute on function public.set_word_units(uuid, uuid[]) from public, anon;
grant execute on function public.add_word(text, text, text[], uuid[], uuid) to authenticated;
grant execute on function public.set_word_units(uuid, uuid[]) to authenticated;
