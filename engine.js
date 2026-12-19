/* Game simulation; no DOM dependencies. */
(function(root){
'use strict';
const TAU=Math.PI*2, PERIOD=12, DURATION=180;
const mods=[
 {name:'パルス',icon:'✦',color:'#dcff7d',period:.34,text:'最寄りの敵へ連射'},
 {name:'オービット',icon:'◉',color:'#79e7fa',period:.46,text:'周囲を回るブレード'},
 {name:'ノヴァ',icon:'◎',color:'#ff85c0',period:1.16,text:'近距離に広がる衝撃波'},
 {name:'プリズム',icon:'◇',color:'#ffd084',period:.69,text:'前方の扇形に散弾'}
];
const ranks=[
 {name:'NORMAL',chance:.65,power:1,area:1,interval:1,color:'#c7d0e2'},
 {name:'RARE',chance:.27,power:1.3,area:1.17,interval:.92,color:'#79e7fa'},
 {name:'EPIC',chance:.08,power:1.65,area:1.32,interval:.82,color:'#ff85c0'}
];
function roll(rng,previous=-1){
 const pool=mods.map((_,i)=>i).filter(i=>i!==previous);
 const slot=pool[Math.floor(rng()*pool.length)];
 const chance=rng();
 const rank=chance<ranks[0].chance?0:chance<ranks[0].chance+ranks[1].chance?1:2;
 return {slot,rank};
}
function stats(s){
 const rank=ranks[s.rank], index=s.slot;
 return {
  damage:[16,24,39,13][index]*s.power*rank.power,
  interval:mods[index].period*rank.interval/s.haste,
  range:index===1?89*rank.area:index===2?155*rank.area:null,
  count:index===0?1+Number(s.rank>0):index===3?5+2*s.rank:null,
 };
}
const upgrades=[
 {name:'出力アップ',text:'全武器のダメージ +25%',apply:s=>s.power+=.25},
 {name:'ブースター',text:'移動速度 +12%',apply:s=>s.speed+=.12},
 {name:'クイック回路',text:'攻撃速度 +15%',apply:s=>s.haste+=.15},
 {name:'マグネット',text:'結晶の回収範囲 +45',apply:s=>s.magnet+=45},
 {name:'リペア',text:'最大体力 +15、体力を45回復',apply:s=>{s.maxHp+=15;s.hp=Math.min(s.maxHp,s.hp+45)}}
];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function create(w=960,h=600,rng=Math.random){
 return {w,h,rng,phase:'playing',t:0,slot:0,rank:0,round:0,swapFlash:0,player:{x:w/2,y:h/2,aim:0},hp:100,maxHp:100,inv:0,kills:0,level:1,xp:0,need:6,power:1,speed:1,haste:1,magnet:62,cd:0,spawnCd:.12,enemies:[],gems:[],shots:[],fx:[],choices:[],events:[],bossSpawned:false};
}
function resize(s,w,h){
 const x=w/s.w,y=h/s.h;
 for(const o of [s.player,...s.enemies,...s.gems,...s.shots,...s.fx]){o.x*=x;o.y*=y;}
 s.w=w;s.h=h;
}
function spawn(s,boss=false){
 const edge=Math.floor(s.rng()*4),u=s.rng(),p=[[-24,u*s.h],[s.w+24,u*s.h],[u*s.w,-24],[u*s.w,s.h+24]][edge];
 const kind=boss?3:(s.t>56&&s.rng()<.16?2:s.t>20&&s.rng()<.36?1:0);
 const spec=[[10,23,53,10,1],[8,17,100,9,1],[16,55,39,17,3],[28,510,44,22,12]][kind];
 s.enemies.push({x:p[0],y:p[1],kind,r:spec[0],hp:spec[1],max:spec[1],speed:spec[2]+(boss?0:Math.min(23,s.t*.16)),damage:spec[3],value:spec[4],hit:0});
}
function hit(s,e,n){
 if(e.hp<=0)return;
 e.hp-=n*s.power*ranks[s.rank].power;e.hit=.095;
 if(e.hp>0)return;
 s.kills++;
 s.gems.push({x:e.x,y:e.y,value:e.value});
 if(s.fx.length<120)s.fx.push({x:e.x,y:e.y,kind:'pop',color:e.kind===3?'#ffd084':'#ff85c0',life:.26,max:.26});
 if(e.kind===3)s.events.push('bossDown');
}
function attack(s){
 const p=s.player,mod=mods[s.slot],rank=ranks[s.rank];
 let nearest=null,range=Infinity;
 for(const e of s.enemies){if(e.hp<=0)continue;const d=dist(p,e);if(d<range){range=d;nearest=e;}}
 const aim=nearest?Math.atan2(nearest.y-p.y,nearest.x-p.x):p.aim;
 const fire=(angle,damage,pierce,speed)=>s.shots.push({x:p.x,y:p.y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:1.05,r:slotRadius(s.slot),damage,pierce,color:mod.color,rank:s.rank,slot:s.slot,seen:new Set()});
 if(s.slot===0){if(nearest){fire(aim,16,s.rank===2?2:1,590);if(s.rank>=1)fire(aim+.10,9,1,560);}}
 if(s.slot===1){for(const e of s.enemies)if(dist(p,e)<89*rank.area+e.r)hit(s,e,24);s.fx.push({x:p.x,y:p.y,kind:'orbit',rank:s.rank,reach:89*rank.area,color:mod.color,life:.19,max:.19});}
 if(s.slot===2){for(const e of s.enemies)if(dist(p,e)<155*rank.area+e.r)hit(s,e,39);s.fx.push({x:p.x,y:p.y,kind:'nova',rank:s.rank,reach:155*rank.area,color:mod.color,life:.43,max:.43});}
 if(s.slot===3&&nearest){for(let i=-(2+s.rank);i<=2+s.rank;i++)fire(aim+i*.14,13,2,460);}
 if(nearest)s.events.push('shot');
}
function slotRadius(i){return i===3?3.5:4.5;}
function level(s){
 if(s.xp<s.need)return;
 s.xp-=s.need;s.level++;s.need=6+Math.floor((s.level-1)*2.5);
 const pool=upgrades.map((_,i)=>i);
 s.choices=Array.from({length:3},()=>pool.splice(Math.floor(s.rng()*pool.length),1)[0]);
 s.phase='upgrade';s.events.push('level');
}
function choose(s,id){
 if(s.phase!=='upgrade'||!s.choices.includes(id))return false;
 upgrades[id].apply(s);s.choices=[];s.phase='playing';level(s);return true;
}
function step(s,dt,x=0,y=0){
 if(s.phase!=='playing'||!Number.isFinite(dt)||dt<=0)return;
 s.events.length=0;
 dt=Math.min(dt,.05);s.t=clamp(s.t+dt,0,DURATION);
 if(DURATION-s.t<1e-8)s.t=DURATION;
 const round=Math.floor((s.t+1e-8)/PERIOD);
 if(round!==s.round&&s.t<DURATION){s.round=round;Object.assign(s,roll(s.rng,s.slot));s.cd=0;s.swapFlash=1.35;s.events.push('switch');}
 s.swapFlash=Math.max(0,s.swapFlash-dt);s.inv=Math.max(0,s.inv-dt);
 const p=s.player,mag=Math.hypot(x,y);
 if(mag>.001){const f=215*s.speed*dt/Math.max(1,mag);p.x=clamp(p.x+x*f,14,s.w-14);p.y=clamp(p.y+y*f,14,s.h-14);p.aim=Math.atan2(y,x);}
 if(s.t>=138&&!s.bossSpawned){s.bossSpawned=true;spawn(s,true);s.events.push('boss');}
 s.spawnCd-=dt;
 if(s.spawnCd<=0){if(s.enemies.length<135){spawn(s);if(s.t>42&&s.rng()<Math.min(.73,s.t/215))spawn(s);}s.spawnCd=Math.max(.27,.95-s.t*.004);}
 for(const e of s.enemies){
  if(e.hp<=0)continue;
  const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy);
  if(d>.01){e.x+=dx/d*e.speed*dt;e.y+=dy/d*e.speed*dt;}
  e.hit=Math.max(0,e.hit-dt);
  if(d<e.r+10&&s.inv<=0){s.hp=Math.max(0,s.hp-e.damage);s.inv=.68;s.events.push('hit');}
 }
 s.cd-=dt;
 if(s.cd<=0){attack(s);s.cd=stats(s).interval;}
 for(const b of s.shots){
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
  if(b.x < -45||b.x>s.w+45||b.y < -45||b.y>s.h+45)b.life=0;
  if(b.life<=0)continue;
  for(const e of s.enemies)if(e.hp>0&&!b.seen.has(e)&&dist(e,b)<e.r+b.r){b.seen.add(e);hit(s,e,b.damage);b.pierce--;if(b.pierce<=0){b.life=0;break;}}
 }
 s.enemies=s.enemies.filter(e=>e.hp>0);s.shots=s.shots.filter(o=>o.life>0);
 for(const g of s.gems){
  const dx=p.x-g.x,dy=p.y-g.y,d=Math.hypot(dx,dy);
  if(d<17){s.xp+=g.value;g.value=0;continue;}
  if(d<s.magnet){const n=Math.min(d,(180+(s.magnet-d)*2.2)*dt);g.x+=dx/d*n;g.y+=dy/d*n;}
 }
 s.gems=s.gems.filter(o=>o.value>0);
 for(const f of s.fx)f.life-=dt;s.fx=s.fx.filter(o=>o.life>0);
 if(s.hp===0){s.phase='lost';s.events.push('lost');return;}
 if(s.t>=DURATION){s.phase='won';s.events.push('won');return;}
 level(s);
}
const api={create,step,choose,resize,mods,ranks,roll,stats,upgrades,PERIOD,DURATION,TAU,clamp};
if(typeof module==='object'&&module.exports)module.exports=api;else root.Switch12=api;
})(globalThis);
