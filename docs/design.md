# 중국어 단어장 설계 (초안)

영어 단어장(`jungmin0112/englishvocab`)의 복습·퀴즈 규칙을 그대로 가져오고, 아래 변경점만 반영한다.
코드는 아직 없다. 이 문서는 구현 전 설계 합의용이다.

## 1. 영어 단어장에서 바뀌는 것

| 영어 단어장 | 중국어 단어장 |
| --- | --- |
| 단어 = 영어 + 한글 뜻 | 단어 = 간화자 + 한어병음 + 한글 뜻 |
| 퀴즈 1종 (영어 → 뜻) | 퀴즈 6방향: 간화자·병음·뜻을 서로 모두 잇는다 (5절) |
| FSRS 카드 단어당 1장 | FSRS 카드 단어당 6장 (방향별) |
| 주관식·객관식 | 모두 객관식 |
| 내 컴퓨터에서 실행 (Python, Gradio) | 폰에서 접속하는 웹앱 (Next.js, Vercel) |
| `words.json` 파일 저장 | Supabase DB 저장 + 로그인 |
| 단어 목록 하나 | 단원으로 묶기 (한 단어가 여러 단원에 속할 수 있음) |

그 외(15문제, 하루 3회 제한, 5분 칸 뽑기, 쿨타임 단계, 탭 3개 구성, 일괄 등록·수정·삭제·검색)는 영어 단어장과 같다.
영어 단어장의 규칙 문서는 `englishvocab`의 `README.md`를 기준으로 한다.

## 2. 기술 구성

- 화면·서버: Next.js(App Router) + TypeScript, Vercel에 배포. 폰 홈 화면에 추가하는 PWA.
- 로그인·DB: Supabase Auth(이메일+비밀번호) + Postgres. 모든 표에 행 단위 보안(RLS)을 걸어 본인 데이터만 읽고 쓴다.
- 복습 계산: 영어 단어장이 쓰는 파이썬 `fsrs` 6.3.2의 계산식을 `lib/fsrs.ts`로 직접 옮겨 쓴다(외부 FSRS 패키지 없음). 영어 단어장의 `review.py`와 같은 설정을 쓴다. (6절)
- 테스트: Vitest. 영어 단어장의 63개 테스트를 같은 내용으로 옮긴다.
- "오늘"은 한국 시간(UTC+9) 날짜. DB에는 UTC 시각으로 저장한다.

### 모듈 대응

| 영어 단어장 | 중국어 단어장 (예정 위치) | 바뀌는 점 |
| --- | --- | --- |
| `review.py` | `lib/review.ts` | 단어 대신 카드(단어, 방향) 단위로 계산 |
| `quiz.py` | `lib/quiz.ts` | 방향 6개, 객관식만, 병음·간화자 보기, 단원 필터 |
| `words.py` | `lib/words.ts` | 간화자·병음 검증, 중복 기준, 단원 소속 |
| (없음) | `lib/pinyin.ts` | 성조 숫자 → 성조 기호 변환, 병음 비교 |
| `storage.py` | `lib/db.ts` | 파일 통째 덮어쓰기 대신 행 단위 저장 |
| `main.py` | `app/` | Gradio 대신 Next.js 화면 |

## 3. 데이터 구조

앱 안에서 단어 하나는 객체(딕셔너리)다.

```ts
{
  id: "uuid",
  hanzi: "你好",                  // 간화자
  pinyin: "nǐ hǎo",               // 한어병음 (성조 기호로 저장)
  meanings: ["안녕하세요"],        // 한글 뜻 목록
  unit_ids: ["uuid", ...],        // 속한 단원 (없어도 됨)
  cards: {                        // 방향별 FSRS 카드 6장 (문제 → 정답)
    hanzi_meaning:  { card, asked_count, asked_date, last_rating },  // 간화자 → 뜻
    pinyin_meaning: { ... },        // 병음 → 뜻
    hanzi_pinyin:   { ... },        // 간화자 → 병음
    meaning_hanzi:  { ... },        // 뜻 → 간화자
    meaning_pinyin: { ... },        // 뜻 → 병음
    pinyin_hanzi:   { ... },        // 병음 → 간화자
  },
}
```

- 방향마다 FSRS 카드가 따로 있고, 서로의 기록에 영향을 주지 않는다. (2026-12-02 정민 님 결정. 처음 설계는 3방향·3장이었다.)
- `card`가 `null`이면 그 방향은 신규다. 영어 단어장과 같다.
- 단어장(단원보다 큰 묶음)은 두지 않는다. 단원만 둔다.

### DB 표 (Postgres)

| 표 | 주요 칸 | 설명 |
| --- | --- | --- |
| `words` | `id`, `user_id`, `hanzi`, `pinyin`, `meanings`(text[]), `created_at` | 단어. `(user_id, hanzi, pinyin)`은 유일 |
| `cards` | `word_id`, `direction`, `card`(jsonb), `due`(timestamptz), `asked_count`, `asked_date`, `last_rating` | 기본키 `(word_id, direction)`. 단어를 만들 때 6장을 같이 만든다 |
| `units` | `id`, `user_id`, `name`, `created_at` | 단원 (만든 순서로 정렬) |
| `unit_words` | `unit_id`, `word_id` | 단어와 단원을 잇는 표 (여러 단원 소속) |

- `due`는 `card`에서 꺼낸 값을 따로 둔 칸이다. 복습 대상을 DB에서 바로 거르기 위해 둔다.
- 방향 값: `hanzi_meaning`, `pinyin_meaning`, `hanzi_pinyin`, `meaning_hanzi`, `meaning_pinyin`, `pinyin_hanzi`.
- 단어와 카드 6장을 한 번에 만들고, 이미 있는 단어면 뜻만 보태는 DB 함수 `add_word`를 둔다. 앱과 일괄 등록(8절)이 같은 함수를 쓴다.
- 여러 기기에서 쓸 수 있으므로 영어 단어장처럼 목록 전체를 덮어쓰지 않고, 바뀐 카드·단어만 저장한다.

## 4. 단어 등록·중복·검증

- 입력은 영어 단어장과 같은 일괄 형식이다. 단어는 `/`로, 한 단어의 여러 뜻은 쉼표로 나눈다. 칸이 간화자, 병음, 한글 뜻 세 개로 늘어난다. 세 칸의 개수가 다르면 아무것도 등록하지 않고 오류로 막는다.
  - 간화자 `你好/ 谢谢`, 병음 `ni3 hao3/ xie4 xie5`, 한글 `안녕하세요/ 고맙습니다`
- 병음은 숫자 성조(`ni3 hao3`)를 성조 기호(`nǐ hǎo`)로 바꿔 저장한다. 성조 기호로 직접 입력해도 된다.
  - `v`는 `ü`로 바꾼다(`lv4` → `lǜ`). 경성은 `5` 또는 숫자 없음.
  - 음절 사이는 띄어쓰기로 나눈다. 붙여 쓴 병음은 자동으로 나누지 않는다.
  - 각 음절은 표준 병음 음절표(성조를 뗀 약 400개)에 있는 것만 받는다. 없는 음절(`xyz3`)은 어느 음절이 틀렸는지 알려 주고 등록하지 않는다. 음절 뒤에 붙는 `r`(儿化, 예: `huār`)과 `ng`, `hm` 같은 감탄사 음절은 허용한다.
