/**
 * 화면 확인용 가짜 저장소 (NEXT_PUBLIC_FAKE_DB=1일 때만). 브라우저 localStorage에 둔다.
 * add_word 등 DB 함수와 같은 규칙으로 동작한다. 실제 배포에서는 쓰지 않는다.
 */
import type { AddWordResult, CardSave, Db } from "./db";
import type { CardRecord, Direction, Unit, Word } from "./types";
import { DIRECTIONS, EMPTY_NOTE } from "./types";
import { cardFromJson, cardToJson, type FsrsCardJson } from "./fsrs";
import { mergeMeanings } from "./words";

type StoredRec = Omit<CardRecord, "card" | "due"> & { card: FsrsCardJson | null };
interface Stored {
  units: (Unit & { createdAt: string })[];
  words: (Omit<Word, "cards" | "unitIds"> & { cards: Record<Direction, StoredRec> })[];
  links: { unitId: string; wordId: string }[];
}

const KEY = "fakeDb";
let clock = 0;
const stamp = () => new Date(Date.now() + clock++).toISOString();
const uid = () => (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`);

function read(): Stored {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // 무시
  }
  return { units: [], words: [], links: [] };
}
function write(s: Stored) {
  window.localStorage.setItem(KEY, JSON.stringify(s));
}

class DupError extends Error {
  kind = "duplicate" as const;
}

export function createFakeDb(): Db {
  const wait = () => new Promise((r) => setTimeout(r, 30));
  return {
    async loadAll() {
      await wait();
      const s = read();
      return {
        units: s.units.map(({ id, name }) => ({ id, name })),
        words: s.words.map((w) => ({
          ...w,
          examples: w.examples ?? [],
          unitIds: s.units.filter((u) => s.links.some((l) => l.unitId === u.id && l.wordId === w.id)).map((u) => u.id),
          cards: Object.fromEntries(
            DIRECTIONS.map((d) => {
              const r = w.cards[d];
              const card = r.card ? cardFromJson(r.card) : null;
              return [d, { ...r, note: r.note ?? { ...EMPTY_NOTE }, card, due: card ? card.due : null }];
            }),
          ) as Record<Direction, CardRecord>,
        })),
      };
    },
    async addWord(hanzi, pinyin, meanings, unitIds): Promise<AddWordResult> {
      await wait();
      const s = read();
      let word = s.words.find((w) => w.hanzi === hanzi && w.pinyin === pinyin);
      let status: AddWordResult["status"];
      let added: string[];
      if (!word) {
        added = mergeMeanings([], meanings).meanings;
        const empty: StoredRec = { card: null, askedCount: 0, askedDate: null, lastRating: null, note: { ...EMPTY_NOTE } };
        word = {
          id: uid(),
          hanzi,
          pinyin,
          meanings: added,
          examples: [],
          createdAt: stamp(),
          cards: Object.fromEntries(DIRECTIONS.map((d) => [d, { ...empty }])) as Record<Direction, StoredRec>,
        };
        s.words.push(word);
        status = "created";
      } else {
        const merged = mergeMeanings(word.meanings, meanings);
        word.meanings = merged.meanings;
        added = merged.added;
        status = added.length ? "updated" : "unchanged";
      }
      for (const unitId of unitIds) {
        if (!s.links.some((l) => l.unitId === unitId && l.wordId === word!.id)) s.links.push({ unitId, wordId: word.id });
      }
      write(s);
      return { status, wordId: word.id, addedMeanings: added };
    },
    async updateWord(id, fields) {
      await wait();
      const s = read();
      if (s.words.some((w) => w.id !== id && w.hanzi === fields.hanzi && w.pinyin === fields.pinyin)) {
        throw new DupError("이미 있는 단어예요.");
      }
      const w = s.words.find((x) => x.id === id);
      if (w) Object.assign(w, fields);
      write(s);
    },
    async deleteWord(id) {
      await wait();
      const s = read();
      s.words = s.words.filter((w) => w.id !== id);
      s.links = s.links.filter((l) => l.wordId !== id);
      write(s);
    },
    async setWordUnits(wordId, unitIds) {
      await wait();
      const s = read();
      s.links = s.links.filter((l) => l.wordId !== wordId).concat(unitIds.map((unitId) => ({ unitId, wordId })));
      write(s);
    },
    async createUnit(name) {
      await wait();
      const s = read();
      if (s.units.some((u) => u.name === name)) throw new DupError("같은 이름의 단원이 있어요.");
      const unit = { id: uid(), name, createdAt: stamp() };
      s.units.push(unit);
      write(s);
      return { id: unit.id, name };
    },
    async renameUnit(id, name) {
      await wait();
      const s = read();
      if (s.units.some((u) => u.id !== id && u.name === name)) throw new DupError("같은 이름의 단원이 있어요.");
      const u = s.units.find((x) => x.id === id);
      if (u) u.name = name;
      write(s);
    },
    async deleteUnit(id) {
      await wait();
      const s = read();
      s.units = s.units.filter((u) => u.id !== id);
      s.links = s.links.filter((l) => l.unitId !== id);
      write(s);
    },
    async saveCards(list: CardSave[]) {
      await wait();
      const s = read();
      for (const { wordId, direction, rec } of list) {
        const w = s.words.find((x) => x.id === wordId);
        if (w) {
          w.cards[direction] = {
            card: rec.card ? cardToJson(rec.card) : null,
            askedCount: rec.askedCount,
            askedDate: rec.askedDate,
            lastRating: rec.lastRating,
            note: rec.note,
          };
        }
      }
      write(s);
    },
  };
}
