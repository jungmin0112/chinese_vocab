# ts-fsrs ↔ 파이썬 fsrs 결과 비교

설계문서 6절의 "같은 입력에서 간격이 같은지" 확인용 스크립트.

```sh
python3 -m venv venv && ./venv/bin/pip install fsrs==6.3.2
npm i ts-fsrs@6.0.1
./venv/bin/python gen_python.py          # py.json 생성 (무작위 평가 500묶음, 3,888회)
node compare_one_step.mjs                # 같은 상태에서 한 번 평가했을 때 비교
node compare_first_divergence.mjs        # 묶음별 처음 어긋난 원인 분류
```

설정은 englishvocab `review.py`와 같다 (학습 5분→20분, 재학습 20분, fuzzing 끔, 학습 1단계 Hard 10분).
