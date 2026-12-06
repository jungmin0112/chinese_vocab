/**
 * 오답노트 (설계문서 17절). 카드(단어, 방향)마다 오답 횟수와 연속 정답 수를 기록한다. 순수 함수.
 * - 일반 퀴즈: 오답·넘기기는 언제나, 맞힌 뒤 고른 Again·Hard는 민감도 설정에 따라 노트에 넣는다.
 * - 같은 방향에서 2번 연속 맞히면 노트에서 빠진다. [빼기]로 직접 뺄 수도 있다.
 */
import { DIRECTIONS, type CardRef, type Direction, type Rating, type Word, type WrongNote } from "./types";

export const LEAVE_STREAK = 2; // 연속 정답 이 횟수면 노트에서 빠진다
export const NOTE_QUIZ_MAX = 15; // 오답노트 퀴즈 한 판의 최대 문제 수

/** 오답 처리 민감도. 오답·넘기기(빈 답이라 오답으로 채점)는 항상 포함이라 설정에 없다. */
export interface NoteSensitivity {
  again: boolean; // 맞혔지만 Again을 고름
  hard: boolean; // 맞혔지만 Hard를 고름
}

export const DEFAULT_SENSITIVITY: NoteSensitivity = { again: true, hard: false };

/** 일반 퀴즈의 한 답이 노트에 넣을 '틀림'인지. */
export function isMiss(correct: boolean, rating: Rating, s: NoteSensitivity): boolean {
  if (!correct) return true;
  if (rating === "again") return s.again;
  if (rating === "hard") return s.hard;
  return false;
}

/** 한 번의 답을 노트 기록에 반영한다. */
export function recordAnswer(note: WrongNote, miss: boolean, now: Date): WrongNote {
  if (miss) {
    return { inNote: true, wrongCount: note.wrongCount + 1, rightStreak: 0, lastWrongAt: now.toISOString() };
  }
  const streak = note.rightStreak + 1;
  if (note.inNote && streak >= LEAVE_STREAK) return { ...note, inNote: false, rightStreak: 0 };
  return { ...note, rightStreak: streak };
}

/** [빼기]: 노트에서 직접 뺀다. 오답 횟수는 남긴다. */
export function removeFromNote(note: WrongNote): WrongNote {
  return { ...note, inNote: false, rightStreak: 0 };
}

export interface NoteEntry {
  ref: CardRef;
  word: Word;
  wrongCount: number;
  lastWrongAt: string | null;
}

/** 노트에 든 카드. 오답 많은 순, 같으면 최근에 틀린 순. directions를 주면 그 방향만. */
export function noteEntries(words: Word[], directions: readonly Direction[] = DIRECTIONS): NoteEntry[] {
  const list: NoteEntry[] = [];
  for (const word of words) {
    for (const direction of directions) {
      const note = word.cards[direction].note;
      if (note.inNote) list.push({ ref: { wordId: word.id, direction }, word, wrongCount: note.wrongCount, lastWrongAt: note.lastWrongAt });
    }
  }
  return list.sort((a, b) => b.wrongCount - a.wrongCount || (b.lastWrongAt ?? "").localeCompare(a.lastWrongAt ?? ""));
}

/** 노트 표에 보일 단어 순서: 그 단어의 노트 카드 중 가장 앞선 순위. */
export function noteWords(words: Word[], directions: readonly Direction[]): Word[] {
  const seen = new Set<string>();
  const out: Word[] = [];
  for (const e of noteEntries(words, directions)) {
    if (!seen.has(e.word.id)) {
      seen.add(e.word.id);
      out.push(e.word);
    }
  }
  return out;
}
