"""public/strokes/*.json 에 "parts"(부분이 끝나는 획 번호 목록)를 넣는다.

Make Me a Hanzi(LGPL) dictionary.txt 의 matches(획마다 분해 나무의 위치)에서
맨 위 단계 부분 번호가 바뀌는 곳을 끊는다. 위치를 모르는 획(null)이 이어지면 그것끼리 한 부분.
예) 旗 ⿰方⿱？其 → [4, 6, 14] (方 | 𠂉 | 其)

쓰는 법: python3 scripts/add-stroke-parts.py <dictionary.txt 경로>
"""
import glob
import json
import os
import sys


def parts(matches):
    keys = [("c", m[0]) if m else ("n",) for m in matches]
    ends = [i for i in range(1, len(keys)) if keys[i] != keys[i - 1]]
    return ends + [len(keys)]


def main(path):
    table = {}
    for line in open(path, encoding="utf8"):
        o = json.loads(line)
        table[o["character"]] = o["matches"]
    for f in glob.glob("public/strokes/*.json"):
        ch = chr(int(os.path.basename(f)[:-5], 16))
        data = json.load(open(f, encoding="utf8"))
        m = table.get(ch)
        if not m or len(m) != len(data["medians"]):
            continue
        data["parts"] = parts(m)
        json.dump(data, open(f, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main(sys.argv[1])