- 간화자 칸에는 한자가 하나 이상 있어야 한다.
- 같은 단어의 기준은 간화자와 병음이 모두 같을 때다. 같으면 뜻만 보탠다. 간화자가 같아도 병음이 다르면(예: 行 xíng / háng) 다른 단어다.
- 한글 뜻은 영어 단어장처럼 띄어쓰기를 무시하고 같은 뜻을 중복 저장하지 않는다.
- 수정은 간화자·병음·뜻을 바꾸고, 복습 기록(cards)과 단원 소속은 그대로 둔다.
- 삭제하면 카드 6장과 단원 소속도 같이 지운다.

## 5. 퀴즈

### 방향과 문제 형식

간화자·병음·한글 뜻 세 성분을 서로 모두 이어 6방향을 둔다. 문제는 모두 객관식이다(2026-12-02 정민 님 결정, 주관식 없음).

| 방향 | 문제 | 정답 보기 |
| --- | --- | --- |
| 병음→뜻 (홈 기본) | 병음 | 한글 뜻 |
| 간화자→뜻 | 간화자 | 한글 뜻 |
| 간화자→병음 | 간화자 | 병음 |
| 뜻→간화자 | 한글 뜻 | 간화자 |
| 뜻→병음 | 한글 뜻 | 병음 |
| 병음→간화자 | 병음 | 간화자 |

- 문제나 보기가 한글 뜻이면 그 단어의 뜻을 모두 `, `로 이어서 보여 준다.
- 보기는 최대 4개다. 오답 보기는 선택한 퀴즈 범위가 아니라 등록된 전체 단어에서 뽑는다.
- 오답 보기로 쓸 수 없는 단어 (답이 둘이 되지 않게):
  1. 정답 칸 값이 정답과 같은 단어 (뜻은 하나라도 겹치면 같다고 본다. 병음은 띄어쓰기만 무시하고 성조까지 비교. 간화자는 글자가 같으면 같다).
  2. 문제 칸 값이 문제와 같은 단어 (같은 기준). 예: 병음→뜻에서 他(tā)가 문제면 她(tā)의 뜻은 보기로 쓰지 않는다.
- 병음 보기는 정답과 음절 수가 같은 것을, 간화자 보기는 글자 수가 같은 것을 먼저 뽑는다. 모자라면 아무 것으로 채운다.
- 오답 보기를 3개 못 채우면 있는 만큼만 낸다(보기 2~3개). 오답 보기가 하나도 없으면 그 카드는 출제 대상에서 뺀다.
- 오답은 자동으로 Again, 정답은 Again/Hard/Good/Easy 중 직접 고른다. 문제를 풀 때마다 바로 FSRS에 반영한다.

### 출제 규칙 (영어 단어장에서 달라지는 부분만)

- 출제 단위는 카드(단어, 방향)다. 선택한 방향의 카드만 뽑는다. "섞기"를 고르면 여섯 방향의 카드를 모두 대상으로 한다.
- 같은 카드(단어, 방향)는 한 퀴즈에 한 번만 나온다. 같은 단어의 다른 방향 카드는 한 퀴즈에 함께 나올 수 있다. (예: 섞기에서 `你好`를 간화자→병음과 병음→뜻으로 둘 다 물을 수 있다.)
- 하루 출제 제한(3회)과 5분 칸 뽑기, 학습 단계 쿨은 카드마다 따로 센다.
- 기본 퀴즈(복습 먼저, 남는 자리는 신규)와 신규 단어 퀴즈(신규 먼저)는 영어 단어장과 같다. "신규"는 그 방향의 `card`가 `null`인 것이다.
- 틀린 카드는 5분 뒤부터 다시 나온다.

### 퀴즈 탭과 홈

- 홈의 [기본 퀴즈], [신규 단어 퀴즈]는 병음→뜻 방향으로, 전체 단어를 대상으로 출제한다.
- 퀴즈 탭 상단에서 방향(6방향 / 섞기)을 고른다. 마지막으로 고른 방향은 이 기기에 기억한다.
- 퀴즈 탭 상단의 [필터] 버튼을 누르면 펼쳐지고, 단원마다 버튼이 하나씩 있다. 눌러서 색이 바뀌는 다중 선택이다.
  - 한 번 누르면 포함(초록), 한 번 더 누르면 제외(빨강), 또 누르면 해제.
  - 아무것도 누르지 않으면 전체 단어를 출제한다.
  - 단어가 포함 단원과 제외 단원에 모두 속하면 포함이 우선한다.

  필터 계산 순서:
  1. 포함 단원이 하나라도 있으면, 포함 단원에 속한 단어만 후보로 한다. 없으면 전체 단어가 후보다.
  2. 후보 중 제외 단원에 속한 단어는 뺀다. 단, 포함 단원에도 속한 단어는 뺀다고 하지 않는다.
  - 이 규칙에서는 포함 단원이 하나라도 켜져 있으면 제외 버튼은 결과에 영향이 없다. 제외 버튼은 포함 버튼이 없을 때만 효과가 있다.
- 단원의 [퀴즈] 버튼은 필터를 무시하고 그 단원의 단어만 출제한다. 방향은 퀴즈 탭에서 마지막으로 고른 방향을 따른다.

## 6. 복습(FSRS) 설정

영어 단어장 `review.py`와 같은 값을 쓴다. 카드 단위만 다르다.

- 학습 단계 5분 → 20분, 재학습 20분, fuzzing 끔.
- 학습 1단계에서 Hard는 10분 (FSRS 기본 계산은 12.5분이라 직접 지정).
- 학습 중인 카드는 정해진 시각이 지나면 같은 날에도 다시 나오고, 복습 단계에 들어간 카드는 복습일(한국 날짜)이 오늘이거나 지났을 때 나온다.
- 하루 최대 3회(`MAX_PER_DAY`), 퀴즈당 최대 15문제, 5분 칸마다 먼저 최대 5개.
- `ts-fsrs` 확인 결과 (2026-12-01, 패키지 내용을 직접 열어 비교):
  - 최신판은 6.0.1이고 Node 24 이상이 필요하다. Vercel 문서에는 `nodejs24.x` 런타임이 있다.
  - 기본 FSRS 파라미터 21개와 decay(0.1542)가 영어 단어장이 쓰는 파이썬 `fsrs` 6.3.2와 같다. 목표 기억률 기본값도 0.9로 같다.
  - 학습 단계는 `"5m"`, `"20m"` 같은 문자열로 지정한다. fuzzing은 기본이 꺼져 있다.
  - 학습 1단계 Hard는 두 단계의 평균(12.5분)으로 계산되는 것도 파이썬 버전과 같다. 10분으로 직접 지정하는 코드가 `review.ts`에 필요하다.
  - 결과 비교 (2026-12-01, `tools/fsrs-compare/`): 영어 단어장과 같은 설정으로 무작위 평가 3,888회를 두 라이브러리에 넣어 비교했다. 같은 카드 상태에서 한 번 평가했을 때 80%(3,388회 중 2,701회)는 다음 복습 시각이 같고, 20%는 다르다. 다른 경우 ts-fsrs의 간격은 파이썬의 0.63배~4배(중앙값 1.17배)다. 원인은 세 가지다.
    1. 지난 복습 뒤 지난 날수: 파이썬은 실제 경과 시간을 24시간 단위로 내림하고, ts-fsrs는 UTC 달력 날짜 차이로 센다. 예: 밤 11시에 보고 다음 날 새벽 1시에 보면 파이썬은 0일(같은 날 공식), ts-fsrs는 1일. 그래서 기억 안정도와 간격이 달라진다. 차이의 대부분이 이것이다.
    2. 학습 2단계(20분 단계)에서 Hard: 파이썬은 20분, ts-fsrs는 12.5분. 재학습 단계 Hard도 다르게 계산되는 경우가 있다.
    3. 복습 단계 간격: ts-fsrs는 Hard < Good < Easy 간격이 최소 하루씩 벌어지도록 강제하고, 파이썬은 강제하지 않는다.
  - 결정 (2026-12-01, 정민 님): `ts-fsrs`를 쓰지 않고 파이썬 `fsrs` 6.3.2의 `Scheduler`·`Card` 계산식을 `lib/fsrs.ts`로 그대로 옮긴다. 기본 파라미터 21개, decay, 목표 기억률 0.9, 학습·재학습 단계 처리, 경과 날수(24시간 단위 내림)를 파이썬과 같게 한다. `tools/fsrs-compare/`의 파이썬 결과(평가 3,888회)를 테스트 자료로 넣어 모든 단계의 복습 시각·안정도·난이도가 같은지 검사한다.

