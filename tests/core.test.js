const assert=require('node:assert/strict');
const {plan,staircase,score,fit,threshold,effects,stats,csv}=require('../experiments/core');
for(let id=1;id<=7;id++){
  const p=plan(id);
  assert.equal(p.length,[0,10,10,20,40,40,40,40][id]);
  if(id<3)for(const r of p)assert.equal([...r.answer].sort().join(''),'ABC');
  if(id>=4)for(const level of new Set(p.map(t=>t.factor))){
    for(const a of 'AB')assert.equal(p.filter(t=>t.factor===level&&t.answer===a).length,id>=6?5:4);
  }
}
assert.equal(score('ACB','ABC').hits,1);
assert.equal(score('','B').correct,false);
assert.equal(stats([{pick:'',correct:false}]).p,null);
const runs=Array.from({length:20},(_,i)=>({pick:'A',correct:![3,6,10,17].includes(i+1)}));
assert.ok(staircase(runs).turns.length>=4);
assert.equal(staircase(runs.slice(0,2)).speed,120);
const groups=[4,5,7,7,8].map((k,i)=>({k,n:8,factor:20+5*i}));
assert.equal(threshold(groups),'27.5 px/s');
assert.deepEqual(fit([{k:4,n:4},{k:2,n:4}]),[.75,.75]);
assert.deepEqual(effects([.9,.6,.7,.6]).map(n=>Math.round(n*100)),[20,10,20]);
assert.equal(csv([{key:'a,"b'}]),'\uFEFF"key"\r\n"a,""b"');
console.log('core OK');
