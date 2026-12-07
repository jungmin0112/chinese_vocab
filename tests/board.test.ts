import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Markdown from "@/components/markdown";
import { avatarText, formatDateTime, plainPreview } from "@/lib/board";

const html = (md: string) => renderToStaticMarkup(createElement(Markdown, { text: md }));

describe("게시판 마크다운", () => {
  it("# 은 큰 제목, **굵게**, 목록", () => {
    const out = html("# 제목\n본문 **굵게**\n\n- 하나\n- 둘");
    expect(out).toContain("<h2>제목</h2>");
    expect(out).toContain("<strong>굵게</strong>");
    expect(out).toContain("<ul><li>하나</li><li>둘</li></ul>");
  });
  it("HTML은 글자로 보이고 javascript: 링크는 만들지 않는다", () => {
    const out = html('<script>alert(1)</script> [x](javascript:alert(1)) [y](https://a.com)');
    expect(out).not.toContain("<script>");
    expect(out).not.toContain('href="javascript');
    expect(out).toContain('href="https://a.com"');
  });
});

describe("게시판 도우미", () => {
  it("미리보기는 기호를 뺀다", () => {
    expect(plainPreview("# 증상\n**지우기**를 눌러도\n- 기기")).toBe("증상 지우기를 눌러도 기기");
  });
  it("아바타 글자", () => {
    expect(avatarText("ju")).toBe("Ju");
    expect(avatarText("")).toBe("?");
  });
  it("작성 일시는 한국 시간", () => {
    expect(formatDateTime("2026-12-07T23:26:02Z")).toBe("2026.12.08 08:26");
  });
});
