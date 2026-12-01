import type { MetadataRoute } from "next";

/** 폰 홈 화면에 추가할 때 쓰는 앱 정보 (설계문서 2절, 10절 6단계). 오프라인은 지원하지 않는다. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "중국어 단어장",
    short_name: "중국어 단어장",
    description: "중국어 단어 암기 (FSRS 복습)",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    lang: "ko",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
