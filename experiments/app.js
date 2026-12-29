'use strict';
const id=Number(document.body.dataset.lab),rank=id<=2;
const [title,total,description]=labs[id-1], $=s=>document.getElementById(s),app=$('app');
document.title='MotionLab 0'+id+' · '+title;
const rule=rank?'依次点选最卡、中间、最流畅的轨道，再确认提交。观察不限时，至少 4 秒。':'选择更流畅的轨道。每轮 5 秒内可以改选，结束自动提交。';
const controls=rank?'↑ ↓ 移动焦点，空格选取或取消，Enter 提交，退格键撤销。':'↑ 选上方，↓ 选下方。';
const tips='<small class="keyboard">'+controls+' 空格开始下一轮。</small>';
let phase='intro',schedule,rows,trial,lanes,startTime,last,windowMs=0,frames=0,attempts,session;
let pick,first,final,changes,elapsed,rate,updates,lastUI,validMs;
const round2=x=>+x.toFixed(2);
function intro(){
  app.innerHTML='<div class="label">'+total+' 轮 · '+(rank?'15 / 30 / 60 FPS':'30 / 60 FPS')+'</div><h1>'+title+'</h1><p>'+description+'</p><div class="card"><h2>操作方法</h2><p>'+rule+'</p>'+tips+'<p>先校准帧率，题间可以休息。全程隐藏正误，最后可复制报告或导出 CSV 和 JSON。</p><small>回调频率仅用于检查运行环境。刷新或离开页面会清空本次进度。</small></div><button class="primary" id="go">校准并开始 →</button>';
  $('go').onclick=()=>{session=new Date().toISOString();rows=[];attempts=0;schedule=plan(id);calibrate()};
}
function calibrate(){
  phase='calibrate';last=null;windowMs=frames=0;
  app.innerHTML='<h1>正在校准</h1><p>请保持页面可见约 2 秒。</p>';
}
function ball(i,pattern){
  if(id===7){
    const stops=pattern%2?'#cef45b 13px,rgba(206,244,91,0) 18px':'#cef45b 15.25px,rgba(206,244,91,0) 15.75px';
    return '<div style="height:100%;background:radial-gradient(circle,'+stops+')"></div>';
  }
  const seams=pattern<2,shine=pattern%2===0;
  return `<svg viewBox="0 0 44 44"><defs>
  <radialGradient id="g${i}" cx="30%" cy="22%" r="83%"><stop stop-color="#f6ffad"/><stop offset=".52" stop-color="#cef45b"/><stop offset="1" stop-color="#8db62c"/></radialGradient>
  <clipPath id="c${i}"><circle cx="22" cy="22" r="19"/></clipPath></defs>
  <circle cx="22" cy="22" r="19" fill="url(#g${i})" stroke="#dcff80" stroke-width="1.2"/>
  ${seams?'<path clip-path="url(#c'+i+')" d="M-2 8Q23 22-2 36M46 8Q21 22 46 36" fill="none" stroke="#fffde0" stroke-width="2.6"/>':''}
  ${shine?'<ellipse cx="15" cy="11" rx="5" ry="2.5" fill="white" opacity=".3"/>':''}</svg>`;
}
function ready(reason=''){
  phase='ready';
  const n=rows.length;
  app.innerHTML=`<div class="label">已记录 ${n} / ${total}</div><progress max="${total}" value="${n}"></progress><h1>${title}</h1>
  <div class="card"><h2>${reason?'本轮作废，请重试':n&&n%10===0?'休息一下':'准备好了吗？'}</h2>
  <p>${reason||rule}</p><small>${n&&rows.at(-1).pick===''?'上一轮超时。':''} 下一轮由你启动。</small>${tips}</div>
  <button class="primary" id="next">开始第 ${n+1} 轮 →</button>`;
  $('next').onclick=()=>{phase='countdown';startTime=performance.now();app.innerHTML='<h1>准备观察</h1><p>'+rule+'</p>'};
}
function retry(reason){
  if(!['running','countdown'].includes(phase))return;
  attempts++;
  if(id!==2)schedule=schedule.slice(0,rows.length).concat(shuffle(schedule.slice(rows.length)));
  else schedule[rows.length].answer=shuffle([...letters]).join('');
  ready(reason);
}
function begin(t){
  phase='running';startTime=t;trial={...schedule[rows.length]};
  first=final=null;pick='';changes=elapsed=updates=lastUI=validMs=0;
  frames=windowMs=0;
  const labels=rank?'ABC':'AB';
  app.innerHTML=`<div class="row"><b>${rows.length+1} / ${total} · ${rank?'从最卡到最流畅':'哪条是 60 FPS？'}</b><b id="timer"></b></div>
  <progress id="bar" max="${rank?4000:5000}" value="0"></progress>
  ${id===2?'<small>相对速度 '+(trial.factor*100).toFixed(1)+'%</small>':''}
  <div id="tracks"></div><p id="hint" aria-live="polite"></p>
  ${rank?'<div class="actions"><button id="reset">重选</button><button id="submit" class="primary" disabled>提交排序</button></div>':''}`;
  lanes=[...labels].map((letter,i)=>{
    const b=document.createElement('button');b.className='lane';
    b.innerHTML=`<span class="row"><b>${rank?letter:(i?'↓ B':'↑ A')}</b><small>点选</small></span><div class="track ${rank?'gridlines':''}"><div class="ball">${ball(i, id>=6?trial.factor:0)}</div></div>`;
    $('tracks').append(b);b.onclick=()=>select(letter);
    const dot=b.querySelector('.ball');
    dot.style.opacity=id===5?trial.factor/100:1;
    const hz=rank?[15,30,60][trial.answer.indexOf(letter)]:trial.answer===letter?60:30;
    return {letter,b,dot,hz,step:-1,count:0};
  });
  const w=lanes[0].dot.parentElement.clientWidth;
  if(w<(id>=5?194:100))return retry('请在更宽的窗口或全屏预览中重试。');
  trial.width=w;
  trial.speed=rank?(w-34)*1.18*trial.factor:id===3?staircase(rows).speed:id===4?trial.factor:30;
  const subpixel=Math.random(),left=Math.random()<.5?0:1;
  if(id===7){
    trial.turn=trial.factor<2?2+Math.random()*.8:null;
    trial.toLeft=Math.random()<.5;
  }
  lanes.forEach((l,i)=>{
    if(id===7){
      // Keep the two paths independent of the answer and avoid perfectly aligned edges.
      l.x=trial.turn===null?4+Math.random()*(w-194):30*trial.turn+(i?3:-3);
      return;
    }
    l.x=id>=5?4+subpixel+Math.floor(((left===i?0:.52)+Math.random()*.48)*Math.max(0,w-195)):Math.random()*(rank?2:1);
    if(id===3||id===4){
      l.copy=l.dot.cloneNode(true);l.copy.innerHTML=ball(i+3,0);l.dot.after(l.copy);
    }
  });
  if(rank){
    $('reset').onclick=()=>{if(pick){pick='';changes++;final=null;showPick()}};
    $('submit').onclick=()=>{if(pick.length===3&&validMs>=4000)finish()};
  }
  if(rank && keyboardMode)lanes[0].b.focus({preventScroll:true});
  showPick();paint(0);ui();
}
function select(letter){
  const ms=performance.now()-startTime;
  if(phase!=='running'||(!rank&&ms>=5000))return;
  if(first===null)first=round2(ms);
  if(rank){
    if(pick.includes(letter)){pick=pick.replace(letter,'');changes++}
    else pick+=letter;
  }else{
    if(letter===pick)return;
    if(pick)changes++;
    pick=letter;
  }
  final=round2(ms);showPick();
}
function showPick(){
  lanes.forEach(l=>{
    const i=pick.indexOf(l.letter);
    l.b.classList.toggle('active',i>=0);
    l.b.setAttribute('aria-pressed',String(i>=0));
    l.b.querySelector('small').textContent=i<0?'点选':rank?['① 最卡','② 中间','③ 最顺'][i]:'已选择';
  });
  $('hint').textContent=rank?'你的排序　'+(pick.split('').join(' → ')||'待选择'):'↑ 上方　↓ 下方　·　5 秒内可改选。';
  if(rank){
    $('submit').disabled=pick.length!==3||validMs<4000;
    $('hint').insertAdjacentHTML('beforeend','<small class="keyboard">↑ ↓ 移动 · 空格选取 · Enter 提交 · 退格撤销</small>');
  }
}
function paint(ms){
  const index=Math.round(ms*.06),w=trial.width;
  for(const l of lanes){
    const step=Math.floor(index/(60/l.hz));
    if(l.step===step)continue;
    l.step=step;l.count++;
    const dist=trial.speed*step/l.hz;
    let x=l.x+dist;
    if(id===7){
      const fromWall=trial.turn===null?l.x+dist:Math.abs(l.x-dist)-2.5;
      x=trial.toLeft=== (trial.turn!==null)?fromWall:w-36-fromWall;
    }
    if(rank)x=(1-Math.abs((l.x+dist/(w-34))%2-1))*(w-34);
    if(l.copy){
      x=(l.x*w+dist)%w-18;
      l.copy.style.transform='translateX('+(x+(x<w/2-18?w:-w))+'px)';
    }
    l.dot.style.transform='translate3d('+x+'px,0,0)';
  }
}
function ui(){
  $('bar').value=rank?validMs:5000-elapsed;
  $('timer').textContent=rank?(elapsed/1000).toFixed(1)+' s':(Math.max(0,5000-elapsed)/1000).toFixed(1)+' s';
  if(rank)$('submit').disabled=pick.length!==3||validMs<4000;
}
function finish(){
  if(phase!=='running')return;
  const ms=rank?elapsed:5000;
  const actual=lanes.map(l=>round2((l.count-1)*1000/ms));
  if(updates*1000/elapsed<54||lanes.some((l,i)=>actual[i]<l.hz*.9))return retry('帧率不足。点按页面后重试，必要时使用全屏。');
  rows.push({version:1,session,lab:id,round:rows.length+1,condition:id===7?edgeGroups[trial.factor]:id===6?patterns[trial.factor]:trial.factor??round2(trial.speed),
    ...(id===7?{initialDirection:trial.toLeft?'left':'right',turnAms:trial.turn===null?null:round2(lanes[0].x/30*1000),turnBms:trial.turn===null?null:round2(lanes[1].x/30*1000)}:{}),
    speedPxSec:round2(trial.speed),widthPx:trial.width,answer:trial.answer,pick,...score(pick,trial.answer),
    timeout:!pick,firstMs:first,finalMs:final,changes,elapsedMs:round2(elapsed),callbackFPS:round2(updates*1000/elapsed),
    laneFPS:actual.join('/'),retries:attempts});
  attempts=0;
  if(rows.length<total)ready();
  else{phase='done';report(id,rows);window.scrollTo(0,0)}
}
function tick(t){
  requestAnimationFrame(tick);
  if(document.hidden)return;
  if(last===null){last=t;return}
  const dt=t-last;last=t;
  windowMs+=dt;frames++;
  if(windowMs>=(phase==='calibrate'?1999:999)){
    rate=frames*1000/windowMs;
    $('fps').textContent=Math.round(rate)+' FPS · 回调';
    if(phase==='calibrate'){
      if(rate>=54)ready();
      else{
        phase='slow';app.innerHTML='<h2>回调不足 54 FPS</h2><p>点按下方按钮重新校准，或在全屏窗口打开。</p><button id="again" class="primary">重新校准</button>';
        $('again').onclick=calibrate;
      }
    }else if(phase==='running'&&rate<51)return retry('检测到持续掉帧，请重试。');
    windowMs=frames=0;
  }
  if(phase==='countdown'&&t-startTime>=1000)return begin(t);
  if(phase!=='running')return;
  if(dt>140)return retry('检测到播放中断。');
  elapsed=t-startTime;updates++;validMs=elapsed;
  paint(rank?elapsed:Math.min(5000,elapsed));
  if(elapsed-lastUI>=80){ui();lastUI=elapsed}
  if(!rank&&elapsed>=5000)finish();
}
document.addEventListener('visibilitychange',()=>{
  last=null;frames=windowMs=0;
  if(document.hidden)retry('页面离开前台。');
});
window.addEventListener('resize',()=>{
  if(phase==='running'&&lanes[0].dot.parentElement.clientWidth!==trial.width)retry('轨道宽度改变。');
});
let keyboardMode=false;
document.addEventListener('pointerdown',()=>keyboardMode=false);
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.isComposing||
    e.target.isContentEditable||e.target.closest('a,input,textarea,select'))return;
  const space=e.code==='Space'||e.key===' ';
  const arrow=e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0;
  if(phase==='done')return;
  if(e.repeat && (arrow||space||e.key==='Enter'||e.key==='Backspace')){
    e.preventDefault();return;
  }
  if(space||e.key==='Enter'||arrow)keyboardMode=true;
  if(['intro','ready','slow'].includes(phase)&&(space||e.key==='Enter')){
    e.preventDefault();
    $({intro:'go',ready:'next',slow:'again'}[phase]).click();return;
  }
  if(phase!=='running'){
    if(phase==='countdown'&&(arrow||space))e.preventDefault();
    return;
  }
  const focus=lanes.findIndex(l=>l.b===document.activeElement);
  if(arrow){
    e.preventDefault();
    if(!rank){select(arrow<0?'A':'B');return}
    const i=focus<0?(arrow>0?0:2):(focus+arrow+3)%3;
    lanes[i].b.focus({preventScroll:true});
  }else if(rank){
    if(e.target.closest('#reset,#submit')&&(space||e.key==='Enter'))return;
    if(space){
      e.preventDefault();
      const lane=lanes[Math.max(0,focus)];
      lane.b.focus({preventScroll:true});select(lane.letter);
    }else if(e.key==='Enter'){
      e.preventDefault();if(!$('submit').disabled)$('submit').click();
    }else if(e.key==='Backspace'){
      e.preventDefault();if(pick)select(pick.at(-1));
    }
  }
});
intro();requestAnimationFrame(tick);