## 7. 화면

탭 3개(홈·퀴즈·단어)는 영어 단어장과 같다. 폰 화면을 기본으로 설계한다. 로그인 화면이 앞에 하나 추가된다.

### 단어 탭

위에서 아래로 다음 순서다.

1. 검색칸과 [단어 관리] 버튼.
2. 단원 카드 목록. 카드마다 단원 이름, [목록], [퀴즈] 버튼.
3. "전체" 단어 표.

[목록]을 누르면 그 단원 전용 화면으로 이동한다. 거기서도 아래 표와 같은 형식으로 그 단원의 단어만 보여 주고, 뒤로 가기와 [퀴즈] 버튼이 있다.

### 단어 표 (전체·단원 화면 공통)

방향이 6개라 모든 기록을 한 줄에 다 넣지 않는다. 표 위의 [보기] 옵션에서 보는 방식을 고른다. (Anki 단어 표의 카드 보기 / 노트 보기 전환을 참고, 2026-12-02 정민 님 결정)

1. **방향별 보기 (기본):** 방향 하나를 고르면 그 방향 카드의 기록만 보여 준다. 처음에는 퀴즈 탭에서 마지막으로 고른 방향(섞기였으면 병음→뜻)으로 열린다.
   - 칸: `간화자 | 병음 | 한글 뜻 | ● 평가 | 쿨`
2. **요약 보기:** 단어당 한 줄에 6방향을 모아 보여 준다.
   - 칸: `간화자 | 병음 | 한글 뜻 | 방향별 점 6개 | 가장 빠른 쿨`
   - 점 6개는 카드 순서(간화자→뜻, 병음→뜻, 간화자→병음, 뜻→간화자, 뜻→병음, 병음→간화자)대로 각 카드의 마지막 평가 동그라미다. 점을 누르면(또는 길게 누르면) 어느 방향인지와 그 방향의 쿨을 작게 보여 준다.
   - 가장 빠른 쿨: 6장 중 가장 먼저 다시 나올 카드의 쿨. 지금 가능한 카드가 있으면 "지금", 모두 신규면 "-".
- 고른 보기 방식과 방향은 이 기기의 `localStorage`에 기억한다(`wordTableView`).
- 동그라미: 🔴 Again, 🟠 Hard, 🟢 Good, 🔵 Easy, ⚪ 신규.
- 쿨 칸은 가장 큰 단위 하나로 반올림해서 쓴다.
  - 1시간 미만은 분, 1일 미만은 시간, 1일 이상은 일. 예: 1시간 40분 → 2시간, 8일 5시간 → 8일, 8일 12시간 → 9일.
  - 지금 가능하면 "지금", 신규면 "-", 오늘 횟수를 다 쓴 카드는 "오늘은 끝"으로 쓴다.
- 폰에서는 간화자·병음·한글 뜻을 고정하고 나머지 칸은 가로로 밀어서 본다.

### [단어 관리]

켜면 줄마다 [수정] [삭제]가 나온다(삭제는 확인 없이 바로 지움, 영어 단어장과 같음). 추가로 다음을 한다.

1. 단어 등록 (4절의 일괄 형식).
2. 단원 만들기·이름 바꾸기·삭제. 단원을 지워도 단어는 지워지지 않고 소속만 사라진다.
3. 단어를 단원에 넣고 빼기. 한 단어를 여러 단원에 넣을 수 있다.

## 8. 단어 등록 (Claude가 대신 하는 경우)

단어 대부분은 Claude가 Supabase에 직접 등록한다. 이때도 4절 규칙(병음 성조 기호 저장, 중복 처리)을 그대로 따르도록 `add_word` DB 함수를 거친다. 단원 소속은 같은 요청에서 단원 이름으로 지정한다.

## 9. 보안·운영

- Supabase 키는 코드에 넣지 않고 Vercel 환경 변수에 둔다. 브라우저에 내려가는 키는 공개 키(anon)뿐이고, RLS가 본인 행만 허용한다.
- 가입은 막지 않는다. 이메일과 비밀번호로 누구나 가입할 수 있다. 이메일 인증은 Supabase 기본 설정(켜짐) 그대로 둔다(2026-12-01 정민 님 결정). 가입하면 확인 메일이 오고, 메일의 링크를 누른 뒤에 로그인할 수 있다. 링크가 앱 주소로 돌아오도록 Supabase의 Site URL을 Vercel 주소로 맞춘다. Supabase 기본 메일 발송은 시간당 보낼 수 있는 수가 적어(공식 수치는 확인하지 않음) 짧은 시간에 여러 번 가입하면 메일이 늦거나 안 올 수 있다. 비밀번호 재설정 메일은 쓰지 않는다. 다른 사람이 가입해도 RLS 때문에 서로의 데이터는 보이지 않는다. 비밀번호를 잊으면 앱에서는 복구할 수 없고, 계정 주인이 Supabase 대시보드에서 직접 재설정해야 한다.
- 인증 없는 열린 가입이라 낯선 사람이 많이 가입하면 무료 DB 용량을 쓸 수 있다. 문제가 생기면 가입 화면에 CAPTCHA를 붙이는 것을 그때 검토한다.
- Supabase 무료 플랜은 일주일 동안 활동이 적으면 프로젝트를 자동으로 멈춘다. 멈춘 뒤 90일 안에는 대시보드에서 다시 켤 수 있다. (Supabase 공식 문서 확인) 매일 폰으로 퀴즈를 풀면 활동이 쌓여 보통 멈추지 않지만, 시험 직전 며칠 쉬는 식의 공백이 길어지면 멈출 수 있다.
- Vercel 무료(Hobby) 플랜: 정민 님이 올린 블로그(velog) 글에 따르면 월 전송량 100GB, 엣지 요청 100만 건, 함수 호출 100만 건, 하루 배포 100회, 동시 배포 1개가 무료이고, 한도를 넘어도 요금은 청구되지 않고 해당 기능이 약 30일 정지되며, 비상업적 용도에 맞는 플랜이다. 공식 문서 확인 결과 (2026-12-01, vercel.com/docs/plans/hobby, /docs/limits/overview, /docs/limits/fair-use-guidelines): 월 Fast Data Transfer 100GB, CDN 요청 100만 건, 함수 호출 100만 건, Active CPU 4시간, 하루 배포 100회, 동시 배포 1개가 맞다. 한도를 넘으면 요금은 없고 "대부분의 경우 30일이 지날 때까지 그 기능을 다시 쓸 수 없다"고 되어 있다. 비상업적 용도 제한은 이 세 페이지에는 없고, 이용약관은 열어 보지 않아 확인하지 못했다. Hobby 계정은 GitHub 조직 소유 저장소와 연결할 수 없지만, 이 저장소는 개인 계정 소유라 문제없다. 혼자 쓰는 단어장 규모에는 충분하다.

