-- 기존 단어에 없는 방향의 카드를 신규(card = null)로 만든다.
-- add_word는 enum_range로 모든 방향의 카드를 만들므로 고칠 필요 없다.
insert into public.cards (word_id, direction, user_id)
select w.id, d, w.user_id
  from public.words w
 cross join unnest(enum_range(null::public.card_direction)) d
on conflict (word_id, direction) do nothing;

comment on function public.add_word(text, text, text[], uuid[], uuid)
  is '새 단어면 단어 + 카드 6장(모든 방향), 있으면 새 뜻만 보탠다. 단원 소속을 추가한다.';
