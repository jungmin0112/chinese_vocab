/**
 * 병음 변환·정규화·비교 (설계문서 4절, 13절). 순수 함수.
 *
 * 저장 형식: 소문자, 성조 기호, 음절 사이 한 칸. 예: "nǐ hǎo"
 */
import { PINYIN_SYLLABLES } from "./pinyin-syllables";
import type { Result } from "./types";

// 성조 번호 → 결합 문자 (NFC로 합치면 ā á ǎ à, ǖ ǘ ǚ ǜ, ń ň ǹ, ḿ 등이 된다)
const TONE_MARKS: Record<number, string> = { 1: "̄", 2: "́", 3: "̌", 4: "̀" };
const MARK_TO_TONE: Record<string, number> = { "̄": 1, "́": 2, "̌": 3, "̀": 4 };
const VOWELS = "aeiouü";

/** 성조 없는 음절(base)에 tone(1~4, 그 외는 경성)을 붙인다. */
function markSyllable(base: string, tone: number): string {
  const mark = TONE_MARKS[tone];
  if (!mark) return base;
  let index: number;
  if (base.includes("a")) index = base.indexOf("a");
  else if (base.includes("e")) index = base.indexOf("e");
  else if (base.includes("ou")) index = base.indexOf("o");
  else {
    index = -1;
    for (let i = base.length - 1; i >= 0; i--) {
      if (VOWELS.includes(base[i])) {
        index = i;
        break;
      }
    }
    // 모음이 없는 감탄사 음절(m, n, ng, hm, hng)은 첫 비음에 붙인다
    if (index < 0) index = Math.max(0, base.search(/[mn]/));
  }
  return (base.slice(0, index + 1) + mark + base.slice(index + 1)).normalize("NFC");
}

/** 음절표에 있는지. 儿化 r(예: huar)은 r을 뗀 음절이 표에 있으면 허용한다. */
function isKnownSyllable(base: string): boolean {
  if (PINYIN_SYLLABLES.has(base)) return true;
  return base.length > 1 && base.endsWith("r") && base !== "er" && PINYIN_SYLLABLES.has(base.slice(0, -1));
}

type Parsed = { base: string; tone: number };

/** 음절 하나를 (성조 뗀 형태, 성조)로 읽는다. 숫자 성조와 성조 기호를 모두 받는다. */
function parseSyllable(token: string): Parsed | null {
  let text = token.toLowerCase().replace(/v/g, "ü");
  let tone = 0;
  // 숫자 성조는 음절 끝(huar1) 또는 儿化 r 앞(hua1r)에 올 수 있다
  const numbered = text.match(/^([^\d]+)([1-5])(r?)$/);
  if (numbered) {
    text = numbered[1] + numbered[3];
    tone = Number(numbered[2]);
  }
  if (/\d/.test(text)) return null;
  // 성조 기호를 떼어 낸다. ü의 점(U+0308)은 남긴다.
  const decomposed = text.normalize("NFD");
  let base = "";
  for (const ch of decomposed) {
    const markTone = MARK_TO_TONE[ch];
    if (markTone) {
      if (tone !== 0) return null; // 성조가 두 번 들어감
      tone = markTone;
    } else {
      base += ch;
    }
  }
  base = base.normalize("NFC");
  if (!/^[a-zü]+$/.test(base)) return null;
  return { base, tone: tone === 5 ? 0 : tone };
}

