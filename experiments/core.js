'use strict';
const labs=[
  ['三档帧率盲测',10,'按从卡顿到流畅的顺序排列 15、30、60 FPS。'],
  ['逐级降速',10,'同样的三档帧率，每轮减速 30%，观察至少 4 秒。'],
  ['自适应阶梯',20,'连续两次答对就降速，答错则加速，探索辨别边界。'],
  ['固定速度',40,'五档速度随机出现，估计正确率达到 75% 的位置。'],
  ['对比度',40,'保持 30 px/s，比较五档网球不透明度。'],
  ['高光与纹路',40,'独立控制白色反光和接缝，观察两者的交互作用。'],
  ['边缘与反弹',40,'比较清晰和柔化的球边缘，以及直行和反弹。每轮 5 秒，建议观察满 3 秒再选。']
];
const edgeGroups=['清晰反弹','柔边反弹','清晰直行','柔边直行'];
const letters='ABC', patterns=['原始网球','去除高光','去除纹路','仅保留渐变'];
const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
function shuffle(a){
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function plan(id){
  if(id<=2)return Array.from({length:10},(_,i)=>({factor:id===1?1:0.7**i,answer:shuffle([...letters]).join('')}));
  if(id===3)return Array.from({length:20},()=>({answer:Math.random()<.5?'A':'B'}));
  const levels=id===4?[20,25,30,35,40]:id===5?[10,20,35,60,100]:[0,1,2,3];
  return shuffle(levels.flatMap(factor=>Array.from({length:40/levels.length},(_,i)=>({factor,answer:letters[i%2]}))));
}
function staircase(rows){
  let speed=180,streak=0,dir=0;
  const turns=[];
  for(const r of rows){
    if(!r.pick){streak=0;continue}
    if(r.correct&&++streak<2)continue;
    streak=0;
    const d=r.correct?-1:1;
    if(dir&&dir!==d)turns.push(speed);
    speed=Math.min(450,Math.max(2,speed*(turns.length>=4?1.25:1.5)**d));
    dir=d;
  }
  return {speed,turns};
}
function score(pick,answer){
  const hits=[...answer].filter((a,i)=>a===pick[i]).length;
  return {correct:pick===answer,hits};
}
function stats(rows){
  const valid=rows.filter(r=>r.pick),k=valid.filter(r=>r.correct).length;
  return {k,n:valid.length,p:valid.length?k/valid.length:null,
    first:mean(valid.map(r=>r.first)),final:mean(valid.map(r=>r.final))};
}
// Weighted pool-adjacent-violators fit, with a 50% guessing floor.
function fit(groups){
  if(groups.some(g=>!g.n))return [];
  const blocks=[];
  for(const {k,n} of groups){
    blocks.push({k,n,size:1});
    while(blocks.length>1){
      const a=blocks.at(-2),b=blocks.at(-1);
      if(a.k/a.n<=b.k/b.n)break;
      blocks.splice(-2,2,{k:a.k+b.k,n:a.n+b.n,size:a.size+b.size});
    }
  }
  return blocks.flatMap(b=>Array(b.size).fill(Math.max(.5,b.k/b.n)));
}
function threshold(groups){
  const p=fit(groups);
  if(!p.length||groups.some(g=>g.n<4))return '有效回答不足';
  if(p.every(v=>v===.75))return '全段为 75%，无法定位';
  const i=p.findIndex(v=>v>=.75);
  if(i<0)return '未达到 75%';
  if(!i)return '≤ 20 px/s';
  return (groups[i-1].factor+5*(.75-p[i-1])/(p[i]-p[i-1])).toFixed(1)+' px/s';
}
function effects([a,b,c,d]){
  if([a,b,c,d].includes(null))return null;
  return [(a+c-b-d)/2,(a+b-c-d)/2,(a-b)-(c-d)];
}
function wilson(k,n){
  const z=1.96,p=k/n,d=1+z*z/n,m=(p+z*z/(2*n))/d;
  const w=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
  return [m-w,m+w];
}
function csv(records){
  const line=row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',');
  return '\uFEFF'+[line(Object.keys(records[0])),...records.map(r=>line(Object.values(r)))].join('\r\n');
}
if(typeof module!=='undefined')module.exports={plan,staircase,score,fit,threshold,effects,stats,csv};
