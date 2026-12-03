-- 탈퇴: 로그인한 본인 계정을 지운다. 단어·단원·카드는 auth.users를 참조하는
-- on delete cascade 때문에 함께 지워진다. auth.users를 지우려면 권한이 필요해 security definer로 둔다.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = v_uid;
end;
$$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
