"use client";

/**
 * 단어 카드 (설계문서 19절). 표의 간화자를 누르면 아래에서 올라온다.
 * 큰 간화자·병음·뜻과 발음 듣기, 획순, 예문(사용자 예문 → 없으면 교과서 기본 예문).
 */
import { useEffect, useState } from "react";
import { SpeakerIcon } from "@/components/icons";
import StrokeOrder from "@/components/stroke-order";
import { speakChinese, stopSpeaking, type SpeakResult } from "@/lib/speech";
import type { Example } from "@/lib/types";
import { examplesOf } from "@/lib/word-examples";

export interface CardWord {
  hanzi: string;
  pinyin: string;
  meanings: string[];
  examples?: Example[];
}

const SPEAK_NOTICE: Record<Exclude<SpeakResult, "ok">, string> = {
  "no-speech": "이 브라우저는 음성 읽기를 지원하지 않습니다.",
  "no-voice":
    "이 기기에 중국어 음성이 없습니다. 기기 설정의 텍스트 음성 변환(TTS)에서 중국어(중국) 음성을 내려받은 뒤 다시 눌러 주십시오.",
};

function SpeakButton({ text, label, onResult }: { text: string; label: string; onResult: (r: SpeakResult) => void }) {
  return (
    <button type="button" className="speak-btn" aria-label={label} onClick={() => speakChinese(text).then(onResult)}>
      <SpeakerIcon />
    </button>
  );
}

export default function WordCard({ word, onClose }: { word: CardWord; onClose: () => void }) {
  const [notice, setNotice] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const examples = examplesOf(word);
  const onResult = (r: SpeakResult) => setNotice(r === "ok" ? null : SPEAK_NOTICE[r]);

  function close() {
    stopSpeaking();
    setClosing(true);
    setTimeout(onClose, 180);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    document.body.classList.add("sheet-open");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("sheet-open");
      stopSpeaking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`sheet-backdrop${closing ? " closing" : ""}`} onClick={close}>
      <div className="sheet word-card" role="dialog" aria-modal="true" aria-label={`${word.hanzi} 단어 카드`} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" aria-hidden="true" />
        <button type="button" className="sheet-close" aria-label="닫기" onClick={close}>
          ✕
        </button>
        <div className="wc-head">
          <span className="wc-hanzi">{word.hanzi}</span>
          <SpeakButton text={word.hanzi} label="단어 발음 듣기" onResult={onResult} />
        </div>
        <div className="wc-pinyin">{word.pinyin}</div>
        <div className="wc-meaning">{word.meanings.join(", ")}</div>
        {notice && <div className="notice wc-notice">{notice}</div>}

        <section className="wc-section">
          <h3>획순</h3>
          <StrokeOrder hanzi={word.hanzi} />
          <p className="muted small">글자를 누르면 다시 그립니다.</p>
        </section>

        <section className="wc-section">
          <h3>예문</h3>
          {examples.length === 0 ? (
            <p className="muted small">예문이 없습니다. [단어 관리]에서 단어를 수정해 예문을 넣을 수 있습니다.</p>
          ) : (
            <ul className="wc-examples">
              {examples.map((ex, i) => (
                <li key={i}>
                  <div className="wc-ex-zh">
                    <span>{ex.zh}</span>
                    <SpeakButton text={ex.zh} label={`예문 ${i + 1} 듣기`} onResult={onResult} />
                  </div>
                  {ex.pinyin && <div className="wc-ex-py">{ex.pinyin}</div>}
                  {ex.ko && <div className="wc-ex-ko">{ex.ko}</div>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
