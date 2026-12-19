(()=>{
'use strict';
const E=window.Switch12,$=id=>document.getElementById(id);
const cv=$('field'),g=cv.getContext('2d'), keys=new Set();
const nodes=Object.fromEntries(['time','hp','health','xp','level','kills','weapon','rank','stats','cycle','count','panel','eyebrow','title','desc','choices','action','tips','pause','record','switchNotice','sound','music','dash','dashBar','dashState','score','waveBanner','waveCode','waveTitle','waveMeter','waveNum','waveName','summary','heroSeal','weaponGlyph','core','minimap','sector','supplies','mapNotice','difficulty','skillAttack','skillSupport','runMode','runHint','bossHud','bossName','bossLife','bossPhase'].map(id=>[id,$(id)]));
let s=E.createWorld(960,600),mode='menu',stick=null,mouseAim=null,last=0,w=960,h=600,scale=1,acc=0,notice='',best=[0,0,0],hudMemo='',dashQueued=false,visualMemo='',lastHit=-9,chosenMode='standard',chosenRun='short',floorCache=null,mapNotice='',mapUntil=0;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function bestKey(run){return run==='short'?'switch12.best':'switch12.best.expedition';}
function runBest(run){try{const v=JSON.parse(localStorage.getItem(bestKey(run)));if(Array.isArray(v)&&(v.length===2||v.length===3)&&v.every(n=>Number.isFinite(n)&&n>=0))return [v[0],v[1],v[2]??0];}catch{}return [0,0,0];}
best=runBest('short');
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const pad=(n,k)=>String(n).padStart(k,'0');
const colors=['#f591bd','#ffd084','#a49fff','#ff9d75','#79e7fa'];
const glyphs=['M14 29h28v-6l12 9-12 9v-6H14z M14 44h20 M14 20h20','M32 11a21 21 0 1 1-.1 0 M45 10l12 3-8 10 M9 40l9 9-13 3 M48 48l13 1-8 11','M32 12a20 20 0 1 1-.1 0 M32 20a12 12 0 1 1-.1 0 M32 28a4 4 0 1 1-.1 0','M32 9 55 32 32 55 9 32Z M32 18 46 32 32 46 18 32Z M5 14 13 22 M51 42 59 50','M35 6 11 38h18l-3 20 27-35H34Z','M32 5 48 31 32 57 16 31Z M32 11v22 M17 41 7 49 M47 41l10 8'];
function size(){
 const r=cv.getBoundingClientRect();if(!r.width||!r.height)return;
 const nw=r.width<620?Math.max(420,Math.round(r.width)):960,nh=Math.round(nw*r.height/r.width);
 E.setView(s,nw,nh);
 w=nw;h=nh;
 scale=Math.min(2,devicePixelRatio||1)*r.width/w;
 cv.width=Math.round(w*scale);cv.height=Math.round(h*scale);
}
if(window.ResizeObserver)new ResizeObserver(size).observe(cv);else window.addEventListener('resize',size);size();
const soundSystem=window.ColdAudio.createAudio(window.AudioContext||window.webkitAudioContext);
let soundSettings={fx:true,music:false};
try{
 const saved=JSON.parse(localStorage.getItem('switch12.audio'));
 if(typeof saved?.fx==='boolean'&&typeof saved?.music==='boolean')soundSettings=saved;
}catch{}
function soundUI(){
 nodes.sound.textContent='効果音 '+(soundSettings.fx?'ON':'OFF');
 nodes.music.textContent='BGM '+(soundSettings.music?'ON':'OFF');
 nodes.sound.setAttribute('aria-pressed',String(soundSettings.fx));
 nodes.music.setAttribute('aria-pressed',String(soundSettings.music));
 soundSystem.setEffects(soundSettings.fx);soundSystem.setMusic(soundSettings.music);
}
function toggleSound(key,button){
 return async()=>{
  const enabled=!soundSettings[key];soundSettings[key]=enabled;soundUI();
  if(mode==='playing')button.blur();
  if(enabled){
   if(!await soundSystem.unlock()){
    soundSettings[key]=false;soundUI();
    button.title='この環境では音を開始できませんでした';
   }else if(soundSettings[key]){
    button.removeAttribute('title');if(key==='fx')soundSystem.cue('ui');
   }
  }
  try{localStorage.setItem('switch12.audio',JSON.stringify(soundSettings));}catch{}
 };
}
nodes.sound.onclick=toggleSound('fx',nodes.sound);
nodes.music.onclick=toggleSound('music',nodes.music);
soundUI();
function record(){
 if(s.t>best[0]||s.kills>best[1]||s.score>best[2]){best=[Math.max(s.t,best[0]),Math.max(s.kills,best[1]),Math.max(s.score,best[2])];try{localStorage.setItem(bestKey(s.mode),JSON.stringify(best));}catch{}}
}
function state(next){
 mode=next;stick=null;keys.clear();acc=0;dashQueued=false;soundSystem.setPlaying(next==='playing');
 nodes.panel.hidden=next==='playing';nodes.pause.disabled=next!=='playing'&&next!=='paused';
 nodes.pause.textContent=next==='paused'?'再開':'一時停止';
 nodes.switchNotice.hidden=true;nodes.waveBanner.hidden=true;nodes.mapNotice.hidden=true;nodes.dash.disabled=next!=='playing';nodes.heroSeal.hidden=next!=='menu';
 nodes.summary.hidden=next!=='won'&&next!=='lost';nodes.difficulty.hidden=next!=='menu'&&next!=='won'&&next!=='lost';nodes.runMode.hidden=nodes.difficulty.hidden;nodes.runHint.hidden=nodes.difficulty.hidden;nodes.title.classList.toggle('compact',next!=='menu');
 nodes.choices.hidden=next!=='upgrade';nodes.action.hidden=next==='upgrade';
 if(next==='playing'){
   if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
   return;
 }
 const data={
   menu:['COLD SIGNAL / サバイバーアクション','SWITCH//12','12秒で、戦い方が変わる。\n迫る機械群をかわし、3分間を生き延びろ。','プレイ開始','WASD・矢印で移動 / マウスで照準 / Spaceでダッシュ'],
   paused:['SYSTEM PAUSED','一時停止','カウントダウンは止まっています。','プレイ再開','Esc / P でも再開'],
   lost:['SIGNAL LOST / 機体停止','通信途絶',s.mode==='expedition'&&s.t>=s.duration?'時間切れ。ノイズコアを時間内に撃破しよう。':'結晶を拾って強化し、危ないときはダッシュで離脱。','再出撃','記録はこのブラウザに保存されます'],
   won:['SIGNAL RESTORED / '+E.D.modes[s.mode].code,'ミッション完了',s.mode==='expedition'?'ラスボス・ノイズコアを撃破。遠征完了。':'3分間を生き延び、信号を取り戻した。','再出撃','記録はこのブラウザに保存されます'],
   upgrade:['LEVEL '+pad(s.level,2),'アップグレード','このランで使う強化をひとつ選ぶ。','','1〜3 キーでも選択'],
 }[next];
 nodes.eyebrow.textContent=data[0];
 if(next==='menu')nodes.title.innerHTML='SWITCH<span>//12</span>';else nodes.title.textContent=data[1];
 nodes.desc.textContent=data[2];nodes.action.textContent=data[3]+' ↗';nodes.tips.textContent=data[4];
 const slotPick=next==='upgrade'&&['attack','support'].includes(s.skillOffer);
 nodes.choices.classList.toggle('build-pick',next==='upgrade');
 if(next==='upgrade'){
  nodes.eyebrow.textContent=(slotPick?(s.skillOffer==='attack'?'攻撃スロット':'補助スロット'):'スキル強化')+' / LEVEL '+pad(s.level,2);
  nodes.title.textContent=slotPick?(s.skillOffer==='attack'?'攻撃スキルを選ぶ':'補助スキルを選ぶ'):'どこを強くする？';
  nodes.desc.textContent=slotPick?'この枠の効果は、武器が切り替わっても働きます。':'スキルのランクか、機体の基礎性能を伸ばせます。';
 }
 if(next==='won'||next==='lost'){
  nodes.summary.replaceChildren(...[['生存',clock(s.t)],['スコア',pad(s.score,6)],['最大チェイン',s.maxChain+'×']].map(([label,value])=>{const d=document.createElement('div'),l=document.createElement('span');l.textContent=label;d.append(l,String(value));return d;}));
 }
 if(next==='upgrade'){
  nodes.choices.replaceChildren(...s.choices.map((id,i)=>{
   const info=E.choiceInfo(s,id),b=document.createElement('button'),hint=document.createElement('span');
   b.type='button';b.textContent=(i+1)+' / '+(info.icon?info.icon+' ':'')+(info.title??info.name);
   hint.textContent=info.text;b.append(hint);
   if(info.category){
    b.style.setProperty('--pick',info.color);
    const detail=document.createElement('small');
    const nextRank=info.next+1,rankTime=E.timeGateFor(s,nextRank);
    const clockGate=rankTime?'・経過 '+clock(rankTime):'';
    detail.textContent=info.category+'スキル'+(info.next<5?' / 次はLv.'+E.gateFor(s,nextRank)+clockGate+'以降':' / 最終ランク');
    b.append(detail);
   }else b.style.setProperty('--pick','#b2bad2');
   b.onclick=()=>select(i);return b;
  }));
  nodes.choices.firstElementChild?.focus({preventScroll:true});
 }else if(next!=='menu')nodes.action.focus({preventScroll:true});
}
function start(){s=E.createWorld(w,h,Math.random,chosenMode,chosenRun);best=runBest(chosenRun);floorCache=null;mapNotice='';mapUntil=0;Object.assign(s,E.roll(s.rng));notice='';hudMemo='';visualMemo='';lastHit=-9;soundSystem.setPlaying(true,true);state('playing');if(soundSettings.fx||soundSettings.music)soundSystem.unlock().then(ok=>{if(ok&&mode==='playing')soundSystem.cue('start');});}
function select(i){
 if(mode!=='upgrade')return;
 const id=s.choices[i];if(id===undefined)return;
 const picked=E.choiceInfo(s,id);
 if(E.choose(s,id)){
  if(picked.category){mapNotice=picked.category+' / '+picked.title;mapUntil=s.t+2.55;soundSystem.cue('buildUp');}
  else soundSystem.cue('ui');
  state(s.phase);
 }
}
nodes.difficulty.addEventListener('click',event=>{
 const button=event.target.closest('button[data-difficulty]');if(!button)return;
 chosenMode=button.dataset.difficulty;
 for(const b of nodes.difficulty.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button));
});
nodes.runMode.addEventListener('click',event=>{
 const button=event.target.closest('button[data-run]');if(!button)return;
 chosenRun=button.dataset.run;
 for(const b of nodes.runMode.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button));
 nodes.runHint.textContent=chosenRun==='expedition'?'制限時間8分。ノイズコアの撃破でクリア。':'3分間を生き延びればクリア。';
 if(mode==='menu'){nodes.desc.textContent=chosenRun==='expedition'?'12秒で、戦い方が変わる。\n機体を育て、8分以内にノイズコアを倒せ。':'12秒で、戦い方が変わる。\n迫る機械群をかわし、3分間を生き延びろ。';s=E.createWorld(w,h,Math.random,chosenMode,chosenRun);best=runBest(chosenRun);floorCache=null;hudMemo='';visualMemo='';}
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
function target(cam=E.camera(s,w,h)){
 if(!mouseAim)return null;
 const b=cv.getBoundingClientRect();if(!b.width||!b.height)return null;
 return {x:cam.x+(mouseAim.x-b.left)*w/b.width,y:cam.y+(mouseAim.y-b.top)*h/b.height};
}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,e=>{if(stick?.id===e.pointerId)stick=null;});
function circle(x,y,r,color,stroke=false){g.beginPath();g.arc(x,y,r,0,E.TAU);g[stroke?'strokeStyle':'fillStyle']=color;if(stroke)g.stroke();else g.fill();}
function poly(x,y,r,n,angle,c,outline=false){
 g.beginPath();for(let j=0;j<n;j++){const a=angle+j*E.TAU/n;g[j?'lineTo':'moveTo'](x+Math.cos(a)*r,y+Math.sin(a)*r);}
 g.closePath();if(outline){g.strokeStyle=c;g.stroke();}else{g.fillStyle=c;g.fill();}
}
function attachment(p,c){
 g.save();g.translate(p.x,p.y);g.rotate(p.aim);
 window.ColdSprites.weapon(g,s.slot,s.rank,c,s.t);
 g.restore();
}
function arenaFloor(g){
 const w=s.w,h=s.h;
 const circle=(x,y,r,color,stroke=false)=>{g.beginPath();g.arc(x,y,r,0,E.TAU);if(stroke){g.strokeStyle=color;g.stroke();}else{g.fillStyle=color;g.fill();}};
 const cx=w/2,cy=h/2,rr=Math.min(w,h)*.34;
 const grad=g.createRadialGradient(cx,cy,15,cx,cy,Math.max(w,h)*.72);
 grad.addColorStop(0,'#1d2540');grad.addColorStop(.61,'#141a30');grad.addColorStop(1,'#0b1020');
 g.fillStyle=grad;g.fillRect(0,0,w,h);
 for(let i=0;i<4;i++){
  const x=(i%2)*w/2,y=Math.floor(i/2)*h/2,c=E.sectors[i].color;
  g.globalAlpha=.075;g.fillStyle=c;g.fillRect(x,y,w/2,h/2);
  g.globalAlpha=.26;g.strokeStyle=c;g.strokeRect(x+18,y+18,w/2-36,h/2-36);
  g.globalAlpha=1;
  g.fillStyle=c;g.font='800 28px monospace';g.textAlign='center';g.fillText(E.sectors[i].tag,x+w*.25,y+h*.13);
  g.globalAlpha=.14;g.strokeStyle=c;g.lineWidth=2;
  for(let k=0;k<7;k++){
   const px=x+110+(k*137+i*61)%(w/2-224),py=y+140+(k*99+i*53)%(h/2-250);
   if(i===0){circle(px,py,32,c,true);circle(px,py,18,c,true);g.beginPath();g.moveTo(px-43,py);g.lineTo(px+43,py);g.moveTo(px,py-43);g.lineTo(px,py+43);g.stroke();}
   if(i===1){g.strokeRect(px-38,py-22,76,44);g.strokeRect(px-31,py-15,62,30);g.beginPath();g.moveTo(px-39,py);g.lineTo(px+39,py);g.stroke();}
   if(i===2){for(let t=0;t<3;t++)g.strokeRect(px-34+t*7,py-18+t*7,59,28);}
   if(i===3){circle(px,py,10,c,true);circle(px,py,23,c,true);circle(px,py,38,c,true);}
  }
  g.globalAlpha=1;
 }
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
function enemy(e){
 if(e.wind>0){
  const lines=e.kind===6?[{angle:e.angle}]:E.D.volley(e.kind,e.attackPhase??1,e.cycle??0,e.angle);
  const len=e.kind===6?167:lines.length>8?117:E.isBoss(e.kind)?230:192;
  g.save();g.translate(e.x,e.y);g.globalAlpha=.72;g.strokeStyle=e.attackPhase===2?'#ff8caa':'#ffb176';g.lineWidth=E.isBoss(e.kind)?2.25:1.6;g.setLineDash([6,7]);
  for(const {angle:a} of lines){g.beginPath();g.moveTo(Math.cos(a)*e.r,Math.sin(a)*e.r);g.lineTo(Math.cos(a)*len,Math.sin(a)*len);g.stroke();}
  g.restore();
 }
 g.save();g.translate(e.x,e.y);circle(2,3,e.r+2,'#0b1021');g.rotate(e.charge>0?e.angle:Math.atan2(s.player.y-e.y,s.player.x-e.x));
 window.ColdSprites.enemy(g,e,s.t,motion.matches);g.restore();
}
// Draw bars in screen axes, above the moving sprites and weapon effects.
function enemyHealth(e,cam){
 const boss=E.isBoss(e.kind);
 if(e.hp<=0||(!boss&&e.hp>=e.max))return;
 const width=boss?62:Math.max(18,e.r*2+6),height=boss?6:4;
 const x=Math.round(E.clamp(e.x-width/2,cam.x+3,cam.x+w-width-3));
 const above=e.y-e.r-height-(boss?11:8);
 const y=Math.round(above>=cam.y+4?above:e.y+e.r+7);
 if(y>=cam.y+h-height-2||e.x+e.r<cam.x||e.x-e.r>cam.x+w||e.y+e.r<cam.y||e.y-e.r>cam.y+h)return;
 const fill=Math.max(1,Math.round(width*E.clamp(e.hp/e.max,0,1)));
 g.fillStyle='#080b17';g.fillRect(x-1,y-1,width+2,height+2);
 g.fillStyle='#48516b';g.fillRect(x,y,width,height);
 g.fillStyle=boss?'#ffb176':'#a8f3e9';g.fillRect(x,y,fill,height);
}
function pilot(p,mod){
 g.save();g.translate(p.x,p.y);g.rotate(p.heading);
 window.ColdSprites.pilot(g,p,mod,s.build?E.builds[s.build]:null,s.buildTier,s.t,motion.matches,s.dashLeft>0);
 g.restore();attachment(p,mod.color);
 if(s.shield||E.tierOf(s,'guard')&&s.guardCd<=0){g.lineWidth=1.8;g.setLineDash([4,4]);circle(p.x,p.y,24,s.shield?'#ffd8a3':'#e1cdff',true);g.setLineDash([]);}
 if(s.attackSkills.length+s.supportSkills.length){
  const active=[...s.attackSkills,...s.supportSkills];g.save();g.translate(p.x,p.y);g.rotate(p.heading);
  active.forEach((id,i)=>{const x=-13-i%2*6,y=(i<2?-12:12);g.lineWidth=1.1;poly(x,y,2.4+E.tierOf(s,id)*.32,i<2?3:4,0,E.skills[id].color,i>=2);});g.restore();
 }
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
function supplies(c){
 const label=c.type==='repair'?'+':'◆',color=c.type==='repair'?'#ffcc9c':'#a1f2db';
 g.save();g.globalAlpha=c.used?.28:1;
 const pulse=motion.matches||c.used?0:3+3*Math.sin(s.t*3);
 g.lineWidth=1.4;circle(c.x,c.y,27+pulse,color,true);circle(c.x,c.y,19,'#161c2d');
 poly(c.x,c.y,18,4,Math.PI/4,color,true);
 g.fillStyle=color;g.textAlign='center';g.font='800 16px monospace';g.fillText(c.used?'·':label,c.x,c.y+5);
 g.font='700 10px monospace';g.fillText(c.used?'EMPTY':c.type==='repair'?'REPAIR':'XP CACHE',c.x,c.y+44);
 g.restore();
}
function map(cam){
 const cvm=nodes.minimap,mg=cvm.getContext('2d'),mw=cvm.width,mh=cvm.height,fx=mw/s.w,fy=mh/s.h;
 mg.fillStyle='#121728';mg.fillRect(0,0,mw,mh);
 for(let j=0;j<4;j++){
  mg.globalAlpha=.14;mg.fillStyle=E.sectors[j].color;mg.fillRect(j%2*mw/2,Math.floor(j/2)*mh/2,mw/2,mh/2);
 }
 mg.globalAlpha=.5;mg.strokeStyle='#8091aa';mg.beginPath();mg.moveTo(mw/2,0);mg.lineTo(mw/2,mh);mg.moveTo(0,mh/2);mg.lineTo(mw,mh/2);mg.stroke();
 mg.globalAlpha=.7;mg.strokeStyle='#d1d9f3';mg.strokeRect(cam.x*fx+.5,cam.y*fy+.5,Math.max(1,w*fx-1),Math.max(1,h*fy-1));
 for(const c of s.caches??[]){
  const x=c.x*fx,y=c.y*fy,c1=c.type==='repair'?'#ffcc9c':'#a1f2db';
  mg.globalAlpha=c.used?.28:1;mg.strokeStyle=c1;mg.fillStyle=c1;mg.lineWidth=2;mg.beginPath();
  if(c.type==='repair'){mg.moveTo(x-4,y);mg.lineTo(x+4,y);mg.moveTo(x,y-4);mg.lineTo(x,y+4);mg.stroke();}
  else{mg.moveTo(x,y-4);mg.lineTo(x+4,y);mg.lineTo(x,y+4);mg.lineTo(x-4,y);mg.closePath();mg.fill();}
 }
 mg.globalAlpha=1;
 for(const e of s.enemies)if(E.isBoss(e.kind)){mg.fillStyle='#ff9b78';mg.fillRect(e.x*fx-2.5,e.y*fy-2.5,5,5);}
 mg.fillStyle='#eeeaff';mg.beginPath();mg.arc(s.player.x*fx,s.player.y*fy,3.1,0,E.TAU);mg.fill();
}
function phaseTrace(path){
 const a=E.clamp((path.until-s.t)/path.duration,0,1);
 if(path.points.length<2)return;
 const line=(width,color,alpha)=>{
  g.globalAlpha=alpha;g.lineWidth=width;g.strokeStyle=color;g.lineCap='round';g.lineJoin='round';
  g.beginPath();path.points.forEach((p,i)=>g[i?'lineTo':'moveTo'](p.x,p.y));g.stroke();
 };
 g.save();
 line(path.radius*2,'#57dfc5',a*.16);
 line(path.tier>=2?7:4,'#68e9cc',a*.48);
 line(1.8,'#defff7',a*.92);
 if(path.tier>=2){
  g.globalAlpha=a*.78;for(let i=1;i<path.points.length;i+=3)poly(path.points[i].x,path.points[i].y,3,4,Math.PI/4,'#b1fff1');
 }
 g.restore();
}
function draw(){
 const cam=E.camera(s,w,h);
 g.setTransform(scale,0,0,scale,0,0);
 if(!floorCache){floorCache=document.createElement('canvas');floorCache.width=s.w;floorCache.height=s.h;arenaFloor(floorCache.getContext('2d'));}
 g.drawImage(floorCache,cam.x,cam.y,w,h,0,0,w,h);
 g.save();g.translate(-cam.x,-cam.y);
 const visible=o=>o.x>cam.x-185&&o.x<cam.x+w+185&&o.y>cam.y-185&&o.y<cam.y+h+185;
 for(const c of s.caches??[])if(visible(c))supplies(c);
 for(const path of s.paths)if(path.points.some(visible))phaseTrace(path);
 if(mode==='menu'){
  const art=[[.13,.22,10,0],[.83,.19,34,8],[.18,.77,16,2],[.89,.73,15,5],[.62,.87,8,1],[.34,.13,10,0]];
  art.forEach(([x,y,r,kind])=>enemy({x:cam.x+w*x,y:cam.y+h*y,r,kind,hp:100,max:100,wind:0,hit:0}));
 }
 const mod=E.mods[s.slot],p=s.player;
 for(const o of s.gems){
  if(!visible(o))continue;
  const pulse=motion.matches?0:Math.cos(s.t*4+o.x)*1.1;
  if(o.core){circle(o.x,o.y,13+pulse,'#ffb176',true);poly(o.x,o.y,7,4,s.t,'#fff0c8');}
  else{poly(o.x,o.y,Math.max(2,(o.value>=3?6:4)+pulse),4,0,'#80f4e3');}
 }
 for(const e of s.enemies)if(visible(e))enemy(e);
 for(const b of s.bolts){if(!visible(b))continue;g.lineWidth=2;circle(b.x,b.y,b.r+2,'#ffb176',true);circle(b.x,b.y,b.r-2,'#ffe1c3');}
 for(const b of s.shots){if(!visible(b))continue;g.lineWidth=3;g.beginPath();g.moveTo(b.x-b.vx*.022,b.y-b.vy*.022);g.lineTo(b.x,b.y);g.strokeStyle=b.color;g.stroke();if(b.slot===3||b.slot===5)poly(b.x,b.y,b.r+b.rank,4,Math.atan2(b.vy,b.vx),b.color);else circle(b.x,b.y,b.r+b.rank,b.color);if(b.rank===2){g.lineWidth=1;circle(b.x,b.y,b.r+4,'#ff85c0',true);}}
 for(const f of s.fx){
  if(!visible(f))continue;
  if(motion.matches&&f.kind==='pop')continue;
  const a=f.life/f.max;
  if(f.kind==='arc'){
   g.save();g.globalAlpha=a;g.lineWidth=4;g.shadowColor=f.color;g.shadowBlur=9;g.strokeStyle=f.color;g.beginPath();g.moveTo(f.points[0].x,f.points[0].y);
   for(let i=1;i<f.points.length;i++){const p=f.points[i-1],q=f.points[i],j=Math.min(15,Math.hypot(q.x-p.x,q.y-p.y)*.16);g.lineTo((p.x+q.x)/2+j,(p.y+q.y)/2-j);g.lineTo(q.x,q.y);}g.stroke();g.lineWidth=1.2;g.strokeStyle='#effcff';g.stroke();g.restore();continue;
  }
  if(f.kind==='echoPing'){g.globalAlpha=a*.77;g.lineWidth=2;circle(f.x,f.y,12+(1-a)*30,f.color,true);g.setLineDash([3,5]);circle(f.x,f.y,20+(1-a)*38,f.color,true);g.setLineDash([]);g.globalAlpha=1;continue;}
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
 for(const e of s.enemies)if(visible(e))enemyHealth(e,cam);
 const aimTarget=mode==='playing'&&p.manualAim?target(cam):null;
 const inField=aimTarget&&aimTarget.x>=cam.x&&aimTarget.x<=cam.x+w&&aimTarget.y>=cam.y&&aimTarget.y<=cam.y+h;
 cv.classList.toggle('aiming',Boolean(inField));
 if(inField)reticle(aimTarget.x,aimTarget.y,mod.color,s.slot===1||s.slot===2);
 g.restore();
 map(cam);
 if(s.chain>=4){g.fillStyle='#eef3ff';g.textAlign='right';g.font='800 13px monospace';g.fillText(s.chain+' CHAIN',w-26,40);}
 if(!motion.matches&&s.t-lastHit<.18){g.globalAlpha=(.18-(s.t-lastHit))*1.2;g.lineWidth=18;g.strokeStyle='#ff8dad';g.strokeRect(0,0,w,h);g.globalAlpha=1;}
 if(stick){
   const r=cv.getBoundingClientRect(),x=(stick.x-r.left)*w/r.width,y=(stick.y-r.top)*h/r.height,d=Math.max(1,Math.hypot(stick.dx,stick.dy)/37);
   g.globalAlpha=.55;g.lineWidth=2;circle(x,y,28,'#eaf0f8',true);circle(x+stick.dx/d*.65,y+stick.dy/d*.65,9,'#eaf0f8');g.globalAlpha=1;
 }
}
function ui(){
 const remaining=mode==='menu'?E.PERIOD:E.clamp((s.round+1)*E.PERIOD-s.t,0,E.PERIOD), mod=E.mods[s.slot],count=remaining.toFixed(1);
 const memo=[Math.ceil(s.duration-s.t),s.hp,s.maxHp,s.level,s.xp,s.need,s.kills,s.slot,s.rank,s.power,s.haste,s.lens,count,best[0],best[1]].join('/');
 if(hudMemo!==memo){
  hudMemo=memo;nodes.time.textContent=clock(Math.ceil(s.duration-s.t));nodes.hp.textContent=s.hp+'/'+s.maxHp;
  nodes.health.max=s.maxHp;nodes.health.value=s.hp;nodes.xp.max=s.need;nodes.xp.value=s.xp;
  nodes.level.textContent=pad(s.level,2);nodes.kills.textContent=pad(s.kills,3);
  nodes.weapon.textContent=mod.icon+' '+mod.name;nodes.weapon.style.color=mod.color;nodes.rank.textContent=E.ranks[s.rank].name;nodes.rank.style.color=E.ranks[s.rank].color;
  const stat=E.stats(s);
  nodes.stats.textContent='威力 '+Number(stat.damage.toFixed(1))+' / '+stat.interval.toFixed(2)+'秒 / '+(stat.range?'範囲 '+Math.round(stat.range):stat.count+(s.slot===4?'連鎖':'発'));
  nodes.cycle.value=Number(count);nodes.cycle.closest('.rack').classList.toggle('weapon-warning',mode==='playing'&&remaining<=2);nodes.count.firstChild.nodeValue=count;nodes.record.textContent='BEST '+clock(best[0])+' / '+pad(best[2],6)+' pts';
 }
 const active=mode==='playing';
 nodes.switchNotice.hidden=!active||s.swapFlash<=0;
 nodes.waveBanner.hidden=!active||s.waveFlash<=0;
 nodes.mapNotice.hidden=!active||s.t>=mapUntil;
 if(!nodes.mapNotice.hidden)nodes.mapNotice.textContent=mapNotice;
 const ready=s.dashCd<=.015,dashLabel=ready?'READY':s.dashCd.toFixed(1)+'s';
 if(nodes.dashState.textContent!==dashLabel)nodes.dashState.textContent=dashLabel;
 nodes.dash.disabled=!active||!ready;
 nodes.dashBar.max=s.dashMax;nodes.dashBar.value=s.dashMax-s.dashCd;
 nodes.score.textContent='SCORE '+pad(s.score,6);
 const zone=s.sector<0?E.sectorIndex(s):s.sector,remainingCaches=s.caches?.filter(c=>!c.used).length??0;
 const meta=[s.slot,s.rank,s.wave,s.cores,zone,remainingCaches,s.mode,s.level,JSON.stringify(s.skillLevels)].join('/');
 if(meta!==visualMemo){
  const wv=E.D.stage(s.t,s.mode),stages=E.D.modes[s.mode].stageCount;visualMemo=meta;
  if(nodes.waveMeter.childElementCount!==stages)nodes.waveMeter.replaceChildren(...Array.from({length:stages},()=>document.createElement('i')));
  nodes.waveMeter.style.setProperty('--wave-count',String(stages));
  const slots=E.skillSlots[s.mode];
  const skillRows=(root,keys,levels)=>{
   root.replaceChildren(...levels.map((l,slot)=>{
    const item=document.createElement('li'),key=keys[slot],skill=E.skills[key];
    if(!skill){item.className='locked';item.textContent='Lv.'+l+'で開放';return item;}
    const tier=E.tierOf(s,key),t=document.createElement('span'),dots=document.createElement('span');
    t.textContent=skill.icon+' '+skill.name;
    item.style.setProperty('--skill',skill.color);item.title=skill.desc[tier-1];
    dots.className='skill-dots';dots.setAttribute('aria-label','ランク '+tier+'/5');
    dots.replaceChildren(...Array.from({length:5},(_,i)=>{const n=document.createElement('i');if(i<tier)n.className='on';return n;}));
    item.append(t,dots);return item;
   }));
  };
  skillRows(nodes.skillAttack,s.attackSkills,slots.attack);skillRows(nodes.skillSupport,s.supportSkills,slots.support);
  nodes.sector.textContent=E.sectors[zone].name;nodes.supplies.textContent='補給 '+remainingCaches+'/'+(s.caches?.length??0);
  nodes.core.classList.toggle('charged',s.cores>0);nodes.core.textContent=s.cores?'コア '+s.cores+' / 次はEPIC確定':'大型機のコアで次がEPIC確定';
  nodes.waveNum.textContent=pad(s.wave+1,2)+' / '+pad(stages,2);nodes.waveName.textContent=wv.name;nodes.waveCode.textContent='WAVE '+pad(s.wave+1,2)+' / '+wv.tag;nodes.waveTitle.textContent=wv.name;
  Array.from(nodes.waveMeter.children).forEach((el,i)=>el.className=i<s.wave?'lit':i===s.wave?'current':'');
  nodes.weaponGlyph.parentNode.parentNode.style.setProperty('--loadout',mod.color);
  const ns='http://www.w3.org/2000/svg';const path=document.createElementNS(ns,'path');path.setAttribute('d',glyphs[s.slot]);path.setAttribute('stroke','currentColor');path.setAttribute('fill','none');path.setAttribute('stroke-width',s.rank===2?'3.2':'2.2');path.setAttribute('stroke-linejoin','round');nodes.weaponGlyph.replaceChildren(path);
 }
 const boss=s.enemies.find(e=>e.kind===8)??s.enemies.find(e=>E.isBoss(e.kind));
 nodes.bossHud.hidden=!active||!boss;
 if(boss&&active){const phase=E.D.bossPhase(boss.hp,boss.max);nodes.bossName.textContent=boss.spec.name;nodes.bossLife.max=boss.max;nodes.bossLife.value=boss.hp;nodes.bossPhase.textContent=phase===2?'PHASE II':'PHASE I';}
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
   for(const e of new Set(s.events)){
    if(e==='switch'){const m=E.mods[s.slot];const r=E.ranks[s.rank];notice=(s.events.includes('coreUsed')?'CORE UPGRADE / ':'SWITCH / ')+m.name+' · '+r.name;nodes.switchNotice.style.backgroundColor=r.color;soundSystem.cue(['switch','rare','epic'][s.rank]);}
    if(e==='boss'||e==='finalBoss'){notice=e==='finalBoss'?'FINAL BOSS / ノイズコア':'MID BOSS / 大型機接近';nodes.switchNotice.style.backgroundColor='#ffd084';s.swapFlash=2;soundSystem.cue('boss');}
    if(e==='hit'){lastHit=s.t;soundSystem.cue('hit');}
    if(['dash','core','wave','kill','gem','danger','enemyShot','level'].includes(e))soundSystem.cue(e);
    if(e==='sector'&&s.t>=mapUntil){mapNotice=E.sectors[s.sector].tag+' / '+E.sectors[s.sector].name;mapUntil=s.t+1.4;}
    if(e==='cacheRepair'||e==='cacheXp'){mapNotice=e==='cacheRepair'?'SUPPLY / 体力 +35（上限まで）':'SUPPLY / 経験値 +10';mapUntil=s.t+2.1;soundSystem.cue(e==='cacheRepair'?'repair':'xp');}
    if(e==='echoFire'||e==='phaseBurst')soundSystem.cue(e);
    if(e==='surge'||e==='shield')soundSystem.cue(e==='surge'?'phaseBurst':'ui');
    if(e==='shot')soundSystem.cue(soundSystem.weaponCues[s.slot],s.rank);
   }
   if(s.phase!=='playing'){if(s.phase==='lost'||s.phase==='won'){record();soundSystem.cue(s.phase==='won'?'win':'lost');}state(s.phase);}
  }
 }
 soundSystem.frame(s.wave);draw();ui();requestAnimationFrame(loop);
}
state('menu');requestAnimationFrame(loop);
})();
