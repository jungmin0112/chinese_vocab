"""tests/fixtures/fsrs-python.json 생성: 파이썬 fsrs 6.3.2 Scheduler(영어 단어장 설정)로
무작위 평가를 이어서 넣은 결과. lib/fsrs.ts가 같은 결과를 내는지 테스트에 쓴다.
학습 1단계 Hard 10분 덮어쓰기(review.py)는 넣지 않은 순수 Scheduler 결과다."""
import json, random, sys
from datetime import datetime, timedelta, timezone
from fsrs import Card, Rating, Scheduler

sch = Scheduler(learning_steps=(timedelta(minutes=5), timedelta(minutes=20)),
                relearning_steps=(timedelta(minutes=20),), enable_fuzzing=False)
R = {"again": Rating.Again, "hard": Rating.Hard, "good": Rating.Good, "easy": Rating.Easy}
rng = random.Random(20261201)
out = []
for _ in range(400):
    now = datetime(2026, 12, 1, tzinfo=timezone.utc) + timedelta(seconds=rng.randint(0, 6_000_000))
    card = Card(due=now)
    steps = []
    for i in range(rng.randint(1, 15)):
        r = rng.choice(list(R))
        if i > 0:
            mode = rng.random()
            if mode < 0.5:
                now = card.due + timedelta(seconds=rng.randint(0, 36000))
            elif mode < 0.8:
                now = card.due + timedelta(days=rng.randint(0, 40), seconds=rng.randint(0, 86400))
            else:  # 예정보다 일찍
                gap = int((card.due - now).total_seconds())
                now = now + timedelta(seconds=rng.randint(0, max(gap, 0)))
        card, _ = sch.review_card(card, R[r], review_datetime=now)
        d = card.to_dict()
        steps.append({"t": now.isoformat(), "r": r, "state": d["state"], "step": d["step"],
                      "s": d["stability"], "d": d["difficulty"], "due": d["due"]})
    out.append(steps)
json.dump(out, open(sys.argv[1], "w"), separators=(",", ":"))
print(len(out), sum(len(x) for x in out))
