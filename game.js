(()=>{
'use strict';
const E=window.Switch12,$=id=>document.getElementById(id);
const cv=$('field'),g=cv.getContext('2d'), keys=new Set();
const nodes=Object.fromEntries(['time','hp','health','xp','level','kills','weapon','rank','stats','cycle','count','panel','eyebrow','title','desc','choices','action','tips','pause','record','switchNotice','sound'].map(id=>[id,$(id)]));
let s=E.create(),mode='menu',stick=null,audio=null,sound=false,last=0,w=960,h=600,scale=1,acc=0,notice='',best=[0,0],hudMemo='';
const motion=matchMedia('(prefers-reduced-motion: reduce)');
try{const stored=JSON.parse(localStorage.getItem('switch12.best'));if(Array.isArray(stored)&&stored.length===2&&stored.every(n=>Number.isFinite(n)&&n>=0))best=stored;}catch{}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const pad=(n,k)=>String(n).padStart(k,'0');
const colors=['#ff85c0','#ffd084','#a49fff','#ff9d75'];
function size(){
 const r=cv.getBoundingClientRect();if(!r.width||!r.height)return;
 const nw=r.width<620?Math.max(420,Math.round(r.width)):960,nh=Math.round(nw*r.height/r.width);
 if(nw!==w||nh!==h)E.resize(s,nw,nh);
 w=nw;h=nh;
 scale=Math.min(2,devicePixelRatio||1)*r.width/w;
 cv.width=Math.round(w*scale);cv.height=Math.round(h*scale);
}
if(window.ResizeObserver)new ResizeObserver(size).observe(cv);else window.addEventListener('resize',size);size();
function beep(freq,end=freq,d=.11,vol=.035,type='sine'){
 if(!sound||!audio||audio.state!=='running')return;
 const t=audio.currentTime,o=audio.createOscillator(),a=audio.createGain();
 o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+d);
 a.gain.setValueAtTime(.001,t);a.gain.exponentialRampToValueAtTime(vol,t+.012);a.gain.exponentialRampToValueAtTime(.001,t+d);
 o.connect(a);a.connect(audio.destination);o.start(t);o.stop(t+d+.015);
}
nodes.sound.onclick=async()=>{
 sound=!sound;
 if(sound){try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw new Error();audio??=new Audio();await audio.resume();beep(400,710);}catch{sound=false;}}
 nodes.sound.textContent='音 '+(sound?'ON':'OFF');nodes.sound.setAttribute('aria-pressed',String(sound));
};
function record(){
 if(s.t>best[0]||s.kills>best[1]){best=[Math.max(s.t,best[0]),Math.max(s.kills,best[1])];try{localStorage.setItem('switch12.best',JSON.stringify(best));}catch{}}
}
function state(next){
 mode=next;stick=null;keys.clear();acc=0;
 nodes.panel.hidden=next==='playing';nodes.pause.disabled=next!=='playing'&&next!=='paused';
 nodes.pause.textContent=next==='paused'?'再開':'一時停止';
 nodes.switchNotice.hidden=true;nodes.title.classList.toggle('compact',next!=='menu');
 nodes.choices.hidden=next!=='upgrade';nodes.action.hidden=next==='upgrade';
 if(next==='playing'){
   if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
   return;
 }
 const data={
   menu:['✦   12-SECOND ARMS CYCLE','SWITCH//12','武器が変わる。戦い方も変わる。\n迫る群れをかわし、3分間を生き延びろ。','プレイ開始','WASD・矢印キー / スマホは画面をドラッグ'],
   paused:['SYSTEM PAUSED','一時停止','カウントダウンは止まっています。','プレイ再開','Esc / P でも再開'],
   lost:['SIGNAL LOST','ゲームオーバー','生存 '+clock(s.t)+' ／ 撃破 '+s.kills+' ／ Lv. '+s.level,'もう一度','結晶を拾って強化しよう'],
   won:['MISSION COMPLETE','生還成功','3分間を生き延びた！ 撃破 '+s.kills+' ／ Lv. '+s.level,'もう一度','12秒ごとに立ち回りを変えよう'],
   upgrade:['LEVEL '+pad(s.level,2),'アップグレード','このランで使う強化をひとつ選ぶ。','','1〜3 キーでも選択'],
 }[next];
 nodes.eyebrow.textContent=data[0];
 if(next==='menu')nodes.title.innerHTML='SWITCH<span>//12</span>';else nodes.title.textContent=data[1];
 nodes.desc.textContent=data[2];nodes.action.textContent=data[3]+' ↗';nodes.tips.textContent=data[4];
 if(next==='upgrade'){
  nodes.choices.replaceChildren(...s.choices.map((id,i)=>{
   const info=E.upgrades[id],b=document.createElement('button'),hint=document.createElement('span');b.type='button';b.textContent=(i+1)+' / '+info.name;hint.textContent=info.text;b.append(hint);b.onclick=()=>select(i);return b;
  }));
  nodes.choices.firstElementChild?.focus({preventScroll:true});
 }else if(next!=='menu')nodes.action.focus({preventScroll:true});
}
function start(){s=E.create(w,h);Object.assign(s,E.roll(s.rng));notice='';hudMemo='';state('playing');beep(370,740,.19);}
function select(i){if(mode==='upgrade'&&E.choose(s,s.choices[i])){beep(520,880,.17);state(s.phase);}}
nodes.action.onclick=()=>mode==='paused'?state('playing'):start();
function pause(){if(mode==='playing')state('paused');else if(mode==='paused')state('playing');}
nodes.pause.onclick=pause;
const move=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'];
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();if(move.includes(k)&&mode==='playing'){e.preventDefault();keys.add(k);}
 else if(k==='escape'||k==='p'){if(!e.repeat){e.preventDefault();pause();}}
 else if(mode==='upgrade'&&['1','2','3'].includes(k)){e.preventDefault();select(Number(k)-1);}
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();if(mode==='playing')pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pause();});
cv.addEventListener('pointerdown',e=>{
 if(mode!=='playing'||stick||(e.pointerType==='mouse'&&e.button!==0))return;
 cv.setPointerCapture(e.pointerId);stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};
});
cv.addEventListener('pointermove',e=>{if(stick?.id===e.pointerId){stick.dx=e.clientX-stick.x;stick.dy=e.clientY-stick.y;}});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,e=>{if(stick?.id===e.pointerId)stick=null;});
function circle(x,y,r,color,stroke=false){g.beginPath();g.arc(x,y,r,0,E.TAU);g[stroke?'strokeStyle':'fillStyle']=color;if(stroke)g.stroke();else g.fill();}
function poly(x,y,r,n,angle,c,outline=false){
 g.beginPath();for(let j=0;j<n;j++){const a=angle+j*E.TAU/n;g[j?'lineTo':'moveTo'](x+Math.cos(a)*r,y+Math.sin(a)*r);}
 g.closePath();if(outline){g.strokeStyle=c;g.stroke();}else{g.fillStyle=c;g.fill();}
}
function attachment(p,c){
 g.save();g.translate(p.x,p.y);g.rotate(p.aim);g.lineWidth=1.7;
 g.strokeStyle=c;g.fillStyle='#141a2a';
 if(s.slot===0){
  g.fillRect(10,-4,17,8);g.strokeRect(10,-4,17,8);
  if(s.rank>=1){g.strokeRect(11,5,14,4);}
  if(s.rank===2){g.strokeRect(11,-9,14,4);}
 }else if(s.slot===1){
  for(let i=0;i<3+s.rank;i++){const t=i*E.TAU/(3+s.rank);poly(Math.cos(t)*21,Math.sin(t)*21,5,3,t+1.57,c);}
 }else if(s.slot===2){
  g.beginPath();g.arc(2,0,22+s.rank*2,-.8,.8);g.stroke();
  if(s.rank>0){g.beginPath();g.arc(2,0,28+s.rank*2,-.64,.64);g.stroke();}
 }else{
  poly(18,0,11,4,0,c,true);poly(18,0,5,4,0,c);
  if(s.rank>0){poly(16,-11,4,4,0,c);poly(16,11,4,4,0,c);}
 }
 if(s.rank===2){g.setLineDash([5,5]);circle(0,0,38,'#ff85c0',true);g.setLineDash([]);}
 g.restore();
}
function draw(){
 g.setTransform(scale,0,0,scale,0,0);g.fillStyle='#141a2a';g.fillRect(0,0,w,h);
 g.strokeStyle='#232c41';g.lineWidth=1;g.beginPath();
 for(let x=(w%38)/2;x<w;x+=38){g.moveTo(x,0);g.lineTo(x,h);}for(let y=(h%38)/2;y<h;y+=38){g.moveTo(0,y);g.lineTo(w,y);}g.stroke();
 g.lineWidth=1;g.setLineDash([4,9]);circle(w/2,h/2,Math.min(w,h)*.35,'#35435c',true);g.setLineDash([]);
 g.strokeStyle='#444f67';g.strokeRect(13,13,w-26,h-26);
 if(mode==='menu'){
  const art=[[.13,.22,23],[.83,.19,30],[.18,.77,19],[.89,.73,30],[.62,.87,13],[.34,.13,12]];
  art.forEach(([x,y,r],i)=>{g.lineWidth=2;poly(w*x,h*y,r,4+i%3,.4+i,colors[i%4],true);poly(w*x,h*y,r*.55,4+i%3,.4+i,colors[i%4]);});
 }
 const mod=E.mods[s.slot],p=s.player;
 for(const o of s.gems){poly(o.x,o.y,o.value>=3?6:4,4,0,'#79e7fa');}
 for(const e of s.enemies){
  const c=e.hit>0?'#ffffff':colors[e.kind];
  g.lineWidth=e.kind===3?3:1.5;
  poly(e.x,e.y,e.r,e.kind===2||e.kind===3?6:4,e.kind===1?Math.PI/4:0,c,true);
  poly(e.x,e.y,e.r*.59,e.kind===2||e.kind===3?6:4,e.kind===1?Math.PI/4:0,c);
  if(e.kind===3){g.fillStyle='#353e51';g.fillRect(e.x-26,e.y-38,52,4);g.fillStyle=c;g.fillRect(e.x-26,e.y-38,52*e.hp/e.max,4);}
 }
 for(const b of s.shots){g.lineWidth=3;g.beginPath();g.moveTo(b.x-b.vx*.022,b.y-b.vy*.022);g.lineTo(b.x,b.y);g.strokeStyle=b.color;g.stroke();if(b.slot===3)poly(b.x,b.y,b.r+b.rank,4,Math.atan2(b.vy,b.vx),b.color);else circle(b.x,b.y,b.r+b.rank,b.color);if(b.rank===2){g.lineWidth=1;circle(b.x,b.y,b.r+4,'#ff85c0',true);}}
 for(const f of s.fx){
  if(motion.matches&&f.kind==='pop')continue;
  const a=f.life/f.max;
  g.globalAlpha=a*.75;g.lineWidth=f.kind==='nova'?3:1.6;
  circle(f.x,f.y,f.kind==='nova'?20+(1-a)*(f.reach-20):f.kind==='orbit'?f.reach:5+(1-a)*13,f.color,true);
  if(f.rank>=1&&f.kind!=='pop'){g.setLineDash(f.rank===2?[5,5]:[]);g.lineWidth=1;circle(f.x,f.y,f.kind==='nova'?12+(1-a)*(f.reach-19):f.reach-12,f.rank===2?'#fff1fa':f.color,true);g.setLineDash([]);}
  g.globalAlpha=1;
 }
 if(s.slot===1&&mode!=='menu'){const a=s.t*4.5,r=78*E.ranks[s.rank].area;g.lineWidth=1;circle(p.x,p.y,r,'#3a667a',true);for(let i=0;i<3+s.rank;i++){const t=a+i*E.TAU/(3+s.rank);poly(p.x+Math.cos(t)*r,p.y+Math.sin(t)*r,9,3,t+Math.PI/2,mod.color);}}
 g.globalAlpha=s.inv>0&&!motion.matches&&Math.floor(s.inv*18)%2?.45:1;
 circle(p.x,p.y,19,'#101421');g.lineWidth=2;circle(p.x,p.y,16,mod.color,true);
 poly(p.x,p.y,11,3,p.aim,mod.color);attachment(p,mod.color);g.globalAlpha=1;
 if(stick){
   const r=cv.getBoundingClientRect(),x=(stick.x-r.left)*w/r.width,y=(stick.y-r.top)*h/r.height,d=Math.max(1,Math.hypot(stick.dx,stick.dy)/37);
   g.globalAlpha=.55;g.lineWidth=2;circle(x,y,28,'#eaf0f8',true);circle(x+stick.dx/d*.65,y+stick.dy/d*.65,9,'#eaf0f8');g.globalAlpha=1;
 }
}
function ui(){
 const remaining=mode==='menu'?E.PERIOD:E.clamp((s.round+1)*E.PERIOD-s.t,0,E.PERIOD), mod=E.mods[s.slot],count=remaining.toFixed(1);
 const memo=[Math.ceil(180-s.t),s.hp,s.maxHp,s.level,s.xp,s.need,s.kills,s.slot,s.rank,s.power,s.haste,count,best[0],best[1]].join('/');
 if(hudMemo!==memo){
  hudMemo=memo;nodes.time.textContent=clock(Math.ceil(180-s.t));nodes.hp.textContent=s.hp+'/'+s.maxHp;
  nodes.health.max=s.maxHp;nodes.health.value=s.hp;nodes.xp.max=s.need;nodes.xp.value=s.xp;
  nodes.level.textContent=pad(s.level,2);nodes.kills.textContent=pad(s.kills,3);
  nodes.weapon.textContent=mod.icon+' '+mod.name;nodes.weapon.style.color=mod.color;nodes.rank.textContent=E.ranks[s.rank].name;nodes.rank.style.color=E.ranks[s.rank].color;
  const stat=E.stats(s);
  nodes.stats.textContent='威力 '+Number(stat.damage.toFixed(1))+' / '+stat.interval.toFixed(2)+'秒 / '+(stat.range?'範囲 '+Math.round(stat.range):stat.count+'発');
  nodes.cycle.value=Number(count);nodes.count.firstChild.nodeValue=count;nodes.record.textContent='BEST '+clock(best[0])+' / '+best[1]+' 撃破';
 }
 nodes.switchNotice.hidden=mode!=='playing'||s.swapFlash<=0;
 if(!nodes.switchNotice.hidden&&nodes.switchNotice.textContent!==notice)nodes.switchNotice.textContent=notice;
}
function loop(now){
 const frame=Math.min(.08,Math.max(0,(now-(last||now))/1000));last=now;
 if(mode==='playing'){
  const down=(...ks)=>ks.some(k=>keys.has(k));
  const x=Number(down('d','arrowright'))-Number(down('a','arrowleft'))+(stick?E.clamp(stick.dx/34,-1,1):0);
  const y=Number(down('s','arrowdown'))-Number(down('w','arrowup'))+(stick?E.clamp(stick.dy/34,-1,1):0);
  acc+=frame;
  while(acc>=1/60&&mode==='playing'){
   acc-=1/60;E.step(s,1/60,x,y);
   for(const e of s.events){
    if(e==='switch'){const m=E.mods[s.slot];const r=E.ranks[s.rank];notice='SWITCH / '+m.name+' · '+r.name;nodes.switchNotice.style.backgroundColor=r.color;beep(330,760+s.rank*125,.19,.06);}
    if(e==='boss'){notice='WARNING / 大型個体 接近';nodes.switchNotice.style.backgroundColor='#ffd084';s.swapFlash=2;beep(200,72,.45,.07,'triangle');}
    if(e==='hit')beep(175,72,.15,.045,'triangle');
    if(e==='shot'&&s.slot===2)beep(130,55,.19,.027);
   }
   if(s.phase!=='playing'){if(s.phase==='lost'||s.phase==='won')record();beep(s.phase==='lost'?280:400,s.phase==='lost'?113:830,.24);state(s.phase);}
  }
 }
 draw();ui();requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();
