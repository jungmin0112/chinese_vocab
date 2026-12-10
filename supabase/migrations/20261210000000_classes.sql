-- 선생님·수업반 1단계 (설계문서 21절 ③ 1~4, 2026-12-10 정민).
-- teachers: 정민(앱 관리자)이 이메일로 지정한다.
-- classes: 선생님이 만든 반. 입장 코드는 DB가 정하고, 비밀번호는 해시로만 둔다.
-- 학생의 반·학번·이름은 profiles(class_id, student_no, real_name)에 두고, 아래 함수로만 바꾼다.
-- 남의 정보는 모두 security definer 함수로만 읽는다(표에는 읽기 정책을 최소로 둔다).

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.teachers (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.teachers enable row level security;
-- 정책 없음: is_teacher()와 관리자 함수로만 다룬다.

create or replace function public.is_teacher()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.teachers where user_id = auth.uid());
$$;

create table if not exists public.classes (
  id            uuid primary key default gen_random_uuid(),
  teacher_id    uuid not null references auth.users (id) on delete cascade,
  name          text not null check (char_length(btrim(name)) between 1 and 30),
  join_code     text not null unique check (join_code ~ '^[A-Z2-9]{6}$'),
  password_hash text not null,
  created_at    timestamptz not null default now()
);
create index if not exists classes_teacher_idx on public.classes (teacher_id);
alter table public.classes enable row level security;
-- 정책 없음: 아래 함수로만 읽고 쓴다(비밀번호 해시가 새지 않게).

-- profiles.class_id가 지워진 반을 가리키지 않게
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_class_fk') then
    alter table public.profiles
      add constraint profiles_class_fk foreign key (class_id) references public.classes (id) on delete set null;
  end if;
end;
$$;
create index if not exists profiles_class_idx on public.profiles (class_id);

-- 틀린 비밀번호 기록: 한 사람이 1시간에 10번까지만 틀릴 수 있다(입장 코드·비밀번호 맞히기 막기).
create table if not exists public.class_join_failures (
  user_id uuid not null references auth.users (id) on delete cascade,
  at      timestamptz not null default now()
);
create index if not exists class_join_failures_idx on public.class_join_failures (user_id, at);
alter table public.class_join_failures enable row level security;

-- 입장 코드: 헷갈리는 글자(O·I·0·1) 없이 6자
create or replace function public.new_join_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_code text;
begin
  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(chars, 1 + floor(random() * 32)::int, 1);
    end loop;
    exit when not exists (select 1 from public.classes where join_code = v_code);
  end loop;
  return v_code;
end;
$$;

/* ---------- 관리자(정민): 선생님 지정 ---------- */

create or replace function public.admin_teachers()
returns table (user_id uuid, email text, nickname text, class_count int)
language sql
stable
security definer
set search_path = ''
as $$
  select t.user_id, u.email::text, p.nickname,
         (select count(*)::int from public.classes c where c.teacher_id = t.user_id)
    from public.teachers t
    join auth.users u on u.id = t.user_id
    left join public.profiles p on p.user_id = t.user_id
   where public.is_app_admin()
   order by t.created_at;
$$;

