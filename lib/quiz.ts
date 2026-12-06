/**
 * 퀴즈: 단원 필터, 문제·보기 만들기, 채점, 한 판의 진행 (설계문서 5절, 13절). 순수 함수.
 * 영어 단어장 quiz.py를 카드(단어, 방향) 단위와 6방향 문제로 옮긴 것. 문제는 모두 객관식이다.
 */
import { strokeCount } from "./stroke-counts";
import { hanziVariants } from "./hanzi-fakes";
import { examplesOf } from "./word-examples";
import { syllableCount, toneVariants } from "./pinyin";
import { applyRating, markAsked, nextDueText, selectCards, todayKst, type Rng } from "./review";
import { CardState, DIRECTION_SIDES, type CardRecord, type CardRef, type Direction, type Rating, type Side, type UnitFilter, type Word } from "./types";
import { normalizeMeaning } from "./words";
import { DEFAULT_SENSITIVITY, isMiss, noteEntries, NOTE_QUIZ_MAX, recordAnswer, type NoteSensitivity } from "./wrong-note";

export const CHOICE_COUNT = 4; // 객관식 보기 최대 개수

export const DIRECTION_LABELS: Record<Direction, string> = {
  pinyin_meaning: "병음 → 뜻",
  hanzi_meaning: "간화자 → 뜻",
  hanzi_pinyin: "간화자 → 병음",
  meaning_hanzi: "뜻 → 간화자",
  meaning_pinyin: "뜻 → 병음",
  pinyin_hanzi: "병음 → 간화자",
};

/** 성분 이름 (퀴즈 방향 칸, 아이콘의 읽기용 이름). */
export const SIDE_NAME: Record<Side, string> = { hanzi: "간화자", meaning: "뜻", pinyin: "한어병음" };

export type Question = {
  type: "choice";
  ref: CardRef;
  prompt: string;
  correct: string;
  choices: string[];
  answers: string[];
  /** 예문 빈칸 (20절): 그 단어를 ＿로 바꾼 예문과, 뜻→간화자면 한국어 해석·병음→간화자면 예문 병음 */
  example?: { sentence: string; hint: string };
  /** 간화자를 손으로 써서 답한다 (20절). 보기(choices)는 쓰지 않는다 */
  write?: boolean;
};
// prompt: 방향의 문제 성분 (뜻이면 뜻을 ", "로 이은 것)
// correct·choices: 방향의 정답 성분 (보기 2~4개). answers: 정답 표시용 (correct와 같은 글자 하나)

export interface QuizResult {
  ref: CardRef;
  hanzi: string;
  pinyin: string;
  meanings: string[];
  answer: string;
  correct: boolean;
  rating: Rating;
  nextDue: string;
}

export interface Session {
  directions: Direction[];
  questions: Question[];
  index: number;
  results: QuizResult[];
  current: { correct: boolean; answer: string } | null; // 채점은 했고 평가는 아직 안 한 상태
  startedDate: string; // 이어풀기 만료 판단용 (한국 날짜)
  kind?: "note"; // 오답노트 퀴즈. 없으면 일반 퀴즈
}

const squash = (text: string) => text.replace(/\s+/g, "");

function shuffle<T>(list: T[], rng: Rng): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/**
 * 단원 필터 (5절).
 * 1. 포함 단원이 하나라도 있으면 포함 단원에 속한 단어만, 없으면 전체가 후보.
 * 2. 후보 중 제외 단원에 속한 단어는 뺀다. 포함 단원에도 속한 단어는 남긴다(포함 우선).
 */
export function filterWords(words: Word[], filter: UnitFilter): Word[] {
  const include = new Set(Object.keys(filter).filter((id) => filter[id] === "include"));
  const exclude = new Set(Object.keys(filter).filter((id) => filter[id] === "exclude"));
  return words.filter((word) => {
    const inInclude = word.unitIds.some((id) => include.has(id));
    if (include.size > 0 && !inInclude) return false;
    if (inInclude) return true;
    return !word.unitIds.some((id) => exclude.has(id));
  });
}