## 10. 구현 순서 (제안)

1. Vercel·Supabase 연결, 로그인, DB 표와 RLS, `add_word` 함수.
2. `pinyin.ts`, `words.ts`와 테스트.
3. `review.ts`(카드 단위 FSRS)와 테스트. 영어 단어장 테스트를 옮긴다.
4. `quiz.ts`(3방향, 필터)와 테스트.
5. 화면: 홈 → 퀴즈 → 단어 탭(단원 카드, 단원 화면, 표) → 단어 관리.
6. PWA 설정, 폰 실제 확인, 단어 등록 시작.
7. (테스트·보완) 6방향·객관식만·단어 표 보기 옵션: DB 마이그레이션(카드 종류 3개 추가, 기존 단어에 카드 3장씩 추가) → `types.ts`·`review.ts`·`quiz.ts`와 테스트 → 화면.

---

# 구현 명세

여기서부터는 구현 중에 결정을 새로 하지 않도록 정한 세부 사항이다. 구현 중 바꿔야 할 일이 생기면 코드보다 이 문서를 먼저 고친다. (16절)

## 11. 결정 기록

| 구분 | 내용 |
| --- | --- |
| 정민 님이 정함 | Next.js + Vercel + Supabase, 폰용 웹앱(PWA) |
| | ~~FSRS 카드는 방향별 3장, 한글 뜻에는 카드 없음~~ → (12/2) 6방향, 카드 6장 |
| | 병음→뜻이 홈 기본 방향, 방향 선택은 퀴즈 탭 |
| | ~~간화자→병음은 객관식 위주 (단어 4개 미만일 때만 주관식)~~ → (12/2) 모든 문제 객관식 |
| | 단원: 한 단어가 여러 단원에 속함, 단원 전용 화면, 퀴즈 필터(포함/제외 버튼, 포함 우선) |
| | 단어장(단원보다 큰 묶음)은 두지 않음 |
| | 가입은 열어둠, 이메일 인증은 Supabase 기본값(켜짐) 유지, 로그인 기능 있음 |
| | 퀴즈 도중 나갔다 돌아오면 이어서 풀기 |
| | 온라인에서만 사용 (오프라인 미지원) |
| | 단어 탭에 [내보내기] 버튼(JSON) |
| | 병음은 표준 음절표와 대조해서 검사 (없는 음절은 등록 불가) |
| | 같은 단어의 다른 방향 카드는 한 퀴즈에 함께 나올 수 있음 (같은 카드는 한 번만) |
| | 하루 3회 출제 제한은 카드(방향)마다 따로 셈 |
| | 단어 표는 등록순, 단원은 만든 순서(순서 바꾸기 없음), 검색은 간화자·병음(성조 무시)·한글 뜻 |
| | 이어풀기 기록은 만든 날(한국 날짜)이 바뀌면 버림 |
| | 단원 삭제는 확인 없이 바로 (소속만 사라지고 단어는 남음) |
| | 내보낸 파일에서 복원하는 기능은 이번 범위에서 제외 |
| 제가 정함 (검토 필요) | 병음 저장 형식: 소문자, 성조 기호, 음절은 띄어쓰기로 구분 |
| | 앱은 시작할 때 모든 단어를 한 번에 읽어 메모리에서 계산 (단어 수천 개 이하 가정) |
| | 두 기기에서 동시에 쓰면 카드마다 마지막 저장이 이김 |
| | 검색은 "전체" 표만 걸러냄 (단원 카드는 그대로) |
| | 비밀번호 재설정 없음 |
| | (2단계) 간화자는 공백을 모두 지우고 저장. 병음의 아포스트로피(`xi'an`)는 음절 구분으로 보고 띄어쓰기로 저장. 숫자 성조는 `hua1r`·`huar1` 둘 다 받음 |
| | (2단계) 음절표는 `pypinyin` 0.55의 사전에 나오는 모든 읽기에서 성조를 뗀 425개(감탄사 hm·hng·m·n·ng 포함)로 만듦 |
| | (2단계) 검색어가 비어 있으면 `searchWords`는 빈 목록(영어 단어장과 같음). 화면은 검색어가 없으면 전체를 보여 줌. 병음 검색은 성조와 띄어쓰기를 모두 무시 |
| | (2단계) `Word`에 `createdAt`(등록순 정렬용) 추가. `words.ts`에 `mergeMeanings`·`cleanMeanings`(뜻 중복 제거, 영어 `add_meanings`와 같은 규칙), `normalizeHanzi` 추가. `pinyin.ts`에 `syllableCount`(객관식 병음 보기용) 추가 |
| | (2단계) 영어 단어장 `test_words_storage.py` 중 등록·중복·수정 규칙은 `words.ts` 테스트로, 같은 단어 판정·삭제·저장은 DB(`add_word`, 유일 제약, 1단계 SQL 검사)로 옮김. 파일 저장 테스트(storage.py)는 해당 없음 |
| | (3단계) `lib/fsrs.ts`는 파이썬 `fsrs` 6.3.2 `Scheduler.review_card`를 줄 단위로 옮김. 파이썬 `round()`(0.5는 짝수 쪽)와 경과 날수 내림도 같게 함. 파이썬 결과 3,180회(`tests/fixtures/fsrs-python.json`, `tools/fsrs-compare/gen_fixture.py`로 생성)와 상태·단계·복습 시각·안정도·난이도가 모두 같음을 테스트로 확인 |
| | (3단계) 섞기·여러 방향일 때 신규 카드 순서는 단어 등록순, 한 단어 안에서는 방향 순서(간화자→뜻, 병음→뜻, 간화자→병음) |
| | (3단계) 쿨 칸 순서: 복습 단계이고 아직 날짜가 안 됐으면 남은 시간, 아니면 오늘 한도를 채웠을 때 "오늘은 끝", 신규 "-", 지금 가능 "지금", 학습 중은 남은 시간. 1시간 미만의 분은 올림(최소 1분) |
| | (3단계) 영어 `test_quiz_review.py`의 복습 테스트(출제 고르기·5분 칸·신규 퀴즈·학습 단계·쿨 문구·평가 반영)는 병음→뜻 한 방향 카드로 옮김. 퀴즈 진행·채점 테스트는 4단계에서 옮김 |
| | (4단계) `newSession`은 세션과 함께 출제 횟수를 올린 새 단어 목록·저장할 카드 목록을 돌려줌(`{session, words, asked}`). 필터·단원 퀴즈는 `candidates`로 후보를 주고, 객관식 보기는 언제나 전체 단어에서 뽑음 |
| | (4단계) `rateCurrent`는 `{session, words, saved}`를 돌려줌. 결과 항목(`QuizResult`)에 간화자·병음·뜻·방향·정답 여부·평가·다음 복습을 담아 결과 표에 씀. `Session.current`에 입력한 답도 함께 저장 |
| | (4단계) 병음 객관식의 "같은 병음"은 띄어쓰기만 무시하고 성조까지 같은 것. 성조만 다른 병음은 오답 보기로 쓸 수 있음 |
| | (4단계) 마지막으로 고른 방향은 `localStorage`의 `quizDirection` 키에 저장. 저장소를 못 쓰면 이어풀기·방향 기억만 안 되고 오류는 내지 않음 |
| | (5단계) 홈의 "오늘의 단어" 표: 병음→뜻 카드가 신규가 아니고, 지금 낼 수 있거나 오늘 안에 다시 나오거나 오늘 이미 푼 단어 |
| | (5단계) [단어 관리]의 [수정] [삭제]는 가로로 밀지 않고 누를 수 있게 간화자 칸 아래에 둠. 단원 화면에는 관리 기능 없음 |
| | (5단계) 단원 [퀴즈]는 기본 퀴즈(복습 먼저)로 시작. 퀴즈 탭 필터는 기억하지 않음(방향만 기억) |
| | (5단계) 새 퀴즈를 시작하면(홈·단원 버튼 포함) 풀던 퀴즈 기록은 버림. 로그아웃할 때도 지움 |
| | (5단계) 일괄 등록은 검사를 모두 통과해야 저장을 시작하고, 저장은 단어마다 한 번씩. 중간에 저장이 실패하면 "N개까지 저장했어요"와 함께 알림 |
| | (5단계) 화면 확인용 가짜 저장소(`lib/db-fake.ts`): 로컬 개발 서버에서 `NEXT_PUBLIC_FAKE_DB=1`일 때만 켜지고 로그인을 건너뜀. 배포(production 빌드)에서는 켜지지 않음 |
| | (6단계) PWA는 앱 정보 파일(`app/manifest.ts`, 전체 화면·세로)과 아이콘만 둠. 오프라인을 지원하지 않으므로 서비스 워커는 두지 않음. 아이콘은 임시이고, 화면·아이콘 디자인은 테스트·보완 단계에서 정민 님과 정함 |
| 확인 완료 | Vercel 공식 한도 (9절), `ts-fsrs`와 파이썬 `fsrs` 결과 비교 (6절: 약 20%가 다름) |
| 정민 님이 정함 (12/2) | 간화자·병음·뜻을 서로 모두 이은 6방향, 방향마다 FSRS 카드 따로 |
| | 문제는 모두 객관식 (주관식 없음) |
| | 단어 표는 [보기] 옵션으로 방향별 보기 / 요약 보기를 고름. 문제·결과 화면에는 그 방향의 기록만 보여 줌 |
| | 섞기는 6방향 모두, 홈 기본은 병음→뜻 그대로 |
| 제가 정함 (12/2, 검토 필요) | 새 방향 이름: `meaning_hanzi`, `meaning_pinyin`, `pinyin_hanzi` |
| | 오답 보기 제외 규칙: 정답 칸 값이 같거나 문제 칸 값이 같은 단어 제외(동음이의어 他/她 대비). 간화자 보기는 글자 수 같은 것 먼저 |
| | 오답 보기가 모자라면 보기 2~3개로 내고, 하나도 없으면 그 카드는 출제하지 않음 |
| | 요약 보기의 점 6개는 마지막 평가 색(⚪ 신규 포함). 문제 화면 방향 이름 옆에 그 카드의 마지막 평가 동그라미 |
| | 섞기·여러 방향일 때 한 단어 안의 신규 카드 순서: 기존 3방향 뒤에 뜻→간화자, 뜻→병음, 병음→간화자 (`types.ts`의 `DIRECTIONS`) |
| | (7단계) [보기] 옵션은 단어 탭·단원 화면 표 위의 드롭다운. 요약 보기의 점은 누르면 방향 이름과 쿨이 뜸. 퀴즈 탭 방향 버튼은 문제 성분별 2열(병음/간화자/뜻) + 섞기 |
| | (7단계) 뜻이 정답인 보기는 한 줄에 하나씩 세로, 간화자 보기는 크게 |
| | 홈 "오늘의 단어" 표는 병음→뜻 방향별 보기 그대로 |
| 정민 님이 정함 | 복습 계산은 파이썬 `fsrs` 6.3.2 계산식을 직접 옮겨 영어 단어장과 결과를 같게 함 (`ts-fsrs` 안 씀, 6절) |

