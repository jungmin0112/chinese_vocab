import { describe, expect, it } from "vitest";
import { importRecommended, RECOMMENDED_WORDS, recommendedUnitNames, type ImportDeps } from "@/lib/recommended-words";
import { normalizePinyin } from "@/lib/pinyin";


/** add_word처럼 (간화자, 병음)이 같으면 새 뜻만 보태는 가짜 저장소 */
function memoryDeps(units: { id: string; name: string }[] = []) {
  const words = new Map<string, { meanings: string[]; unitIds: Set<string> }>();
  let seq = 0;
  const deps: ImportDeps = {
    units,
    createUnit: async (name) => ({ id: `u${++seq}`, name }),
    addWord: async (hanzi, pinyin, meanings, unitIds) => {
      const key = `${hanzi}|${pinyin}`;
      const w = words.get(key);
      if (!w) {
        words.set(key, { meanings: [...meanings], unitIds: new Set(unitIds) });
        return { status: "created", wordId: key, addedMeanings: meanings };
      }
      unitIds.forEach((u) => w.unitIds.add(u));
      const added = meanings.filter((m) => !w.meanings.includes(m));
      w.meanings.push(...added);
      return { status: added.length ? "updated" : "unchanged", wordId: key, addedMeanings: added };
    },
  };
  return { deps, words };
}

describe("추천 단어 목록", () => {
  it("102개, 단원 7개, 중복 없음", () => {
    expect(RECOMMENDED_WORDS).toHaveLength(102);
    expect(recommendedUnitNames()).toEqual(["3과", "4과", "8과", "9과", "10과", "11과", "12과"]);
    const keys = RECOMMENDED_WORDS.map(([, h, p]) => `${h}|${p}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("병음은 이미 성조 기호 형식, 뜻은 비어 있지 않음 (간화자는 DB에 있는 그대로라 太~了 같은 기호도 둠)", () => {
    for (const [, , pinyin, meanings] of RECOMMENDED_WORDS) {
      expect(normalizePinyin(pinyin)).toEqual({ ok: true, value: pinyin });
      expect(meanings.length).toBeGreaterThan(0);
    }
  });
});

describe("추천 단어 받기", () => {
  it("빈 단어장: 단원 7개를 만들고 102개를 새로 넣는다", async () => {
    const { deps, words } = memoryDeps();
    const r = await importRecommended(deps);
    expect(r).toEqual({ created: 102, updated: 0, unchanged: 0, unitsCreated: 7 });
    expect(words.size).toBe(102);
  });
  it("같은 이름 단원이 있으면 새로 만들지 않고 그 단원에 넣는다", async () => {
    const { deps, words } = memoryDeps([{ id: "mine3", name: "3과" }]);
    const r = await importRecommended(deps);
    expect(r.unitsCreated).toBe(6);
    expect([...words.get("几|jǐ")!.unitIds]).toEqual(["mine3"]);
  });
  it("두 번 받아도 단어가 늘지 않는다", async () => {
    const { deps, words } = memoryDeps();
    await importRecommended(deps);
    deps.units = [];
    const again = await importRecommended({ ...deps, units: recommendedUnitNames().map((n, i) => ({ id: `x${i}`, name: n })) });
    expect(again).toMatchObject({ created: 0, unchanged: 102, unitsCreated: 0 });
    expect(words.size).toBe(102);
  });
  it("진행 상황을 알린다", async () => {
    const { deps } = memoryDeps();
    const seen: number[] = [];
    await importRecommended({ ...deps, onProgress: (d) => seen.push(d) });
    expect(seen.at(-1)).toBe(102);
  });
});
