/**
 * 게시판 본문용 작은 마크다운 표시기 (2026-12-08). 외부 패키지 없이 React 요소로만 그려
 * 글에 HTML을 넣어도 그대로 글자로 보인다(스크립트가 실행되지 않음).
 * 지원: # 제목(1~3단계), 문단, 줄바꿈, - / 1. 목록, > 인용, ``` 코드 묶음, --- 가로줄,
 *       **굵게**, *기울임*, ~~취소선~~, `코드`, [글](https://주소).
 */
import { Fragment, type ReactNode } from "react";

type Block =
  | { kind: "h"; level: number; text: string }
  | { kind: "p"; text: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "quote"; text: string }
  | { kind: "code"; text: string }
  | { kind: "hr" };

function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^\s*$/.test(line)) {
      i++;
      continue;
    }
    if (/^\s*```/.test(line)) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^\s*```/.test(lines[i])) body.push(lines[i++]);
      i++;
      out.push({ kind: "code", text: body.join("\n") });
      continue;
    }
    const h = /^\s{0,3}(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      out.push({ kind: "h", level: Math.min(h[1].length, 3), text: h[2].replace(/\s*#+\s*$/, "") });
      i++;
      continue;
    }
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(line)) {
      out.push({ kind: "hr" });
      i++;
      continue;
    }
    if (/^\s{0,3}>/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && /^\s{0,3}>/.test(lines[i])) body.push(lines[i++].replace(/^\s{0,3}>\s?/, ""));
      out.push({ kind: "quote", text: body.join("\n") });
      continue;
    }
    const ulRe = /^\s*[-*+]\s+(.*)$/;
    const olRe = /^\s*\d+[.)]\s+(.*)$/;
    if (ulRe.test(line) || olRe.test(line)) {
      const re = ulRe.test(line) ? ulRe : olRe;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i])) items.push(re.exec(lines[i++])![1]);
      out.push({ kind: re === ulRe ? "ul" : "ol", items });
      continue;
    }
    const body: string[] = [];
    while (
      i < lines.length &&
      !/^\s*$/.test(lines[i]) &&
      !/^\s*```/.test(lines[i]) &&
      !/^\s{0,3}(#{1,6})\s/.test(lines[i]) &&
      !/^\s{0,3}>/.test(lines[i]) &&
      !ulRe.test(lines[i]) &&
      !olRe.test(lines[i])
    )
      body.push(lines[i++]);
    out.push({ kind: "p", text: body.join("\n") });
  }
  return out;
}

const INLINE = /(`[^`]+`)|(\*\*[^*]+\*\*|__[^_]+__)|(~~[^~]+~~)|(\*[^*\s][^*]*\*|_[^_\s][^_]*_)|(\[[^\]]+\]\([^)\s]+\))|(\n)/;

function inline(text: string, key = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  let rest = text;
  let n = 0;
  while (rest) {
    const m = INLINE.exec(rest);
    if (!m) {
      out.push(rest);
      break;
    }
    if (m.index > 0) out.push(rest.slice(0, m.index));
    const tok = m[0];
    const k = `${key}-${n++}`;
    if (m[1]) out.push(<code key={k}>{tok.slice(1, -1)}</code>);
    else if (m[2]) out.push(<strong key={k}>{inline(tok.slice(2, -2), k)}</strong>);
    else if (m[3]) out.push(<del key={k}>{inline(tok.slice(2, -2), k)}</del>);
    else if (m[4]) out.push(<em key={k}>{inline(tok.slice(1, -1), k)}</em>);
    else if (m[5]) {
      const lm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(tok)!;
      const href = lm[2];
      // http(s) 주소만 링크로 만든다 (javascript: 같은 것은 글자로 둔다)
      if (/^https?:\/\//i.test(href))
        out.push(
          <a key={k} href={href} target="_blank" rel="noopener noreferrer nofollow">
            {inline(lm[1], k)}
          </a>,
        );
      else out.push(tok);
    } else if (m[6]) out.push(<br key={k} />);
    rest = rest.slice(m.index + tok.length);
  }
  return out;
}

export default function Markdown({ text }: { text: string }) {
  const blocks = parseBlocks(text);
  return (
    <div className="md">
      {blocks.map((b, i) => {
        const k = `b${i}`;
        switch (b.kind) {
          case "h":
            return b.level === 1 ? <h2 key={k}>{inline(b.text, k)}</h2> : b.level === 2 ? <h3 key={k}>{inline(b.text, k)}</h3> : <h4 key={k}>{inline(b.text, k)}</h4>;
          case "p":
            return <p key={k}>{inline(b.text, k)}</p>;
          case "ul":
          case "ol": {
            const items = b.items.map((it, j) => <li key={j}>{inline(it, `${k}-${j}`)}</li>);
            return b.kind === "ul" ? <ul key={k}>{items}</ul> : <ol key={k}>{items}</ol>;
          }
          case "quote":
            return <blockquote key={k}>{inline(b.text, k)}</blockquote>;
          case "code":
            return (
              <pre key={k}>
                <code>{b.text}</code>
              </pre>
            );
          case "hr":
            return <hr key={k} />;
          default:
            return <Fragment key={k} />;
        }
      })}
    </div>
  );
}
