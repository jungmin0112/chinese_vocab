import { describe, expect, it } from "vitest";
import { normalizePinyin, numberedToMarked, samePinyin, stripTones, syllableCount } from "@/lib/pinyin";
import { PINYIN_SYLLABLES } from "@/lib/pinyin-syllables";

const ok = (text: string) => {
  const r = normalizePinyin(text);
  if (!r.ok) throw new Error(r.error);
  return r.value;
};

describe("numberedToMarked: 성조 변환 표", () => {
  it.each([
    ["ni3", "nǐ"],
    ["ni3 hao3", "nǐ hǎo"],
    ["lv4", "lǜ"],
    ["nv3", "nǚ"],
    ["lve4", "lüè"],
    ["liu2", "liú"],
    ["dui4", "duì"],
    ["gou3", "gǒu"],
    ["xie4 xie5", "xiè xie"],
    ["ma", "ma"],
    ["zhuang1", "zhuāng"],
    ["er2", "ér"],
    ["shui3", "shuǐ"],
    ["jia1", "jiā"],
    ["xue2", "xué"],
  ])("%s → %s", (input, expected) => {
    expect(numberedToMarked(input)).toBe(expected);
  });
});

describe("normalizePinyin", () => {
  it("숫자와 기호 입력이 같은 저장 형식이 된다", () => {
    expect(ok("ni3 hao3")).toBe("nǐ hǎo");
    expect(ok("nǐ hǎo")).toBe("nǐ hǎo");
    expect(ok("Ni3  Hao3")).toBe("nǐ hǎo");
    expect(ok("  nǐ   hao3 ")).toBe("nǐ hǎo");
  });

  it("경성은 5 또는 숫자 없음", () => {
    expect(ok("xie4 xie5")).toBe("xiè xie");
    expect(ok("xie4 xie")).toBe("xiè xie");
  });

  it("v는 ü로 바꾼다", () => {
    expect(ok("lv4")).toBe("lǜ");
    expect(ok("nü3")).toBe("nǚ");
  });

  it("아포스트로피는 음절 구분으로 본다", () => {
    expect(ok("xi1'an1")).toBe("xī ān");
  });

  it("형식 오류는 어느 음절인지 알려 준다", () => {
    const r = normalizePinyin("ni3 hao3 xyz3");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("[xyz3]");
    expect(normalizePinyin("").ok).toBe(false);
    expect(normalizePinyin("ni33").ok).toBe(false);
    expect(normalizePinyin("n3i").ok).toBe(false);
    expect(normalizePinyin("nǐ3").ok).toBe(false); // 성조 두 번
    expect(normalizePinyin("你好").ok).toBe(false);
  });

  it("붙여 쓴 병음은 자동으로 나누지 않는다", () => {
    expect(normalizePinyin("ni3hao3").ok).toBe(false);
    expect(normalizePinyin("nihao").ok).toBe(false);
  });

  it("음절표: 대표 음절과 경계 음절은 통과", () => {
    for (const s of ["a", "o", "e", "ai", "zhi", "chi", "shi", "ri", "zi", "ci", "si", "yu", "yue", "lü", "nüe", "jiong", "xiong", "zhuang", "shuang", "er", "ei", "yo", "lo", "fiao", "den", "kei", "shei", "rua"]) {
      expect(normalizePinyin(s).ok, s).toBe(true);
    }
  });

  it("음절표에 없는 음절은 거부", () => {
    for (const s of ["xyz3", "bue", "jü", "fong", "gi", "zhia"]) {
      expect(normalizePinyin(s).ok, s).toBe(false);
    }
  });

  it("儿化 r과 감탄사 음절 허용", () => {
    expect(ok("hua1r")).toBe("huār");
    expect(ok("huar1")).toBe("huār");
    expect(ok("yi1 dian3r")).toBe("yī diǎnr");
    expect(ok("ng")).toBe("ng");
    expect(ok("ng2")).toBe("ńg");
    expect(ok("hm")).toBe("hm");
    expect(ok("m2")).toBe("ḿ");
    expect(normalizePinyin("xyzr").ok).toBe(false);
  });

  it("음절표는 400개 이상이다", () => {
    expect(PINYIN_SYLLABLES.size).toBeGreaterThanOrEqual(400);
  });
});

describe("samePinyin", () => {
  it("숫자 입력과 기호 입력을 같은 병음으로 본다", () => {
    expect(samePinyin("ni3 hao3", "nǐ hǎo")).toBe(true);
    expect(samePinyin("NI3 HAO3", "nǐ hǎo")).toBe(true);
  });
  it("성조가 다르면 다르다", () => {
    expect(samePinyin("ni2 hao3", "nǐ hǎo")).toBe(false);
    expect(samePinyin("ni hao", "nǐ hǎo")).toBe(false);
  });
  it("형식 오류는 같지 않다", () => {
    expect(samePinyin("xyz", "xyz")).toBe(false);
  });
});

describe("stripTones / syllableCount", () => {
  it("성조를 뗀다", () => {
    expect(stripTones("nǐ hǎo")).toBe("ni hao");
    expect(stripTones("ni3 hao3")).toBe("ni hao");
    expect(stripTones("lǜ")).toBe("lü");
    expect(stripTones("lv4")).toBe("lü");
  });
  it("음절 수", () => {
    expect(syllableCount("nǐ hǎo")).toBe(2);
    expect(syllableCount("xué")).toBe(1);
  });
});
