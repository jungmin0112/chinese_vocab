"use client";

/** 단어 등록(일괄)·수정 패널 (설계문서 4절, 14절). 오류는 패널 안에 보여 준다. */
import { useState } from "react";
import { errorText, useApp } from "@/components/app-context";
import UnitToggles from "@/components/unit-toggles";
import { getDb } from "@/lib/db";
import { normalizePinyin, sentencePinyin } from "@/lib/pinyin";
import type { Example, Word } from "@/lib/types";
import { WORD_EXAMPLES } from "@/lib/word-examples";
import { cleanMeanings, isValidHanzi, normalizeHanzi, parseBulkInput, parseMeanings } from "@/lib/words";

export function AddPanel({ onClose }: { onClose: () => void }) {
  const { units, reload } = useApp();
  const [hanzi, setHanzi] = useState("");
  const [pinyin, setPinyin] = useState("");
  const [meanings, setMeanings] = useState("");
  const [unitIds, setUnitIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const parsed = parseBulkInput(hanzi, pinyin, meanings);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setBusy(true);
    setError(null);
    const count = { created: 0, updated: 0, unchanged: 0 };
    let done = 0;
    try {
      for (const entry of parsed.value) {
        const r = await getDb().addWord(entry.hanzi, entry.pinyin, entry.meanings, unitIds);
        count[r.status]++;
        done++;
      }
      setHanzi("");
      setPinyin("");
      setMeanings("");
    } catch (err) {
      setError(`${done}개까지 저장했어요. ${errorText(err)}`);
    }
    await reload();
    setBusy(false);
    const parts = [`새 단어 ${count.created}개`];
    if (count.updated) parts.push(`뜻 추가 ${count.updated}개`);
    if (count.unchanged) parts.push(`이미 있음 ${count.unchanged}개`);
    if (done > 0) setNotice(parts.join(", "));
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h3>단어 등록</h3>
      <p className="muted small">여러 단어는 / 로, 한 단어의 여러 뜻은 쉼표로 나눠요.</p>
      <label>간화자</label>
      <input value={hanzi} onChange={(e) => setHanzi(e.target.value)} placeholder="你好 / 谢谢" />
      <label>병음</label>
      <input
        value={pinyin}
        onChange={(e) => setPinyin(e.target.value)}
        placeholder="ni3 hao3 / xie4 xie5"
        autoCapitalize="off"
        autoComplete="off"
      />
      <label>한글 뜻</label>
      <input value={meanings} onChange={(e) => setMeanings(e.target.value)} placeholder="안녕하세요 / 감사합니다, 고마워요" />
      <label>단원</label>
      <UnitToggles units={units} selected={unitIds} onChange={setUnitIds} />
      {error && <div className="error">{error}</div>}
      {notice && <div className="notice">{notice}</div>}
      <div className="btn-row">
        <button type="submit" className="primary" disabled={busy}>
          등록
        </button>
        <button type="button" onClick={onClose}>
          닫기
        </button>
      </div>
    </form>
  );
}

export function EditPanel({ word, onClose }: { word: Word; onClose: () => void }) {
  const { units, setWords, reload } = useApp();
  const [hanzi, setHanzi] = useState(word.hanzi);
  const [pinyin, setPinyin] = useState(word.pinyin);
  const [meanings, setMeanings] = useState(word.meanings.join(", "));
  const [unitIds, setUnitIds] = useState<string[]>(word.unitIds);
  const [examples, setExamples] = useState<Example[]>(() =>
    [0, 1].map((i) => word.examples[i] ?? { zh: "", pinyin: "", ko: "" }),
  );
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const builtIn = (WORD_EXAMPLES[word.hanzi] ?? []).length > 0;

  function setExample(i: number, key: keyof Example, value: string) {
    setExamples((list) => list.map((ex, j) => (j === i ? { ...ex, [key]: value } : ex)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const ex: Example[] = [];
    for (const item of examples) {
      const zh = item.zh.trim();
      const py = item.pinyin.trim();
      const ko = item.ko.trim();
      if (!zh && !py && !ko) continue;
      if (!zh) {
        setError("예문의 중국어 문장을 입력해 주십시오.");
        return;
      }
      ex.push({ zh, pinyin: py ? sentencePinyin(py) : "", ko });
    }
    if (!isValidHanzi(hanzi)) {
      setError(`[${hanzi}] 간화자에 한자가 없거나 다른 글자가 섞여 있어요.`);
      return;
    }
    const p = normalizePinyin(pinyin);
    if (!p.ok) {
      setError(p.error);
      return;
    }
    const m = cleanMeanings(parseMeanings(meanings));
    if (m.length === 0) {
      setError("뜻을 하나 이상 입력해 주세요.");
      return;
    }
    const exChanged = JSON.stringify(ex) !== JSON.stringify(word.examples);
    // 예문이 바뀌었을 때만 보낸다 (예문 칸이 없는 DB에서도 다른 수정은 되게)
    const fields = { hanzi: normalizeHanzi(hanzi), pinyin: p.value, meanings: m, ...(exChanged ? { examples: ex } : {}) };
    const ordered = units.map((u) => u.id).filter((id) => unitIds.includes(id));
    setBusy(true);
    try {
      await getDb().updateWord(word.id, fields);
      if (ordered.join() !== word.unitIds.join()) await getDb().setWordUnits(word.id, ordered);
    } catch (err) {
      setBusy(false);
      setError(errorText(err));
      reload(); // 둘 중 하나만 저장됐을 수 있어 다시 읽는다
      return;
    }
    // 수정은 복습 기록(카드 3장)을 그대로 둔다
    setWords((list) => list.map((w) => (w.id === word.id ? { ...w, ...fields, unitIds: ordered } : w)));
    onClose();
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h3>단어 수정</h3>
      <label>간화자</label>
      <input value={hanzi} onChange={(e) => setHanzi(e.target.value)} />
      <label>병음</label>
      <input value={pinyin} onChange={(e) => setPinyin(e.target.value)} autoCapitalize="off" autoComplete="off" />
      <label>한글 뜻 (쉼표로 나눔)</label>
      <input value={meanings} onChange={(e) => setMeanings(e.target.value)} />
      <label>단원</label>
      <UnitToggles units={units} selected={unitIds} onChange={setUnitIds} />
      <label>예문 (선택)</label>
      <p className="muted small">
        {builtIn ? "비워 두면 기본 예문을 보여 줍니다. " : ""}병음은 숫자 성조로 입력해도 됩니다.
      </p>
      {examples.map((item, i) => (
        <div key={i} className="example-fields">
          <input value={item.zh} onChange={(e) => setExample(i, "zh", e.target.value)} placeholder={`예문 ${i + 1} 중국어`} />
          <input
            value={item.pinyin}
            onChange={(e) => setExample(i, "pinyin", e.target.value)}
            placeholder="병음 (예: wo3 xi3 huan5 ...)"
            autoCapitalize="off"
            autoComplete="off"
          />
          <input value={item.ko} onChange={(e) => setExample(i, "ko", e.target.value)} placeholder="한국어 뜻" />
        </div>
      ))}
      {error && <div className="error">{error}</div>}
      <div className="btn-row">
        <button type="submit" className="primary" disabled={busy}>
          저장
        </button>
        <button type="button" onClick={onClose}>
          취소
        </button>
      </div>
    </form>
  );
}