## 12. 데이터베이스 명세 (Postgres, Supabase)

마이그레이션 파일은 `supabase/migrations/`에 둔다. 아래는 초안이다.

```sql
create type card_direction as enum ('hanzi_meaning', 'pinyin_meaning', 'hanzi_pinyin');
-- (12/2) 6방향 추가: alter type card_direction add value 'meaning_hanzi'; ... 'meaning_pinyin'; ... 'pinyin_hanzi';

create table units (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 40),
  created_at  timestamptz not null default now(),
  unique (user_id, name)
);

create table words (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  hanzi       text not null check (char_length(btrim(hanzi)) > 0),
  pinyin      text not null check (char_length(btrim(pinyin)) > 0),
  meanings    text[] not null check (cardinality(meanings) >= 1),
  created_at  timestamptz not null default now(),
  unique (user_id, hanzi, pinyin)
);

create table unit_words (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  unit_id     uuid not null references units(id) on delete cascade,
  word_id     uuid not null references words(id) on delete cascade,
  primary key (unit_id, word_id)
);

create table cards (
  word_id      uuid not null references words(id) on delete cascade,
  direction    card_direction not null,
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  card         jsonb,          -- FSRS 카드(파이썬 fsrs Card.to_dict와 같은 모양). null이면 신규
  due          timestamptz,    -- card.due와 항상 같은 값. null이면 신규
  asked_count  int not null default 0 check (asked_count >= 0),
  asked_date   date,           -- asked_count를 센 날짜 (한국 날짜)
  last_rating  text check (last_rating in ('again', 'hard', 'good', 'easy')),
  updated_at   timestamptz not null default now(),
  primary key (word_id, direction)
);

create index on words (user_id, created_at);
create index on unit_words (word_id);
create index on cards (user_id, direction, due);
```

- `cards.due`는 `card` 안의 값을 꺼내 둔 칸이라 둘이 어긋나면 안 된다. 앱의 저장 함수 하나(`saveCard`)에서만 쓰고, 그 함수가 둘을 함께 채운다.
- 같은 뜻을 중복해서 넣지 않는 규칙(띄어쓰기 무시)은 `add_word` 함수와 앱 입력 검사에서 지킨다. DB 제약으로는 걸지 않는다.
- 병음 저장 형식(소문자, 성조 기호, 음절 사이 한 칸)과 음절표 검사는 앱의 `pinyin.ts`가 맡는다. Claude가 `add_word`로 직접 등록할 때는 같은 형식을 맞춰서 넣는다. DB는 비어 있는지만 검사한다.

### 행 보안 (RLS)

네 표 모두 RLS를 켠다.

- `units`, `words`, `cards`: `user_id = (select auth.uid())`인 행만 읽기·쓰기. (삽입·수정은 `with check`로 같은 조건)
- `unit_words`: 위 조건에 더해, 삽입할 때 `unit_id`의 단원과 `word_id`의 단어가 모두 본인 것인지 확인한다. 다른 사람의 단원에 내 단어를 넣지 못하게 하기 위해서다.
- 브라우저에는 공개 키(anon)만 쓰고, 서비스 키는 앱 코드와 Vercel 환경 변수에 넣지 않는다.

