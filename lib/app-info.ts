/**
 * 앱 정보 (설계문서 20절 8). 버전, 저장소 링크, 외부 구성 요소와 라이선스 표기.
 * 새 외부 자료나 패키지를 쓰면 여기에 한 줄 더하고, 필요하면 public/licenses/에 원문을 둔다.
 */
import pkg from "../package.json";

export const APP_VERSION: string = pkg.version;
export const REPO_URL = "https://github.com/jungmin0112/chinese_vocab";

export interface Credit {
  name: string;
  /** 앱에서 쓰는 곳 */
  use: string;
  copyright: string;
  license: string;
  /** 라이선스 원문 (앱 안 파일) */
  licenseUrl: string;
  /** 원본 주소 */
  source: string;
  /** 추가 표기 (고친 점, 소스 받는 곳 등) */
  note?: string;
}

export const CREDITS: Credit[] = [
  {
    name: "hanzi_lookup",
    use: "퀴즈의 간화자 손글씨 인식 (기기 안에서 WebAssembly로 실행)",
    copyright: "Copyright (c) Gábor Ugray",
    license: "LGPL-3.0",
    licenseUrl: "/licenses/LGPL-3.0.txt",
    source: "https://github.com/gugray/hanzi_lookup",
    note: "web_demo의 hanzi_lookup.js·hanzi_lookup_bg.wasm을 고치지 않고 별도 파일로 둡니다(/hanzi-lookup/). 이 앱에 맞게 새로 쓴 것은 worker.js뿐이며, 원본 소스는 위 주소에서 받을 수 있습니다.",
  },
  {
    name: "Hanzi Writer",
    use: "단어 카드의 획순 애니메이션과 쓰기 연습",
    copyright: "Copyright (c) 2014 David Chanin",
    license: "MIT",
    licenseUrl: "/licenses/MIT.txt",
    source: "https://github.com/chanind/hanzi-writer",
  },
  {
    name: "hanzi-writer-data",
    use: "획순 자료 (HSK·교과서 글자 3,036자는 앱에 포함, 나머지는 jsDelivr에서 받음)",
    copyright: "Copyright (C) 1999 Arphic Technology Co., Ltd. (원 글꼴), Make Me a Hanzi 기여자",
    license: "Arphic Public License",
    licenseUrl: "/licenses/ARPHIC-PL.txt",
    source: "https://github.com/chanind/hanzi-writer-data",
  },
  {
    name: "Make Me a Hanzi",
    use: "비슷한 한자 가짜 보기 표, 손글씨 인식·획순 자료의 원 자료",
    copyright: "Copyright (c) Shaunak Kishore",
    license: "LGPL-3.0 이상 (dictionary.txt), Arphic Public License (graphics.txt)",
    licenseUrl: "/licenses/LGPL-3.0.txt",
    source: "https://github.com/skishore/makemeahanzi",
    note: "lib/hanzi-lookalikes.ts는 dictionary.txt에서 파생한 표이며 같은 LGPL 조건을 따릅니다.",
  },
  {
    name: "Complete HSK Vocabulary",
    use: "가짜 보기 후보 글자와 빈도 순서, 상용 글자 목록",
    copyright: "Copyright (c) Yanis Zafirópulos (drkameleon)",
    license: "MIT",
    licenseUrl: "/licenses/MIT.txt",
    source: "https://github.com/drkameleon/complete-hsk-vocabulary",
  },
  {
    name: "Jua 글꼴",
    use: "제목·버튼 글꼴 (Google Fonts)",
    copyright: "Copyright 2018 The Jua Project Authors",
    license: "SIL Open Font License 1.1",
    licenseUrl: "/licenses/OFL-1.1.txt",
    source: "https://fonts.google.com/specimen/Jua",
  },
  {
    name: "Next.js",
    use: "앱 뼈대",
    copyright: "Copyright (c) Vercel, Inc.",
    license: "MIT",
    licenseUrl: "/licenses/MIT.txt",
    source: "https://github.com/vercel/next.js",
  },
  {
    name: "React, React DOM",
    use: "화면 구성",
    copyright: "Copyright (c) Meta Platforms, Inc. and affiliates.",
    license: "MIT",
    licenseUrl: "/licenses/MIT.txt",
    source: "https://github.com/facebook/react",
  },
  {
    name: "supabase-js, @supabase/ssr",
    use: "로그인과 단어 저장",
    copyright: "Copyright (c) 2020 Supabase, Copyright (c) 2022-2023 Supabase, Inc.",
    license: "MIT",
    licenseUrl: "/licenses/MIT.txt",
    source: "https://github.com/supabase/supabase-js",
  },
];
