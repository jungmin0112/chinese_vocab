"use client";

/**
 * 단어 카드 (설계문서 19절). 표의 간화자를 누르면 아래에서 올라온다.
 * 큰 간화자·병음·뜻과 발음 듣기, 획순, 예문(사용자 예문 → 없으면 교과서 기본 예문).
 */
import { useEffect, useRef, useState } from "react";
import { SpeakerIcon } from "@/components/icons";
import StrokeOrder, { StrokePractice } from "@/components/stroke-order";
import { speakChinese, stopSpeaking, warmVoices, type SpeakResult } from "@/lib/speech";
import type { Example } from "@/lib/types";
import { examplesOf } from "@/lib/word-examples";

export interface CardWord {
  hanzi: string;
  pinyin: string;
  meanings: string[];
  examples?: Example[];
}

const SPEAK_NOTICE: Partial<Record<SpeakResult, string>> = {
  "no-speech": "이 브라우저는 음성 읽기를 지원하지 않습니다. Chrome에서 열어 주십시오.",
  blocked: "브라우저가 음성 재생을 막았습니다. 버튼을 한 번 더 눌러 주십시오.",
  failed:
    "중국어 음성을 재생하지 못했습니다. 기기 설정의 텍스트 음성 변환(TTS)에 중국어(중국 본토) 음성이 설치되어 있는지 확인해 주십시오.",
};

function SpeakButton({ text, label, onResult }: { text: string; label: string; onResult: (r: SpeakResult) => void }) {
  return (
    <button type="button" className="speak-btn" aria-label={label} onClick={() => speakChinese(text).then(onResult)}>
      <SpeakerIcon />
    </button>
  );
}

/** 카드 내용. 시트 안에도, 퀴즈 채점 뒤 문제 아래에도 쓴다. */
export function WordCardBody({ word }: { word: CardWord }) {
  const [notice, setNotice] = useState<string | null>(null);
  const [practice, setPractice] = useState(false);
  const examples = examplesOf(word);
  const onResult = (r: SpeakResult) => setNotice(SPEAK_NOTICE[r] ?? null);

  useEffect(() => {
    warmVoices();
    return () => stopSpeaking();
  }, []);

  return (
    <>
      <div className="wc-head">
        <span className="wc-hanzi">{word.hanzi}</span>
        <SpeakButton text={word.hanzi} label="단어 발음 듣기" onResult={onResult} />
      </div>
      <div className="wc-pinyin">{word.pinyin}</div>
      <div className="wc-meaning">{word.meanings.join(", ")}</div>
      {notice && <div className="notice wc-notice">{notice}</div>}
      <section className="wc-section">
        <div className="wc-section-head">
          <h3>{practice ? "쓰기 연습" : "획순"}</h3>
          {practice && (
            <button type="button" className="link" onClick={() => setPractice(false)}>
              획순 보기
            </button>
          )}
        </div>
        {practice ? (
          <StrokePractice hanzi={word.hanzi} />
        ) : (
          <>
            <StrokeOrder hanzi={word.hanzi} onLongPress={() => setPractice(true)} />
            <p className="muted small">글자를 누르면 다시 그리고, 꾹 누르면 쓰기 연습을 합니다.</p>
          </>
        )}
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
    </>
  );
}

/** 아래로 밀어 닫는 거리(px)와 빠르게 튕길 때의 속도(px/ms) */
const DISMISS_DISTANCE = 110;
const DISMISS_SPEED = 0.6;

/**
 * 떠 있는 카드 팝업 (12/6 정민: 진짜 카드처럼, 아래로 밀면 닫힘).
 * 카드 내용이 맨 위까지 올라가 있을 때 아래로 끌면 카드가 따라 내려오고, 충분히 끌거나 빠르게 튕기면 닫힌다.
 */
export default function WordCard({ word, onClose }: { word: CardWord; onClose: () => void }) {
  const [closing, setClosing] = useState(false);
  const [drag, setDrag] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const start = useRef<{ y: number; t: number; active: boolean } | null>(null);

  function close() {
    stopSpeaking();
    setClosing(true);
    setTimeout(onClose, 200);
  }

  function onTouchStart(e: React.TouchEvent) {
    const card = cardRef.current;
    if (!card || (e.target as HTMLElement).closest(".stroke-row, .practice-row")) return; // 획순·쓰기 칸은 제외
    start.current = { y: e.touches[0].clientY, t: Date.now(), active: card.scrollTop <= 0 };
  }
  function onTouchEnd(e: React.TouchEvent) {
    const st = start.current;
    start.current = null;
    if (!st || !st.active) return;
    const dy = (e.changedTouches[0]?.clientY ?? st.y) - st.y;
    const speed = dy / Math.max(1, Date.now() - st.t);
    if (dy > DISMISS_DISTANCE || (dy > 30 && speed > DISMISS_SPEED)) close();
    else setDrag(0);
  }

  // 끄는 동안 화면이 같이 움직이지 않게, preventDefault가 되는 (passive 아닌) 리스너로 받는다
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const onMove = (e: TouchEvent) => {
      const st = start.current;
      if (!st || !st.active) return;
      const dy = e.touches[0].clientY - st.y;
      if (dy > 0) {
        e.preventDefault();
        setDrag(dy);
      } else {
        st.active = false; // 위로 밀면 평소처럼 스크롤
        setDrag(0);
      }
    };
    card.addEventListener("touchmove", onMove, { passive: false });
    return () => card.removeEventListener("touchmove", onMove);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    document.body.classList.add("sheet-open");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("sheet-open");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dragging = drag > 0 && start.current !== null;
  return (
    <div
      className={`sheet-backdrop card-backdrop${closing ? " closing" : ""}`}
      style={drag > 0 && !closing ? { background: `rgba(0, 0, 0, ${(0.45 * Math.max(0.2, 1 - drag / 350)).toFixed(3)})` } : undefined}
      onClick={close}
    >
      <div
        ref={cardRef}
        className={`sheet word-card card-pop${dragging ? " dragging" : ""}`}
        style={drag > 0 && !closing ? { transform: `translateY(${drag}px) rotate(${Math.min(drag / 60, 3)}deg)` } : undefined}
        role="dialog"
        aria-modal="true"
        aria-label={`${word.hanzi} 단어 카드`}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={() => {
          start.current = null;
          setDrag(0);
        }}
      >
        <div className="sheet-handle" aria-hidden="true" />
        <button type="button" className="sheet-close" aria-label="닫기" onClick={close}>
          ✕
        </button>
        <WordCardBody word={word} />
      </div>
    </div>
  );
}
