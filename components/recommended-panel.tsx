"use client";

/** [추천 단어 받기]: 시험범위 단어와 단원을 내 단어장에 넣는다 (12/3 친구 피드백). */
import { useState } from "react";
import { errorText, useApp } from "@/components/app-context";
import { getDb } from "@/lib/db";
import { importRecommended, RECOMMENDED_WORDS, recommendedUnitNames } from "@/lib/recommended-words";

export function RecommendedPanel({ onClose }: { onClose: () => void }) {
  const { units, reload } = useApp();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const unitNames = recommendedUnitNames();

  async function run() {
    setBusy(true);
    setError(null);
    setNotice(null);
    const db = getDb();
    try {
      const r = await importRecommended({
        units,
        createUnit: (name) => db.createUnit(name),
        addWord: (h, p, m, u) => db.addWord(h, p, m, u),
        onProgress: (done, total) => setProgress({ done, total }),
      });
      const parts = [`새 단어 ${r.created}개`];
      if (r.updated) parts.push(`뜻 추가 ${r.updated}개`);
      if (r.unchanged) parts.push(`이미 있음 ${r.unchanged}개`);
      setNotice(`받았어요. ${parts.join(", ")}`);
    } catch (err) {
      setError(`${progress?.done ?? 0}개까지 받았어요. ${errorText(err)} 다시 누르면 이어서 받아요.`);
    }
    await reload();
    setBusy(false);
  }

  return (
    <div className="panel">
      <h3>추천 단어 받기</h3>
      <p className="muted small">
        중국어 시험범위 단어({unitNames.join(", ")}) {RECOMMENDED_WORDS.length}개를 단원 구분 그대로 내 단어장에 추가합니다.
        이미 있는 단어는 새 뜻만 추가되며, 학습 기록은 유지됩니다.
      </p>
      {busy && progress && (
        <p className="muted small" role="status">받는 중… {progress.done}/{progress.total}</p>
      )}
      {error && <div className="error">{error}</div>}
      {notice && <div className="notice">{notice}</div>}
      <div className="btn-row">
        <button type="button" className="primary" disabled={busy} onClick={run}>
          받기
        </button>
        <button type="button" disabled={busy} onClick={onClose}>
          닫기
        </button>
      </div>
    </div>
  );
}
