/**
 * 저장소와 주고받는 유일한 파일 (설계문서 13절).
 * 실제로는 Supabase를 쓰고, 개발 중 화면 확인용으로 NEXT_PUBLIC_FAKE_DB=1이면 브라우저 안의 가짜 저장소를 쓴다.
 */
import { cardFromJson, cardToJson, type FsrsCardJson } from "./fsrs";
import { createClient } from "./supabase/client";
import { DIRECTIONS, EMPTY_NOTE, type CardRecord, type Direction, type Example, type Rating, type Unit, type Word } from "./types";
import { mergeMeanings } from "./words";
import { createFakeDb } from "./db-fake";
import { FAKE_MODE } from "./fake-mode";

export class DbError extends Error {
  constructor(
    message: string,
    readonly kind: "duplicate" | "other" = "other",
  ) {
    super(message);
  }
}

export interface AddWordResult {
  status: "created" | "updated" | "unchanged";
  wordId: string;
  addedMeanings: string[];
}

export interface CardSave {
  wordId: string;
  direction: Direction;
  rec: CardRecord;
}

export interface Db {
  loadAll(): Promise<{ words: Word[]; units: Unit[] }>;
  addWord(hanzi: string, pinyin: string, meanings: string[], unitIds: string[]): Promise<AddWordResult>;
  updateWord(id: string, fields: { hanzi: string; pinyin: string; meanings: string[]; examples?: Example[] }): Promise<void>;
  deleteWord(id: string): Promise<void>;
  setWordUnits(wordId: string, unitIds: string[]): Promise<void>;
  createUnit(name: string): Promise<Unit>;
  renameUnit(id: string, name: string): Promise<void>;
  deleteUnit(id: string): Promise<void>;
  saveCards(list: CardSave[]): Promise<void>;
}

/** DB의 cards 행 → CardRecord */
export function recFromRow(row: {
  card: FsrsCardJson | null;
  asked_count: number;
  asked_date: string | null;
  last_rating: string | null;
  in_note?: boolean | null;
  wrong_count?: number | null;
  right_streak?: number | null;
  last_wrong_at?: string | null;
}): CardRecord {
  const card = row.card ? cardFromJson(row.card) : null;
  return {
    card,
    due: card ? card.due : null,
    askedCount: row.asked_count,
    askedDate: row.asked_date,
    lastRating: (row.last_rating as Rating | null) ?? null,
    note: {
      inNote: row.in_note ?? false,
      wrongCount: row.wrong_count ?? 0,
      rightStreak: row.right_streak ?? 0,
      lastWrongAt: row.last_wrong_at ?? null,
    },
  };
}

/** CardRecord → DB의 cards 칸 (card와 due를 항상 함께 채운다) */
export function recToRow(rec: CardRecord) {
  return {
    card: rec.card ? cardToJson(rec.card) : null,
    due: rec.card ? rec.card.due.toISOString() : null,
    asked_count: rec.askedCount,
    asked_date: rec.askedDate,
    last_rating: rec.lastRating,
    in_note: rec.note.inNote,
    wrong_count: rec.note.wrongCount,
    right_streak: rec.note.rightStreak,
    last_wrong_at: rec.note.lastWrongAt,
    updated_at: new Date().toISOString(),
  };
}

export function emptyCards(): Record<Direction, CardRecord> {
  return Object.fromEntries(
    DIRECTIONS.map((d) => [d, { card: null, due: null, askedCount: 0, askedDate: null, lastRating: null, note: { ...EMPTY_NOTE } }]),
  ) as Record<Direction, CardRecord>;
}

const PAGE = 1000;

type PageQuery<T> = (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

/** Supabase는 한 번에 최대 1000행이라 나눠서 모두 읽는다. */
async function fetchAll<T>(query: PageQuery<T>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await query(from, from + PAGE - 1);
    if (error) throw new DbError(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < PAGE) return rows;
  }
}

function fail(error: { message: string; code?: string } | null): void {
  if (!error) return;
  if (error.code === "23505") throw new DbError("이미 있는 단어예요.", "duplicate");
  throw new DbError(error.message);
}