function tokenize(text: string): string[] {
  return text
    .trim()
    .split(/[\s'’]+/)
    .filter(Boolean);
}

/** 숫자 성조를 성조 기호로 바꾼다. 예: "ni3 hao3" → "nǐ hǎo". 읽을 수 없는 음절은 그대로 둔다. */
export function numberedToMarked(text: string): string {
  return tokenize(text)
    .map((token) => {
      const parsed = parseSyllable(token);
      return parsed ? markSyllable(parsed.base, parsed.tone) : token;
    })
    .join(" ");
}

/**
 * 입력한 병음을 저장 형식으로 바꾼다. 숫자 성조·성조 기호 입력을 모두 받는다.
 * 음절표에 없는 음절이 있으면 어느 음절이 틀렸는지 알려 준다.
 */
export function normalizePinyin(text: string): Result<string> {
  const tokens = tokenize(text);
  if (tokens.length === 0) return { ok: false, error: "병음을 입력해 주세요. 예: ni3 hao3" };
  const out: string[] = [];
  for (const token of tokens) {
    const parsed = parseSyllable(token);
    if (!parsed) {
      return { ok: false, error: `[${token}] 병음 형식이 아니에요. 예: ni3 hao3, nǐ hǎo` };
    }
    if (!isKnownSyllable(parsed.base)) {
      return { ok: false, error: `[${token}] 병음 음절표에 없는 음절이에요. 음절 사이는 띄어 써 주세요.` };
    }
    out.push(markSyllable(parsed.base, parsed.tone));
  }
  return { ok: true, value: out.join(" ") };
}

/** 두 병음이 같은지 (주관식 채점용). 숫자 입력과 기호 입력을 같은 병음으로 본다. */
export function samePinyin(a: string, b: string): boolean {
  const x = normalizePinyin(a);
  const y = normalizePinyin(b);
  return x.ok && y.ok && x.value === y.value;
}

/** 성조를 뗀 형태 (검색용). 숫자 성조와 성조 기호를 모두 지우고, v는 ü로 본다. */
export function stripTones(text: string): string {
  return text
    .toLowerCase()
    .replace(/v/g, "ü")
    .normalize("NFD")
    .replace(/[̀́̌̄]/g, "")
    .normalize("NFC")
    .replace(/[1-5]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** 음절 수 (객관식 병음 보기 고르기용). */
export function syllableCount(pinyin: string): number {
  return tokenize(pinyin).length;
}

/**
 * 성조만 바꾼 가짜 병음 (설계문서 18절). 음절 하나를 골라 성조를 다른 것(1~4성, 경성)으로 바꾼다.
 * 정답과 exclude에 든 것은 내지 않는다. 읽을 수 없는 음절(문장 부호 등)은 건드리지 않는다.
 */
export function toneVariants(pinyin: string, count: number, rng: () => number = Math.random, exclude: Iterable<string> = []): string[] {
  const tokens = tokenize(pinyin);
  const parsed = tokens.map(parseSyllable);
  const slots = parsed.map((p, i) => (p ? i : -1)).filter((i) => i >= 0);
  if (slots.length === 0 || count <= 0) return [];
  // 가능한 모든 가짜: 음절 하나의 성조만 다른 것
  const all: string[] = [];
  for (const i of slots) {
    for (const tone of [1, 2, 3, 4, 0]) {
      if (tone === parsed[i]!.tone) continue;
      const out = tokens.map((t, j) => (j === i ? markSyllable(parsed[i]!.base, tone) : parsed[j] ? markSyllable(parsed[j]!.base, parsed[j]!.tone) : t));
      all.push(out.join(" "));
    }
  }
  const correct = tokens.map((t, j) => (parsed[j] ? markSyllable(parsed[j]!.base, parsed[j]!.tone) : t)).join(" ");
  const skip = new Set([correct, ...exclude]);
  const pool = [...new Set(all)].filter((v) => !skip.has(v));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

/**
 * 문장 병음 (예문용). 숫자 성조를 성조 기호로 바꾸고, 문장 부호와 띄어쓰기는 그대로 둔다.
 * 예: "ni3 hao3, wo3 shi4 xue2 sheng5." → "nǐ hǎo, wǒ shì xué sheng."
 */
export function sentencePinyin(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .map((token) => {
      const m = token.match(/^([^\p{L}\d]*)([\p{L}\d]+)([^\p{L}\d]*)$/u);
      if (!m) return token;
      const parsed = parseSyllable(m[2]);
      return m[1] + (parsed ? markSyllable(parsed.base, parsed.tone) : m[2]) + m[3];
    })
    .join(" ");
}
