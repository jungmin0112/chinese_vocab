/**
 * 단어 입력 해석·검증, 검색, 정렬 (설계문서 4절, 13절). 순수 함수.
 * 영어 단어장 words.py의 규칙을 중국어 단어(간화자·병음·한글 뜻)에 맞게 옮긴 것.
 */
import { normalizePinyin, stripTones } from "./pinyin";
import type { Result, Word } from "./types";

/** 한글 뜻 비교용 형태. 모든 공백을 지워 '사과'와 '사 과'를 같은 뜻으로 본다. */
export function normalizeMeaning(text: string): string {
  return text.replace(/\s+/g, "");
}

/** 쉼표(전각 포함)로 나눈 뜻 목록. 빈 항목은 버린다. */
export function parseMeanings(raw: string): string[] {
  return raw
    .replace(/，/g, ",")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * 뜻 목록을 합친다. 띄어쓰기만 다른 같은 뜻과 빈 뜻은 한 번만 넣는다.
 * 반환: 합친 목록과 새로 들어간 뜻.
 */
export function mergeMeanings(existing: string[], incoming: string[]): { meanings: string[]; added: string[] } {
  const keys = new Set(existing.map(normalizeMeaning));
  const meanings = [...existing];
  const added: string[] = [];
  for (const raw of incoming) {
    const meaning = raw.trim();
    const key = normalizeMeaning(meaning);
    if (!key || keys.has(key)) continue;
    keys.add(key);
    meanings.push(meaning);
    added.push(meaning);
  }
  return { meanings, added };
}

/** 수정 패널용: 새 뜻 목록에서 중복·빈 뜻을 뺀 것. */
export function cleanMeanings(list: string[]): string[] {
  return mergeMeanings([], list).meanings;
}

const HAN = /\p{Script=Han}/u;
const HAN_OR_PUNCT = /^[\p{Script=Han}\p{P}\s]+$/u;

/** 한자가 하나 이상 있고, 나머지는 공백·문장부호뿐인지. */
export function isValidHanzi(text: string): boolean {
  return HAN.test(text) && HAN_OR_PUNCT.test(text);
}

/** 간화자 저장 형태: 공백을 모두 지운다 (중국어 단어에는 띄어쓰기가 없다). */
export function normalizeHanzi(text: string): string {
  return text.replace(/\s+/g, "");
}

export interface BulkEntry {
  hanzi: string;
  pinyin: string; // 저장 형식 (성조 기호)
  meanings: string[];
}

function splitSlash(raw: string): string[] {
  return raw
    .replace(/／/g, "/")
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean); // 끝에 붙은 / 때문에 생긴 빈 칸은 버린다
}

/**
 * 여러 단어를 한 번에 등록하는 입력을 (간화자, 병음, 뜻) 묶음으로 나눈다.
 * 단어는 `/`로, 한 단어의 여러 뜻은 쉼표로 나눈다. 같은 순서끼리 묶는다.
 * 하나라도 잘못되면 아무것도 등록하지 않도록 오류로 돌려준다.
 */
export function parseBulkInput(rawHanzi: string, rawPinyin: string, rawMeanings: string): Result<BulkEntry[]> {
  const hanziParts = splitSlash(rawHanzi);
  const pinyinParts = splitSlash(rawPinyin);
  const meaningParts = splitSlash(rawMeanings);

  if (hanziParts.length === 0) return { ok: false, error: "간화자를 입력해 주세요. 예: 你好" };
  for (const hanzi of hanziParts) {
    if (!isValidHanzi(hanzi)) return { ok: false, error: `[${hanzi}] 간화자에 한자가 없거나 다른 글자가 섞여 있어요.` };
  }
  if (hanziParts.length !== pinyinParts.length || hanziParts.length !== meaningParts.length) {
    return {
      ok: false,
      error:
        `간화자 ${hanziParts.length}개, 병음 ${pinyinParts.length}개, 뜻 ${meaningParts.length}개로 개수가 달라요. ` +
        "단어마다 / 로 나눠 같은 개수로 입력해 주세요.",
    };
  }

  const entries: BulkEntry[] = [];
  for (let i = 0; i < hanziParts.length; i++) {
    const hanzi = normalizeHanzi(hanziParts[i]);
    const pinyin = normalizePinyin(pinyinParts[i]);
    if (!pinyin.ok) return { ok: false, error: `[${hanzi}] ${pinyin.error}` };
    const meanings = cleanMeanings(parseMeanings(meaningParts[i]));
    if (meanings.length === 0) return { ok: false, error: `[${hanzi}] 뜻을 하나 이상 입력해 주세요.` };
    entries.push({ hanzi, pinyin: pinyin.value, meanings });
  }
  return { ok: true, value: entries };
}

/** 병음 검색용 형태: 성조와 띄어쓰기를 무시한다. */
function pinyinKey(text: string): string {
  return stripTones(text).replace(/[\s'’]/g, "");
}

/**
 * 간화자·병음(성조·띄어쓰기 무시)·한글 뜻(띄어쓰기 무시)에 검색어가 들어 있는 단어.
 * 검색어가 비어 있으면 빈 목록 (영어 단어장과 같음).
 */
export function searchWords<T extends Pick<Word, "hanzi" | "pinyin" | "meanings">>(words: T[], keyword: string): T[] {
  const hanziKey = normalizeHanzi(keyword);
  const pinKey = pinyinKey(keyword);
  const meaningKey = normalizeMeaning(keyword);
  if (!hanziKey && !pinKey && !meaningKey) return [];
  return words.filter(
    (word) =>
      (hanziKey && word.hanzi.includes(hanziKey)) ||
      (pinKey && pinyinKey(word.pinyin).includes(pinKey)) ||
      (meaningKey && word.meanings.some((m) => normalizeMeaning(m).includes(meaningKey))),
  );
}

/** 등록순 (먼저 등록한 단어가 위). 같은 시각이면 id 순으로 고정한다. */
export function sortWords<T extends Pick<Word, "createdAt" | "id">>(words: T[]): T[] {
  return [...words].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}
