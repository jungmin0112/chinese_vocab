import json, random
from datetime import datetime, timedelta, timezone
from fsrs import Card, Rating, Scheduler, State
sch = Scheduler(learning_steps=(timedelta(minutes=5), timedelta(minutes=20)), relearning_steps=(timedelta(minutes=20),), enable_fuzzing=False)
R = {"again":Rating.Again,"hard":Rating.Hard,"good":Rating.Good,"easy":Rating.Easy}
rng = random.Random(42)
out = []
for s in range(500):
    now = datetime(2026,12,1,0,0,tzinfo=timezone.utc) + timedelta(minutes=rng.randint(0,100000))
    card = Card(due=now)
    steps = []
    for i in range(rng.randint(1,15)):
        r = rng.choice(list(R))
        if i>0:
            mode = rng.random()
            gap = (card.due-now)
            if mode<0.6: now = card.due + timedelta(minutes=rng.randint(0,600))
            elif mode<0.8: now = card.due + timedelta(days=rng.randint(0,30), minutes=rng.randint(0,1440))
            else: now = now + gap*rng.random()  # early
        first = card.state==State.Learning and card.step==0
        card,_ = sch.review_card(card, R[r], review_datetime=now)
        if first and r=="hard": card.due = now+timedelta(minutes=10)
        steps.append({"t":now.isoformat(),"r":r,"due":card.due.isoformat(),"state":int(card.state),"step":card.step,"s":card.stability,"d":card.difficulty})
    out.append(steps)
json.dump(out, open("py.json","w"))
print(len(out), sum(len(x) for x in out))
