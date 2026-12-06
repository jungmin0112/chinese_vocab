/**
 * 교과서 단어(추천 단어 102개)의 기본 예문 (설계문서 19절, 12/6 정민: 예문이 없으니 Claude가 쓴 것으로).
 * 12/6 정민: 예문 빈칸 문제가 겹치지 않게 단어당 3개로 늘림 (빈칸 문제는 이 중 하나를 고른다).
 * 간화자로 찾는다. 사용자가 단어 수정에서 예문을 입력하면 그것을 먼저 보여 준다.
 */
import type { Example } from "./types";

export const WORD_EXAMPLES: Record<string, Example[]> = {
  "几": [
    { zh: "今天几月几号？", pinyin: "jīn tiān jǐ yuè jǐ hào?", ko: "오늘은 몇 월 며칠입니까?" },
    { zh: "你家有几口人？", pinyin: "nǐ jiā yǒu jǐ kǒu rén?", ko: "당신 집은 식구가 몇 명입니까?" },
    { zh: "现在几点？", pinyin: "xiàn zài jǐ diǎn?", ko: "지금 몇 시입니까?" },
  ],
  "月": [
    { zh: "我的生日是五月。", pinyin: "wǒ de shēng rì shì wǔ yuè.", ko: "제 생일은 5월입니다." },
    { zh: "这个月我很忙。", pinyin: "zhè ge yuè wǒ hěn máng.", ko: "이번 달에 저는 매우 바쁩니다." },
    { zh: "下个月我去北京。", pinyin: "xià ge yuè wǒ qù běi jīng.", ko: "다음 달에 저는 베이징에 갑니다." },
  ],
  "号": [
    { zh: "今天十二月六号。", pinyin: "jīn tiān shí èr yuè liù hào.", ko: "오늘은 12월 6일입니다." },
    { zh: "你的生日是几号？", pinyin: "nǐ de shēng rì shì jǐ hào?", ko: "당신의 생일은 며칠입니까?" },
    { zh: "八号是星期六。", pinyin: "bā hào shì xīng qī liù.", ko: "8일은 토요일입니다." },
  ],
  "前天": [
    { zh: "前天是星期五。", pinyin: "qián tiān shì xīng qī wǔ.", ko: "그저께는 금요일이었습니다." },
    { zh: "前天我去了图书馆。", pinyin: "qián tiān wǒ qù le tú shū guǎn.", ko: "그저께 저는 도서관에 갔습니다." },
    { zh: "前天很冷。", pinyin: "qián tiān hěn lěng.", ko: "그저께는 매우 추웠습니다." },
  ],
  "昨天": [
    { zh: "昨天我很忙。", pinyin: "zuó tiān wǒ hěn máng.", ko: "어제 저는 매우 바빴습니다." },
    { zh: "昨天是星期几？", pinyin: "zuó tiān shì xīng qī jǐ?", ko: "어제는 무슨 요일이었습니까?" },
    { zh: "昨天我看了一个电影。", pinyin: "zuó tiān wǒ kàn le yí ge diàn yǐng.", ko: "어제 저는 영화를 한 편 봤습니다." },
  ],
  "今天": [
    { zh: "今天天气很好。", pinyin: "jīn tiān tiān qì hěn hǎo.", ko: "오늘은 날씨가 좋습니다." },
    { zh: "今天你忙吗？", pinyin: "jīn tiān nǐ máng ma?", ko: "오늘 바쁩니까?" },
    { zh: "今天是我的生日。", pinyin: "jīn tiān shì wǒ de shēng rì.", ko: "오늘은 제 생일입니다." },
  ],
  "明天": [
    { zh: "明天见！", pinyin: "míng tiān jiàn!", ko: "내일 만납시다!" },
    { zh: "明天我们去哪儿？", pinyin: "míng tiān wǒ men qù nǎr?", ko: "내일 우리는 어디에 갑니까?" },
    { zh: "明天有汉语考试。", pinyin: "míng tiān yǒu hàn yǔ kǎo shì.", ko: "내일 중국어 시험이 있습니다." },
  ],
  "后天": [
    { zh: "后天是我的生日。", pinyin: "hòu tiān shì wǒ de shēng rì.", ko: "모레는 제 생일입니다." },
    { zh: "后天我们去旅行。", pinyin: "hòu tiān wǒ men qù lǚ xíng.", ko: "모레 우리는 여행을 갑니다." },
    { zh: "后天是星期一。", pinyin: "hòu tiān shì xīng qī yī.", ko: "모레는 월요일입니다." },
  ],
  "星期": [
    { zh: "今天星期几？", pinyin: "jīn tiān xīng qī jǐ?", ko: "오늘은 무슨 요일입니까?" },
    { zh: "一个星期有七天。", pinyin: "yí ge xīng qī yǒu qī tiān.", ko: "일주일은 7일입니다." },
    { zh: "下个星期我很忙。", pinyin: "xià ge xīng qī wǒ hěn máng.", ko: "다음 주에 저는 매우 바쁩니다." },
  ],
  "星期一": [
    { zh: "星期一我去学校。", pinyin: "xīng qī yī wǒ qù xué xiào.", ko: "월요일에 저는 학교에 갑니다." },
    { zh: "今天是星期一。", pinyin: "jīn tiān shì xīng qī yī.", ko: "오늘은 월요일입니다." },
    { zh: "星期一早上我很累。", pinyin: "xīng qī yī zǎo shang wǒ hěn lèi.", ko: "월요일 아침에 저는 매우 피곤합니다." },
  ],
  "星期二": [
    { zh: "明天是星期二。", pinyin: "míng tiān shì xīng qī èr.", ko: "내일은 화요일입니다." },
    { zh: "星期二我有体育课。", pinyin: "xīng qī èr wǒ yǒu tǐ yù kè.", ko: "화요일에 저는 체육 수업이 있습니다." },
    { zh: "星期二你有时间吗？", pinyin: "xīng qī èr nǐ yǒu shí jiān ma?", ko: "화요일에 시간이 있습니까?" },
  ],
  "星期三": [
    { zh: "星期三我有汉语课。", pinyin: "xīng qī sān wǒ yǒu hàn yǔ kè.", ko: "수요일에 저는 중국어 수업이 있습니다." },
    { zh: "今天不是星期三。", pinyin: "jīn tiān bú shì xīng qī sān.", ko: "오늘은 수요일이 아닙니다." },
    { zh: "星期三下午我去打篮球。", pinyin: "xīng qī sān xià wǔ wǒ qù dǎ lán qiú.", ko: "수요일 오후에 저는 농구를 하러 갑니다." },
  ],
  "星期四": [
    { zh: "星期四你忙吗？", pinyin: "xīng qī sì nǐ máng ma?", ko: "목요일에 바쁩니까?" },
    { zh: "星期四是我的生日。", pinyin: "xīng qī sì shì wǒ de shēng rì.", ko: "목요일은 제 생일입니다." },
    { zh: "我们星期四见吧。", pinyin: "wǒ men xīng qī sì jiàn ba.", ko: "우리 목요일에 만납시다." },
  ],
  "星期五": [
    { zh: "星期五晚上我们看电影。", pinyin: "xīng qī wǔ wǎn shang wǒ men kàn diàn yǐng.", ko: "금요일 저녁에 우리는 영화를 봅니다." },
    { zh: "明天是星期五。", pinyin: "míng tiān shì xīng qī wǔ.", ko: "내일은 금요일입니다." },
    { zh: "我最喜欢星期五。", pinyin: "wǒ zuì xǐ huan xīng qī wǔ.", ko: "저는 금요일을 가장 좋아합니다." },
  ],
  "星期六": [
    { zh: "星期六我不上课。", pinyin: "xīng qī liù wǒ bú shàng kè.", ko: "토요일에 저는 수업이 없습니다." },
    { zh: "星期六我们去看电影吧。", pinyin: "xīng qī liù wǒ men qù kàn diàn yǐng ba.", ko: "토요일에 우리 영화 보러 갑시다." },
    { zh: "星期六你做什么？", pinyin: "xīng qī liù nǐ zuò shén me?", ko: "토요일에 무엇을 합니까?" },
  ],
  "星期天": [
    { zh: "星期天我在家休息。", pinyin: "xīng qī tiān wǒ zài jiā xiū xi.", ko: "일요일에 저는 집에서 쉽니다." },
    { zh: "星期天我去爷爷家。", pinyin: "xīng qī tiān wǒ qù yé ye jiā.", ko: "일요일에 저는 할아버지 댁에 갑니다." },
    { zh: "星期天我们去公园吧。", pinyin: "xīng qī tiān wǒ men qù gōng yuán ba.", ko: "일요일에 우리 공원에 갑시다." },
  ],
  "星期日": [
    { zh: "星期日你做什么？", pinyin: "xīng qī rì nǐ zuò shén me?", ko: "일요일에 무엇을 합니까?" },
    { zh: "星期日我不上课。", pinyin: "xīng qī rì wǒ bú shàng kè.", ko: "일요일에 저는 수업이 없습니다." },
    { zh: "这个星期日是我的生日。", pinyin: "zhè ge xīng qī rì shì wǒ de shēng rì.", ko: "이번 일요일은 제 생일입니다." },
  ],
  "今年": [
    { zh: "我今年十七岁。", pinyin: "wǒ jīn nián shí qī suì.", ko: "저는 올해 열일곱 살입니다." },
    { zh: "今年你多大？", pinyin: "jīn nián nǐ duō dà?", ko: "올해 몇 살입니까?" },
    { zh: "今年我想学汉语。", pinyin: "jīn nián wǒ xiǎng xué hàn yǔ.", ko: "올해 저는 중국어를 배우고 싶습니다." },
  ],
  "将来": [
    { zh: "你将来想做什么？", pinyin: "nǐ jiāng lái xiǎng zuò shén me?", ko: "당신은 나중에 무엇을 하고 싶습니까?" },
    { zh: "我将来想当医生。", pinyin: "wǒ jiāng lái xiǎng dāng yī shēng.", ko: "저는 나중에 의사가 되고 싶습니다." },
    { zh: "将来我想去中国留学。", pinyin: "jiāng lái wǒ xiǎng qù zhōng guó liú xué.", ko: "나중에 저는 중국에 유학 가고 싶습니다." },
  ],
  "想": [
    { zh: "我想去中国。", pinyin: "wǒ xiǎng qù zhōng guó.", ko: "저는 중국에 가고 싶습니다." },
    { zh: "你想喝什么？", pinyin: "nǐ xiǎng hē shén me?", ko: "무엇을 마시고 싶습니까?" },
    { zh: "我很想你。", pinyin: "wǒ hěn xiǎng nǐ.", ko: "당신이 매우 보고 싶습니다." },
  ],
  "当": [
    { zh: "我想当老师。", pinyin: "wǒ xiǎng dāng lǎo shī.", ko: "저는 선생님이 되고 싶습니다." },
    { zh: "他将来想当医生。", pinyin: "tā jiāng lái xiǎng dāng yī shēng.", ko: "그는 나중에 의사가 되고 싶어 합니다." },
    { zh: "你想当什么？", pinyin: "nǐ xiǎng dāng shén me?", ko: "당신은 무엇이 되고 싶습니까?" },
  ],
  "医生": [
    { zh: "我妈妈是医生。", pinyin: "wǒ mā ma shì yī shēng.", ko: "제 어머니는 의사입니다." },
    { zh: "我将来想当医生。", pinyin: "wǒ jiāng lái xiǎng dāng yī shēng.", ko: "저는 나중에 의사가 되고 싶습니다." },
    { zh: "医生很忙。", pinyin: "yī shēng hěn máng.", ko: "의사는 매우 바쁩니다." },
  ],
  "汉语": [
    { zh: "我喜欢学汉语。", pinyin: "wǒ xǐ huan xué hàn yǔ.", ko: "저는 중국어 배우는 것을 좋아합니다." },
    { zh: "你会说汉语吗？", pinyin: "nǐ huì shuō hàn yǔ ma?", ko: "중국어를 할 줄 압니까?" },
    { zh: "汉语很有意思。", pinyin: "hàn yǔ hěn yǒu yì si.", ko: "중국어는 매우 재미있습니다." },
  ],
  "老师": [
    { zh: "王老师很好。", pinyin: "wáng lǎo shī hěn hǎo.", ko: "왕 선생님은 좋은 분입니다." },
    { zh: "我们的老师是中国人。", pinyin: "wǒ men de lǎo shī shì zhōng guó rén.", ko: "우리 선생님은 중국인입니다." },
    { zh: "老师，您好！", pinyin: "lǎo shī, nín hǎo!", ko: "선생님, 안녕하십니까!" },
  ],
  "公司职员": [
    { zh: "我爸爸是公司职员。", pinyin: "wǒ bà ba shì gōng sī zhí yuán.", ko: "제 아버지는 회사원입니다." },
    { zh: "我将来想当公司职员。", pinyin: "wǒ jiāng lái xiǎng dāng gōng sī zhí yuán.", ko: "저는 나중에 회사원이 되고 싶습니다." },
    { zh: "我姐姐是公司职员。", pinyin: "wǒ jiě jie shì gōng sī zhí yuán.", ko: "제 언니는 회사원입니다." },
  ],
  "公务员": [
    { zh: "他将来想当公务员。", pinyin: "tā jiāng lái xiǎng dāng gōng wù yuán.", ko: "그는 나중에 공무원이 되고 싶어 합니다." },
    { zh: "我爸爸是公务员。", pinyin: "wǒ bà ba shì gōng wù yuán.", ko: "제 아버지는 공무원입니다." },
    { zh: "公务员很忙吗？", pinyin: "gōng wù yuán hěn máng ma?", ko: "공무원은 매우 바쁩니까?" },
  ],
  "警察": [
    { zh: "我哥哥是警察。", pinyin: "wǒ gē ge shì jǐng chá.", ko: "제 형(오빠)은 경찰입니다." },
    { zh: "我将来想当警察。", pinyin: "wǒ jiāng lái xiǎng dāng jǐng chá.", ko: "저는 나중에 경찰이 되고 싶습니다." },
    { zh: "那个人是警察。", pinyin: "nà ge rén shì jǐng chá.", ko: "저 사람은 경찰입니다." },
  ],
  "消防员": [
    { zh: "消防员很勇敢。", pinyin: "xiāo fáng yuán hěn yǒng gǎn.", ko: "소방관은 매우 용감합니다." },
    { zh: "我哥哥是消防员。", pinyin: "wǒ gē ge shì xiāo fáng yuán.", ko: "제 오빠는 소방관입니다." },
    { zh: "他将来想当消防员。", pinyin: "tā jiāng lái xiǎng dāng xiāo fáng yuán.", ko: "그는 나중에 소방관이 되고 싶어 합니다." },
  ],
  "护士": [
    { zh: "她想当护士。", pinyin: "tā xiǎng dāng hù shi.", ko: "그녀는 간호사가 되고 싶어 합니다." },
    { zh: "我姐姐是护士。", pinyin: "wǒ jiě jie shì hù shi.", ko: "제 언니는 간호사입니다." },
    { zh: "护士很亲切。", pinyin: "hù shi hěn qīn qiè.", ko: "간호사는 매우 친절합니다." },
  ],
  "爱好": [
    { zh: "你的爱好是什么？", pinyin: "nǐ de ài hào shì shén me?", ko: "당신의 취미는 무엇입니까?" },
    { zh: "我的爱好是看书。", pinyin: "wǒ de ài hào shì kàn shū.", ko: "제 취미는 독서입니다." },
    { zh: "他的爱好很多。", pinyin: "tā de ài hào hěn duō.", ko: "그는 취미가 많습니다." },
  ],
  "跳舞": [
    { zh: "我妹妹喜欢跳舞。", pinyin: "wǒ mèi mei xǐ huan tiào wǔ.", ko: "제 여동생은 춤추는 것을 좋아합니다." },
    { zh: "你会跳舞吗？", pinyin: "nǐ huì tiào wǔ ma?", ko: "춤을 출 줄 압니까?" },
    { zh: "我们一起跳舞吧。", pinyin: "wǒ men yì qǐ tiào wǔ ba.", ko: "우리 함께 춤을 춥시다." },
  ],
  "画画儿": [
    { zh: "我的爱好是画画儿。", pinyin: "wǒ de ài hào shì huà huàr.", ko: "제 취미는 그림 그리기입니다." },
    { zh: "我妹妹喜欢画画儿。", pinyin: "wǒ mèi mei xǐ huan huà huàr.", ko: "제 여동생은 그림 그리기를 좋아합니다." },
    { zh: "你会画画儿吗？", pinyin: "nǐ huì huà huàr ma?", ko: "그림을 그릴 줄 압니까?" },
  ],
  "看电影": [
    { zh: "周末我们去看电影吧。", pinyin: "zhōu mò wǒ men qù kàn diàn yǐng ba.", ko: "주말에 우리 영화 보러 갑시다." },
    { zh: "我的爱好是看电影。", pinyin: "wǒ de ài hào shì kàn diàn yǐng.", ko: "제 취미는 영화 보기입니다." },
    { zh: "你喜欢看电影吗？", pinyin: "nǐ xǐ huan kàn diàn yǐng ma?", ko: "영화 보는 것을 좋아합니까?" },
  ],
  "拍照": [
    { zh: "我们在这儿拍照吧。", pinyin: "wǒ men zài zhèr pāi zhào ba.", ko: "우리 여기에서 사진을 찍읍시다." },
    { zh: "我的爱好是拍照。", pinyin: "wǒ de ài hào shì pāi zhào.", ko: "제 취미는 사진 찍기입니다." },
    { zh: "这儿可以拍照吗？", pinyin: "zhèr kě yǐ pāi zhào ma?", ko: "여기서 사진을 찍어도 됩니까?" },
  ],
  "唱歌": [
    { zh: "她唱歌唱得很好。", pinyin: "tā chàng gē chàng de hěn hǎo.", ko: "그녀는 노래를 잘 부릅니다." },
    { zh: "我们去唱歌吧。", pinyin: "wǒ men qù chàng gē ba.", ko: "우리 노래 부르러 갑시다." },
    { zh: "我的爱好是唱歌。", pinyin: "wǒ de ài hào shì chàng gē.", ko: "제 취미는 노래 부르기입니다." },
  ],
  "看书": [
    { zh: "我每天晚上看书。", pinyin: "wǒ měi tiān wǎn shang kàn shū.", ko: "저는 매일 저녁 책을 읽습니다." },
    { zh: "我的爱好是看书。", pinyin: "wǒ de ài hào shì kàn shū.", ko: "제 취미는 독서입니다." },
    { zh: "他在图书馆看书。", pinyin: "tā zài tú shū guǎn kàn shū.", ko: "그는 도서관에서 책을 읽습니다." },
  ],
  "听音乐": [
    { zh: "我喜欢听音乐。", pinyin: "wǒ xǐ huan tīng yīn yuè.", ko: "저는 음악 듣는 것을 좋아합니다." },
    { zh: "他在房间里听音乐。", pinyin: "tā zài fáng jiān li tīng yīn yuè.", ko: "그는 방에서 음악을 듣습니다." },
    { zh: "我的爱好是听音乐。", pinyin: "wǒ de ài hào shì tīng yīn yuè.", ko: "제 취미는 음악 감상입니다." },
  ],
  "玩游戏": [
    { zh: "弟弟每天玩游戏。", pinyin: "dì di měi tiān wán yóu xì.", ko: "남동생은 매일 게임을 합니다." },
    { zh: "我们一起玩游戏吧。", pinyin: "wǒ men yì qǐ wán yóu xì ba.", ko: "우리 함께 게임을 합시다." },
    { zh: "你喜欢玩游戏吗？", pinyin: "nǐ xǐ huan wán yóu xì ma?", ko: "게임 하는 것을 좋아합니까?" },
  ],
  "旅行": [
    { zh: "我想去中国旅行。", pinyin: "wǒ xiǎng qù zhōng guó lǚ xíng.", ko: "저는 중국으로 여행을 가고 싶습니다." },
    { zh: "我的爱好是旅行。", pinyin: "wǒ de ài hào shì lǚ xíng.", ko: "제 취미는 여행입니다." },
    { zh: "你去过哪儿旅行？", pinyin: "nǐ qù guo nǎr lǚ xíng?", ko: "어디로 여행을 가 봤습니까?" },
  ],
  "喜欢": [
    { zh: "我喜欢吃中国菜。", pinyin: "wǒ xǐ huan chī zhōng guó cài.", ko: "저는 중국 음식을 좋아합니다." },
    { zh: "你喜欢什么颜色？", pinyin: "nǐ xǐ huan shén me yán sè?", ko: "무슨 색을 좋아합니까?" },
    { zh: "我很喜欢我的老师。", pinyin: "wǒ hěn xǐ huan wǒ de lǎo shī.", ko: "저는 우리 선생님을 매우 좋아합니다." },
  ],
  "孔子": [
    { zh: "孔子是有名的老师。", pinyin: "kǒng zǐ shì yǒu míng de lǎo shī.", ko: "공자는 유명한 스승입니다." },
    { zh: "孔子是中国人。", pinyin: "kǒng zǐ shì zhōng guó rén.", ko: "공자는 중국 사람입니다." },
    { zh: "你知道孔子吗？", pinyin: "nǐ zhī dào kǒng zǐ ma?", ko: "공자를 압니까?" },
  ],
  "说": [
    { zh: "你说得对。", pinyin: "nǐ shuō de duì.", ko: "당신 말이 맞습니다." },
    { zh: "请再说一遍。", pinyin: "qǐng zài shuō yí biàn.", ko: "한 번 더 말씀해 주십시오." },
    { zh: "他会说汉语。", pinyin: "tā huì shuō hàn yǔ.", ko: "그는 중국어를 할 줄 압니다." },
  ],
  "行": [
    { zh: "三人行，必有我师。", pinyin: "sān rén xíng, bì yǒu wǒ shī.", ko: "세 사람이 길을 가면 반드시 그중에 나의 스승이 있다." },
    { zh: "孔子说：三人行，必有我师。", pinyin: "kǒng zǐ shuō: sān rén xíng, bì yǒu wǒ shī.", ko: "공자가 말했습니다. 세 사람이 길을 가면 반드시 나의 스승이 있다." },
    { zh: "三人行，必有我师焉。", pinyin: "sān rén xíng, bì yǒu wǒ shī yān.", ko: "세 사람이 길을 가면 반드시 그 가운데 나의 스승이 있습니다." },
  ],
  "必": [
    { zh: "三人行，必有我师。", pinyin: "sān rén xíng, bì yǒu wǒ shī.", ko: "세 사람이 길을 가면 반드시 그중에 나의 스승이 있다." },
    { zh: "孔子说：三人行，必有我师。", pinyin: "kǒng zǐ shuō: sān rén xíng, bì yǒu wǒ shī.", ko: "공자가 말했습니다. 세 사람이 길을 가면 반드시 나의 스승이 있다." },
    { zh: "三人行，必有我师焉。", pinyin: "sān rén xíng, bì yǒu wǒ shī yān.", ko: "세 사람이 길을 가면 반드시 그 가운데 나의 스승이 있습니다." },
  ],
  "师": [
    { zh: "三人行，必有我师。", pinyin: "sān rén xíng, bì yǒu wǒ shī.", ko: "세 사람이 길을 가면 반드시 그중에 나의 스승이 있다." },
    { zh: "孔子说：三人行，必有我师。", pinyin: "kǒng zǐ shuō: sān rén xíng, bì yǒu wǒ shī.", ko: "공자가 말했습니다. 세 사람이 길을 가면 반드시 나의 스승이 있다." },
    { zh: "三人行，必有我师焉。", pinyin: "sān rén xíng, bì yǒu wǒ shī yān.", ko: "세 사람이 길을 가면 반드시 그 가운데 나의 스승이 있습니다." },
  ],
  "那": [
    { zh: "那我们明天见吧。", pinyin: "nà wǒ men míng tiān jiàn ba.", ko: "그러면 우리 내일 만납시다." },
    { zh: "那是我的书。", pinyin: "nà shì wǒ de shū.", ko: "저것은 제 책입니다." },
    { zh: "那件衣服很好看。", pinyin: "nà jiàn yī fu hěn hǎo kàn.", ko: "저 옷은 매우 예쁩니다." },
  ],
  "也": [
    { zh: "我也喜欢看书。", pinyin: "wǒ yě xǐ huan kàn shū.", ko: "저도 책 읽는 것을 좋아합니다." },
    { zh: "他也是学生。", pinyin: "tā yě shì xué sheng.", ko: "그도 학생입니다." },
    { zh: "我也想去。", pinyin: "wǒ yě xiǎng qù.", ko: "저도 가고 싶습니다." },
  ],
  "教师": [
    { zh: "我将来想当教师。", pinyin: "wǒ jiāng lái xiǎng dāng jiào shī.", ko: "저는 나중에 교사가 되고 싶습니다." },
    { zh: "我妈妈是教师。", pinyin: "wǒ mā ma shì jiào shī.", ko: "제 어머니는 교사입니다." },
    { zh: "孔子是有名的教师。", pinyin: "kǒng zǐ shì yǒu míng de jiào shī.", ko: "공자는 유명한 교사입니다." },
  ],
  "弟子": [
    { zh: "孔子有很多弟子。", pinyin: "kǒng zǐ yǒu hěn duō dì zǐ.", ko: "공자에게는 제자가 많았습니다." },
    { zh: "他是孔子的弟子。", pinyin: "tā shì kǒng zǐ de dì zǐ.", ko: "그는 공자의 제자입니다." },
    { zh: "老师的弟子很多。", pinyin: "lǎo shī de dì zǐ hěn duō.", ko: "선생님의 제자가 많습니다." },
  ],
  "学长": [
    { zh: "他是我的学长。", pinyin: "tā shì wǒ de xué zhǎng.", ko: "그는 제 선배입니다." },
    { zh: "学长，你好！", pinyin: "xué zhǎng, nǐ hǎo!", ko: "선배, 안녕하세요!" },
    { zh: "那个学长很帅。", pinyin: "nà ge xué zhǎng hěn shuài.", ko: "저 선배는 매우 멋있습니다." },
  ],
  "学弟": [
    { zh: "他是我的学弟。", pinyin: "tā shì wǒ de xué dì.", ko: "그는 제 남자 후배입니다." },
    { zh: "我的学弟很聪明。", pinyin: "wǒ de xué dì hěn cōng ming.", ko: "제 남자 후배는 매우 똑똑합니다." },
    { zh: "学弟，你好！", pinyin: "xué dì, nǐ hǎo!", ko: "후배, 안녕!" },
  ],
  "学妹": [
    { zh: "她是我的学妹。", pinyin: "tā shì wǒ de xué mèi.", ko: "그녀는 제 여자 후배입니다." },
    { zh: "学妹，你好！", pinyin: "xué mèi, nǐ hǎo!", ko: "후배, 안녕!" },
    { zh: "我的学妹喜欢唱歌。", pinyin: "wǒ de xué mèi xǐ huan chàng gē.", ko: "제 여자 후배는 노래 부르기를 좋아합니다." },
  ],
  "祝": [
    { zh: "祝你生日快乐！", pinyin: "zhù nǐ shēng rì kuài lè!", ko: "생일 축하합니다!" },
    { zh: "祝你好运！", pinyin: "zhù nǐ hǎo yùn!", ko: "행운을 빕니다!" },
    { zh: "祝你身体健康！", pinyin: "zhù nǐ shēn tǐ jiàn kāng!", ko: "건강하시기를 바랍니다!" },
  ],
  "生日": [
    { zh: "你的生日是几月几号？", pinyin: "nǐ de shēng rì shì jǐ yuè jǐ hào?", ko: "당신의 생일은 몇 월 며칠입니까?" },
    { zh: "祝你生日快乐！", pinyin: "zhù nǐ shēng rì kuài lè!", ko: "생일 축하합니다!" },
    { zh: "今天是我妈妈的生日。", pinyin: "jīn tiān shì wǒ mā ma de shēng rì.", ko: "오늘은 제 어머니의 생신입니다." },
  ],
  "快乐": [
    { zh: "新年快乐！", pinyin: "xīn nián kuài lè!", ko: "새해 복 많이 받으십시오!" },
    { zh: "祝你生日快乐！", pinyin: "zhù nǐ shēng rì kuài lè!", ko: "생일 축하합니다!" },
    { zh: "我每天都很快乐。", pinyin: "wǒ měi tiān dōu hěn kuài lè.", ko: "저는 매일 매우 즐겁습니다." },
  ],
  "请客": [
    { zh: "今天我请客。", pinyin: "jīn tiān wǒ qǐng kè.", ko: "오늘은 제가 한턱내겠습니다." },
    { zh: "谁请客？", pinyin: "shéi qǐng kè?", ko: "누가 한턱냅니까?" },
    { zh: "明天我请客，我们去吃北京烤鸭吧。", pinyin: "míng tiān wǒ qǐng kè, wǒ men qù chī běi jīng kǎo yā ba.", ko: "내일 제가 한턱낼 테니 베이징 오리구이를 먹으러 갑시다." },
  ],
  "哇": [
    { zh: "哇，太好了！", pinyin: "wā, tài hǎo le!", ko: "와, 정말 잘됐습니다!" },
    { zh: "哇，你的汉语真好！", pinyin: "wā, nǐ de hàn yǔ zhēn hǎo!", ko: "와, 중국어를 정말 잘하는군요!" },
    { zh: "哇，这件旗袍真漂亮！", pinyin: "wā, zhè jiàn qí páo zhēn piào liang!", ko: "와, 이 치파오는 정말 예쁩니다!" },
  ],
  "太~了": [
    { zh: "太好吃了！", pinyin: "tài hǎo chī le!", ko: "너무 맛있습니다!" },
    { zh: "太好了！", pinyin: "tài hǎo le!", ko: "정말 잘됐습니다!" },
    { zh: "今天太冷了。", pinyin: "jīn tiān tài lěng le.", ko: "오늘은 너무 춥습니다." },
  ],
  "好运": [
    { zh: "祝你好运！", pinyin: "zhù nǐ hǎo yùn!", ko: "행운을 빕니다!" },
    { zh: "祝你考试好运！", pinyin: "zhù nǐ kǎo shì hǎo yùn!", ko: "시험 잘 보기를 바랍니다!" },
    { zh: "我希望你有好运。", pinyin: "wǒ xī wàng nǐ yǒu hǎo yùn.", ko: "당신에게 행운이 있기를 바랍니다." },
  ],
  "恭喜": [
    { zh: "恭喜你！", pinyin: "gōng xǐ nǐ!", ko: "축하합니다!" },
    { zh: "恭喜恭喜！", pinyin: "gōng xǐ gōng xǐ!", ko: "축하합니다!" },
    { zh: "恭喜你考上大学！", pinyin: "gōng xǐ nǐ kǎo shàng dà xué!", ko: "대학에 합격한 것을 축하합니다!" },
  ],
  "祝贺": [
    { zh: "祝贺你考上大学！", pinyin: "zhù hè nǐ kǎo shàng dà xué!", ko: "대학 합격을 축하합니다!" },
    { zh: "祝贺你！", pinyin: "zhù hè nǐ!", ko: "축하합니다!" },
    { zh: "祝贺你生日快乐！", pinyin: "zhù hè nǐ shēng rì kuài lè!", ko: "생일을 축하합니다!" },
  ],
  "希望": [
    { zh: "我希望你幸福。", pinyin: "wǒ xī wàng nǐ xìng fú.", ko: "당신이 행복하기를 바랍니다." },
    { zh: "我希望明天天气很好。", pinyin: "wǒ xī wàng míng tiān tiān qì hěn hǎo.", ko: "내일 날씨가 좋기를 바랍니다." },
    { zh: "我希望将来当老师。", pinyin: "wǒ xī wàng jiāng lái dāng lǎo shī.", ko: "저는 나중에 선생님이 되기를 바랍니다." },
  ],
  "幸福": [
    { zh: "祝你幸福！", pinyin: "zhù nǐ xìng fú!", ko: "행복하십시오!" },
    { zh: "我们家很幸福。", pinyin: "wǒ men jiā hěn xìng fú.", ko: "우리 집은 매우 행복합니다." },
    { zh: "我希望你幸福。", pinyin: "wǒ xī wàng nǐ xìng fú.", ko: "당신이 행복하기를 바랍니다." },
  ],
  "健康": [
    { zh: "祝你身体健康！", pinyin: "zhù nǐ shēn tǐ jiàn kāng!", ko: "건강하십시오!" },
    { zh: "我爷爷很健康。", pinyin: "wǒ yé ye hěn jiàn kāng.", ko: "제 할아버지는 매우 건강하십니다." },
    { zh: "健康最重要。", pinyin: "jiàn kāng zuì zhòng yào.", ko: "건강이 가장 중요합니다." },
  ],
  "看": [
    { zh: "我在看电视。", pinyin: "wǒ zài kàn diàn shì.", ko: "저는 텔레비전을 보고 있습니다." },
    { zh: "你看，下雪了！", pinyin: "nǐ kàn, xià xuě le!", ko: "보세요, 눈이 옵니다!" },
    { zh: "我喜欢看漫画。", pinyin: "wǒ xǐ huan kàn màn huà.", ko: "저는 만화 보는 것을 좋아합니다." },
  ],
  "过": [
    { zh: "你看过这本小说吗？", pinyin: "nǐ kàn guo zhè běn xiǎo shuō ma?", ko: "이 소설을 읽어 본 적이 있습니까?" },
    { zh: "我去过北京。", pinyin: "wǒ qù guo běi jīng.", ko: "저는 베이징에 가 본 적이 있습니다." },
    { zh: "你吃过麻婆豆腐吗？", pinyin: "nǐ chī guo má pó dòu fu ma?", ko: "마파두부를 먹어 본 적이 있습니까?" },
  ],
  "小说": [
    { zh: "这本小说很有意思。", pinyin: "zhè běn xiǎo shuō hěn yǒu yì si.", ko: "이 소설은 매우 재미있습니다." },
    { zh: "我喜欢看小说。", pinyin: "wǒ xǐ huan kàn xiǎo shuō.", ko: "저는 소설 읽는 것을 좋아합니다." },
    { zh: "你看过中国小说吗？", pinyin: "nǐ kàn guo zhōng guó xiǎo shuō ma?", ko: "중국 소설을 읽어 본 적이 있습니까?" },
  ],
  "没有": [
    { zh: "我没有看过中国电影。", pinyin: "wǒ méi yǒu kàn guo zhōng guó diàn yǐng.", ko: "저는 중국 영화를 본 적이 없습니다." },
    { zh: "我没有哥哥。", pinyin: "wǒ méi yǒu gē ge.", ko: "저는 오빠가 없습니다." },
    { zh: "我没有去过中国。", pinyin: "wǒ méi yǒu qù guo zhōng guó.", ko: "저는 중국에 가 본 적이 없습니다." },
  ],
  "最": [
    { zh: "我最喜欢春天。", pinyin: "wǒ zuì xǐ huan chūn tiān.", ko: "저는 봄을 가장 좋아합니다." },
    { zh: "你最喜欢什么颜色？", pinyin: "nǐ zuì xǐ huan shén me yán sè?", ko: "무슨 색을 가장 좋아합니까?" },
    { zh: "这家的麻婆豆腐最好吃。", pinyin: "zhè jiā de má pó dòu fu zuì hǎo chī.", ko: "이 집의 마파두부가 가장 맛있습니다." },
  ],
  "有名": [
    { zh: "李白是有名的诗人。", pinyin: "lǐ bái shì yǒu míng de shī rén.", ko: "이백은 유명한 시인입니다." },
    { zh: "这家饭馆很有名。", pinyin: "zhè jiā fàn guǎn hěn yǒu míng.", ko: "이 식당은 매우 유명합니다." },
    { zh: "孔子是有名的教育家。", pinyin: "kǒng zǐ shì yǒu míng de jiào yù jiā.", ko: "공자는 유명한 교육자입니다." },
  ],
  "诗": [
    { zh: "我读过李白的诗。", pinyin: "wǒ dú guo lǐ bái de shī.", ko: "저는 이백의 시를 읽어 본 적이 있습니다." },
    { zh: "你喜欢诗吗？", pinyin: "nǐ xǐ huan shī ma?", ko: "시를 좋아합니까?" },
    { zh: "这首诗很有名。", pinyin: "zhè shǒu shī hěn yǒu míng.", ko: "이 시는 매우 유명합니다." },
  ],
  "随笔": [
    { zh: "我喜欢看随笔。", pinyin: "wǒ xǐ huan kàn suí bǐ.", ko: "저는 수필 읽는 것을 좋아합니다." },
    { zh: "这本随笔很有意思。", pinyin: "zhè běn suí bǐ hěn yǒu yì si.", ko: "이 수필은 매우 재미있습니다." },
    { zh: "我读过他的随笔。", pinyin: "wǒ dú guo tā de suí bǐ.", ko: "저는 그의 수필을 읽어 본 적이 있습니다." },
  ],
  "游记": [
    { zh: "他写过一本游记。", pinyin: "tā xiě guo yì běn yóu jì.", ko: "그는 기행문을 한 권 쓴 적이 있습니다." },
    { zh: "你看过这本游记吗？", pinyin: "nǐ kàn guo zhè běn yóu jì ma?", ko: "이 여행기를 읽어 본 적이 있습니까?" },
    { zh: "我喜欢看游记。", pinyin: "wǒ xǐ huan kàn yóu jì.", ko: "저는 여행기 읽는 것을 좋아합니다." },
  ],
  "汉诗": [
    { zh: "你学过汉诗吗？", pinyin: "nǐ xué guo hàn shī ma?", ko: "한시를 배워 본 적이 있습니까?" },
    { zh: "我喜欢读汉诗。", pinyin: "wǒ xǐ huan dú hàn shī.", ko: "저는 한시 읽는 것을 좋아합니다." },
    { zh: "这首汉诗很有名。", pinyin: "zhè shǒu hàn shī hěn yǒu míng.", ko: "이 한시는 매우 유명합니다." },
  ],
  "漫画": [
    { zh: "我弟弟最喜欢看漫画。", pinyin: "wǒ dì di zuì xǐ huan kàn màn huà.", ko: "제 남동생은 만화 보는 것을 가장 좋아합니다." },
    { zh: "你看过这本漫画吗？", pinyin: "nǐ kàn guo zhè běn màn huà ma?", ko: "이 만화책을 본 적이 있습니까?" },
    { zh: "这本漫画很有意思。", pinyin: "zhè běn màn huà hěn yǒu yì si.", ko: "이 만화는 매우 재미있습니다." },
  ],
  "要": [
    { zh: "我要这件。", pinyin: "wǒ yào zhè jiàn.", ko: "이것으로 주십시오." },
    { zh: "你要什么颜色？", pinyin: "nǐ yào shén me yán sè?", ko: "무슨 색을 원합니까?" },
    { zh: "我要一杯咖啡。", pinyin: "wǒ yào yì bēi kā fēi.", ko: "커피 한 잔 주십시오." },
  ],
  "买": [
    { zh: "我想买一件旗袍。", pinyin: "wǒ xiǎng mǎi yí jiàn qí páo.", ko: "저는 치파오를 한 벌 사고 싶습니다." },
    { zh: "你想买什么？", pinyin: "nǐ xiǎng mǎi shén me?", ko: "무엇을 사고 싶습니까?" },
    { zh: "我买了一本小说。", pinyin: "wǒ mǎi le yì běn xiǎo shuō.", ko: "저는 소설책을 한 권 샀습니다." },
  ],
  "卖": [
    { zh: "这儿卖旗袍吗？", pinyin: "zhèr mài qí páo ma?", ko: "여기에서 치파오를 팝니까?" },
    { zh: "这儿卖什么？", pinyin: "zhèr mài shén me?", ko: "여기서는 무엇을 팝니까?" },
    { zh: "这家商店卖衣服。", pinyin: "zhè jiā shāng diàn mài yī fu.", ko: "이 가게는 옷을 팝니다." },
  ],
  "件": [
    { zh: "这件衣服多少钱？", pinyin: "zhè jiàn yī fu duō shao qián?", ko: "이 옷은 얼마입니까?" },
    { zh: "我买了一件衣服。", pinyin: "wǒ mǎi le yí jiàn yī fu.", ko: "저는 옷을 한 벌 샀습니다." },
    { zh: "这件很漂亮。", pinyin: "zhè jiàn hěn piào liang.", ko: "이 옷은 매우 예쁩니다." },
  ],
  "旗袍": [
    { zh: "这件旗袍很漂亮。", pinyin: "zhè jiàn qí páo hěn piào liang.", ko: "이 치파오는 매우 예쁩니다." },
    { zh: "我想买一件旗袍。", pinyin: "wǒ xiǎng mǎi yí jiàn qí páo.", ko: "저는 치파오를 한 벌 사고 싶습니다." },
    { zh: "旗袍是中国的传统衣服。", pinyin: "qí páo shì zhōng guó de chuán tǒng yī fu.", ko: "치파오는 중국의 전통 옷입니다." },
  ],
  "长袍": [
    { zh: "他穿着一件长袍。", pinyin: "tā chuān zhe yí jiàn cháng páo.", ko: "그는 창파오를 한 벌 입고 있습니다." },
    { zh: "这件长袍很好看。", pinyin: "zhè jiàn cháng páo hěn hǎo kàn.", ko: "이 창파오는 매우 보기 좋습니다." },
    { zh: "长袍是中国的传统衣服。", pinyin: "cháng páo shì zhōng guó de chuán tǒng yī fu.", ko: "창파오는 중국의 전통 옷입니다." },
  ],
  "颜色": [
    { zh: "你喜欢什么颜色？", pinyin: "nǐ xǐ huan shén me yán sè?", ko: "당신은 무슨 색깔을 좋아합니까?" },
    { zh: "这个颜色很好看。", pinyin: "zhè ge yán sè hěn hǎo kàn.", ko: "이 색은 매우 예쁩니다." },
    { zh: "有别的颜色吗？", pinyin: "yǒu bié de yán sè ma?", ko: "다른 색이 있습니까?" },
  ],
  "红色": [
    { zh: "我要红色的。", pinyin: "wǒ yào hóng sè de.", ko: "빨간색으로 주십시오." },
    { zh: "我喜欢红色。", pinyin: "wǒ xǐ huan hóng sè.", ko: "저는 빨간색을 좋아합니다." },
    { zh: "这件红色的旗袍很漂亮。", pinyin: "zhè jiàn hóng sè de qí páo hěn piào liang.", ko: "이 빨간 치파오는 매우 예쁩니다." },
  ],
  "蓝色": [
    { zh: "天空是蓝色的。", pinyin: "tiān kōng shì lán sè de.", ko: "하늘은 파란색입니다." },
    { zh: "我要蓝色的。", pinyin: "wǒ yào lán sè de.", ko: "파란색으로 주십시오." },
    { zh: "你喜欢蓝色吗？", pinyin: "nǐ xǐ huan lán sè ma?", ko: "파란색을 좋아합니까?" },
  ],
  "白色": [
    { zh: "我有一件白色的衣服。", pinyin: "wǒ yǒu yí jiàn bái sè de yī fu.", ko: "저는 흰색 옷이 한 벌 있습니다." },
    { zh: "我要白色的。", pinyin: "wǒ yào bái sè de.", ko: "흰색으로 주십시오." },
    { zh: "白色的很好看。", pinyin: "bái sè de hěn hǎo kàn.", ko: "흰색이 매우 예쁩니다." },
  ],
  "黑色": [
    { zh: "有黑色的吗？", pinyin: "yǒu hēi sè de ma?", ko: "검은색이 있습니까?" },
    { zh: "我不喜欢黑色。", pinyin: "wǒ bù xǐ huan hēi sè.", ko: "저는 검은색을 좋아하지 않습니다." },
    { zh: "他穿着一件黑色的衣服。", pinyin: "tā chuān zhe yí jiàn hēi sè de yī fu.", ko: "그는 검은색 옷을 입고 있습니다." },
  ],
  "绿色": [
    { zh: "我最喜欢绿色。", pinyin: "wǒ zuì xǐ huan lǜ sè.", ko: "저는 초록색을 가장 좋아합니다." },
    { zh: "我要绿色的。", pinyin: "wǒ yào lǜ sè de.", ko: "초록색으로 주십시오." },
    { zh: "这件绿色的衣服多少钱？", pinyin: "zhè jiàn lǜ sè de yī fu duō shao qián?", ko: "이 초록색 옷은 얼마입니까?" },
  ],
  "黄色": [
    { zh: "这件黄色的很好看。", pinyin: "zhè jiàn huáng sè de hěn hǎo kàn.", ko: "이 노란색 옷은 매우 예쁩니다." },
    { zh: "我要黄色的。", pinyin: "wǒ yào huáng sè de.", ko: "노란색으로 주십시오." },
    { zh: "你喜欢黄色吗？", pinyin: "nǐ xǐ huan huáng sè ma?", ko: "노란색을 좋아합니까?" },
  ],
  "吃": [
    { zh: "你想吃什么？", pinyin: "nǐ xiǎng chī shén me?", ko: "무엇을 먹고 싶습니까?" },
    { zh: "我们去吃饭吧。", pinyin: "wǒ men qù chī fàn ba.", ko: "우리 밥 먹으러 갑시다." },
    { zh: "你吃过北京烤鸭吗？", pinyin: "nǐ chī guo běi jīng kǎo yā ma?", ko: "베이징 오리구이를 먹어 본 적이 있습니까?" },
  ],
  "麻婆豆腐": [
    { zh: "麻婆豆腐很辣。", pinyin: "má pó dòu fu hěn là.", ko: "마파두부는 맵습니다." },
    { zh: "我最喜欢吃麻婆豆腐。", pinyin: "wǒ zuì xǐ huan chī má pó dòu fu.", ko: "저는 마파두부를 가장 좋아합니다." },
    { zh: "麻婆豆腐好吃吗？", pinyin: "má pó dòu fu hǎo chī ma?", ko: "마파두부는 맛있습니까?" },
  ],
  "来": [
    { zh: "来一个麻婆豆腐。", pinyin: "lái yí ge má pó dòu fu.", ko: "마파두부 하나 주십시오." },
    { zh: "服务员，来一碗炸酱面。", pinyin: "fú wù yuán, lái yì wǎn zhá jiàng miàn.", ko: "종업원, 짜장면 한 그릇 주십시오." },
    { zh: "再来一个点心。", pinyin: "zài lái yí ge diǎn xin.", ko: "딤섬 하나 더 주십시오." },
  ],
  "点": [
    { zh: "你们点什么？", pinyin: "nǐ men diǎn shén me?", ko: "무엇을 주문하시겠습니까?" },
    { zh: "我们点北京烤鸭吧。", pinyin: "wǒ men diǎn běi jīng kǎo yā ba.", ko: "우리 베이징 오리구이를 주문합시다." },
    { zh: "你想点什么菜？", pinyin: "nǐ xiǎng diǎn shén me cài?", ko: "무슨 요리를 주문하고 싶습니까?" },
  ],
  "个": [
    { zh: "我要两个点心。", pinyin: "wǒ yào liǎng ge diǎn xin.", ko: "딤섬 두 개 주십시오." },
    { zh: "我有一个妹妹。", pinyin: "wǒ yǒu yí ge mèi mei.", ko: "저는 여동생이 한 명 있습니다." },
    { zh: "来一个麻辣烫。", pinyin: "lái yí ge má là tàng.", ko: "마라탕 하나 주십시오." },
  ],
  "北京烤鸭": [
    { zh: "北京烤鸭很好吃。", pinyin: "běi jīng kǎo yā hěn hǎo chī.", ko: "베이징 오리구이는 매우 맛있습니다." },
    { zh: "你吃过北京烤鸭吗？", pinyin: "nǐ chī guo běi jīng kǎo yā ma?", ko: "베이징 오리구이를 먹어 본 적이 있습니까?" },
    { zh: "我们点一个北京烤鸭吧。", pinyin: "wǒ men diǎn yí ge běi jīng kǎo yā ba.", ko: "우리 베이징 오리구이를 하나 주문합시다." },
  ],
  "麻辣烫": [
    { zh: "我想吃麻辣烫。", pinyin: "wǒ xiǎng chī má là tàng.", ko: "저는 마라탕을 먹고 싶습니다." },
    { zh: "麻辣烫很辣。", pinyin: "má là tàng hěn là.", ko: "마라탕은 맵습니다." },
    { zh: "你喜欢吃麻辣烫吗？", pinyin: "nǐ xǐ huan chī má là tàng ma?", ko: "마라탕을 좋아합니까?" },
  ],
  "炸酱面": [
    { zh: "来两碗炸酱面。", pinyin: "lái liǎng wǎn zhá jiàng miàn.", ko: "짜장면 두 그릇 주십시오." },
    { zh: "我想吃炸酱面。", pinyin: "wǒ xiǎng chī zhá jiàng miàn.", ko: "저는 짜장면을 먹고 싶습니다." },
    { zh: "北京的炸酱面很有名。", pinyin: "běi jīng de zhá jiàng miàn hěn yǒu míng.", ko: "베이징의 짜장면은 매우 유명합니다." },
  ],
  "点心": [
    { zh: "这儿的点心很有名。", pinyin: "zhèr de diǎn xin hěn yǒu míng.", ko: "이곳의 딤섬은 매우 유명합니다." },
    { zh: "我们点几个点心吧。", pinyin: "wǒ men diǎn jǐ ge diǎn xin ba.", ko: "우리 딤섬을 몇 개 주문합시다." },
    { zh: "你喜欢吃点心吗？", pinyin: "nǐ xǐ huan chī diǎn xin ma?", ko: "딤섬을 좋아합니까?" },
  ],
  "打包": [
    { zh: "服务员，请帮我打包。", pinyin: "fú wù yuán, qǐng bāng wǒ dǎ bāo.", ko: "종업원, 포장해 주십시오." },
    { zh: "这个菜可以打包吗？", pinyin: "zhè ge cài kě yǐ dǎ bāo ma?", ko: "이 요리를 포장할 수 있습니까?" },
    { zh: "我们打包吧。", pinyin: "wǒ men dǎ bāo ba.", ko: "우리 포장해 갑시다." },
  ],
  "西红柿炒鸡蛋": [
    { zh: "我会做西红柿炒鸡蛋。", pinyin: "wǒ huì zuò xī hóng shì chǎo jī dàn.", ko: "저는 토마토달걀볶음을 만들 줄 압니다." },
    { zh: "我最喜欢吃西红柿炒鸡蛋。", pinyin: "wǒ zuì xǐ huan chī xī hóng shì chǎo jī dàn.", ko: "저는 토마토달걀볶음을 가장 좋아합니다." },
    { zh: "来一个西红柿炒鸡蛋。", pinyin: "lái yí ge xī hóng shì chǎo jī dàn.", ko: "토마토달걀볶음 하나 주십시오." },
  ],
  "孟母三迁": [
    { zh: "孟母三迁是一个有名的故事。", pinyin: "mèng mǔ sān qiān shì yí gè yǒu míng de gù shi.", ko: "맹모삼천은 유명한 이야기입니다." },
    { zh: "你听过孟母三迁的故事吗？", pinyin: "nǐ tīng guo mèng mǔ sān qiān de gù shi ma?", ko: "맹모삼천 이야기를 들어 본 적이 있습니까?" },
    { zh: "孟母三迁说的是孟子的妈妈。", pinyin: "mèng mǔ sān qiān shuō de shì mèng zǐ de mā ma.", ko: "맹모삼천은 맹자의 어머니 이야기입니다." },
  ],
  "这山望着那山高。": [
    { zh: "他总是这山望着那山高。", pinyin: "tā zǒng shì zhè shān wàng zhe nà shān gāo.", ko: "그는 늘 남의 떡이 더 커 보인다고 생각합니다." },
    { zh: "不要这山望着那山高。", pinyin: "bú yào zhè shān wàng zhe nà shān gāo.", ko: "남의 떡이 커 보인다고 욕심내지 마십시오." },
    { zh: "老师说：做事不能这山望着那山高。", pinyin: "lǎo shī shuō: zuò shì bù néng zhè shān wàng zhe nà shān gāo.", ko: "선생님께서 일할 때 남의 떡만 커 보여서는 안 된다고 하셨습니다." },
  ],
  "说曹操，曹操就到。": [
    { zh: "说曹操，曹操就到！你来了。", pinyin: "shuō cáo cāo, cáo cāo jiù dào! nǐ lái le.", ko: "호랑이도 제 말 하면 온다더니, 마침 오셨군요." },
    { zh: "真是说曹操，曹操就到。", pinyin: "zhēn shì shuō cáo cāo, cáo cāo jiù dào.", ko: "정말 호랑이도 제 말 하면 온다더니." },
    { zh: "我们正说他呢，他就来了，说曹操，曹操就到。", pinyin: "wǒ men zhèng shuō tā ne, tā jiù lái le, shuō cáo cāo, cáo cāo jiù dào.", ko: "우리가 막 그 사람 이야기를 하고 있었는데 왔네요. 호랑이도 제 말 하면 온다더니." },
  ],
};

/** 카드에 보여 줄 예문: 사용자가 넣은 것이 있으면 그것, 없으면 기본 예문. */
export function examplesOf(word: { hanzi: string; examples?: Example[] }): Example[] {
  return word.examples && word.examples.length > 0 ? word.examples : (WORD_EXAMPLES[word.hanzi] ?? []);
}
