-- 6방향 퀴즈 (설계문서 5절, 2026-12-02): 카드 방향 3개 추가.
-- 새 enum 값은 이 거래가 끝난 뒤에야 쓸 수 있으므로 카드 추가는 다음 파일에서 따로 실행한다.
alter type public.card_direction add value if not exists 'meaning_hanzi';
alter type public.card_direction add value if not exists 'meaning_pinyin';
alter type public.card_direction add value if not exists 'pinyin_hanzi';