### DB 함수

| 함수 | 입력 | 하는 일 | 반환 |
| --- | --- | --- | --- |
| `add_word` | `p_hanzi`, `p_pinyin`, `p_meanings text[]`, `p_unit_ids uuid[] = '{}'`, `p_user_id uuid = auth.uid()` | 같은 `(hanzi, pinyin)` 단어가 없으면 단어 1개와 카드 6장(`card = null`)을 만든다. 있으면 새 뜻만 보탠다. 뜻 중복은 띄어쓰기를 무시하고 판단한다. `p_unit_ids`의 단원에 소속을 추가한다(이미 있으면 그대로). | `{status: created/updated/unchanged, word_id, added_meanings}` |
| `set_word_units` | `p_word_id`, `p_unit_ids uuid[]` | 단어의 단원 소속을 통째로 바꾼다. 한 번의 거래로 처리한다. | 없음 |

- `p_user_id`는 Claude가 Supabase에서 직접 단어를 등록할 때(8절) 쓴다. 로그인한 사용자가 호출할 때는 `auth.uid()`와 같아야 하고, 다르면 오류다.
- 단어 수정·삭제, 단원 만들기·이름 바꾸기·삭제, 카드 저장은 표를 직접 고친다. 단어 수정이 같은 `(hanzi, pinyin)`과 겹치면 DB의 유일 제약 오류(23505)가 나고, 앱은 "이미 있는 단어예요"로 보여 준다.

### 카드 JSON

`cards.card`는 파이썬 `fsrs`의 `Card.to_dict()`와 같은 모양이다: `{state: 1|2|3 (Learning/Review/Relearning), step: number|null, stability, difficulty, due, last_review}`. 날짜는 ISO 문자열로 저장하고, 읽을 때 날짜 객체로 되돌린다. 계산식을 바꿀 때는 저장된 값을 옮기는 작업을 먼저 한다.

### 내보내기 파일 (JSON)

```json
{
  "version": 1,
  "exported_at": "2026-12-01T11:00:00Z",
  "units": [{ "id": "...", "name": "1단원" }],
  "words": [{
    "hanzi": "你好", "pinyin": "nǐ hǎo", "meanings": ["안녕하세요"],
    "unit_ids": ["..."],
    "cards": {
      "hanzi_meaning":  { "card": {}, "due": "...", "asked_count": 0, "asked_date": null, "last_rating": null },
      "pinyin_meaning": { },
      "hanzi_pinyin":   { },
      "meaning_hanzi":  { }, "meaning_pinyin": { }, "pinyin_hanzi": { }
    }
  }]
}
```

복원(가져오기) 기능은 이번 범위에 없다. 필요하면 Claude가 파일을 읽어 SQL로 복원한다.

## 13. 모듈 인터페이스와 데이터 흐름

### 구조

```
app/                화면 (Next.js). 계산은 하지 않고 lib/ 함수를 부르기만 한다
  login/            로그인·가입
  (main)/           홈, 퀴즈, 단어 탭, 단원 화면
lib/
  types.ts          공통 타입
  pinyin.ts         병음 변환·정규화·비교 (순수 함수)
  pinyin-syllables.ts  표준 병음 음절표 (성조 뗀 형태의 목록)
  words.ts          입력 해석·검증, 검색, 정렬 (순수 함수)
  review.ts         FSRS 계산, 출제 대상 고르기, 쿨 표시 (순수 함수, lib/fsrs.ts만 직접 사용)
  fsrs.ts           파이썬 fsrs 6.3.2 계산식을 옮긴 것 (순수 함수)
  quiz.ts           필터, 문제 만들기, 채점, 세션 진행 (순수 함수)
  session-store.ts  이어풀기용 브라우저 임시 저장 (localStorage)
  db.ts             Supabase와 주고받는 유일한 파일
supabase/migrations/  12절의 SQL
```

- `pinyin.ts`, `words.ts`, `review.ts`, `quiz.ts`는 화면과 DB를 모른다. 시각(`now`)과 무작위(`rng`)는 인자로 받아서 테스트에서 고정할 수 있게 한다. (영어 단어장 `review.py`·`quiz.py`와 같은 방식)
- Supabase를 부르는 코드는 `db.ts`에만 둔다. 나중에 저장소를 바꿔도 이 파일만 고치면 된다.
- 화면은 서버에 따로 만든 API 없이 브라우저에서 Supabase를 직접 부른다. 보안은 RLS가 맡는다. 로그인 확인과 세션 쿠키 처리만 Next.js 서버 쪽에서 한다.

### 타입 (`types.ts`)

```ts
type Direction =
  | "hanzi_meaning" | "pinyin_meaning" | "hanzi_pinyin"
  | "meaning_hanzi" | "meaning_pinyin" | "pinyin_hanzi";
type Rating = "again" | "hard" | "good" | "easy";

interface CardRecord {
  card: FsrsCard | null;        // null이면 신규
  due: Date | null;
  askedCount: number;
  askedDate: string | null;     // "2026-12-01" (한국 날짜)
  lastRating: Rating | null;
}
interface Word {
  id: string; hanzi: string; pinyin: string; meanings: string[];
  unitIds: string[];
  cards: Record<Direction, CardRecord>;
}
interface Unit { id: string; name: string }
interface CardRef { wordId: string; direction: Direction }   // 출제 단위

type UnitFilter = Record<string /* unitId */, "include" | "exclude">;  // 없으면 중립

type Question = { type: "choice"; ref: CardRef; prompt: string; correct: string; choices: string[] };
// prompt: 방향의 앞쪽 성분 (뜻이면 뜻 목록을 ", "로 이은 것)
// correct/choices: 방향의 뒤쪽 성분. 보기는 2~4개

interface Session {
  directions: Direction[];
  questions: Question[];
  index: number;
  results: Result[];
  current: { correct: boolean } | null;   // 채점은 했고 평가는 아직 안 한 상태
  startedDate: string;                    // 이어풀기 만료 판단용 (한국 날짜)
}
```

### 모듈별 함수

`pinyin.ts`
- `numberedToMarked(text)`: `ni3 hao3` → `nǐ hǎo`. 성조 기호는 `a`, `e`가 있으면 거기에, `ou`는 `o`에, 그 외에는 마지막 모음에 붙인다. (`liu2` → `liú`, `dui4` → `duì`) `v`는 `ü`로 바꾼다. 숫자 5나 숫자 없음은 경성.
- `normalizePinyin(text)`: 성조 숫자와 기호 입력을 모두 받아 저장 형식(소문자, 기호, 음절 사이 한 칸)으로 바꾼다. 허용 글자는 알파벳, `ü`, 성조 기호, 숫자 1~5, 공백, 아포스트로피뿐이다. 각 음절은 `pinyin-syllables.ts`의 음절표에 있어야 하고(음절 뒤 `r`, `ng`·`hm` 같은 감탄사 음절 허용), 어긋나면 `{ok: false, error}`로 틀린 음절을 알려 준다.
- `samePinyin(a, b)`: 둘을 정규화해서 같은지. 숫자 입력과 기호 입력을 같은 병음으로 본다.
- `stripTones(text)`: 성조를 뗀 형태 (검색용).

