import fs from 'fs';
import { fsrs, createEmptyCard, Rating } from 'ts-fsrs';
const f = fsrs({ learning_steps:['5m','20m'], relearning_steps:['20m'], enable_fuzz:false });
const R={again:Rating.Again,hard:Rating.Hard,good:Rating.Good,easy:Rating.Easy};
const py = JSON.parse(fs.readFileSync('py.json'));
let n=0,same=0; const ratios=[]; const big=[];
for (const seq of py) for (let i=1;i<seq.length;i++){
  const p=seq[i-1], st=seq[i]; const now=new Date(st.t);
  const card={...createEmptyCard(new Date(p.t)), due:new Date(p.due), stability:p.s, difficulty:p.d, state:p.state, learning_steps:p.step??0, last_review:new Date(p.t), reps:i};
  const c=f.next(card, now, R[st.r]).card; n++;
  const pyI=(new Date(st.due)-now), tsI=(c.due-now);
  if (Math.abs(pyI-tsI)<1000) same++; else { const r=tsI/pyI; ratios.push(r); }
}
ratios.sort((a,b)=>a-b); const q=x=>ratios[Math.floor(x*(ratios.length-1))]?.toFixed(2);
console.log({n,same,diff:ratios.length, min:q(0),p10:q(.1),median:q(.5),p90:q(.9),max:q(1)});
