/** 단어 카드 (설계문서 19절): 문장 병음, 기본 예문, 획순 자료. */
import { existsSync } from "fs";
import { describe, expect, it } from "vitest";
import { sentencePinyin } from "@/lib/pinyin";
import { RECOMMENDED_WORDS } from "@/lib/recommended-words";
import { examplesOf, WORD_EXAMPLES } from "@/lib/word-examples";
import { strokeChars } from "@/components/stroke-order";

describe("문장 병음", () => {
  it("숫자 성조를 기호로 바꾸고 문장 부호는 둔다", () => {
    expect(sentencePinyin("ni3 hao3, wo3 shi4 xue2 sheng5.")).toBe("nǐ hǎo, wǒ shì xué sheng.");
    expect(sentencePinyin("zher4 mai4 qi2 pao2 ma5?")).toBe("zhèr mài qí páo ma?");
    expect(sentencePinyin("lv4 se4")).toBe("lǜ sè");
  });
  it("이미 기호로 쓴 병음은 그대로", () => {
    expect(sentencePinyin("nǐ hǎo!")).toBe("nǐ hǎo!");
  });
});

describe("기본 예문", () => {
  it("추천 단어 102개 모두 예문이 있고, 병음에 숫자가 없다", () => {
    for (const [, hanzi] of RECOMMENDED_WORDS) {
      const list = WORD_EXAMPLES[hanzi];
      expect(list?.length, hanzi).toBeGreaterThan(0);
      for (const ex of list) {
        expect(ex.zh && ex.pinyin && ex.ko, hanzi).toBeTruthy();
        expect(/\d/.test(ex.pinyin), ex.pinyin).toBe(false);
      }
    }
  });
  it("사용자 예문이 있으면 그것을, 없으면 기본 예문을", () => {
    const mine = [{ zh: "我买了旗袍。", pinyin: "", ko: "" }];
    expect(examplesOf({ hanzi: "旗袍", examples: mine })).toEqual(mine);
    expect(examplesOf({ hanzi: "旗袍", examples: [] })).toEqual(WORD_EXAMPLES["旗袍"]);
    expect(examplesOf({ hanzi: "猫", examples: [] })).toEqual([]);
  });
});

describe("획순 자료", () => {
  it("한자만 칸을 만든다", () => {
    expect(strokeChars("太~了")).toEqual(["太", "了"]);
    expect(strokeChars("说曹操，曹操就到。")).toHaveLength(7);
  });
  it("추천 단어의 글자는 모두 앱에 획순 파일이 있다", () => {
    for (const [, hanzi] of RECOMMENDED_WORDS) {
      for (const c of strokeChars(hanzi)) {
        expect(existsSync(`public/strokes/${c.codePointAt(0)!.toString(16)}.json`), c).toBe(true);
      }
    }
  });
});
