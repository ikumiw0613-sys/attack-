(()=>{
'use strict';
const E=window.Switch12,$=id=>document.getElementById(id);
const cv=$('field'),g=cv.getContext('2d'), keys=new Set();
const nodes=Object.fromEntries(['time','hp','health','xp','level','kills','weapon','rank','stats','cycle','count','panel','eyebrow','title','desc','choices','action','tips','pause','record','switchNotice','sound','dash','dashBar','dashState','score','waveBanner','waveCode','waveTitle','waveMeter','waveNum','waveName','summary','heroSeal','weaponGlyph','core','difficulty'].map(id=>[id,$(id)]));
let s=E.create(),mode='menu',stick=null,mouseAim=null,audio=null,sound=false,last=0,w=960,h=600,scale=1,acc=0,notice='',best=[0,0,0],hudMemo='',dashQueued=false,visualMemo='',lastHit=-9,chosenMode='standard',floorCache=null;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
try{const stored=JSON.parse(localStorage.getItem('switch12.best'));if(Array.isArray(stored)&&(stored.length===2||stored.length===3)&&stored.every(n=>Number.isFinite(n)&&n>=0))best=[stored[0],stored[1],stored[2]??0];}catch{}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const pad=(n,k)=>String(n).padStart(k,'0');
const colors=['#f591bd','#ffd084','#a49fff','#ff9d75','#79e7fa'];
const glyphs=['M14 29h28v-6l12 9-12 9v-6H14z M14 44h20 M14 20h20','M32 11a21 21 0 1 1-.1 0 M45 10l12 3-8 10 M9 40l9 9-13 3 M48 48l13 1-8 11','M32 12a20 20 0 1 1-.1 0 M32 20a12 12 0 1 1-.1 0 M32 28a4 4 0 1 1-.1 0','M32 9 55 32 32 55 9 32Z M32 18 46 32 32 46 18 32Z M5 14 13 22 M51 42 59 50'];
function size(){
 const r=cv.getBoundingClientRect();if(!r.width||!r.height)return;
 const nw=r.width<620?Math.max(420,Math.round(r.width)):960,nh=Math.round(nw*r.height/r.width);
 if(nw!==w||nh!==h)E.resize(s,nw,nh);
 w=nw;h=nh;
 scale=Math.min(2,devicePixelRatio||1)*r.width/w;floorCache=null;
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
 if(s.t>best[0]||s.kills>best[1]||s.score>best[2]){best=[Math.max(s.t,best[0]),Math.max(s.kills,best[1]),Math.max(s.score,best[2])];try{localStorage.setItem('switch12.best',JSON.stringify(best));}catch{}}
}
function state(next){
 mode=next;stick=null;keys.clear();acc=0;dashQueued=false;
 nodes.panel.hidden=next==='playing';nodes.pause.disabled=next!=='playing'&&next!=='paused';
 nodes.pause.textContent=next==='paused'?'再開':'一時停止';
 nodes.switchNotice.hidden=true;nodes.waveBanner.hidden=true;nodes.dash.disabled=next!=='playing';nodes.heroSeal.hidden=next!=='menu';
 nodes.summary.hidden=next!=='won'&&next!=='lost';nodes.difficulty.hidden=next!=='menu'&&next!=='won'&&next!=='lost';nodes.title.classList.toggle('compact',next!=='menu');
 nodes.choices.hidden=next!=='upgrade';nodes.action.hidden=next==='upgrade';
 if(next==='playing'){
   if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
   return;
 }
 const data={
   menu:['COLD SIGNAL / サバイバーアクション','SWITCH//12','12秒で、戦い方が変わる。\n迫る機械群をかわし、3分間を生き延びろ。','プレイ開始','WASD・矢印で移動 / マウスで照準 / Spaceでダッシュ'],
   paused:['SYSTEM PAUSED','一時停止','カウントダウンは止まっています。','プレイ再開','Esc / P でも再開'],
   lost:['SIGNAL LOST / 機体停止','通信途絶','結晶を拾って強化し、危ないときはダッシュで離脱。','再出撃','記録はこのブラウザに保存されます'],
   won:['SIGNAL RESTORED / 180 SEC','ミッション完了','3分間を生き延び、信号を取り戻した。','再出撃','記録はこのブラウザに保存されます'],
   upgrade:['LEVEL '+pad(s.level,2),'アップグレード','このランで使う強化をひとつ選ぶ。','','1〜3 キーでも選択'],
 }[next];
 nodes.eyebrow.textContent=data[0];
 if(next==='menu')nodes.title.innerHTML='SWITCH<span>//12</span>';else nodes.title.textContent=data[1];
 nodes.desc.textContent=data[2];nodes.action.textContent=data[3]+' ↗';nodes.tips.textContent=data[4];
 if(next==='won'||next==='lost'){
  nodes.summary.replaceChildren(...[['生存',clock(s.t)],['スコア',pad(s.score,6)],['最大チェイン',s.maxChain+'×']].map(([label,value])=>{const d=document.createElement('div'),l=document.createElement('span');l.textContent=label;d.append(l,String(value));return d;}));
 }
 if(next==='upgrade'){
  nodes.choices.replaceChildren(...s.choices.map((id,i)=>{
   const info=E.upgrades[id],b=document.createElement('button'),hint=document.createElement('span');b.type='button';b.textContent=(i+1)+' / '+info.name;hint.textContent=info.text;b.append(hint);b.onclick=()=>select(i);return b;
  }));
  nodes.choices.firstElementChild?.focus({preventScroll:true});
 }else if(next!=='menu')nodes.action.focus({preventScroll:true});
}
function start(){s=E.create(w,h,Math.random,chosenMode);Object.assign(s,E.roll(s.rng));notice='';hudMemo='';visualMemo='';lastHit=-9;visualMemo='';lastHit=-9;state('playing');beep(370,740,.19);}
function select(i){if(mode==='upgrade'&&E.choose(s,s.choices[i])){beep(520,880,.17);state(s.phase);}}
nodes.difficulty.addEventListener('click',event=>{
 const button=event.target.closest('button[data-difficulty]');if(!button)return;
 chosenMode=button.dataset.difficulty;
 for(const b of nodes.difficulty.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button));
});
nodes.action.onclick=()=>mode==='paused'?state('playing'):start();
function pause(){if(mode==='playing')state('paused');else if(mode==='paused')state('playing');}
nodes.pause.onclick=pause;
 nodes.dash.onclick=()=>{if(mode==='playing'){dashQueued=true;nodes.dash.blur();}};
const move=['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'];
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();if(move.includes(k)&&mode==='playing'){e.preventDefault();keys.add(k);}
 else if(k===' '&&mode==='playing'&&!e.target.closest?.('button')){e.preventDefault();if(!e.repeat)dashQueued=true;}
 else if(k==='escape'||k==='p'){if(!e.repeat){e.preventDefault();pause();}}
 else if(mode==='upgrade'&&['1','2','3'].includes(k)){e.preventDefault();select(Number(k)-1);}
});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{keys.clear();if(mode==='playing')pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pause();});
cv.addEventListener('pointerdown',e=>{
 if(mode!=='playing'||stick||(e.pointerType!=='touch'&&e.pointerType!=='pen'))return;
 mouseAim=null;cv.setPointerCapture(e.pointerId);stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,moving:true};
});
cv.addEventListener('pointermove',e=>{if(stick?.id===e.pointerId){stick.dx=e.clientX-stick.x;stick.dy=e.clientY-stick.y;}});
window.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'&&!stick){mouseAim={x:e.clientX,y:e.clientY};}
});
function target(){
 if(!mouseAim)return null;
 const b=cv.getBoundingClientRect();if(!b.width||!b.height)return null;
 return {x:(mouseAim.x-b.left)*w/b.width,y:(mouseAim.y-b.top)*h/b.height};
}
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
function arenaFloor(g){
 const circle=(x,y,r,color,stroke=false)=>{g.beginPath();g.arc(x,y,r,0,E.TAU);if(stroke){g.strokeStyle=color;g.stroke();}else{g.fillStyle=color;g.fill();}};
 const cx=w/2,cy=h/2,rr=Math.min(w,h)*.34;
 const grad=g.createRadialGradient(cx,cy,15,cx,cy,Math.max(w,h)*.72);
 grad.addColorStop(0,'#1d2540');grad.addColorStop(.61,'#141a30');grad.addColorStop(1,'#0b1020');
 g.fillStyle=grad;g.fillRect(0,0,w,h);
 g.strokeStyle='#2a3450';g.lineWidth=1;g.beginPath();
 for(let x=(w%34)/2;x<w;x+=34){g.moveTo(x,0);g.lineTo(x,h);}
 for(let y=(h%34)/2;y<h;y+=34){g.moveTo(0,y);g.lineTo(w,y);}
 g.stroke();
 g.lineWidth=1;circle(cx,cy,rr+6,'#343e5d',true);
 g.setLineDash([3,10]);circle(cx,cy,rr-7,'#4c5278',true);circle(cx,cy,rr*.56,'#3b4160',true);g.setLineDash([]);
 g.strokeStyle='#434b70';g.strokeRect(13,13,w-26,h-26);
 for(const x of [19,w-19])for(const y of [19,h-19]){
   g.save();g.translate(x,y);g.rotate((x>cx?Math.PI:0)+(x>cx?-1:1)*(y>cy?-Math.PI/2:0));
   g.strokeStyle='#80f4e3';g.lineWidth=2;g.beginPath();g.moveTo(0,25);g.lineTo(0,0);g.lineTo(25,0);g.stroke();g.restore();
 }
 g.fillStyle='#8a99bd';g.font='700 9px monospace';g.textAlign='left';g.fillText('RX / 012',27,39);
 g.textAlign='right';g.fillText('FIELD BOUNDARY',w-27,h-26);
 for(let i=0;i<34;i++){
  const x=(i*97+45)%w,y=(i*131+57)%h;
  g.globalAlpha=.16+(i%5)*.08;circle(x,y,i%8===0?1.4:.7,i%2?'#a99eff':'#80f4e3');
 }
 g.globalAlpha=1;
}
function plate(points,fill,outline){
 g.beginPath();points.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x,y));g.closePath();
 if(fill){g.fillStyle=fill;g.fill();}
 if(outline){g.strokeStyle=outline;g.stroke();}
}
function detail(points,c,width=1){
 g.beginPath();points.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x,y));
 g.strokeStyle=c;g.lineWidth=width;g.stroke();
}
const skins=[
 {hull:[[-12,-8],[-6,-13],[8,-11],[5,-6],[14,-3],[14,3],[5,6],[8,11],[-6,13],[-12,8]],core:'#ffb6d4',shell:'#49304d',edge:'#f591bd'},
 {hull:[[-13,11],[-9,3],[-12,0],[-9,-3],[-13,-11],[-1,-8],[14,0],[-1,8]],core:'#ffe5a6',shell:'#61492e',edge:'#ffd084'},
 {hull:[[-14,-8],[-8,-15],[9,-14],[15,-7],[15,7],[9,14],[-8,15],[-14,8]],core:'#ded0ff',shell:'#3b3463',edge:'#b4a0ff'},
 {hull:[[-16,-9],[-13,-19],[-2,-21],[3,-16],[13,-20],[22,-13],[15,-6],[22,0],[15,6],[22,13],[13,20],[3,16],[-2,21],[-13,19],[-16,9]],core:'#ffe6b6',shell:'#63394c',edge:'#ffad91'},
 {hull:[[-11,-13],[-3,-14],[3,-8],[12,-7],[16,-3],[16,3],[12,7],[3,8],[-3,14],[-11,13],[-15,6],[-15,-6]],core:'#e4fbff',shell:'#284f64',edge:'#79e7fa'}
];
function enemy(e){
 const skin=skins[e.kind]??skins[0],edge=e.hit>0?'#fff7ff':skin.edge;
 if(e.wind>0){
  const angle=e.angle,len=e.kind===3?315:235;
  g.save();g.translate(e.x,e.y);g.rotate(angle);g.globalAlpha=.62;
  g.strokeStyle='#ffb176';g.lineWidth=e.kind===3?3:1.6;g.setLineDash([7,7]);
  for(const a of e.kind===3?[-.24,0,.24]:[0]){
   g.beginPath();g.moveTo(Math.cos(a)*e.r,Math.sin(a)*e.r);g.lineTo(Math.cos(a)*len,Math.sin(a)*len);g.stroke();
  }g.restore();
 }
 g.save();g.translate(e.x,e.y);
 circle(2,3,e.r+2,'#0b1021');
 g.rotate(Math.atan2(s.player.y-e.y,s.player.x-e.x));
 const scale=e.r/[10,8,16,27,12][e.kind];
 g.scale(scale,scale);g.lineJoin='round';g.lineWidth=1.15;
 plate(skin.hull,skin.shell,edge);
 if(e.kind===0){
  detail([[-10,-6],[-3,-6],[2,-3]],edge);
  detail([[-10,6],[-3,6],[2,3]],edge);
  plate([[2,-3],[10,-2],[10,2],[2,3],[0,0]],skin.core);
 }else if(e.kind===1){
  plate([[-10,-6],[8,0],[-10,6],[-5,0]],'#312d37');
  detail([[-11,-9],[-5,-7],[6,-2]],skin.core);
  detail([[-11,9],[-5,7],[6,2]],skin.core);
  circle(2,0,2.4,skin.core);
 }else if(e.kind===2){
  plate([[-9,-13],[7,-13],[10,-7],[-7,-7]],'#625985',edge);
  plate([[-9,13],[7,13],[10,7],[-7,7]],'#625985',edge);
  plate([[0,-4],[11,-4],[11,4],[0,4],[-4,0]],'#191a35');
  g.fillStyle=skin.core;g.fillRect(2,-2,7,4);
 }else if(e.kind===3){
  for(const v of [-1,1]){
   plate([[-13,v*12],[-9,v*18],[7,v*15],[13,v*12],[5,v*9]],'#402642',edge);
   detail([[-8,v*14],[0,v*15],[9,v*12]],skin.core,1.6);
  }
  circle(0,0,8,'#211729');
  g.lineWidth=1.3;circle(0,0,7.8,skin.core,true);
  poly(0,0,4.4,4,motion.matches?0:s.t*2,skin.core);
 }else{
  g.fillStyle='#25374a';g.fillRect(3,-4,12,8);
  detail([[-10,-9],[-4,-10],[-1,-6]],edge);
  detail([[-10,9],[-4,10],[-1,6]],edge);
  g.fillStyle=skin.core;g.fillRect(8,-2,6,4);
 }
 g.restore();
}
// Draw bars in screen axes, above the moving sprites and weapon effects.
function enemyHealth(e){
 const boss=e.kind===3;
 if(e.hp<=0||(!boss&&e.hp>=e.max))return;
 const width=boss?62:Math.max(18,e.r*2+6),height=boss?6:4;
 const x=Math.round(E.clamp(e.x-width/2,3,w-width-3));
 const above=e.y-e.r-height-(boss?11:8);
 const y=Math.round(above>=4?above:e.y+e.r+7);
 if(y>=h-height-2||e.x+e.r<0||e.x-e.r>w||e.y+e.r<0||e.y-e.r>h)return;
 const fill=Math.max(1,Math.round(width*E.clamp(e.hp/e.max,0,1)));
 g.fillStyle='#080b17';g.fillRect(x-1,y-1,width+2,height+2);
 g.fillStyle='#48516b';g.fillRect(x,y,width,height);
 g.fillStyle=boss?'#ffb176':'#a8f3e9';g.fillRect(x,y,fill,height);
}
function pilot(p,mod){
 g.save();g.translate(p.x,p.y);g.rotate(p.heading);
 g.lineWidth=1.1;g.lineJoin='round';
 const thrust=s.dashLeft>0?15:motion.matches?4:5+2*Math.sin(s.t*31);
 plate([[-9,-7],[-12-thrust,-5],[-9,-2]],'#67dbea');
 plate([[-9,2],[-12-thrust,5],[-9,7]],'#67dbea');
 plate([[17,0],[7,-5],[-1,-7],[-11,-16],[-15,-15],[-12,-5],[-8,0],[-12,5],[-15,15],[-11,16],[-1,7],[7,5]],'#dce6fa','#080e1c');
 plate([[-14,-14],[-5,-8],[1,-3],[-10,-5]],'#7285b2');
 plate([[-14,14],[-5,8],[1,3],[-10,5]],'#7285b2');
 plate([[13,0],[5,-3],[-1,-3],[-6,0],[-1,3],[5,3]],'#172942');
 plate([[10,0],[4,-1.7],[-1,-1.7],[-3,0],[-1,1.7],[4,1.7]],'#84ecff');
 detail([[-13,-12],[-8,-10]],mod.color,1.6);
 detail([[-13,12],[-8,10]],mod.color,1.6);
 g.restore();
 attachment(p,mod.color);
}
function reticle(x,y,color,radial){
 const r=radial?9:10;
 g.save();g.globalAlpha=radial?.64:1;g.lineWidth=1.25;
 circle(x,y,r,'#0a1020',true);circle(x,y,r-1,color,true);
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,u=Math.cos(a),v=Math.sin(a);
  detail([[x+u*(r+1),y+v*(r+1)],[x+u*(r+5),y+v*(r+5)]],color,1.35);
 }
 if(!radial)circle(x,y,1.65,color);
 g.restore();
}
function draw(){
 g.setTransform(scale,0,0,scale,0,0);
 if(!floorCache){floorCache=document.createElement('canvas');floorCache.width=cv.width;floorCache.height=cv.height;const backing=floorCache.getContext('2d');backing.setTransform(scale,0,0,scale,0,0);arenaFloor(backing);}
 g.drawImage(floorCache,0,0,w,h);
 if(mode==='menu'){
  const art=[[.13,.22,10,0],[.83,.19,27,3],[.18,.77,16,2],[.89,.73,12,4],[.62,.87,8,1],[.34,.13,10,0]];
  art.forEach(([x,y,r,kind])=>enemy({x:w*x,y:h*y,r,kind,hp:100,max:100,wind:0,hit:0}));
 }
 const mod=E.mods[s.slot],p=s.player;
 for(const o of s.gems){
  const pulse=motion.matches?0:Math.cos(s.t*4+o.x)*1.1;
  if(o.core){circle(o.x,o.y,13+pulse,'#ffb176',true);poly(o.x,o.y,7,4,s.t,'#fff0c8');}
  else{poly(o.x,o.y,Math.max(2,(o.value>=3?6:4)+pulse),4,0,'#80f4e3');}
 }
 for(const e of s.enemies)enemy(e);
 for(const b of s.bolts){g.lineWidth=2;circle(b.x,b.y,b.r+2,'#ffb176',true);circle(b.x,b.y,b.r-2,'#ffe1c3');}
 for(const b of s.shots){g.lineWidth=3;g.beginPath();g.moveTo(b.x-b.vx*.022,b.y-b.vy*.022);g.lineTo(b.x,b.y);g.strokeStyle=b.color;g.stroke();if(b.slot===3)poly(b.x,b.y,b.r+b.rank,4,Math.atan2(b.vy,b.vx),b.color);else circle(b.x,b.y,b.r+b.rank,b.color);if(b.rank===2){g.lineWidth=1;circle(b.x,b.y,b.r+4,'#ff85c0',true);}}
 for(const f of s.fx){
  if(motion.matches&&f.kind==='pop')continue;
  const a=f.life/f.max;
  if(f.kind==='trail'){if(!motion.matches){g.globalAlpha=a*.3;poly(f.x,f.y,12,4,0,f.color);g.globalAlpha=1;}continue;}
  if(f.kind==='pop'&&!motion.matches){for(let i=0;i<6;i++){const angle=i*E.TAU/6;const r=(1-a)*30;g.globalAlpha=a*.85;poly(f.x+Math.cos(angle)*r,f.y+Math.sin(angle)*r,2.2,4,angle,f.color);}g.globalAlpha=1;}
  g.globalAlpha=a*.75;g.lineWidth=f.kind==='nova'?3:1.6;
  circle(f.x,f.y,f.kind==='nova'?20+(1-a)*(f.reach-20):f.kind==='orbit'?f.reach:5+(1-a)*13,f.color,true);
  if(f.rank>=1&&f.kind!=='pop'){g.setLineDash(f.rank===2?[5,5]:[]);g.lineWidth=1;circle(f.x,f.y,f.kind==='nova'?12+(1-a)*(f.reach-19):f.reach-12,f.rank===2?'#fff1fa':f.color,true);g.setLineDash([]);}
  g.globalAlpha=1;
 }
 if(s.slot===1&&mode!=='menu'){const a=s.t*4.5,r=78*E.ranks[s.rank].area;g.lineWidth=1;circle(p.x,p.y,r,'#3a667a',true);for(let i=0;i<3+s.rank;i++){const t=a+i*E.TAU/(3+s.rank);poly(p.x+Math.cos(t)*r,p.y+Math.sin(t)*r,9,3,t+Math.PI/2,mod.color);}}
 g.globalAlpha=s.inv>0&&!motion.matches&&Math.floor(s.inv*18)%2?.45:1;
 pilot(p,mod);g.globalAlpha=1;
 for(const e of s.enemies)enemyHealth(e);
 const aimTarget=mode==='playing'&&p.manualAim?target():null;
 const inField=aimTarget&&aimTarget.x>=0&&aimTarget.x<=w&&aimTarget.y>=0&&aimTarget.y<=h;
 cv.classList.toggle('aiming',Boolean(inField));
 if(inField)reticle(aimTarget.x,aimTarget.y,mod.color,s.slot===1||s.slot===2);
 if(s.chain>=4){g.fillStyle='#eef3ff';g.textAlign='right';g.font='800 13px monospace';g.fillText(s.chain+' CHAIN',w-26,40);}
 if(!motion.matches&&s.t-lastHit<.18){g.globalAlpha=(.18-(s.t-lastHit))*1.2;g.lineWidth=18;g.strokeStyle='#ff8dad';g.strokeRect(0,0,w,h);g.globalAlpha=1;}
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
  nodes.cycle.value=Number(count);nodes.cycle.closest('.rack').classList.toggle('weapon-warning',mode==='playing'&&remaining<=2);nodes.count.firstChild.nodeValue=count;nodes.record.textContent='BEST '+clock(best[0])+' / '+pad(best[2],6)+' pts';
 }
 const active=mode==='playing';
 nodes.switchNotice.hidden=!active||s.swapFlash<=0;
 nodes.waveBanner.hidden=!active||s.waveFlash<=0;
 const ready=s.dashCd<=.015,dashLabel=ready?'READY':s.dashCd.toFixed(1)+'s';
 if(nodes.dashState.textContent!==dashLabel)nodes.dashState.textContent=dashLabel;
 nodes.dash.disabled=!active||!ready;
 nodes.dashBar.max=s.dashMax;nodes.dashBar.value=s.dashMax-s.dashCd;
 nodes.score.textContent='SCORE '+pad(s.score,6);
 const meta=[s.slot,s.rank,s.wave,s.cores].join('/');
 if(meta!==visualMemo){
  const wv=E.waves[s.wave];visualMemo=meta;
  nodes.core.classList.toggle('charged',s.cores>0);nodes.core.textContent=s.cores?'コア '+s.cores+' / 次はEPIC確定':'大型機のコアで次がEPIC確定';
  nodes.waveNum.textContent=pad(s.wave+1,2)+' / 06';nodes.waveName.textContent=wv.name;nodes.waveCode.textContent='WAVE '+pad(s.wave+1,2)+' / '+wv.tag;nodes.waveTitle.textContent=wv.name;
  Array.from(nodes.waveMeter.children).forEach((el,i)=>el.className=i<s.wave?'lit':i===s.wave?'current':'');
  nodes.weaponGlyph.parentNode.parentNode.style.setProperty('--loadout',mod.color);
  const ns='http://www.w3.org/2000/svg';const path=document.createElementNS(ns,'path');path.setAttribute('d',glyphs[s.slot]);path.setAttribute('stroke','currentColor');path.setAttribute('fill','none');path.setAttribute('stroke-width',s.rank===2?'3.2':'2.2');path.setAttribute('stroke-linejoin','round');nodes.weaponGlyph.replaceChildren(path);
 }
 if(!nodes.switchNotice.hidden&&nodes.switchNotice.textContent!==notice)nodes.switchNotice.textContent=notice;
}
function loop(now){
 const frame=Math.min(.08,Math.max(0,(now-(last||now))/1000));last=now;
 if(mode==='playing'){
  const down=(...ks)=>ks.some(k=>keys.has(k));
  const x=Number(down('d','arrowright'))-Number(down('a','arrowleft'))+(stick?E.clamp(stick.dx/34,-1,1):0);
  const y=Number(down('s','arrowdown'))-Number(down('w','arrowup'))+(stick?E.clamp(stick.dy/34,-1,1):0);
  const aimTarget=target();
  acc+=frame;
  while(acc>=1/60&&mode==='playing'){
   acc-=1/60;E.step(s,1/60,x,y,dashQueued,aimTarget);dashQueued=false;
   for(const e of s.events){
    if(e==='switch'){const m=E.mods[s.slot];const r=E.ranks[s.rank];notice=(s.events.includes('coreUsed')?'CORE UPGRADE / ':'SWITCH / ')+m.name+' · '+r.name;nodes.switchNotice.style.backgroundColor=r.color;beep(330,760+s.rank*125,.19,.06);}
    if(e==='boss'){notice='WARNING / 大型個体 接近';nodes.switchNotice.style.backgroundColor='#ffd084';s.swapFlash=2;beep(200,72,.45,.07,'triangle');}
    if(e==='hit'){lastHit=s.t;beep(175,72,.15,.045,'triangle');}
    if(e==='dash')beep(240,580,.13,.055,'triangle');
    if(e==='core')beep(450,1100,.25,.06);
    if(e==='wave')beep(240,490,.22,.037);
    if(e==='shot'&&s.slot===2)beep(130,55,.19,.027);
   }
   if(s.phase!=='playing'){if(s.phase==='lost'||s.phase==='won')record();beep(s.phase==='lost'?280:400,s.phase==='lost'?113:830,.24);state(s.phase);}
  }
 }
 draw();ui();requestAnimationFrame(loop);
}
state('menu');requestAnimationFrame(loop);
})();