/** 단원 버튼을 누를 때마다 중립 → 포함 → 제외 → 중립. */
export function cycleFilter(filter: UnitFilter, unitId: string): UnitFilter {
  const next = { ...filter };
  const now = filter[unitId];
  if (now === undefined) next[unitId] = "include";
  else if (now === "include") next[unitId] = "exclude";
  else delete next[unitId];
  return next;
}

/** 성분을 화면에 보여 줄 글자. 뜻은 모두 ", "로 잇는다. */
export function sideText(word: Word, side: Side): string {
  if (side === "hanzi") return word.hanzi;
  if (side === "pinyin") return word.pinyin;
  return word.meanings.join(", ");
}

/**
 * 같은지 비교하는 열쇠. 간화자·병음은 띄어쓰기만 무시(병음은 성조까지 비교),
 * 뜻은 뜻마다 띄어쓰기를 무시한 열쇠 — 하나라도 겹치면 같은 것으로 본다.
 */
function sideKeys(word: Word, side: Side): string[] {
  if (side === "hanzi") return [squash(word.hanzi)];
  if (side === "pinyin") return [squash(word.pinyin)];
  return word.meanings.map(normalizeMeaning);
}

/** 보기 길이 기준 (병음은 음절 수, 간화자는 글자 수). 같은 길이를 먼저 뽑는다. */
function sideSize(word: Word, side: Side): number | null {
  if (side === "pinyin") return syllableCount(word.pinyin);
  if (side === "hanzi") return [...squash(word.hanzi)].length;
  return null;
}

/**
 * 객관식 보기를 최대 4개 만든다 (5절). 오답 보기는 등록된 전체 단어에서 뽑되, 답이 둘이 되지 않게
 * 1. 정답 성분이 정답과 겹치는 단어, 2. 문제 성분이 문제와 겹치는 단어(동음이의어 他/她 등)는 뺀다.
 * 병음은 음절 수, 간화자는 글자 수가 같은 것을 먼저 뽑는다. 오답이 하나도 없으면 null(출제하지 않음).
 */
/**
 * 가짜 보기 개수 (18절, 12/6 정민: 졸업에 가까울수록 늘린다). 병음·간화자가 정답인 방향에 쓴다(뜻은 실제 단어만).
 * 신규 0 → 학습 중·다시 학습 중 1 → 복습(안정도 21일 미만) 2 → 복습(21일 이상, "익숙한 카드") 3.
 */
export const MATURE_DAYS = 21;
export function fakeCount(rec: CardRecord | undefined): number {
  const card = rec?.card;
  if (!card) return 0;
  if (card.state !== CardState.Review) return 1;
  return (card.stability ?? 0) >= MATURE_DAYS ? 3 : 2;
}

export function makeChoices(
  word: Word,
  direction: Direction,
  allWords: Word[],
  rng: Rng = Math.random,
  fakes = 0,
): { correct: string; choices: string[] } | null {
  const [promptSide, answerSide] = DIRECTION_SIDES[direction];
  // 가짜 보기는 병음(성조 바꾸기)·간화자(비슷한 글자로 바꾸기)가 정답일 때만. 뜻은 실제 단어만.
  const fakeWanted = answerSide === "meaning" ? 0 : Math.min(fakes, CHOICE_COUNT - 1);
  const promptKeys = new Set(sideKeys(word, promptSide));
  const used = new Set(sideKeys(word, answerSide));
  const overlaps = (keys: string[], set: Set<string>) => keys.some((k) => set.has(k));
  const others = allWords.filter((w) => w.id !== word.id && !overlaps(sideKeys(w, promptSide), promptKeys));
  const size = sideSize(word, answerSide);
  const same = shuffle(others.filter((w) => size !== null && sideSize(w, answerSide) === size), rng);
  const rest = shuffle(others.filter((w) => size === null || sideSize(w, answerSide) !== size), rng);
  const correct = sideText(word, answerSide);
  // 가짜 간화자가 등록된 다른 단어와 같으면 답이 둘이 될 수 있어 뺀다
  const fake =
    fakeWanted === 0
      ? []
      : answerSide === "pinyin"
        ? toneVariants(correct, CHOICE_COUNT - 1, rng)
        : hanziVariants(correct, CHOICE_COUNT - 1, rng, allWords.map((w) => w.hanzi));
  const realWanted = CHOICE_COUNT - 1 - Math.min(fakeWanted, fake.length);
  const wrong: string[] = [];
  for (const other of [...same, ...rest]) {
    if (wrong.length >= realWanted) break;
    const keys = sideKeys(other, answerSide);
    if (overlaps(keys, used)) continue;
    const text = sideText(other, answerSide);
    if (fake.slice(0, fakeWanted).includes(text)) continue;
    keys.forEach((k) => used.add(k));
    wrong.push(text);
  }
  // 가짜로 남은 자리를 채운다 (실제 단어가 모자라면 가짜를 더 쓴다)
  for (const f of fake) {
    if (wrong.length >= CHOICE_COUNT - 1 || fakeWanted === 0) break;
    if (!wrong.includes(f)) wrong.push(f);
  }
  if (wrong.length === 0) return null;
  return { correct, choices: shuffle([...wrong, correct], rng) };
}

