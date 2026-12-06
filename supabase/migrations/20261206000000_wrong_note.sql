-- 오답노트 (설계문서 17절, 2026-12-06): 방향별 카드마다 오답 기록 칸.
alter table public.cards
  add column if not exists in_note       boolean not null default false,  -- 오답노트에 있는지
  add column if not exists wrong_count   int not null default 0 check (wrong_count >= 0),   -- 오답노트에 들어간 횟수(누적)
  add column if not exists right_streak  int not null default 0 check (right_streak >= 0),  -- 오답노트에 들어간 뒤 연속 정답 수
  add column if not exists last_wrong_at timestamptz;                      -- 마지막으로 틀린 시각

create index if not exists cards_in_note_idx on public.cards (user_id) where in_note;
