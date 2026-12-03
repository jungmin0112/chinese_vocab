"use client";

import Link from "next/link";
import { useState } from "react";
import { errorText, useApp } from "@/components/app-context";
import { PencilIcon, TrashIcon } from "@/components/icons";
import LoadFailed from "@/components/load-failed";
import { useNow } from "@/components/use-now";
import { useUnitQuiz } from "@/components/use-unit-quiz";
import { AddPanel, EditPanel } from "@/components/word-panels";
import { RecommendedPanel } from "@/components/recommended-panel";
import DirectionToggles, { useTableDirections } from "@/components/table-view-picker";
import WordTable from "@/components/word-table";
import { exportAll, getDb } from "@/lib/db";
import { todayKst } from "@/lib/review";
import type { Unit } from "@/lib/types";
import { searchWords } from "@/lib/words";

export default function WordsPage() {
  const app = useApp();
  const { words, units, loaded, loadError, reload, setWords, setUnits, setError } = app;
  const now = useNow();
  const unitQuiz = useUnitQuiz();
  const [keyword, setKeyword] = useState("");
  const [manage, setManage] = useState(false);
  const [adding, setAdding] = useState(false);
  const [recommending, setRecommending] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newUnit, setNewUnit] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [tableDirections, setTableDirections] = useTableDirections();

  if (!loaded) return <p className="muted">불러오는 중…</p>;
  if (loadError) return <LoadFailed onRetry={reload} />;

  const shown = keyword.trim() ? searchWords(words, keyword) : words;
  const editing = words.find((w) => w.id === editingId) ?? null;

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
      setError(null);
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  }

  const createUnit = (name: string) =>
    run(async () => {
      if (!name.trim()) return;
      const unit = await getDb().createUnit(name.trim());
      setUnits((list) => [...list, unit]);
      setNewUnit(null);
    });

  const renameUnit = (id: string, name: string) =>
    run(async () => {
      if (!name.trim()) return;
      await getDb().renameUnit(id, name.trim());
      setUnits((list) => list.map((u) => (u.id === id ? { ...u, name: name.trim() } : u)));
      setRenaming(null);
    });

  const deleteUnit = (id: string) =>
    run(async () => {
      await getDb().deleteUnit(id);
      setUnits((list) => list.filter((u) => u.id !== id));
      setWords((list) => list.map((w) => (w.unitIds.includes(id) ? { ...w, unitIds: w.unitIds.filter((u) => u !== id) } : w)));
    });

  const deleteWord = (id: string) =>
    run(async () => {
      await getDb().deleteWord(id);
      setWords((list) => list.filter((w) => w.id !== id));
      if (editingId === id) setEditingId(null);
    });

  function download() {
    const data = exportAll(words, units);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chinese-vocab-${todayKst(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <h1>단어</h1>
      <div className="search-row">
        <input
          type="search"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="간화자, 병음, 뜻으로 검색"
        />
        <button className={manage ? "on" : ""} onClick={() => setManage(!manage)}>
          단어 관리
        </button>
      </div>

      {manage && (
        <div className="manage-bar">
          <button onClick={() => setAdding(true)}>+ 단어 등록</button>
          <button onClick={() => setNewUnit("")}>+ 단원</button>
          <button onClick={() => setRecommending(true)}>추천 단어 받기</button>
          <button onClick={download}>내보내기</button>
        </div>
      )}
      {manage && (
        <div className="panel">
          <p className="muted small">표에 보여 줄 방향 (여러 개 선택)</p>
          <DirectionToggles directions={tableDirections} onChange={setTableDirections} />
        </div>
      )}
      {manage && recommending && <RecommendedPanel onClose={() => setRecommending(false)} />}
      {manage && adding && <AddPanel onClose={() => setAdding(false)} />}
      {manage && newUnit !== null && (
        <form
          className="panel inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            createUnit(newUnit);
          }}
        >
          <input value={newUnit} onChange={(e) => setNewUnit(e.target.value)} placeholder="단원 이름" autoFocus />
          <button type="submit" className="primary-sm" disabled={busy}>
            만들기
          </button>
          <button type="button" onClick={() => setNewUnit(null)}>
            취소
          </button>
        </form>
      )}

      <h2>단원</h2>
      {units.length === 0 ? (
        <p className="empty">단원이 없어요.{manage ? "" : " [단어 관리]에서 만들 수 있어요."}</p>
      ) : (
        <div className="unit-grid">
          {units.map((u: Unit) =>
            renaming?.id === u.id ? (
              <form
                key={u.id}
                className="unit-card renaming inline-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  renameUnit(u.id, renaming.name);
                }}
              >
                <input value={renaming.name} onChange={(e) => setRenaming({ id: u.id, name: e.target.value })} autoFocus />
                <button type="submit" className="primary-sm" disabled={busy}>
                  저장
                </button>
                <button type="button" onClick={() => setRenaming(null)}>
                  취소
                </button>
              </form>
            ) : (
              <div key={u.id} className="unit-card">
                {manage && (
                  <div className="unit-tools">
                    <button className="icon-btn" aria-label="이름 변경" title="이름 변경" onClick={() => setRenaming({ id: u.id, name: u.name })}>
                      <PencilIcon />
                    </button>
                    <button className="icon-btn danger" aria-label="삭제" title="삭제" disabled={busy} onClick={() => deleteUnit(u.id)}>
                      <TrashIcon />
                    </button>
                  </div>
                )}
                <div className="unit-name">{u.name}</div>
                <div className="unit-count">{unitQuiz.unitWords(u.id).length}개</div>
                <div className="unit-buttons">
                  <Link href={`/words/unit/${u.id}`} className="button small">
                    목록
                  </Link>
                  <button className="small" disabled={busy || !unitQuiz.canStart(u.id, now)} onClick={() => unitQuiz.start(u.id)}>
                    퀴즈
                  </button>
                </div>
              </div>
            ),
          )}
        </div>
      )}

      <h2>전체 {keyword.trim() ? `(검색 ${shown.length}개)` : `(${words.length}개)`}</h2>
      {manage && editing && <EditPanel key={editing.id} word={editing} onClose={() => setEditingId(null)} />}
      <WordTable
        words={shown}
        now={now}
        directions={tableDirections}
        empty={keyword.trim() ? "검색 결과가 없어요." : "아직 등록된 단어가 없어요. [단어 관리] → [추천 단어 받기]로 시험범위 단어를 한 번에 받거나 [+ 단어 등록]으로 추가해 주세요."}
        actions={
          manage
            ? (w) => (
                <>
                  <button className="icon-btn" aria-label="수정" title="수정" onClick={() => setEditingId(w.id)}>
                    <PencilIcon />
                  </button>
                  <button className="icon-btn danger" aria-label="삭제" title="삭제" disabled={busy} onClick={() => deleteWord(w.id)}>
                    <TrashIcon />
                  </button>
                </>
              )
            : undefined
        }
      />
    </>
  );
}