/** 카드 목록으로 문제 목록을 만들어 섞는다. 보기를 만들 수 없는 카드는 뺀다. */
/** 문제 형식 비율 % (설정, 20절). 뜻·병음 → 간화자 방향에만 쓴다. */
export interface QuestionFormats {
  example: number;
  write: number;
  /** 직접 쓰기로 낼 글자 하나의 최대 획수 (없으면 제한 없음). 획수를 모르는 글자는 막지 않는다 */
  maxStrokes?: number;
}
export const NO_FORMATS: QuestionFormats = { example: 0, write: 0 };
/** 손으로 써서 답할 수 있는 최대 글자 수 (퀴즈 칸을 가로로 4개까지) */
export const WRITE_MAX_CHARS = 4;

/** 쓰기 칸을 만들 글자 (한자만. 太~了 → 太, 了) */
/** 모든 글자가 최대 획수 이하인지 (12/6 정민: 글자 하나 기준) */
export function withinStrokes(chars: string[], max = Infinity): boolean {
  return chars.every((ch) => (strokeCount(ch) ?? 0) <= max);
}

export function writeChars(hanzi: string): string[] {
  return [...hanzi].filter((c) => /\p{Script=Han}/u.test(c));
}

/**
 * 예문에서 단어를 ＿로 바꾼다. 太~了처럼 ~로 나뉜 단어는 조각마다 차례로 바꾼다.
 * 단어 끝의 문장 부호(속담의 。)는 떼고 찾는다. 못 찾으면 null.
 */
