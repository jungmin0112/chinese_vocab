/**
 * 추천 단어 (12/3 친구 피드백: 같은 교과과정이라 정민 님 단어 목록을 그대로 받고 싶음).
 * 정민 님 계정의 시험범위 단어 102개와 단원(2026-12-03 DB 기준). 고정 목록이라
 * 단어가 바뀌면 이 파일을 고쳐 다시 배포한다 (정민 님 결정).
 */
import type { AddWordResult } from "@/lib/db";

/** [단원, 간화자, 병음(성조 기호), 뜻들] */
export type RecommendedEntry = [unit: string, hanzi: string, pinyin: string, meanings: string[]];

export const RECOMMENDED_WORDS: RecommendedEntry[] = [
  ["3과", "几", "jǐ", ["몇"]],
  ["3과", "月", "yuè", ["월"]],
  ["3과", "号", "hào", ["일"]],
  ["3과", "前天", "qián tiān", ["그저께"]],
  ["3과", "昨天", "zuó tiān", ["어제"]],
  ["3과", "今天", "jīn tiān", ["오늘"]],
  ["3과", "明天", "míng tiān", ["내일"]],
  ["3과", "后天", "hòu tiān", ["모레"]],
  ["3과", "星期", "xīng qī", ["주", "요일"]],
  ["3과", "星期一", "xīng qī yī", ["월요일"]],
  ["3과", "星期二", "xīng qī èr", ["화요일"]],
  ["3과", "星期三", "xīng qī sān", ["수요일"]],
  ["3과", "星期四", "xīng qī sì", ["목요일"]],
  ["3과", "星期五", "xīng qī wǔ", ["금요일"]],
  ["3과", "星期六", "xīng qī liù", ["토요일"]],
  ["3과", "星期天", "xīng qī tiān", ["일요일"]],
  ["3과", "星期日", "xīng qī rì", ["일요일"]],
  ["3과", "今年", "jīn nián", ["올해"]],
  ["4과", "将来", "jiāng lái", ["나중에", "미래"]],
  ["4과", "想", "xiǎng", ["~하고 싶다"]],
  ["4과", "当", "dāng", ["되다"]],
  ["4과", "医生", "yī shēng", ["의사"]],
  ["4과", "汉语", "hàn yǔ", ["중국어"]],
  ["4과", "老师", "lǎo shī", ["선생님"]],
  ["4과", "公司职员", "gōng sī zhí yuán", ["회사원"]],
  ["4과", "公务员", "gōng wù yuán", ["공무원"]],
  ["4과", "警察", "jǐng chá", ["경찰"]],
  ["4과", "消防员", "xiāo fáng yuán", ["소방관"]],
  ["4과", "护士", "hù shi", ["간호사"]],
  ["4과", "爱好", "ài hào", ["취미"]],
  ["4과", "跳舞", "tiào wǔ", ["춤추기"]],
  ["4과", "画画儿", "huà huàr", ["그림 그리기"]],
  ["4과", "看电影", "kàn diàn yǐng", ["영화 보기"]],
  ["4과", "拍照", "pāi zhào", ["사진 찍기"]],
  ["4과", "唱歌", "chàng gē", ["노래 부르기"]],
  ["4과", "看书", "kàn shū", ["독서"]],
  ["4과", "听音乐", "tīng yīn yuè", ["음악 듣기"]],
  ["4과", "玩游戏", "wán yóu xì", ["게임을 하다"]],
  ["4과", "旅行", "lǚ xíng", ["여행"]],
  ["4과", "喜欢", "xǐ huan", ["~을 좋아하다"]],
  ["8과", "孔子", "kǒng zǐ", ["공자"]],
  ["8과", "说", "shuō", ["말하다"]],
  ["8과", "行", "xíng", ["가다"]],
  ["8과", "必", "bì", ["반드시"]],
  ["8과", "师", "shī", ["선생님"]],
  ["8과", "那", "nà", ["그러면"]],
  ["8과", "也", "yě", ["~도", "역시"]],
  ["8과", "教师", "jiào shī", ["교사"]],
  ["8과", "弟子", "dì zǐ", ["제자"]],
  ["8과", "学长", "xué zhǎng", ["선배"]],
  ["8과", "学弟", "xué dì", ["남자 후배"]],
  ["8과", "学妹", "xué mèi", ["여자 후배"]],
  ["9과", "祝", "zhù", ["축하하다"]],
  ["9과", "生日", "shēng rì", ["생일"]],
  ["9과", "快乐", "kuài lè", ["즐겁다"]],
  ["9과", "请客", "qǐng kè", ["한턱내다"]],
  ["9과", "哇", "wā", ["와(감탄사)"]],
  ["9과", "太~了", "tài le", ["너무 ~하다"]],
  ["9과", "好运", "hǎo yùn", ["행운"]],
  ["9과", "恭喜", "gōng xǐ", ["축하하다"]],
  ["9과", "祝贺", "zhù hè", ["축하하다"]],
  ["9과", "希望", "xī wàng", ["희망하다"]],
  ["9과", "幸福", "xìng fú", ["행복(하다)"]],
  ["9과", "健康", "jiàn kāng", ["건강(하다)"]],
  ["10과", "看", "kàn", ["보다"]],
  ["10과", "过", "guo", ["~한 적이 있다"]],
  ["10과", "小说", "xiǎo shuō", ["소설"]],
  ["10과", "没有", "méi yǒu", ["없다"]],
  ["10과", "最", "zuì", ["가장"]],
  ["10과", "有名", "yǒu míng", ["유명하다"]],
  ["10과", "诗", "shī", ["시"]],
  ["10과", "随笔", "suí bǐ", ["수필"]],
  ["10과", "游记", "yóu jì", ["기행문"]],
  ["10과", "汉诗", "hàn shī", ["한시"]],
  ["10과", "漫画", "màn huà", ["만화"]],
  ["11과", "要", "yào", ["원하다"]],
  ["11과", "买", "mǎi", ["사다"]],
  ["11과", "卖", "mài", ["팔다"]],
  ["11과", "件", "jiàn", ["벌(옷을 세는 양사)"]],
  ["11과", "旗袍", "qí páo", ["치파오"]],
  ["11과", "长袍", "cháng páo", ["창파오"]],
  ["11과", "颜色", "yán sè", ["색깔"]],
  ["11과", "红色", "hóng sè", ["빨간색"]],
  ["11과", "蓝色", "lán sè", ["파란색"]],
  ["11과", "白色", "bái sè", ["흰색"]],
  ["11과", "黑色", "hēi sè", ["검은색"]],
  ["11과", "绿色", "lǜ sè", ["초록색"]],
  ["11과", "黄色", "huáng sè", ["노란색"]],
  ["12과", "吃", "chī", ["먹다"]],
  ["12과", "麻婆豆腐", "má pó dòu fu", ["마파두부"]],
  ["12과", "来", "lái", ["(어떤 동작, 행동을) 하다"]],
  ["12과", "点", "diǎn", ["주문하다"]],
  ["12과", "个", "ge", ["개(양사)"]],
  ["12과", "北京烤鸭", "běi jīng kǎo yā", ["베이징 오리구이"]],
  ["12과", "麻辣烫", "má là tàng", ["마라탕"]],
  ["12과", "炸酱面", "zhá jiàng miàn", ["짜장면"]],
  ["12과", "点心", "diǎn xin", ["딤섬"]],
  ["12과", "打包", "dǎ bāo", ["포장하다"]],
  ["12과", "西红柿炒鸡蛋", "xī hóng shì chǎo jī dàn", ["토마토달걀볶음"]],
  ["12과", "孟母三迁", "mèng mǔ sān qiān", ["맹모삼천"]],
  ["12과", "这山望着那山高。", "zhè shān wàng zhe nà shān gāo", ["이 산에서 보니 저 산이 높아 보인다."]],
  ["12과", "说曹操，曹操就到。", "shuō cáo cāo cáo cāo jiù dào", ["조조를 말하니 조조가 왔다."]],
];