-- 결과: added | removed | already | not_teacher | not_found | forbidden
create or replace function public.admin_set_teacher(p_email text, p_on boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
begin
  if not public.is_app_admin() then
    return 'forbidden';
  end if;
  select id into v_user from auth.users where lower(email) = lower(btrim(p_email));
  if v_user is null then
    return 'not_found';
  end if;
  if p_on then
    insert into public.teachers (user_id) values (v_user) on conflict do nothing;
    return case when found then 'added' else 'already' end;
  end if;
  delete from public.teachers where user_id = v_user;
  return case when found then 'removed' else 'not_teacher' end;
end;
$$;

/* ---------- 선생님: 반 만들기·고치기·목록 ---------- */

create or replace function public.teacher_create_class(p_name text, p_password text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not public.is_teacher() then
    raise exception 'not a teacher' using errcode = '42501';
  end if;
  if char_length(coalesce(p_password, '')) < 4 then
    raise exception 'password too short' using errcode = '22023';
  end if;
  insert into public.classes (teacher_id, name, join_code, password_hash)
  values (auth.uid(), btrim(p_name), public.new_join_code(), extensions.crypt(p_password, extensions.gen_salt('bf')))
  returning id into v_id;
  return v_id;
end;
$$;

-- 이름·비밀번호 바꾸기. 비워 둔 값(null)은 그대로 둔다.
create or replace function public.teacher_update_class(p_class uuid, p_name text, p_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_password is not null and char_length(p_password) < 4 then
    raise exception 'password too short' using errcode = '22023';
  end if;
  update public.classes
     set name = coalesce(btrim(p_name), name),
         password_hash = case when p_password is null then password_hash
                              else extensions.crypt(p_password, extensions.gen_salt('bf')) end
   where id = p_class and teacher_id = auth.uid();
  if not found then
    raise exception 'class not found' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.teacher_classes()
returns table (id uuid, name text, join_code text, student_count int, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.name, c.join_code,
         (select count(*)::int from public.profiles p where p.class_id = c.id),
         c.created_at
    from public.classes c
   where c.teacher_id = auth.uid()
   order by c.created_at;
$$;

-- 반 명단: 학번·이름·닉네임과 학습 기록(오늘·이번 주·이번 달 맞힌 수, 이번 달 정답률, 연속 일수, 오답 많은 단어 3개)
create or replace function public.teacher_roster(p_class uuid)
returns table (
  user_id uuid, student_no text, real_name text, nickname text,
  avatar_kind text, avatar_icon int, avatar_path text,
  day_correct int, week_correct int, month_correct int,
  month_answered int, streak int, wrong_words text[]
)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (
    select (now() at time zone 'Asia/Seoul')::date as today
  ),
  cls as (
    select id from public.classes where id = p_class and teacher_id = auth.uid()
  ),
  members as (
    select p.* from public.profiles p where p.class_id = (select id from cls)
  ),
  sums as (
    select s.user_id,
           sum(s.correct) filter (where s.day = me.today)::int as d,
           sum(s.correct) filter (where s.day >= me.today - ((extract(isodow from me.today)::int) - 1))::int as w,
           sum(s.correct) filter (where s.day >= date_trunc('month', me.today)::date)::int as m,
           sum(s.answered) filter (where s.day >= date_trunc('month', me.today)::date)::int as ma
      from public.study_days s, me
     where s.user_id in (select user_id from members) and s.day <= me.today
     group by s.user_id
  ),
  islands as (
    select s.user_id, s.day,
           s.day - (row_number() over (partition by s.user_id order by s.day))::int as grp
      from public.study_days s, me
     where s.finished > 0 and s.user_id in (select user_id from members) and s.day <= me.today
  ),
  streaks as (
    select i.user_id, count(*)::int as v
      from islands i
     group by i.user_id, i.grp
    having max(i.day) >= (select today from me) - 1
  ),
  wrong as (
    select x.user_id, array_agg(x.hanzi order by x.n desc, x.hanzi) filter (where x.rk <= 3) as words
      from (
        select w.user_id, w.hanzi, sum(c.wrong_count) as n,
               row_number() over (partition by w.user_id order by sum(c.wrong_count) desc, w.hanzi) as rk
          from public.cards c
          join public.words w on w.id = c.word_id
         where c.user_id in (select user_id from members) and c.wrong_count > 0
         group by w.user_id, w.id, w.hanzi
      ) x
     group by x.user_id
  )
  select m.user_id, m.student_no, m.real_name, m.nickname,
         m.avatar_kind, m.avatar_icon, m.avatar_path,
         coalesce(su.d, 0), coalesce(su.w, 0), coalesce(su.m, 0), coalesce(su.ma, 0),
         coalesce(st.v, 0), coalesce(wr.words, '{}')
    from members m
    left join sums su on su.user_id = m.user_id
    left join streaks st on st.user_id = m.user_id
    left join wrong wr on wr.user_id = m.user_id
   order by m.student_no nulls last, m.real_name;
$$;

-- 학생 빼기 / 옮기기 (p_to null이면 빼기). 학생 계정 자체는 건드리지 않는다.
create or replace function public.teacher_move_student(p_user uuid, p_to uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.profiles p join public.classes c on c.id = p.class_id
     where p.user_id = p_user and c.teacher_id = auth.uid()
  ) then
    raise exception 'student not in your class' using errcode = '42501';
  end if;
  if p_to is not null and not exists (select 1 from public.classes where id = p_to and teacher_id = auth.uid()) then
    raise exception 'class not found' using errcode = '42501';
  end if;
  update public.profiles
     set class_id = p_to,
         student_no = case when p_to is null then null else student_no end,
         real_name = case when p_to is null then null else real_name end
   where user_id = p_user;
end;
$$;

/* ---------- 학생: 반 등록·내 반 ---------- */

-- 결과: joined | updated | not_found | wrong_password | too_many | no_profile | invalid
create or replace function public.join_class(p_code text, p_password text, p_student_no text, p_real_name text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_class public.classes%rowtype;
  v_cur uuid;
begin
  if auth.uid() is null then
    return 'invalid';
  end if;
  if char_length(btrim(coalesce(p_student_no, ''))) not between 1 and 20
     or char_length(btrim(coalesce(p_real_name, ''))) not between 1 and 20 then
    return 'invalid';
  end if;
  select class_id into v_cur from public.profiles where user_id = auth.uid();
  if not found then
    return 'no_profile';
  end if;
  if (select count(*) from public.class_join_failures
       where user_id = auth.uid() and at > now() - interval '1 hour') >= 10 then
    return 'too_many';
  end if;
  select * into v_class from public.classes where join_code = upper(replace(btrim(p_code), '-', ''));
  if not found or v_class.password_hash <> extensions.crypt(coalesce(p_password, ''), v_class.password_hash) then
    insert into public.class_join_failures (user_id) values (auth.uid());
    return case when v_class.id is null then 'not_found' else 'wrong_password' end;
  end if;
  update public.profiles
     set class_id = v_class.id, student_no = btrim(p_student_no), real_name = btrim(p_real_name)
   where user_id = auth.uid();
  return case when v_cur = v_class.id then 'updated' else 'joined' end;
end;
$$;

-- 내 반: 반 이름, 선생님 닉네임, 내가 적은 학번·이름, 반 친구 수
create or replace function public.my_class()
returns table (class_id uuid, class_name text, teacher_nickname text, student_no text, real_name text, member_count int)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.name, tp.nickname, p.student_no, p.real_name,
         (select count(*)::int from public.profiles x where x.class_id = c.id)
    from public.profiles p
    join public.classes c on c.id = p.class_id
    left join public.profiles tp on tp.user_id = c.teacher_id
   where p.user_id = auth.uid();
$$;

revoke execute on function public.new_join_code() from public, anon, authenticated;
revoke execute on function public.is_teacher() from public, anon;
revoke execute on function public.admin_teachers() from public, anon;
revoke execute on function public.admin_set_teacher(text, boolean) from public, anon;
revoke execute on function public.teacher_create_class(text, text) from public, anon;
revoke execute on function public.teacher_update_class(uuid, text, text) from public, anon;
revoke execute on function public.teacher_classes() from public, anon;
revoke execute on function public.teacher_roster(uuid) from public, anon;
revoke execute on function public.teacher_move_student(uuid, uuid) from public, anon;
revoke execute on function public.join_class(text, text, text, text) from public, anon;
revoke execute on function public.my_class() from public, anon;
grant execute on function public.is_teacher() to authenticated;
grant execute on function public.admin_teachers() to authenticated;
grant execute on function public.admin_set_teacher(text, boolean) to authenticated;
grant execute on function public.teacher_create_class(text, text) to authenticated;
grant execute on function public.teacher_update_class(uuid, text, text) to authenticated;
grant execute on function public.teacher_classes() to authenticated;
grant execute on function public.teacher_roster(uuid) to authenticated;
grant execute on function public.teacher_move_student(uuid, uuid) to authenticated;
grant execute on function public.join_class(text, text, text, text) to authenticated;
grant execute on function public.my_class() to authenticated;