export function blankSentence(sentence: string, hanzi: string): string | null {
  const core = hanzi.replace(/[。！？，、.!?,\s]+$/u, "");
  const parts = core
    .split(/[~～]/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;
  let out = sentence;
  let from = 0;
  for (const part of parts) {
    const i = out.indexOf(part, from);
    if (i < 0) return null;
    const blank = "＿".repeat([...part].length);
    out = out.slice(0, i) + blank + out.slice(i + part.length);
    from = i + blank.length;
  }
  return out;
}

/** 초기 단계(신규·학습 중·다시 학습 중) 카드인지. 예문 빈칸은 이때만 낸다. */
function isEarly(rec: CardRecord | undefined): boolean {
  return !rec?.card || rec.card.state !== CardState.Review;
}

function pickExample(word: Word, direction: Direction, rng: Rng): Question["example"] | undefined {
  const options = examplesOf(word)
    .map((ex) => {
      const sentence = blankSentence(ex.zh, word.hanzi);
      const hint = direction === "meaning_hanzi" ? ex.ko : ex.pinyin;
      return sentence && hint ? { sentence, hint } : null;
    })
    .filter((x): x is { sentence: string; hint: string } => x !== null);
  return options.length ? options[Math.floor(rng() * options.length)] : undefined;
}

export function makeQuestions(
  refs: CardRef[],
  allWords: Word[],
  rng: Rng = Math.random,
  useFakes = false,
  formats: QuestionFormats = NO_FORMATS,
): Question[] {
  const byId = new Map(allWords.map((w) => [w.id, w]));
  const questions: Question[] = [];
  for (const ref of refs) {
    const word = byId.get(ref.wordId);
    if (!word) continue;
    const toHanzi = DIRECTION_SIDES[ref.direction][1] === "hanzi";
    const rec = word.cards[ref.direction];
    const example = toHanzi && isEarly(rec) && rng() * 100 < formats.example ? pickExample(word, ref.direction, rng) : undefined;
    const chars = writeChars(word.hanzi);
    const write =
      toHanzi &&
      chars.length > 0 &&
      chars.length <= WRITE_MAX_CHARS &&
      withinStrokes(chars, formats.maxStrokes) &&
      rng() * 100 < formats.write;
    const made = makeChoices(word, ref.direction, allWords, rng, useFakes ? fakeCount(rec) : 0);
    // 쓰기 문제는 보기가 필요 없다 (다른 단어가 없어도 낼 수 있다)
    if (!made && !write) continue;
    const correct = made?.correct ?? word.hanzi;
    const prompt = sideText(word, DIRECTION_SIDES[ref.direction][0]);
    const q: Question = { type: "choice", ref, prompt, answers: [correct], correct, choices: write ? [] : made!.choices };
    if (example) q.example = example;
    if (write) q.write = true;
    questions.push(q);
  }
  return shuffle(questions, rng);
}

/** 채점: 고른 보기와 정답 글자 비교. 빈 답(넘기기)은 오답. */
export function grade(question: Question, answer: string): boolean {
  if (!answer.trim()) return false;
  return squash(answer) === squash(question.correct);
}

/** 오답은 항상 again. 정답은 기본 good, 사용자가 고른 평가가 있으면 그것. */
export function pickRating(correct: boolean, choice?: Rating | ""): Rating {
  if (!correct) return "again";
  if (choice === "again" || choice === "hard" || choice === "easy") return choice;
  return "good";
}

export function summarize(results: { correct: boolean }[]): { total: number; correct: number; wrong: number } {
  const correct = results.filter((r) => r.correct).length;
  return { total: results.length, correct, wrong: results.length - correct };
}

export interface NewSessionOptions {
  mode: "basic" | "new";
  directions: Direction[];
  now: Date;
  /** 출제 후보 단어 (필터·단원 퀴즈). 없으면 전체. 보기는 언제나 allWords에서 뽑는다. */
  candidates?: Word[];
  rng?: Rng;
  /** 가짜 보기 (설정, 18절) */
  fakes?: boolean;
  /** 예문 빈칸·직접 쓰기 비율 (설정, 20절) */
  formats?: QuestionFormats;
}

/**
 * 퀴즈 한 판을 시작한다. 낼 카드가 없으면 null.
 * 고른 카드의 오늘 출제 횟수를 올린 새 단어 목록과, 저장해야 할 카드 목록(asked)을 함께 돌려준다.
 */
export function newSession(
  allWords: Word[],
  { mode, directions, now, candidates, rng = Math.random, fakes = false, formats = NO_FORMATS }: NewSessionOptions,
): { session: Session; words: Word[]; asked: CardRef[] } | null {
  const picked = selectCards(candidates ?? allWords, mode, directions, now, undefined, rng);
  // 보기를 만들 수 없는 카드(오답 보기가 하나도 없음)는 출제하지 않고, 출제 횟수도 올리지 않는다
  const questions = makeQuestions(picked, allWords, rng, fakes, formats);
  if (questions.length === 0) return null;
  const refs = picked.filter((r) => questions.some((q) => q.ref.wordId === r.wordId && q.ref.direction === r.direction));
  const words = markAsked(allWords, refs, now);
  const session: Session = {
    directions,
    questions,
    index: 0,
    results: [],
    current: null,
    startedDate: todayKst(now),
  };
  return { session, words, asked: refs };
}

/**
 * 오답노트 퀴즈 한 판 (17절). 노트의 카드를 오답 많은 순으로 최대 15개, 각자 틀린 방향으로 낸다.
 * 하루 3회 제한에 세지 않으므로 출제 횟수를 올리지 않는다.
 */
export function newNoteSession(
  allWords: Word[],
  now: Date,
  rng: Rng = Math.random,
  fakes = false,
  formats: QuestionFormats = NO_FORMATS,
): Session | null {
  const refs = noteEntries(allWords).slice(0, NOTE_QUIZ_MAX).map((e) => e.ref);
  const questions = makeQuestions(refs, allWords, rng, fakes, formats);
  if (questions.length === 0) return null;
  return { directions: [], questions, index: 0, results: [], current: null, startedDate: todayKst(now), kind: "note" };
}

export function currentQuestion(session: Session): Question {
  return session.questions[session.index];
}

export function isFinished(session: Session): boolean {
  return session.index >= session.questions.length;
}

/** 지금 문제를 채점한다. 원본은 바꾸지 않는다. */
export function gradeCurrent(session: Session, answer: string): Session {
  return { ...session, current: { correct: grade(currentQuestion(session), answer), answer } };
}

/** 쓰기 문제 채점 결과를 넣는다 (인식은 화면에서 한다). answer는 인식된 글자, 넘기면 "". */
export function gradeWritten(session: Session, answer: string, correct: boolean): Session {
  return { ...session, current: { correct: answer.trim() !== "" && correct, answer } };
}

/**
 * 평가를 FSRS와 오답노트에 반영하고 다음 문제로 넘어간다. 오답은 항상 again.
 * 오답노트 퀴즈는 평가 버튼이 없다: 정답은 hard, 오답은 again.
 * 퀴즈 도중 단어가 지워졌으면 기록은 건너뛴다(saved = null).
 */
export function rateCurrent(
  session: Session,
  words: Word[],
  choice: Rating | "",
  now: Date,
  sensitivity: NoteSensitivity = DEFAULT_SENSITIVITY,
): { session: Session; words: Word[]; saved: { ref: CardRef; rec: CardRecord } | null } {
  const current = session.current;
  if (!current) throw new Error("채점하지 않은 문제는 평가할 수 없어요");
  const question = currentQuestion(session);
  const isNote = session.kind === "note";
  const rating: Rating = isNote ? (current.correct ? "hard" : "again") : pickRating(current.correct, choice);
  const miss = isNote ? !current.correct : isMiss(current.correct, rating, sensitivity);
  const word = words.find((w) => w.id === question.ref.wordId);
  let saved: { ref: CardRef; rec: CardRecord } | null = null;
  let nextWords = words;
  let nextDue = "-";
  if (word) {
    const before = word.cards[question.ref.direction];
    const rec = { ...applyRating(before, rating, now), note: recordAnswer(before.note, miss, now) };
    saved = { ref: question.ref, rec };
    nextWords = words.map((w) => (w.id === word.id ? { ...w, cards: { ...w.cards, [question.ref.direction]: rec } } : w));
    nextDue = nextDueText(rec, now);
  }
  const result: QuizResult = {
    ref: question.ref,
    hanzi: word?.hanzi ?? question.prompt,
    pinyin: word?.pinyin ?? "",
    meanings: word?.meanings ?? [],
    answer: current.answer,
    correct: current.correct,
    rating,
    nextDue,
  };
  return {
    session: { ...session, results: [...session.results, result], current: null, index: session.index + 1 },
    words: nextWords,
    saved,
  };
}

/** 이어서 풀 때: 아직 안 푼 문제 중 그사이 삭제된 단어의 문제를 뺀다. */
export function dropDeleted(session: Session, words: Word[]): Session {
  const ids = new Set(words.map((w) => w.id));
  const done = session.questions.slice(0, session.index);
  const keepCurrent = session.current !== null;
  const rest = session.questions.slice(session.index).filter((q, i) => (keepCurrent && i === 0) || ids.has(q.ref.wordId));
  return { ...session, questions: [...done, ...rest] };
}
