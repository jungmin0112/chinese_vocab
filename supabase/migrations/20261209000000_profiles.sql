-- 프로필과 학습 기록 (설계문서 21절 ①, 2026-12-09 정민).
-- profiles: 닉네임·사진·친구 코드. 수업반 칸(class_id·학번·이름)은 ③에서 쓰도록 자리만 둔다.
-- study_days: 한국 날짜별로 푼 문제·맞힌 문제·끝까지 푼 퀴즈 판 수. 연속 학습 일수와 랭킹(②)에 쓴다.
-- avatars: 프로필 사진 저장소(Storage). 각자 자기 폴더(<user id>/)에만 올리고 지운다.

create table if not exists public.profiles (
  user_id      uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nickname     text not null check (char_length(btrim(nickname)) between 2 and 12),
  avatar_kind  text not null default 'none' check (avatar_kind in ('none', 'icon', 'photo')),
  avatar_icon  int check (avatar_icon between 0 and 99),
  avatar_path  text check (avatar_path is null or char_length(avatar_path) <= 200),
  friend_code  text not null unique check (friend_code ~ '^[A-Z]{3}-[0-9]{3}$'),
  class_id     uuid,          -- ③ 수업반
  student_no   text,          -- ③ 학번 (선생님만 봄)
  real_name    text,          -- ③ 이름 (선생님만 봄)
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 앱에서 바꿀 수 있는 칸만 연다. 친구 코드와 수업반 칸은 DB 함수만 바꾼다.
revoke insert, update on public.profiles from authenticated, anon;
grant insert (nickname, avatar_kind, avatar_icon, avatar_path) on public.profiles to authenticated;
grant update (nickname, avatar_kind, avatar_icon, avatar_path) on public.profiles to authenticated;

-- 친구 코드: 영문 대문자 3자(헷갈리는 O·I 제외) - 숫자 3자. 겹치지 않을 때까지 다시 뽑는다.
create or replace function public.new_friend_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  letters constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  v_code text;
begin
  loop
    v_code := substr(letters, 1 + floor(random() * 24)::int, 1)
           || substr(letters, 1 + floor(random() * 24)::int, 1)
           || substr(letters, 1 + floor(random() * 24)::int, 1)
           || '-' || lpad(floor(random() * 1000)::int::text, 3, '0');
    exit when not exists (select 1 from public.profiles where friend_code = v_code);
  end loop;
  return v_code;
end;
$$;
revoke execute on function public.new_friend_code() from public, anon, authenticated;

create or replace function public.profiles_fill()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.nickname := btrim(new.nickname);
  if tg_op = 'INSERT' then
    new.user_id := auth.uid();
    new.friend_code := public.new_friend_code();
    new.class_id := null;
    new.student_no := null;
    new.real_name := null;
    new.created_at := now();
  end if;
  -- 사진 주소는 자기 폴더 안의 파일만
  if new.avatar_path is not null and new.avatar_path not like new.user_id::text || '/%' then
    raise exception 'avatar path must be in own folder' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_fill on public.profiles;
create trigger profiles_fill before insert or update on public.profiles
  for each row execute function public.profiles_fill();

-- 남에게 보이는 프로필(닉네임·사진만). 게시판 글쓴이 표시에 쓴다. 친구 코드·수업반 칸은 주지 않는다.
create or replace function public.public_profiles(p_ids uuid[])
returns table (user_id uuid, nickname text, avatar_kind text, avatar_icon int, avatar_path text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.user_id, p.nickname, p.avatar_kind, p.avatar_icon, p.avatar_path
    from public.profiles p
   where p.user_id = any (p_ids)
   limit 200;
$$;
revoke execute on function public.public_profiles(uuid[]) from public, anon;
grant execute on function public.public_profiles(uuid[]) to authenticated;

-- 학습 기록
create table if not exists public.study_days (
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day       date not null,
  answered  int not null default 0 check (answered >= 0),
  correct   int not null default 0 check (correct >= 0),
  finished  int not null default 0 check (finished >= 0),  -- 결과 화면까지 끝까지 푼 퀴즈 판 수
  primary key (user_id, day)
);
alter table public.study_days enable row level security;
drop policy if exists study_days_select_own on public.study_days;
create policy study_days_select_own on public.study_days for select to authenticated
  using (user_id = (select auth.uid()));
-- 쓰기 정책 없음: 아래 record_study()로만 한 문제씩 더한다.

create or replace function public.record_study(p_correct boolean, p_finished boolean default false)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_day date := (now() at time zone 'Asia/Seoul')::date;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  insert into public.study_days as s (user_id, day, answered, correct, finished)
    values (v_uid, v_day, 1, case when p_correct then 1 else 0 end, case when p_finished then 1 else 0 end)
  on conflict (user_id, day) do update
    set answered = s.answered + 1,
        correct  = s.correct + excluded.correct,
        finished = s.finished + excluded.finished;
end;
$$;
revoke execute on function public.record_study(boolean, boolean) from public, anon;
grant execute on function public.record_study(boolean, boolean) to authenticated;

-- 프로필 사진 저장소: 공개 읽기(주소를 아는 사람만), 올리기·지우기는 자기 폴더만. 200KB, 그림 파일만.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 204800, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists avatars_insert_own on storage.objects;
create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists avatars_select_own on storage.objects;
create policy avatars_select_own on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists avatars_delete_own on storage.objects;
create policy avatars_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