`words.ts`
- `normalizeMeaning(text)`: 모든 공백을 지운 비교용 형태.
- `parseMeanings(raw)`: 쉼표(전각 포함)로 나눈 뜻 목록.
- `isValidHanzi(text)`: 한자가 하나 이상 있고 나머지는 공백·문장부호만인지.
- `parseBulkInput(rawHanzi, rawPinyin, rawMeanings)`: `/`로 나눈 세 칸을 같은 순서로 묶는다. 하나라도 틀리면 `{ok: false, error}`로 아무것도 등록하지 않는다. 오류 문구: 개수 불일치, 한자 없음, 병음 형식 오류, 뜻 비어 있음.
- `searchWords(words, keyword)`: 간화자·병음(성조 무시)·한글 뜻(띄어쓰기 무시)에 포함되는 단어.
- `sortWords(words)`: 등록순.

`review.ts` (영어 `review.py`와 같은 이름의 함수는 카드 단위로 바뀜)
- `todayKst(now)`, `askedToday(rec, today)`, `isDue(rec, now)`, `kindOf(rec)`(신규/복습/학습 중)
- `availableCards(words, directions, now)` → `{due: CardRef[], fresh: CardRef[]}`: 이 카드들 중 하루 횟수가 남은 것만.
- `upcomingCards(words, directions, now)`: 곧 가능한 카드 (안내 문구용).
- `pickDueCards(due, limit, rng)`: 5분 칸 뽑기.
- `selectCards(words, mode: "basic" | "new", directions, now, limit = 15, rng)` → `CardRef[]`: 같은 카드는 한 번만 들어간다. 같은 단어의 다른 방향 카드는 함께 들어갈 수 있다.
- `markAsked(words, refs, now)`: 오늘 출제 횟수를 1 올린 새 단어 목록.
- `applyRating(rec, rating, now)` → 새 `CardRecord`: FSRS 계산, `lastRating` 갱신. 원본은 바꾸지 않는다.
- `cooldownText(rec, now)`: 단어 탭용 `5분 뒤` / `3일 뒤 (11/30)` / `지금 가능 (1/3)` / `오늘은 끝 (3/3)`.
- `cooldownCell(rec, now)`: 표의 쿨 칸용. 7절의 반올림 규칙으로 `2시간`, `8일` 같은 한 단위 문자열. 신규는 `-`.
- `ratingDot(rec)`: 🔴 🟠 🟢 🔵 ⚪.
- `earliestCooldown(word, now)`: 요약 보기의 가장 빠른 쿨 (6장 중).

`quiz.ts`
- `filterWords(words, filter)`: 5절의 규칙으로 단어를 거른다.
- `makeChoices(word, direction, allWords, rng)`: 5절 규칙으로 보기 2~4개를 만든다. 오답 보기가 하나도 없으면 `null`(그 카드는 출제하지 않음).
- `makeQuestions(refs, allWords, rng)`: 문제 목록을 섞어서 만든다.
- `grade(question, answer)`: 고른 보기와 정답 글자 비교.
- `pickRating(correct, choice)`: 오답은 항상 `again`.
- `newSession(words, {mode, directions, now})` → `Session | null`: 낼 카드가 없으면 `null`.
- `gradeCurrent(session, answer)`, `rateCurrent(session, words, choice, now)`, `isFinished(session)`: 영어 `quiz.py`의 같은 이름 함수와 같은 역할.
- `summarize(results)`: 총 문제 수·정답 수·오답 수.

`session-store.ts`
- `saveSession(userId, session)`, `loadSession(userId, todayKst)`(만든 날이 바뀌었으면 `null`), `clearSession(userId)`. 저장 위치는 `localStorage`의 `quizSession:{userId}` 키다.

`db.ts`
- `loadAll()` → `{words: Word[], units: Unit[]}`: 표 네 개를 읽어 합친다.
- `addWord(hanzi, pinyin, meanings, unitIds)`: `add_word` 호출.
- `updateWord(id, {hanzi, pinyin, meanings})`, `deleteWord(id)`
- `setWordUnits(wordId, unitIds)`: `set_word_units` 호출.
- `createUnit(name)`, `renameUnit(id, name)`, `deleteUnit(id)`
- `saveCard(wordId, direction, rec)`: `card`와 `due`를 함께 채워 저장. `saveCards(list)`는 여러 장을 한 번에 저장(퀴즈 시작 때 출제 횟수 반영).
- `exportAll()`: 12절의 내보내기 JSON.

### 데이터 흐름

1. 앱을 열면 로그인 확인 → `loadAll()` → 메모리의 단어·단원 목록(React 상태)에 둔다.
2. 화면의 모든 계산(출제 대상, 필터, 표, 쿨 표시)은 메모리 목록으로 한다.
3. 바꿀 때마다 `db.ts`로 저장하고, 성공하면 메모리 목록도 바꾼다. 저장이 실패하면 메모리는 그대로 두고 "저장하지 못했어요. 다시 시도해 주세요"를 보여 준다.
4. 퀴즈를 시작할 때: `selectCards` → `markAsked` → `saveCards`(출제 횟수) → `saveSession`(임시 저장) → 첫 문제.
5. 문제마다: 채점 → 평가 → `applyRating` → `saveCard` → `saveSession`. 저장에 실패하면 다음 문제로 넘어가지 않고 재시도 버튼을 보여 준다.
6. 퀴즈가 끝나면 `clearSession`.
7. 앱이 백그라운드에서 돌아오거나 탭을 다시 열 때, 퀴즈 중이 아니면 `loadAll()`을 다시 한다. (다른 기기에서 바꾼 내용을 가져오기 위해)

## 14. 화면·동작 명세

### 공통
- 폰 세로 화면 기준. 버튼은 터치하기 쉽게 크게 한다.
- 로그아웃 버튼은 홈 탭 맨 아래에 둔다.
- 오류는 화면 위쪽에 짧게 띄운다. 목록이 비어 있으면 안내 문구를 보여 준다.

### 로그인
- 이메일, 비밀번호 칸과 [로그인] [가입] 전환. 가입하면 "확인 메일을 보냈어요. 메일의 링크를 누른 뒤 로그인해 주세요"를 보여 준다. 링크를 누르면 앱으로 돌아와 로그인된다.
- 오류 문구: 이메일 형식 오류, 비밀번호 너무 짧음, 이미 가입된 이메일, 이메일 또는 비밀번호가 틀림, 아직 메일 인증을 하지 않음.
- 로그인하지 않았으면 모든 화면 대신 로그인 화면만 보인다.

### 홈
- 안내: `지금 가능한 단어 N개 (신규 M개)`, 곧 가능한 단어가 있으면 `· 곧 가능한 단어 K개`. 방향은 병음→뜻, 대상은 전체 단어. 한 판에는 최대 15문제라는 문구도 영어 단어장과 같다.
- 오늘의 단어 표(7절 형식)와 [기본 퀴즈] [신규 단어 퀴즈] [단어 보기]. 낼 카드가 없으면 [기본 퀴즈]를, 신규가 없으면 [신규 단어 퀴즈]를 누를 수 없게 한다.
- 홈의 퀴즈 버튼은 퀴즈 탭의 방향·필터 선택과 상관없이 병음→뜻, 전체 단어로 시작한다.

