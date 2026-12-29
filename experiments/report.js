'use strict';
const pct=p=>p==null?'—':+(p*100).toFixed(1)+'%';
const sec=t=>t==null?'—':(t/1000).toFixed(2)+' s';
const points=n=>n==null?'—':(n>1e-8?'+':'')+Number((n*100).toFixed(1))+' 个百分点';
function table(headers,rows){
  const line=(r,tag)=>'<tr>'+r.map(x=>'<'+tag+'>'+x+'</'+tag+'>').join('')+'</tr>';
  return '<div class="scroll"><table><thead>'+line(headers,'th')+'</thead><tbody>'+rows.map(r=>line(r,'td')).join('')+'</tbody></table></div>';
}
function chart(labels,sets,top=1,positions=null){
  const x=i=>34+300*(positions?positions[i]:i/(labels.length-1)),y=v=>174-148*v/top;
  let s='<svg fill="#b7cadd" font-size="11" viewBox="0 0 370 210" class="chart" role="img" aria-label="分组趋势，数值见表格">';
  for(let i=0;i<=4;i++){
    const v=top*i/4;
    s+='<path d="M34 '+y(v)+'H334" stroke="#42586a" stroke-dasharray="3 4"/><text x="30" y="'+(y(v)+4)+'" text-anchor="end">'+(top===1?pct(v):Math.round(v))+'</text>';
  }
  labels.forEach((l,i)=>{if(labels.length<=10||i%4===0||i===labels.length-1)s+='<text x="'+x(i)+'" y="195" text-anchor="middle">'+l+'</text>'});
  sets.forEach(({data,bands,marks},j)=>{
    const color=['#8de7d0','#ffcb81'][j];
    data.forEach((v,i)=>{
      if(v==null)return;
      if(bands){
        const [a,b]=bands[i];
        s+='<path d="M'+x(i)+' '+y(a)+'V'+y(b)+'" stroke="#95acbc" stroke-width="2"/>';
      }
      if(i&&data[i-1]!=null)s+='<path d="M'+x(i-1)+' '+y(data[i-1])+'L'+x(i)+' '+y(v)+'" stroke="'+color+'" stroke-width="2" '+(j?'stroke-dasharray="5 3"':'')+'/>';
      s+='<circle cx="'+x(i)+'" cy="'+y(v)+'" r="'+(j?3:4.5)+'" fill="'+(marks?.[i]||color)+'"/>';
    });
  });
  return s+'</svg>';
}
function report(id,rows){
  const all=stats(rows),rank=id<=2,total=rows.length;
  let streak=0,best=0;
  for(const r of rows){streak=r.correct?streak+1:0;best=Math.max(best,streak)}
  const lines=['MotionLab 0'+id+' · '+labs[id-1][0],
   '整轮正确率 '+pct(all.k/total)+'（'+all.k+'/'+total+'），超时 '+(total-all.n)+' 轮，最长连续正确 '+best+' 轮',
   '平均回调 '+mean(rows.map(r=>r.callbackFPS)).toFixed(1)+' FPS，重试 '+rows.reduce((s,r)=>s+r.retries,0)+' 次',
   '平均首次 / 末次选择 '+sec(all.first)+' / '+sec(all.final)];
  let graphic='',details='';
  if(rank){
    const grouped=[15,30,60].map((hz,i)=>[hz+' FPS',pct(rows.filter(r=>r.answer[i]===r.pick[i]).length/total)]);
    lines.push('单项正确率 '+pct(rows.reduce((s,r)=>s+r.hits,0)/(total*3)),...grouped.map(g=>g.join(' ')),'排序从 15 到 60 FPS');
    if(id===2){
      graphic='<h2>每轮答对的轨道数</h2>'+chart(rows.map(r=>r.round),[{data:rows.map(r=>r.hits)}],4);
      lines.push('首次误判速度 '+(rows.some(r=>!r.correct)?pct(rows.find(r=>!r.correct).condition):'无误判'));
    }
  }else if(id===3){
    const {turns}=staircase(rows);
    graphic='<h2>各轮速度 · CSS px/s</h2>'+chart(rows.map(r=>r.round),[{data:rows.map(r=>r.speedPxSec),marks:rows.map(r=>r.timeout?'#ffd77c':r.correct?'#a4eb96':'#ff9579')}],Math.ceil(Math.max(...rows.map(r=>r.speedPxSec))/20)*20);
    lines.push('转折 '+turns.length+' 次，正确的最低速度 '+(all.k?Math.min(...rows.filter(r=>r.correct).map(r=>r.speedPxSec))+' px/s':'—'),
      turns.length>=4?'末四次转折几何均值 '+Math.exp(mean(turns.slice(-4).map(Math.log))).toFixed(1)+' px/s（探索值）':'转折不足 4 次，暂不估计');
  }else{
    const keys=id===7?edgeGroups:id===6?patterns:[...new Set(rows.map(r=>r.condition))].sort((a,b)=>a-b);
    const groups=keys.map(factor=>({factor,...stats(rows.filter(r=>r.condition===factor))}));
    const labels=keys.map(v=>id===5?v+'%':v),p=groups.map(g=>g.p);
    const summary=groups.map((g,i)=>[labels[i],g.k+'/'+g.n,pct(g.p),sec(g.first),sec(g.final)]);
    details=table([id===4?'px/s':id===5?'不透明度':'条件','对/有效','正确率','首次','末次'],summary);
    lines.push(...summary.map(a=>a.join(' · ')));
    if(id===7){
      const ef=effects(p);
      if(ef)lines.push(...['清晰边缘效应','反弹效应','交互效应'].map((v,i)=>v+' '+points(ef[i])),
        '反弹时清晰边缘的差值 '+points(p[0]-p[1]),'直行时清晰边缘的差值 '+points(p[2]-p[3]));
      const turns=rows.filter(r=>r.turnBms!=null&&r.pick);
      lines.push('反弹组中，末次选择早于第一次反弹 '+turns.filter(r=>r.finalMs<r.turnAms).length+' / '+turns.length+' 轮');
      graphic='<h2>边缘 × 运动方式</h2>'+chart(['柔边','清晰'],[{data:[p[1],p[0]]},{data:[p[3],p[2]]}])+
        '<small>薄荷绿为反弹，橙色为直行。正值表示清晰或反弹时正确率更高。反弹也改变了运动范围和靠近边界的时间，每组仅 10 轮，不能据此确定你注视的位置。</small>';
    }else if(id===6){
      const ef=effects(p);
      if(ef)lines.push(...['高光主效应','接缝主效应','交互效应'].map((v,i)=>v+' '+points(ef[i])),
       '有接缝时加入高光 '+points(p[0]-p[1]),'无接缝时加入高光 '+points(p[2]-p[3]));
      graphic='<h2>高光 × 接缝</h2>'+chart(['无高光','有高光'],[{data:[p[1],p[0]]},{data:[p[3],p[2]]}])+'<small>薄荷绿为有接缝，橙色为无接缝。每组只有 10 轮，效应仅供参考。</small>';
    }else{
      const sets=[{data:p,bands:groups.map(g=>g.n?wilson(g.k,g.n):[0,1])}];
      if(id===4){
        sets.push({data:fit(groups)});
        lines.push('75% 阈值估计 '+threshold(groups));
      }else{
        const hi=stats(rows.filter(r=>r.condition>=60)),lo=stats(rows.filter(r=>r.condition<=20));
        lines.push('高不透明度组 '+pct(hi.p)+'，低不透明度组 '+pct(lo.p)+'，差值 '+points(hi.n&&lo.n?hi.p-lo.p:null));
      }
      graphic='<h2>'+(id===4?'心理测量函数 · CSS px/s':'不透明度与正确率')+'</h2>'+chart(labels,sets,1,keys.map(v=>(v-keys[0])/(keys.at(-1)-keys[0])))+
       '<small>绿点为实测值，竖线为 95% Wilson 区间。'+(id===4?'橙线为单调拟合，缺少有效档位时不拟合。':'不透明度未经物理亮度校准。')+'</small>';
    }
  }
  app.innerHTML='<div class="label">RESULTS / 0'+id+'</div><h1>'+pct(all.k/total)+' · '+labs[id-1][0]+'</h1><div class="actions"><button id="copy">复制报告</button><button id="csv">CSV</button><button id="json">JSON</button></div><div id="status" role="status"></div><div class="card">'+lines.slice(1).join('<br>')+'</div>'+graphic+details+
   '<p class="note">总分含超时，分组和平均选择时间排除超时。时间从动画开始计至点击。</p><h2>逐轮记录</h2>'+
   table(['轮','条件','选择','答案','得分','末次'],rows.map(r=>[r.round,id===2?pct(r.condition):id===5?r.condition+'%':r.condition,r.pick||'超时',r.answer,rank?r.hits+'/3':r.correct?'✓':'×',sec(r.final)]))+
   '<div class="actions"><button id="restart">重新测试</button></div>';
  const text=lines.join('\n')+'\n\n'+csv(rows).slice(1);
  $('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(text);$('status').textContent='已复制汇总和逐轮记录'}
    catch{$('status').innerHTML='请手动复制下方内容<textarea readonly></textarea>';const t=$('status').querySelector('textarea');t.value=text;t.select()}
  };
  function save(ext,content,type){
    const a=document.createElement('a');a.download='MotionLab-0'+id+'-'+rows[0].session.replace(/[:.]/g,'-')+'.'+ext;
    a.href=URL.createObjectURL(new Blob([content],{type}));document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  $('csv').onclick=()=>save('csv',csv(rows),'text/csv;charset=utf-8');
  $('json').onclick=()=>save('json',JSON.stringify({summary:lines,rows},null,2),'application/json');
  $('restart').onclick=()=>{intro();window.scrollTo(0,0)};
}
