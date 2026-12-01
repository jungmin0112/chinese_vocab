import fs from 'fs';
import { fsrs, createEmptyCard, Rating, State } from 'ts-fsrs';
const f = fsrs({ learning_steps:['5m','20m'], relearning_steps:['20m'], enable_fuzz:false });
const R={again:Rating.Again,hard:Rating.Hard,good:Rating.Good,easy:Rating.Easy};
const py = JSON.parse(fs.readFileSync('py.json'));
const cats={}; let seqBad=0;
for (const seq of py) {
  let card = createEmptyCard(new Date(seq[0].t));
  for (const st of seq) {
    const now = new Date(st.t); const prev=card;
    const first = card.state===State.New || (card.state===State.Learning && card.learning_steps===0);
    card = f.next(card, now, R[st.r]).card;
    if (first && st.r==='hard') card = {...card, due:new Date(now.getTime()+10*60000)};
    const bad = Math.abs(new Date(st.due)-card.due)>1000 || Math.abs(st.s-card.stability)>1e-6*st.s;
    if (bad) {
      let k;
      const floorDays = prev.last_review? Math.floor((now-prev.last_review)/864e5):null;
      const calDays = prev.last_review? Math.round((Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())-Date.UTC(prev.last_review.getUTCFullYear(),prev.last_review.getUTCMonth(),prev.last_review.getUTCDate()))/864e5):null;
      if (prev.state!==State.Review && st.r==='hard' && prev.learning_steps>0) k='learning-hard-step>0';
      else if (prev.state===State.Relearning && st.r==='hard') k='relearning-hard';
      else if (floorDays!==calDays) k=`elapsed floor(${floorDays<1?'<1':'>=1'}) vs calendar(${calDays<1?'<1':'>=1'}) ${State[prev.state]}`;
      else k=`other ${State[prev.state]} ${st.r}`;
      cats[k]=(cats[k]||0)+1; seqBad++;
      if(k.startsWith('other')&&!cats._ex){cats._ex=JSON.stringify({st,prev,ts:card})}
      break;
    }
  }
}
console.log(seqBad,'of',py.length,'sequences diverge'); console.log(cats);
