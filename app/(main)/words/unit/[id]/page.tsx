"use client";

import Link from "next/link";
import { use } from "react";
import { useApp } from "@/components/app-context";
import LoadFailed from "@/components/load-failed";
import { useNow } from "@/components/use-now";
import { useUnitQuiz } from "@/components/use-unit-quiz";
import TableViewPicker, { useTableView } from "@/components/table-view-picker";
import WordTable from "@/components/word-table";

export default function UnitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { units, loaded, loadError, reload } = useApp();
  const now = useNow();
  const unitQuiz = useUnitQuiz();
  const [tableView, setTableView] = useTableView();

  if (!loaded) return <p className="muted">불러오는 중…</p>;
  if (loadError) return <LoadFailed onRetry={reload} />;
  const unit = units.find((u) => u.id === id);

  return (
    <>
      <div className="unit-head">
        <Link href="/words" className="button small">
          ← 뒤로
        </Link>
        <h1>{unit ? unit.name : "없는 단원"}</h1>
        {unit && (
          <button className="small primary-sm" disabled={!unitQuiz.canStart(id, now)} onClick={() => unitQuiz.start(id)}>
            퀴즈
          </button>
        )}
      </div>
      {unit ? (
        <>
          <TableViewPicker view={tableView} onChange={setTableView} />
          <WordTable words={unitQuiz.unitWords(id)} now={now} view={tableView} empty="이 단원에 단어가 없어요." />
        </>
      ) : (
        <p className="empty">단원이 지워졌거나 없는 주소예요.</p>
      )}
    </>
  );
}
