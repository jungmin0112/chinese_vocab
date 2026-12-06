# 비슷한 한자 표(lib/hanzi-lookalikes.ts)를 만드는 스크립트 (설계문서 18절).
#
# 쓰는 자료 (내려받아 같은 폴더에 둔다):
# - dictionary.txt: Make Me a Hanzi (https://github.com/skishore/makemeahanzi), LGPL-3.0 이상.
#   글자 짜임(decomposition), 소리 부분(etymology.phonetic), 읽기(pinyin)를 쓴다.
# - complete.json: Complete HSK Vocabulary (https://github.com/drkameleon/complete-hsk-vocabulary), MIT.
#   HSK 단어에 나오는 글자만 후보로 쓰고, 빈도(frequency)로 순서를 정한다.
#
# 쓰는 법: python3 -I scripts/gen-hanzi-lookalikes.py <자료 폴더> > /tmp/out.json
# 규칙: 짜임(⿰⿱ 등)이 같고 한쪽 부분이 같은 글자(소리 부분이 같으면 먼저), 획 하나 차이(大↔太),
#       읽기가 같은 글자는 뺀다(병음→간화자 문제에서 답이 둘이 되지 않게). 글자마다 최대 6개.
import json, sys
D = sys.argv[1]
dic = {}
for line in open(D + '/dictionary.txt', encoding='utf-8'):
    o = json.loads(line); dic[o['character']] = o
hsk = json.load(open(D + '/complete.json', encoding='utf-8'))
freq = {}
for w in hsk:
    for c in w['simplified']:
        f = w.get('frequency') or 10**6
        freq[c] = min(freq.get(c, 10**9), f)
common = {c for c in freq if c in dic}
IDC = set('⿰⿱⿲⿳⿴⿵⿶⿷⿸⿹⿺⿻')
STROKES = set('丶一丿乚亅丨㇏乙')
def split(c):
    d = dic.get(c, {}).get('decomposition', '')
    if not d or d[0] not in IDC or '？' in d: return None
    if d[0] in '⿲⿳': return None
    # top-level two parts (each may be a nested IDS)
    def parse(s, i):
        if s[i] in IDC:
            n = 3 if s[i] in '⿲⿳' else 2
            j = i + 1
            for _ in range(n): j = parse(s, j)
            return j
        return i + 1
    a_end = parse(d, 1); b_end = parse(d, a_end)
    return d[0], d[1:a_end], d[a_end:b_end]
def phon(c):
    e = dic.get(c, {}).get('etymology') or {}
    return e.get('phonetic')
parts = {c: split(c) for c in common}
def same_reading(a, b):
    ra = set(dic.get(a, {}).get('pinyin') or []); rb = set(dic.get(b, {}).get('pinyin') or [])
    return bool(ra & rb)
def lookalikes(t, k=6):
    s = split(t)
    out = {}
    if s:
        op, a, b = s
        ph = phon(t)
        for c, p in parts.items():
            if c == t or not p or p[0] != op or op == '⿻': continue
            score = None
            if p[1] == a and p[2] != b and a not in STROKES: score = 1 if (ph and a == ph) else 2
            if p[2] == b and p[1] != a and b not in STROKES: score = 1 if (ph and b == ph) else 2
            if score and not same_reading(c, t): out[c] = (score, freq[c])
        # one-stroke difference: t = X + stroke  ->  X
        for x in (a, b):
            other = b if x == a else a
            if other in STROKES and x in common and len(x) == 1 and not same_reading(x, t): out.setdefault(x, (0, freq[x]))
    # t + stroke -> c
    for c, p in parts.items():
        if c != t and p and not same_reading(c, t) and ((p[1] == t and p[2] in STROKES) or (p[2] == t and p[1] in STROKES)):
            out.setdefault(c, (0, freq[c]))
    return [c for c, _ in sorted(out.items(), key=lambda kv: kv[1])][:k]
targets = sys.argv[2] if len(sys.argv) > 2 else ''
if targets:
    for t in targets: print(t, ''.join(lookalikes(t)))
else:
    res = {}
    for t in sorted(common | set(sys.stdin.read())):
        if '一' <= t <= '鿿':
            l = lookalikes(t)
            if l: res[t] = ''.join(l)
    json.dump(res, sys.stdout, ensure_ascii=False, separators=(',', ':'))
