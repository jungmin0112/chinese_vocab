/**
 * 발음 듣기 (설계문서 19절). 기기에 들어 있는 중국어 음성(브라우저 음성 합성)을 쓴다. 가입·비용 없음.
 * 중국어 음성이 없는 기기에서는 소리가 나지 않으므로 화면이 안내를 띄운다.
 */

import { loadSettings, speechRateOf } from "./settings";

function synth(): SpeechSynthesis | null {
  return typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
}

function normLang(lang: string): string {
  return lang.toLowerCase().replace(/_/g, "-");
}

/** 중국어(보통화) 음성. zh-CN·cmn을 먼저, 없으면 다른 zh 음성(광둥어 제외). */
export function chineseVoice(): SpeechSynthesisVoice | null {
  const voices = synth()?.getVoices() ?? [];
  const zh = voices.filter((v) => /^(zh|cmn)\b/.test(normLang(v.lang)));
  return (
    zh.find((v) => /^(zh-cn|zh-hans|cmn)/.test(normLang(v.lang))) ??
    zh.find((v) => !/hk|yue/.test(normLang(v.lang))) ??
    zh[0] ??
    null
  );
}

/** 음성 목록은 늦게 채워지는 기기가 있어 카드를 열 때 미리 불러 둔다. */
export function warmVoices(): void {
  const s = synth();
  if (!s) return;
  s.getVoices();
  s.addEventListener("voiceschanged", () => s.getVoices(), { once: true });
}

/** ok: 읽기 시작, unknown: 시작 신호가 없었음(기기에 따라 신호를 안 보냄), 나머지는 실패 */
export type SpeakResult = "ok" | "unknown" | "no-speech" | "blocked" | "failed";

/**
 * 중국어로 읽는다. 문장 안의 ~ 같은 기호는 읽지 않게 뺀다.
 * 음성 목록에 중국어 음성이 안 보여도(삼성 인터넷 등은 목록이 비기도 함) lang을 zh-CN으로 주어 기기 엔진이 고르게 한다.
 * 버튼을 누른 그 순간에 바로 speak해야 막히지 않으므로 기다리지 않는다.
 */
export function speakChinese(text: string): Promise<SpeakResult> {
  const s = synth();
  if (!s) return Promise.resolve("no-speech");
  const voice = chineseVoice();
  if (s.speaking || s.pending) s.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[~～]/g, ""));
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? "zh-CN";
  u.rate = speechRateOf(loadSettings().speechSpeed);
  return new Promise((resolve) => {
    let done = false;
    const finish = (r: SpeakResult) => {
      if (done) return;
      done = true;
      resolve(r);
    };
    u.onstart = () => finish("ok");
    u.onerror = (e) => finish(e.error === "not-allowed" ? "blocked" : e.error === "interrupted" || e.error === "canceled" ? "ok" : "failed");
    setTimeout(() => finish("unknown"), 3000);
    s.speak(u);
  });
}

export function stopSpeaking(): void {
  synth()?.cancel();
}