function createSupabaseDb(): Db {
  const sb = createClient();
  type WordRow = { id: string; hanzi: string; pinyin: string; meanings: string[]; examples?: Example[] | null; created_at: string };
  const wordsQuery = (cols: string) => (a: number, b: number) =>
    sb.from("words").select(cols).order("created_at").order("id").range(a, b) as unknown as PromiseLike<{
      data: WordRow[] | null;
      error: { message: string } | null;
    }>;
  /** examples 칸(19절 마이그레이션)이 아직 없으면 그 칸 없이 다시 읽는다. */
  async function loadWords(): Promise<WordRow[]> {
    try {
      return await fetchAll<WordRow>(wordsQuery("id, hanzi, pinyin, meanings, examples, created_at"));
    } catch (err) {
      if (!(err instanceof DbError) || !err.message.includes("examples")) throw err;
      return fetchAll<WordRow>(wordsQuery("id, hanzi, pinyin, meanings, created_at"));
    }
  }
  return {
    async loadAll() {
      const [units, words, links, cards] = await Promise.all([
        fetchAll<{ id: string; name: string }>((a, b) =>
          sb.from("units").select("id, name").order("created_at").order("id").range(a, b),
        ),
        loadWords(),
        fetchAll<{ unit_id: string; word_id: string }>((a, b) =>
          sb.from("unit_words").select("unit_id, word_id").order("unit_id").order("word_id").range(a, b),
        ),
        fetchAll<{
          word_id: string;
          direction: Direction;
          card: FsrsCardJson | null;
          asked_count: number;
          asked_date: string | null;
          last_rating: string | null;
          in_note: boolean;
          wrong_count: number;
          right_streak: number;
          last_wrong_at: string | null;
        }>((a, b) =>
          sb
            .from("cards")
            .select("word_id, direction, card, asked_count, asked_date, last_rating, in_note, wrong_count, right_streak, last_wrong_at")
            .order("word_id")
            .order("direction")
            .range(a, b),
        ),
      ]);
      const unitOrder = new Map(units.map((u, i) => [u.id, i]));
      const unitIds = new Map<string, string[]>();
      for (const link of links) {
        if (!unitIds.has(link.word_id)) unitIds.set(link.word_id, []);
        unitIds.get(link.word_id)!.push(link.unit_id);
      }
      const cardMap = new Map<string, Record<Direction, CardRecord>>();
      for (const row of cards) {
        if (!cardMap.has(row.word_id)) cardMap.set(row.word_id, emptyCards());
        cardMap.get(row.word_id)![row.direction] = recFromRow(row);
      }
      return {
        units: units.map((u) => ({ id: u.id, name: u.name })),
        words: words.map((w) => ({
          id: w.id,
          hanzi: w.hanzi,
          pinyin: w.pinyin,
          meanings: w.meanings,
          examples: Array.isArray(w.examples) ? w.examples : [],
          createdAt: w.created_at,
          unitIds: (unitIds.get(w.id) ?? []).sort((a, b) => (unitOrder.get(a) ?? 0) - (unitOrder.get(b) ?? 0)),
          cards: cardMap.get(w.id) ?? emptyCards(),
        })),
      };
    },

    async addWord(hanzi, pinyin, meanings, unitIds) {
      const { data, error } = await sb.rpc("add_word", {
        p_hanzi: hanzi,
        p_pinyin: pinyin,
        p_meanings: meanings,
        p_unit_ids: unitIds,
      });
      fail(error);
      const r = data as { status: AddWordResult["status"]; word_id: string; added_meanings: string[] };
      return { status: r.status, wordId: r.word_id, addedMeanings: r.added_meanings };
    },

    async updateWord(id, fields) {
      const { error } = await sb.from("words").update(fields).eq("id", id);
      fail(error);
    },

    async deleteWord(id) {
      const { error } = await sb.from("words").delete().eq("id", id);
      fail(error);
    },

    async setWordUnits(wordId, unitIds) {
      const { error } = await sb.rpc("set_word_units", { p_word_id: wordId, p_unit_ids: unitIds });
      fail(error);
    },

    async createUnit(name) {
      const { data, error } = await sb.from("units").insert({ name }).select("id, name").single();
      if (error?.code === "23505") throw new DbError("같은 이름의 단원이 있어요.", "duplicate");
      fail(error);
      return data as Unit;
    },

    async renameUnit(id, name) {
      const { error } = await sb.from("units").update({ name }).eq("id", id);
      if (error?.code === "23505") throw new DbError("같은 이름의 단원이 있어요.", "duplicate");
      fail(error);
    },

    async deleteUnit(id) {
      const { error } = await sb.from("units").delete().eq("id", id);
      fail(error);
    },

    async saveCards(list) {
      if (list.length === 0) return;
      const rows = list.map((c) => ({ word_id: c.wordId, direction: c.direction, ...recToRow(c.rec) }));
      const { error } = await sb.from("cards").upsert(rows, { onConflict: "word_id,direction" });
      fail(error);
    },
  };
}

let instance: Db | null = null;

export function getDb(): Db {
  if (!instance) instance = FAKE_MODE ? createFakeDb() : createSupabaseDb();
  return instance;
}

export function saveCard(wordId: string, direction: Direction, rec: CardRecord): Promise<void> {
  return getDb().saveCards([{ wordId, direction, rec }]);
}

/** 내보내기 JSON (설계문서 12절). 화면이 가진 최신 목록으로 만든다. */
export function exportAll(words: Word[], units: Unit[], now = new Date()) {
  return {
    version: 1,
    exported_at: now.toISOString(),
    units: units.map((u) => ({ id: u.id, name: u.name })),
    words: words.map((w) => ({
      hanzi: w.hanzi,
      pinyin: w.pinyin,
      meanings: w.meanings,
      examples: w.examples,
      unit_ids: w.unitIds,
      cards: Object.fromEntries(
        DIRECTIONS.map((d) => {
          const row = recToRow(w.cards[d]);
          return [
            d,
            {
              card: row.card,
              due: row.due,
              asked_count: row.asked_count,
              asked_date: row.asked_date,
              last_rating: row.last_rating,
              in_note: row.in_note,
              wrong_count: row.wrong_count,
              right_streak: row.right_streak,
              last_wrong_at: row.last_wrong_at,
            },
          ];
        }),
      ),
    })),
  };
}

export { mergeMeanings };
