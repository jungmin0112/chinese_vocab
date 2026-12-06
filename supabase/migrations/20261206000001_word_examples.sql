-- 단어 카드 예문 (설계문서 19절, 2026-12-06): 사용자가 직접 넣은 예문 [{zh, pinyin, ko}, ...].
-- 비어 있으면 앱이 교과서 단어의 기본 예문(lib/word-examples.ts)을 보여 준다.
alter table public.words
  add column if not exists examples jsonb not null default '[]'::jsonb
    check (jsonb_typeof(examples) = 'array' and jsonb_array_length(examples) <= 5);
