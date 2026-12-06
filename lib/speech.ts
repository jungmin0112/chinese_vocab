/**
 * 발음 듣기 (설계문서 19절). 기기에 들어 있는 중국어 음성(브라우저 음성 합성)을 쓴다. 가입·비용 없음.
 * 중국어 음성이 없는 기기에서는 소리가 나지 않으므로 화면이 안내를 띄운다.
 */

function synth(): SpeechSynthesis | null {
  return typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
}

/** 중국어(보통화) 음성. zh-CN을 먼저, 없으면 다른 zh 음성. */
export function chineseVoice(): SpeechSynthesisVoice | null {
  const voices = synth()?.getVoices() ?? [];
  const zh = voices.filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("zh"));
  return (
    zh.find((v) => /zh-cn|cmn/i.test(v.lang.replace("_", "-"))) ??
    zh.find((v) => !/hk|yue/i.test(v.lang)) ??
    zh[0] ??
    null
  );
}

/** 음성 목록은 늦게 채워지는 기기가 있어 잠깐 기다린다. */
export function waitForVoices(timeout = 1500): Promise<SpeechSynthesisVoice[]> {
  const s = synth();
  if (!s) return Promise.resolve([]);
  const now = s.getVoices();
  if (now.length > 0) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      s.removeEventListener("voiceschanged", done);
      resolve(s.getVoices());
    };
    s.addEventListener("voiceschanged", done);
    setTimeout(done, timeout);
  });
}

export type SpeakResult = "ok" | "no-speech" | "no-voice";

/** 중국어로 읽는다. 문장 안의 ~ 같은 기호는 읽지 않게 뺀다. */
export async function speakChinese(text: string): Promise<SpeakResult> {
  const s = synth();
  if (!s) return "no-speech";
  await waitForVoices();
  const voice = chineseVoice();
  if (!voice) return "no-voice";
  s.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[~～]/g, ""));
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = 0.85;
  s.speak(u);
  return "ok";
}

export function stopSpeaking(): void {
  synth()?.cancel();
}