### 퀴즈 탭
- 풀던 퀴즈(임시 저장)가 있으면 `이어서 풀기` / `새로 시작` 선택을 먼저 보여 준다. 이어서 풀 때 그사이에 삭제된 단어의 문제는 건너뛴다.
- 시작 화면: 위에 방향 선택(5절 표의 6방향 / 섞기, 3열 버튼)과 [필터 ▾]. 필터를 펴면 단원마다 버튼이 있고, 누를 때마다 중립 → 포함(초록) → 제외(빨강) → 중립으로 바뀐다. [초기화]로 모두 중립으로 돌린다. 마지막으로 고른 방향은 이 기기의 `localStorage`에 기억한다.
- 그 아래에 홈과 같은 안내 문구(선택한 방향·필터 기준)와 [기본 퀴즈] [신규 단어 퀴즈].
- 문제 화면:
  - 위에 작게 방향 이름(`병음 → 뜻` 등)과 그 카드의 마지막 평가 동그라미, 진행도(`3 / 10`). 가운데에 큰 글자로 문제(간화자·병음·뜻). 다른 방향의 기록은 보여 주지 않는다.
  - 보기(최대 4개)를 2x2로, 그 아래에 [넘기기] (모르는 단어는 찍지 말고 넘기기. 빈 답으로 채점해 오답 처리). 뜻 보기는 길 수 있으므로 한 줄에 하나씩 세로로 놓는다.
  - 채점하면 글자 위에 정답이면 초록 동그라미, 오답이면 빨간 X를 겹쳐 보여 준다.
  - 정답이면 `얼마나 쉬웠나요?`와 Again / Hard / Good / Easy 버튼(2x2). 오답이면 `정답: …`(뜻 목록 또는 병음)과 [다음] 버튼이고, [다음]을 누르면 Again으로 기록한다.
  - [그만하기]를 누르면 임시 저장을 지우고 시작 화면으로 간다. 이미 올라간 오늘 출제 횟수는 그대로 남는다. (영어 단어장의 알려진 한계와 같다)
- 결과 화면: `N문제 중 M개 정답`과 표(간화자 / 병음 / 뜻 / 방향 / 정답·오답 / 평가(색+이름) / 다음 복습). [처음 화면으로] 버튼.

### 단어 탭
- 위: 검색칸, [단어 관리]. 검색어를 입력하면 아래 "전체" 표만 걸러진다.
- 가운데: 단원 카드 목록. 카드마다 단원 이름, 단어 수, [목록] [퀴즈]. 단원의 [퀴즈]는 필터를 무시하고 그 단원 단어만, 퀴즈 탭에서 마지막으로 고른 방향(처음엔 병음→뜻)으로 바로 시작한다. 낼 카드가 없으면 누를 수 없다.
- 아래: "전체" 표. 위에 [보기] 옵션(방향별 보기 + 방향 선택 / 요약 보기). 칸 구성은 7절. 폰에서는 간화자·병음·한글 뜻을 고정하고 나머지는 가로로 민다.
- [목록]을 누르면 단원 화면으로 이동한다. 위에 뒤로 가기, 단원 이름, [퀴즈]가 있고 아래에 그 단원의 단어 표가 있다.
- [단어 관리]를 켜면:
  - 표의 줄마다 [수정] [삭제]. 삭제는 확인 없이 바로 지운다.
  - 위에 [+ 단어 등록], [+ 단원] 버튼. 단원 카드에는 [이름 변경] [삭제]가 생긴다. 단원을 지워도 단어는 지워지지 않고 소속만 사라진다.
  - 등록·수정 패널: 간화자, 병음, 한글 뜻 칸과 소속 단원 선택 버튼(눌러서 켜고 끄는 다중 선택). 등록은 4절의 일괄 형식. 오류는 패널 안에 문구로 보여 준다.
  - 수정은 복습 기록(카드 6장)을 그대로 둔다.
- [내보내기] 버튼은 [단어 관리] 안에 둔다. 누르면 12절의 JSON 파일을 내려받는다.

## 15. 테스트와 완료 기준

테스트는 Vitest로 하고, 영어 단어장의 `test_quiz_review.py`·`test_words_storage.py`(63개)를 같은 내용으로 먼저 옮긴 뒤 중국어용을 더한다.

| 단계 (10절) | 완료 기준 |
| --- | --- |
| 1. 연결·로그인·DB | 가입·로그인·로그아웃이 된다. 다른 계정으로 만든 단어가 서로 보이지 않는다(RLS). `add_word`가 새 단어는 카드 6장과 함께 만들고, 같은 단어는 뜻만 보태고, 다른 사용자 ID는 거부한다. |
| 2. `pinyin.ts`·`words.ts` | 성조 변환 표(`ni3`→`nǐ`, `lv4`→`lǜ`, `liu2`→`liú`, `dui4`→`duì`, 경성), 형식 오류, 음절표 검사(대표 음절과 경계 음절은 통과, `xyz3`은 거부, `huār`·`ng` 허용), 일괄 입력의 개수 불일치·빈 뜻·한자 없음, 중복 뜻(띄어쓰기 무시), 검색(성조 무시)이 통과한다. |
| 3. `review.ts` | 영어 단어장 테스트와 같은 시나리오(쿨 단계, 하루 3회, 5분 칸 뽑기, 신규 단어 퀴즈)가 카드 단위로 통과한다. `lib/fsrs.ts`가 `tools/fsrs-compare/`의 파이썬 결과(평가 3,888회)와 모든 단계에서 같다. 쿨 표시 반올림(1시간 40분→2시간, 8일 5시간→8일, 8일 12시간→9일)이 통과한다. |
| 4. `quiz.ts` | 방향 3종의 문제·보기·채점, 4개 미만일 때의 주관식 전환, 필터(포함·제외·포함 우선·중립), 같은 카드는 한 번만 출제(같은 단어의 다른 방향은 허용), 세션 저장·복원이 통과한다. |
| 5. 화면 | 폰 크기 화면(브라우저 자동 조작)에서 가입 → 단어 등록 → 단원 만들기 → 홈 퀴즈 → 결과 → 단어 탭 표(동그라미·쿨) → 단원 [목록]·[퀴즈] → 필터 퀴즈 → 퀴즈 도중 새로고침 후 이어풀기 → 내보내기까지 한 번에 통과한다. |
| 6. PWA·배포 | Vercel에 올린 주소에서 폰 홈 화면에 추가되고, 실제 폰에서 5단계 흐름을 한 번 확인한다. |
| 7. 6방향·보기 옵션 | 기존 102개 단어 모두 카드 6장. 6방향 문제·보기·채점, 오답 보기 제외 규칙(뜻 겹침, 동음이의어), 보기 2~3개 경우, 섞기 6방향, 방향별·요약 보기 표가 테스트·폰 화면 확인을 통과한다. |

## 16. 구현 중 변경 규칙

1. 구현하다 새 결정이 필요해지면 코드를 쓰기 전에 이 문서의 해당 절과 11절 결정 기록을 먼저 고친다.
2. 정민 님이 정해야 하는 것(범위, 방향, 화면 동작)은 먼저 물어보고 정해진 뒤에 문서에 적는다.
3. 단계(10절)마다 완료 기준을 통과한 뒤 다음 단계로 간다. 기준을 못 맞추면 건너뛰지 않고 원인을 보고한다.
4. 영어 단어장과 달라지는 부분은 1절 표에 있는 것뿐이다. 표에 없는 동작이 달라져야 하면 바꾸기 전에 정민 님께 확인한다.
