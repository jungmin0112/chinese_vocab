// 손글씨 인식 워커 (설계문서 20절). hanzi_lookup(https://github.com/gugray/hanzi_lookup, LGPL-3.0)의
// web_demo/worker.js를 바탕으로, 요청마다 id를 붙여 돌려주도록 고쳤다.
let ready = null;
onmessage = (e) => {
  const { id, strokes, limit } = e.data;
  if (!ready) {
    importScripts("hanzi_lookup.js");
    ready = wasm_bindgen("hanzi_lookup_bg.wasm");
  }
  ready.then(
    () => {
      const matches = strokes.length ? JSON.parse(wasm_bindgen.lookup(strokes, limit || 8)) : [];
      postMessage({ id, matches });
    },
    (err) => postMessage({ id, error: String(err) }),
  );
};
