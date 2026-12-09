-- 친구와 랭킹 (설계문서 21절 ②, 2026-12-09 정민).
-- friendships: 친구 요청(pending)과 친구(accepted). 한 쌍에 한 줄. 쓰기는 아래 DB 함수로만 한다.
-- ranking(): 친구(나 포함) 또는 같은 수업반 사람의 맞힌 문제 수(일·주·월)나 연속 학습 일수.

-- (①에서 고친 부분을 다시 적용: 공개 프로필 개수 제한 없음)
create or replace function public.public_profiles(p_ids uuid[])
returns table (user_id uuid, nickname text, avatar_kind text, avatar_icon int, avatar_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.user_id, p.nickname, p.avatar_kind, p.avatar_icon, p.avatar_path
    from public.profiles p
   where p.user_id = any (p_ids);
$$;

create table if not exists public.friendships (
  requester   uuid not null references auth.users (id) on delete cascade,
  addressee   uuid not null references auth.users (id) on delete cascade,
  status      text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at  timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
-- 같은 두 사람 사이에는 방향과 상관없이 한 줄만
create unique index if not exists friendships_pair_idx
  on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index if not exists friendships_addressee_idx on public.friendships (addressee);

alter table public.friendships enable row level security;
drop policy if exists friendships_select_own on public.friendships;
create policy friendships_select_own on public.friendships for select to authenticated
  using (requester = (select auth.uid()) or addressee = (select auth.uid()));
-- 쓰기 정책 없음

-- 친구 코드로 사람 찾기(닉네임·사진만). 나 자신이면 그대로 돌려주고 화면이 막는다.
create or replace function public.find_by_friend_code(p_code text)
returns table (user_id uuid, nickname text, avatar_kind text, avatar_icon int, avatar_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.user_id, p.nickname, p.avatar_kind, p.avatar_icon, p.avatar_path
    from public.profiles p
   where p.friend_code = upper(btrim(p_code))
     and auth.uid() is not null;
$$;

-- 친구 요청. 상대가 이미 나에게 요청했으면 바로 친구가 된다.
-- 돌려주는 값: sent, accepted, already, pending, self, not_found
create or replace function public.send_friend_request(p_code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := auth.uid();
  v_other uuid;
  v_row public.friendships%rowtype;
begin
  if v_me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select user_id into v_other from public.profiles where friend_code = upper(btrim(p_code));
  if v_other is null then return 'not_found'; end if;
  if v_other = v_me then return 'self'; end if;

  -- 두 사람이 동시에 서로 요청해도 한 번에 하나씩 처리한다(같은 쌍은 같은 잠금)
  perform pg_advisory_xact_lock(hashtextextended(least(v_me, v_other)::text || greatest(v_me, v_other)::text, 0));
  select * into v_row from public.friendships
   where (requester = v_me and addressee = v_other) or (requester = v_other and addressee = v_me)
   for update;
  if v_row.requester is null then
    insert into public.friendships (requester, addressee) values (v_me, v_other);
    return 'sent';
  end if;
  if v_row.status = 'accepted' then return 'already'; end if;
  if v_row.requester = v_other then
    update public.friendships set status = 'accepted' where requester = v_other and addressee = v_me;
    return 'accepted';
  end if;
  return 'pending';
end;
$$;

-- 받은 요청 수락·거절
create or replace function public.respond_friend_request(p_requester uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_accept then
    update public.friendships set status = 'accepted'
     where requester = p_requester and addressee = auth.uid() and status = 'pending';
  else
    delete from public.friendships
     where requester = p_requester and addressee = auth.uid() and status = 'pending';
  end if;
end;
$$;

-- 친구 삭제, 보낸 요청 취소
create or replace function public.remove_friend(p_other uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.friendships
   where (requester = auth.uid() and addressee = p_other) or (requester = p_other and addressee = auth.uid());
$$;

-- 친구 목록: kind = friend(친구), incoming(받은 요청), outgoing(보낸 요청)
create or replace function public.my_friends()
returns table (user_id uuid, nickname text, avatar_kind text, avatar_icon int, avatar_path text, kind text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.user_id, p.nickname, p.avatar_kind, p.avatar_icon, p.avatar_path,
         case when f.status = 'accepted' then 'friend'
              when f.addressee = auth.uid() then 'incoming'
              else 'outgoing' end,
         f.created_at
    from public.friendships f
    join public.profiles p
      on p.user_id = case when f.requester = auth.uid() then f.addressee else f.requester end
   where f.requester = auth.uid() or f.addressee = auth.uid()
   order by f.created_at desc;
$$;

-- 랭킹. p_scope: friends | class, p_period: day | week | month | streak (한국 날짜 기준)
create or replace function public.ranking(p_scope text, p_period text)
returns table (user_id uuid, nickname text, avatar_kind text, avatar_icon int, avatar_path text, value int)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select auth.uid() as uid, (now() at time zone 'Asia/Seoul')::date as today
  ),
  members as (
    select uid as user_id from me
    union
    select case when f.requester = me.uid then f.addressee else f.requester end
      from public.friendships f, me
     where p_scope = 'friends' and f.status = 'accepted' and (f.requester = me.uid or f.addressee = me.uid)
    union
    select p.user_id
      from public.profiles p, me
     where p_scope = 'class' and p.class_id is not null
       and p.class_id = (select class_id from public.profiles where user_id = me.uid)
  ),
  since as (
    select case p_period
             when 'day' then today
             when 'week' then today - ((extract(isodow from today)::int) - 1)
             when 'month' then date_trunc('month', today)::date
           end as d,
           today
      from me
  ),
  sums as (
    select s.user_id, sum(s.correct)::int as v
      from public.study_days s, since
     where p_period in ('day', 'week', 'month')
       and s.user_id in (select user_id from members)
       and s.day between since.d and since.today
     group by s.user_id
  ),
  islands as (
    select s.user_id, s.day,
           s.day - (row_number() over (partition by s.user_id order by s.day))::int as grp
      from public.study_days s, me
     where p_period = 'streak' and s.finished > 0
       and s.user_id in (select user_id from members) and s.day <= me.today
  ),
  streaks as (
    select i.user_id, count(*)::int as v
      from islands i
     group by i.user_id, i.grp
    having max(i.day) >= (select today from me) - 1
  )
  select p.user_id, p.nickname, p.avatar_kind, p.avatar_icon, p.avatar_path,
         coalesce(case when p_period = 'streak' then st.v else su.v end, 0)
    from members m
    join public.profiles p on p.user_id = m.user_id
    left join sums su on su.user_id = m.user_id
    left join streaks st on st.user_id = m.user_id
   where auth.uid() is not null
     and p_scope in ('friends', 'class')
     and p_period in ('day', 'week', 'month', 'streak');
$$;

revoke execute on function public.find_by_friend_code(text) from public, anon;
revoke execute on function public.send_friend_request(text) from public, anon;
revoke execute on function public.respond_friend_request(uuid, boolean) from public, anon;
revoke execute on function public.remove_friend(uuid) from public, anon;
revoke execute on function public.my_friends() from public, anon;
revoke execute on function public.ranking(text, text) from public, anon;
grant execute on function public.find_by_friend_code(text) to authenticated;
grant execute on function public.send_friend_request(text) to authenticated;
grant execute on function public.respond_friend_request(uuid, boolean) to authenticated;
grant execute on function public.remove_friend(uuid) to authenticated;
grant execute on function public.my_friends() to authenticated;
grant execute on function public.ranking(text, text) to authenticated;
