-- 기능 수정 및 제안 요청 게시판 (2026-12-08 정민).
-- 공개 글은 모두가, 비공개 글은 작성자와 개발자만 내용을 본다. 남에게 비공개 글은 목록에서 자물쇠로만 보인다.
-- 댓글: 공개 글은 누구나, 비공개 글은 작성자와 개발자만. 처리 상태(접수·처리 중·완료)는 개발자만 바꾼다.

-- 개발자 계정 목록. 행 넣기는 SQL Editor에서만 한다(앱에서 바꿀 수 없음).
create table if not exists public.app_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.app_admins enable row level security;
-- 읽기·쓰기 정책 없음: 아래 is_app_admin()으로만 확인한다.

create or replace function public.is_app_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.app_admins where user_id = auth.uid());
$$;
revoke execute on function public.is_app_admin() from public, anon;
grant execute on function public.is_app_admin() to authenticated;

create table if not exists public.board_posts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_tag  text not null default '',          -- 아바타 글자(이메일 앞 두 글자). 트리거가 채운다.
  category    text not null check (category in ('bug', 'idea', 'etc')),
  is_private  boolean not null default false,
  status      text not null default 'received' check (status in ('received', 'in_progress', 'done')),
  title       text not null check (char_length(title) between 1 and 100),
  body        text not null check (char_length(body) between 1 and 5000),
  created_at  timestamptz not null default now(),
  edited_at   timestamptz                       -- 작성자가 제목·본문 등을 고친 시각
);
create index if not exists board_posts_created_idx on public.board_posts (created_at desc);

create table if not exists public.board_comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.board_posts (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_tag  text not null default '',
  is_admin    boolean not null default false,   -- 개발자 답글 표시. 트리거가 채운다.
  body        text not null check (char_length(body) between 1 and 2000),
  created_at  timestamptz not null default now()
);
create index if not exists board_comments_post_idx on public.board_comments (post_id, created_at);

-- 글쓴이 정보는 클라이언트가 보낸 값을 믿지 않고 여기서 채운다.
create or replace function public.board_fill_author()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.user_id := auth.uid();
  new.author_tag := coalesce(left((select email from auth.users where id = auth.uid()), 2), '');
  new.created_at := now();
  if tg_table_name = 'board_posts' then
    new.status := 'received';
    new.edited_at := null;
  else
    new.is_admin := public.is_app_admin();
  end if;
  return new;
end;
$$;

drop trigger if exists board_posts_fill on public.board_posts;
create trigger board_posts_fill before insert on public.board_posts
  for each row execute function public.board_fill_author();
drop trigger if exists board_comments_fill on public.board_comments;
create trigger board_comments_fill before insert on public.board_comments
  for each row execute function public.board_fill_author();

-- 고치기 규칙: 작성자는 내용(말머리·공개 여부·제목·본문)만, 개발자는 상태만 바꾼다.
create or replace function public.board_guard_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner boolean := old.user_id = auth.uid();
  v_admin boolean := public.is_app_admin();
  v_content boolean := (new.category, new.is_private, new.title, new.body)
                       is distinct from (old.category, old.is_private, old.title, old.body);
begin
  if new.id <> old.id or new.user_id <> old.user_id or new.author_tag <> old.author_tag
     or new.created_at <> old.created_at then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if v_content and not v_owner then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if new.status <> old.status and not v_admin then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if v_content then
    new.edited_at := now();
  else
    new.edited_at := old.edited_at;
  end if;
  return new;
end;
$$;
drop trigger if exists board_posts_guard on public.board_posts;
create trigger board_posts_guard before update on public.board_posts
  for each row execute function public.board_guard_update();

alter table public.board_posts enable row level security;
alter table public.board_comments enable row level security;

drop policy if exists board_posts_select on public.board_posts;
create policy board_posts_select on public.board_posts for select to authenticated
  using (not is_private or user_id = auth.uid() or public.is_app_admin());
drop policy if exists board_posts_insert on public.board_posts;
create policy board_posts_insert on public.board_posts for insert to authenticated
  with check (user_id = auth.uid());
drop policy if exists board_posts_update on public.board_posts;
create policy board_posts_update on public.board_posts for update to authenticated
  using (user_id = auth.uid() or public.is_app_admin());
drop policy if exists board_posts_delete on public.board_posts;
create policy board_posts_delete on public.board_posts for delete to authenticated
  using (user_id = auth.uid() or public.is_app_admin());

-- 댓글은 그 글을 볼 수 있는 사람만 보고 단다 (글 표의 읽기 정책이 그대로 걸린다).
drop policy if exists board_comments_select on public.board_comments;
create policy board_comments_select on public.board_comments for select to authenticated
  using (exists (select 1 from public.board_posts p where p.id = post_id));
drop policy if exists board_comments_insert on public.board_comments;
create policy board_comments_insert on public.board_comments for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.board_posts p where p.id = post_id));
drop policy if exists board_comments_delete on public.board_comments;
create policy board_comments_delete on public.board_comments for delete to authenticated
  using (user_id = auth.uid() or public.is_app_admin());

-- 목록: 볼 수 없는 비공개 글도 자물쇠로 보이도록, 글쓴이·말머리·제목·본문을 비워서 돌려준다.
-- 볼 수 있는 글은 검색을 위해 본문 전체를 돌려준다(미리보기는 화면에서 자른다).
create or replace function public.board_list()
returns table (
  id uuid, user_id uuid, author_tag text, category text, is_private boolean, status text,
  title text, body text, created_at timestamptz, edited_at timestamptz, comment_count int, locked boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with me as (select auth.uid() as uid, public.is_app_admin() as admin)
  select p.id,
         case when v.ok then p.user_id else null end,
         case when v.ok then p.author_tag else '' end,
         case when v.ok then p.category else 'etc' end,
         p.is_private,
         p.status,
         case when v.ok then p.title else '' end,
         case when v.ok then p.body else '' end,
         p.created_at,
         case when v.ok then p.edited_at else null end,
         case when v.ok then (select count(*)::int from public.board_comments c where c.post_id = p.id) else 0 end,
         not v.ok
  from public.board_posts p
  cross join me
  cross join lateral (select (not p.is_private or p.user_id = me.uid or me.admin) as ok) v
  where me.uid is not null
  order by p.created_at desc;
$$;
revoke execute on function public.board_list() from public, anon;
grant execute on function public.board_list() to authenticated;