/** 목록에 나오는 단원 이름 (처음 나온 순서) */
export function recommendedUnitNames(list: RecommendedEntry[] = RECOMMENDED_WORDS): string[] {
  return [...new Set(list.map(([unit]) => unit))];
}

export interface ImportDeps {
  /** 이미 있는 단원 */
  units: { id: string; name: string }[];
  createUnit(name: string): Promise<{ id: string; name: string }>;
  addWord(hanzi: string, pinyin: string, meanings: string[], unitIds: string[]): Promise<AddWordResult>;
  onProgress?: (done: number, total: number) => void;
}

export interface ImportResult {
  created: number;
  updated: number;
  unchanged: number;
  unitsCreated: number;
}

/**
 * 추천 단어를 내 단어장에 넣는다. 같은 이름의 단원이 있으면 그 단원을 쓰고, 없으면 만든다.
 * 단어는 add_word를 거치므로 이미 있는 단어는 새 뜻만 보태고 학습 기록은 그대로 둔다.
 * 다시 눌러도 같은 단어가 두 번 생기지 않는다.
 */
export async function importRecommended(deps: ImportDeps, list: RecommendedEntry[] = RECOMMENDED_WORDS): Promise<ImportResult> {
  const unitIds = new Map(deps.units.map((u) => [u.name.trim(), u.id]));
  const result: ImportResult = { created: 0, updated: 0, unchanged: 0, unitsCreated: 0 };
  for (const name of recommendedUnitNames(list)) {
    if (unitIds.has(name)) continue;
    const unit = await deps.createUnit(name);
    unitIds.set(name, unit.id);
    result.unitsCreated++;
  }
  let done = 0;
  for (const [unit, hanzi, pinyin, meanings] of list) {
    const r = await deps.addWord(hanzi, pinyin, meanings, [unitIds.get(unit)!]);
    result[r.status]++;
    deps.onProgress?.(++done, list.length);
  }
  return result;
}
