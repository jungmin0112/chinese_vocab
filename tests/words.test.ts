import { describe, expect, it } from "vitest";
import {
  cleanMeanings,
  isValidHanzi,
  mergeMeanings,
  normalizeMeaning,
  parseBulkInput,
  parseMeanings,
  searchWords,
  sortWords,
} from "@/lib/words";

const parsed = (h: string, p: string, m: string) => {
  const r = parseBulkInput(h, p, m);
  if (!r.ok) throw new Error(r.error);
  return r.value;
};
const error = (h: string, p: string, m: string) => {
  const r = parseBulkInput(h, p, m);
  if (r.ok) throw new Error("오류여야 함");
  return r.error;
};

describe("뜻 처리 (영어 단어장 words.py와 같은 규칙)", () => {
  it("띄어쓰기를 무시하고 비교한다", () => {
    expect(normalizeMeaning("사 과")).toBe("사과");
  });

  it("쉼표(전각 포함)로 나누고 빈 항목은 버린다", () => {
    expect(parseMeanings("사과, 사과나무 열매")).toEqual(["사과", "사과나무 열매"]);
    expect(parseMeanings("사과，능금, ,")).toEqual(["사과", "능금"]);
  });

  it("같은 단어에는 새 뜻만 보탠다 (중복 뜻, 띄어쓰기 무시)", () => {
    const r = mergeMeanings(["사과"], ["사 과", "애플"]);
    expect(r.added).toEqual(["애플"]);
    expect(r.meanings).toEqual(["사과", "애플"]);
  });

  it("이번에 입력한 뜻끼리 겹쳐도 한 번만", () => {
    expect(cleanMeanings(["사과", "애플", "사 과"])).toEqual(["사과", "애플"]);
    expect(cleanMeanings([" "])).toEqual([]);
  });
});

describe("isValidHanzi", () => {
  it("한자가 하나 이상, 나머지는 공백·문장부호만", () => {
    expect(isValidHanzi("你好")).toBe(true);
    expect(isValidHanzi("你好！")).toBe(true);
    expect(isValidHanzi("一…一")).toBe(true);
    expect(isValidHanzi("")).toBe(false);
    expect(isValidHanzi("！")).toBe(false);
    expect(isValidHanzi("ni hao")).toBe(false);
    expect(isValidHanzi("你a")).toBe(false);
    expect(isValidHanzi("안녕")).toBe(false);
  });
});

describe("parseBulkInput (일괄 등록)", () => {
  it("같은 순서끼리 묶고 병음은 성조 기호로 바꾼다", () => {
    expect(parsed("你好/ 谢谢", "ni3 hao3/ xie4 xie5", "안녕하세요/ 고맙습니다, 감사합니다")).toEqual([
      { hanzi: "你好", pinyin: "nǐ hǎo", meanings: ["안녕하세요"] },
      { hanzi: "谢谢", pinyin: "xiè xie", meanings: ["고맙습니다", "감사합니다"] },
    ]);
  });

  it("단어 하나도 된다, 전각 / 도 된다", () => {
    expect(parsed("学习", "xue2 xi2", "공부하다")).toHaveLength(1);
    expect(parsed("你好／谢谢", "ni3 hao3／xie4 xie5", "안녕／고마워")).toHaveLength(2);
  });

  it("끝에 붙은 / 는 무시한다", () => {
    expect(parsed("你好/ 谢谢/", "ni3 hao3/ xie4 xie5/", "안녕/ 고마워/")).toHaveLength(2);
  });

  it("간화자 안의 공백은 지운다", () => {
    expect(parsed("你 好", "ni3 hao3", "안녕")[0].hanzi).toBe("你好");
  });

  it("세 칸의 개수가 다르면 오류", () => {
    expect(error("你好/ 谢谢", "ni3 hao3", "안녕/ 고마워")).toContain("개수");
    expect(error("你好/ 谢谢", "ni3 hao3/ xie4 xie5", "안녕")).toContain("개수");
  });

  it("한자 없음, 빈 입력은 오류", () => {
    expect(error("", "ni3", "너")).toContain("간화자");
    expect(error("你好/ abc", "ni3 hao3/ a", "안녕/ 에이")).toContain("[abc]");
  });

  it("병음 형식 오류는 어느 단어·음절인지 알려 준다", () => {
    const e = error("你好/ 谢谢", "ni3 hao3/ xyz3", "안녕/ 고마워");
    expect(e).toContain("[谢谢]");
    expect(e).toContain("[xyz3]");
  });

  it("뜻이 비어 있으면 오류", () => {
    expect(error("你好/ 谢谢", "ni3 hao3/ xie4 xie5", "안녕/ ,")).toContain("뜻");
  });

  it("같은 뜻을 두 번 쓰면 한 번만", () => {
    expect(parsed("你好", "ni3 hao3", "안녕, 안 녕")[0].meanings).toEqual(["안녕"]);
  });
});

describe("searchWords / sortWords", () => {
  const list = [
    { id: "1", hanzi: "你好", pinyin: "nǐ hǎo", meanings: ["안녕하세요"], createdAt: "2026-12-01T01:00:00Z" },
    { id: "2", hanzi: "绿", pinyin: "lǜ", meanings: ["초록 색"], createdAt: "2026-12-01T00:00:00Z" },
    { id: "3", hanzi: "学习", pinyin: "xué xí", meanings: ["공부하다"], createdAt: "2026-12-01T02:00:00Z" },
  ];
  const ids = (r: { id: string }[]) => r.map((w) => w.id);

  it("간화자로 찾는다", () => {
    expect(ids(searchWords(list, "学"))).toEqual(["3"]);
  });
  it("병음은 성조·띄어쓰기를 무시한다", () => {
    expect(ids(searchWords(list, "hao"))).toEqual(["1"]);
    expect(ids(searchWords(list, "nihao"))).toEqual(["1"]);
    expect(ids(searchWords(list, "ni3 hao3"))).toEqual(["1"]);
    expect(ids(searchWords(list, "lv"))).toEqual(["2"]);
  });
  it("뜻은 띄어쓰기를 무시한다", () => {
    expect(ids(searchWords(list, "초록색"))).toEqual(["2"]);
    expect(ids(searchWords(list, "공부"))).toEqual(["3"]);
  });
  it("빈 검색어는 빈 목록", () => {
    expect(searchWords(list, "  ")).toEqual([]);
  });
  it("등록순으로 정렬한다", () => {
    expect(ids(sortWords(list))).toEqual(["2", "1", "3"]);
  });
});
