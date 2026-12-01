/**
 * 퀴즈: 단원 필터, 문제·보기 만들기, 채점, 한 판의 진행 (설계문서 5절, 13절). 순수 함수.
 * 영어 단어장 quiz.py를 카드(단어, 방향) 단위와 3방향 문제로 옮긴 것.
 */
import { samePinyin, syllableCount } from "./pinyin";
import { applyRating, markAsked, nextDueText, selectCards, todayKst, type Rng } from "./review";
import type { CardRecord, CardRef, Direction, Rating, UnitFilter, Word } from "./types";
import { normalizeMeaning } from "./words";

export const CHOICE_COUNT = 4; // 객관식 보기 개수

export const DIRECTION_LABELS: Record<Direction, string> = {
  pinyin_meaning: "병음 → 뜻",
  hanzi_meaning: "간화자 → 뜻",
  hanzi_pinyin: "간화자 → 병음",
};

export type Question =
  | { type: "choice"; ref: CardRef; prompt: string; correct: string; choices: string[]; answers: string[] }
  | { type: "short"; ref: CardRef; prompt: string; answers: string[] };
// prompt: hanzi_meaning, hanzi_pinyin이면 간화자, pinyin_meaning이면 병음
// answers: hanzi_meaning, pinyin_meaning이면 한글 뜻 목록, hanzi_pinyin이면 [병음]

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
}

const asksPinyin = (direction: Direction) => direction === "hanzi_pinyin";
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

/** 등록된 단어가 보기 개수 이상이면 객관식, 아니면 주관식. */
export function chooseMode(totalWords: number): "choice" | "short" {
  return totalWords >= CHOICE_COUNT ? "choice" : "short";
}

/**
 * 객관식 보기 4개를 만든다. 오답 보기는 등록된 전체 단어에서 뽑고, 정답과 같은 뜻·병음은 뺀다.
 * 병음 보기는 정답과 음절 수가 같은 것을 먼저 뽑는다. 오답을 3개 못 채우면 null(주관식으로 낸다).
 */
export function makeChoices(
  word: Word,
  direction: Direction,
  allWords: Word[],
  rng: Rng = Math.random,
): { correct: string; choices: string[] } | null {
  const others = allWords.filter((w) => w.id !== word.id);
  let correct: string;
  let used: Set<string>;
  let pool: string[];
  if (asksPinyin(direction)) {
    correct = word.pinyin;
    used = new Set([squash(correct)]);
    const count = syllableCount(correct);
    const same = shuffle(others.filter((w) => syllableCount(w.pinyin) === count).map((w) => w.pinyin), rng);
    const rest = shuffle(others.filter((w) => syllableCount(w.pinyin) !== count).map((w) => w.pinyin), rng);
    pool = [...same, ...rest];
  } else {
    correct = word.meanings[Math.floor(rng() * word.meanings.length)];
    used = new Set(word.meanings.map(normalizeMeaning));
    pool = shuffle(others.flatMap((w) => w.meanings), rng);
  }
  const wrong: string[] = [];
  for (const option of pool) {
    const key = asksPinyin(direction) ? squash(option) : normalizeMeaning(option);
    if (used.has(key)) continue;
    used.add(key);
    wrong.push(option);
    if (wrong.length === CHOICE_COUNT - 1) break;
  }
  if (wrong.length < CHOICE_COUNT - 1) return null;
  return { correct, choices: shuffle([...wrong, correct], rng) };
}

/** 카드 목록으로 문제 목록을 만들어 섞는다. 등록된 전체 단어 수로 객관식·주관식을 정한다. */
export function makeQuestions(refs: CardRef[], allWords: Word[], rng: Rng = Math.random): Question[] {
  const byId = new Map(allWords.map((w) => [w.id, w]));
  const mode = chooseMode(allWords.length);
  const questions: Question[] = [];
  for (const ref of refs) {
    const word = byId.get(ref.wordId);
    if (!word) continue;
    const prompt = ref.direction === "pinyin_meaning" ? word.pinyin : word.hanzi;
    const answers = asksPinyin(ref.direction) ? [word.pinyin] : [...word.meanings];
    const made = mode === "choice" ? makeChoices(word, ref.direction, allWords, rng) : null;
    questions.push(
      made
        ? { type: "choice", ref, prompt, answers, correct: made.correct, choices: made.choices }
        : { type: "short", ref, prompt, answers },
    );
  }
  return shuffle(questions, rng);
}

/**
 * 채점. 객관식은 고른 보기 글자 비교, 주관식 뜻은 띄어쓰기 무시 비교,
 * 주관식 병음은 성조까지 같아야 하고 숫자 입력도 같은 병음으로 본다. 빈 답은 오답.
 */
export function grade(question: Question, answer: string): boolean {
  if (!answer.trim()) return false;
  if (question.type === "choice") return squash(answer) === squash(question.correct);
  if (asksPinyin(question.ref.direction)) return question.answers.some((a) => samePinyin(a, answer));
  const typed = normalizeMeaning(answer);
  return question.answers.some((a) => normalizeMeaning(a) === typed);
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
}

/**
 * 퀴즈 한 판을 시작한다. 낼 카드가 없으면 null.
 * 고른 카드의 오늘 출제 횟수를 올린 새 단어 목록과, 저장해야 할 카드 목록(asked)을 함께 돌려준다.
 */
export function newSession(
  allWords: Word[],
  { mode, directions, now, candidates, rng = Math.random }: NewSessionOptions,
): { session: Session; words: Word[]; asked: CardRef[] } | null {
  const refs = selectCards(candidates ?? allWords, mode, directions, now, undefined, rng);
  if (refs.length === 0) return null;
  const words = markAsked(allWords, refs, now);
  const session: Session = {
    directions,
    questions: makeQuestions(refs, words, rng),
    index: 0,
    results: [],
    current: null,
    startedDate: todayKst(now),
  };
  return { session, words, asked: refs };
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

/**
 * 평가를 FSRS에 반영하고 다음 문제로 넘어간다. 오답은 항상 again.
 * 퀴즈 도중 단어가 지워졌으면 기록은 건너뛴다(saved = null).
 */
export function rateCurrent(
  session: Session,
  words: Word[],
  choice: Rating | "",
  now: Date,
): { session: Session; words: Word[]; saved: { ref: CardRef; rec: CardRecord } | null } {
  const current = session.current;
  if (!current) throw new Error("채점하지 않은 문제는 평가할 수 없어요");
  const question = currentQuestion(session);
  const rating = pickRating(current.correct, choice);
  const word = words.find((w) => w.id === question.ref.wordId);
  let saved: { ref: CardRef; rec: CardRecord } | null = null;
  let nextWords = words;
  let nextDue = "-";
  if (word) {
    const rec = applyRating(word.cards[question.ref.direction], rating, now);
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
