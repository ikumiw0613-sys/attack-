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
const waves=[
 {name:'静かな侵入',tag:'INFILTRATION',pace:1.12,pack:0},
 {name:'追跡部隊',tag:'PURSUIT',pace:.83,pack:.18},
 {name:'包囲網',tag:'ENCIRCLEMENT',pace:.72,pack:.31},
 {name:'掃射エリア',tag:'CROSSFIRE',pace:.64,pack:.38},
 {name:'増援到着',tag:'REINFORCEMENTS',pace:.55,pack:.52},
 {name:'最終防衛線',tag:'LAST STAND',pace:.47,pack:.65},
];
const DASH_COOLDOWN=3.2;
const FIELD={width:2350,height:1560};
const sectors=[{name:'観測アンテナ',tag:'ARRAY / NW',color:'#88dccd'},{name:'冷却区画',tag:'COOLANT / NE',color:'#88b9f1'},{name:'貨物ヤード',tag:'CARGO / SW',color:'#edb383'},{name:'送信施設',tag:'RELAY / SE',color:'#bdabfa'}];
const difficulties={standard:{hp:1,pace:1,speed:1,score:1},overdrive:{hp:1.34,pace:.86,speed:1.20,score:1.5}};
const builds={
 echo:{name:'残響',code:'ECHO',icon:'◎',color:'#d0b5ff',
  desc:['攻撃が0.23秒後に残り、もう一度当たる。','残響が2回発生。','2回目が広がり、より強くなる。']},
 phase:{name:'位相',code:'PHASE',icon:'↯',color:'#8cf7de',
  desc:['ダッシュで敵に当たる軌跡を残す。','幅が広がり、軌跡が長く残る。','さらにダッシュの終点で衝撃波。']}
};
const buildTier=level=>level>=7?3:level>=4?2:1;
const upgrades=[
 {name:'出力アップ',text:'全武器のダメージ +25%',apply:s=>s.power+=.25},
 {name:'ブースター',text:'移動速度 +12%',apply:s=>s.speed+=.12},
 {name:'クイック回路',text:'攻撃速度 +15%',apply:s=>s.haste+=.15},
 {name:'マグネット',text:'結晶の回収範囲 +45',apply:s=>s.magnet+=45},
 {name:'リペア',text:'最大体力 +15、体力を45回復',apply:s=>{s.maxHp+=15;s.hp=Math.min(s.maxHp,s.hp+45)}},
 {name:'位相リレー',text:'ダッシュの再使用時間 -0.45秒（下限1.3秒）',apply:s=>s.dashMax=Math.max(1.3,s.dashMax-.45)},
 {name:'再生回路',text:'結晶を10個拾うたびに体力4回復',apply:s=>s.regen+=4}
];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function create(w=960,h=600,rng=Math.random,difficulty='standard'){
 const tuning=difficulties[difficulty]??difficulties.standard;
 return {w,h,rng,tuning,phase:'playing',t:0,slot:0,rank:0,round:0,swapFlash:0,player:{x:w/2,y:h/2,aim:0,heading:0,manualAim:false},hp:100,maxHp:100,inv:0,kills:0,level:1,xp:0,need:6,power:1,speed:1,haste:1,magnet:62,cd:0,spawnCd:.3,enemies:[],gems:[],shots:[],bolts:[],fx:[],choices:[],events:[],wave:0,elites:0,cores:0,score:0,chain:0,maxChain:0,chainLeft:0,regen:0,pickups:0,dashCd:0,dashMax:DASH_COOLDOWN,dashLeft:0,dashX:0,dashY:0,build:null,buildTier:0,echoes:[],paths:[],activePath:null,waveFlash:2,choicesTaken:[]};
}
function setView(s,w,h){
 s.view={w:Math.min(s.w,w),h:Math.min(s.h,h)};
}
function camera(s,w=s.view?.w??s.w,h=s.view?.h??s.h){
 return {x:clamp(s.player.x-w/2,0,Math.max(0,s.w-w)),y:clamp(s.player.y-h/2,0,Math.max(0,s.h-h)),w,h};
}
function sectorIndex(s){
 return Number(s.player.x>=s.w/2)+2*Number(s.player.y>=s.h/2);
}
function createWorld(viewW,viewH,rng=Math.random,difficulty='standard'){
 const s=create(FIELD.width,FIELD.height,rng,difficulty);
 setView(s,viewW,viewH);
 s.sector=-1;
 s.caches=[
  {x:FIELD.width*.24,y:FIELD.height*.23,type:'repair',used:false},
  {x:FIELD.width*.75,y:FIELD.height*.25,type:'xp',used:false},
  {x:FIELD.width*.23,y:FIELD.height*.74,type:'xp',used:false},
  {x:FIELD.width*.77,y:FIELD.height*.72,type:'repair',used:false}
 ];
 return s;
}
function spawnPoint(s){
 if(s.view){
  const v=camera(s),pad=30,u=s.rng(),sides=[];
  if(v.x>=pad) sides.push([v.x-pad,v.y+u*v.h]);
  if(v.x+v.w+pad<=s.w) sides.push([v.x+v.w+pad,v.y+u*v.h]);
  if(v.y>=pad) sides.push([v.x+u*v.w,v.y-pad]);
  if(v.y+v.h+pad<=s.h) sides.push([v.x+u*v.w,v.y+v.h+pad]);
  if(sides.length)return sides[Math.floor(s.rng()*sides.length)];
 }
 const edge=Math.floor(s.rng()*4),u=s.rng();
 return [[-24,u*s.h],[s.w+24,u*s.h],[u*s.w,-24],[u*s.w,s.h+24]][edge];
}
function resize(s,w,h){
 const x=w/s.w,y=h/s.h;
 for(const o of [s.player,...s.enemies,...s.gems,...s.shots,...s.bolts,...s.fx]){o.x*=x;o.y*=y;}
 s.w=w;s.h=h;
}
function spawn(s,boss=false){
 const p=spawnPoint(s);
 const q=s.rng();
 const kind=boss?3:(s.wave>=2&&q<.16?4:s.wave>=1&&q<.36?2:q<.64?1:0);
 const spec=[[10,25,57,10,1],[8,17,91,8,1],[16,62,40,16,3],[27,s.wave===5?410:275,53,20,11],[12,43,54,12,3]][kind];
 const hp=Math.round(spec[1]*(boss?1:1+.09*s.wave)*s.tuning.hp);
 s.enemies.push({x:p[0],y:p[1],kind,r:spec[0],hp,max:hp,speed:(spec[2]+(boss?0:Math.min(16,s.t*.1)))*s.tuning.speed,damage:spec[3],value:spec[4],hit:0,fire:1.65+s.rng()*.65,wind:0,angle:0});
}
function hit(s,e,n,rank=-1){
 if(e.hp<=0)return;
 e.hp-=n*s.power*(rank<0?1:ranks[rank].power);e.hit=.095;
 if(e.hp>0)return;
 s.kills++;s.events.push('kill');s.chain++;s.maxChain=Math.max(s.maxChain,s.chain);s.chainLeft=3.6;
 s.score+=Math.round((e.kind===3?750:e.kind===4?180:e.kind===2?130:90)*Math.min(4,1+Math.floor((s.chain-1)/4))*s.tuning.score);
 s.gems.push({x:e.x,y:e.y,value:e.value,core:e.kind===3});
 if(s.fx.length<120)s.fx.push({x:e.x,y:e.y,kind:'pop',color:e.kind===3?'#ffd084':'#ff85c0',life:.26,max:.26});
 if(e.kind===3)s.events.push('bossDown');
}
function release(s,o,factor=1,spread=1,echo=false){
 const {slot,rank,aim,x,y}=o,mod=mods[slot],r=ranks[rank],origin={x,y};
 const color=echo?builds.echo.color:mod.color;
 const fire=(angle,damage,pierce,speed)=>s.shots.push({x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:1.05,r:slotRadius(slot),damage:damage*factor,pierce,color,rank,slot,echo,seen:new Set()});
 if(slot===0){
  fire(aim,16,rank===2?2:1,590);
  if(rank>=1)fire(aim+.10*spread,9,1,560);
  if(spread>1&&echo)fire(aim-.15,11,1,550);
 }
 if(slot===1||slot===2){
  const reach=(slot===1?89:155)*r.area*spread;
  for(const e of s.enemies)if(dist(origin,e)<reach+e.r)hit(s,e,(slot===1?24:39)*factor,rank);
  const life=slot===1?.19:.43;
  s.fx.push({x,y,kind:slot===1?'orbit':'nova',rank,reach,color,life,max:life});
 }
 if(slot===3){for(let i=-(2+rank);i<=2+rank;i++)fire(aim+i*.14*spread,13,2,460);}
 if(echo)s.fx.push({x,y,kind:'echoPing',color,life:.33,max:.33});
}
function attack(s){
 const p=s.player;let nearest=null,range=Infinity;
 for(const e of s.enemies){if(e.hp<=0)continue;const d=dist(p,e);if(d<range){range=d;nearest=e;}}
 const aim=p.manualAim?p.aim:nearest?Math.atan2(nearest.y-p.y,nearest.x-p.x):p.heading;
 p.aim=aim;
 if(!(p.manualAim||nearest||s.slot===1||s.slot===2))return;
 const shot={x:p.x,y:p.y,slot:s.slot,rank:s.rank,aim};
 release(s,shot);s.events.push('shot');
 if(s.build==='echo'){
  s.echoes.push({...shot,at:s.t+.23,factor:s.buildTier===1?.38:.34,spread:1});
  if(s.buildTier>=2)s.echoes.push({...shot,at:s.t+.48,factor:s.buildTier===3?.47:.28,spread:s.buildTier===3?1.28:1});
 }
}
function segmentGap(e,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,n=dx*dx+dy*dy;
 const f=n?clamp(((e.x-a.x)*dx+(e.y-a.y)*dy)/n,0,1):0;
 return Math.hypot(e.x-a.x-dx*f,e.y-a.y-dy*f);
}
function pathsStep(s){
 for(const path of s.paths){
  if(path.until<=s.t)continue;
  const pts=path.points;
  for(const e of s.enemies){
   if(e.hp<=0||path.hit.has(e))continue;
   for(let i=1;i<pts.length;i++)if(segmentGap(e,pts[i-1],pts[i])<e.r+path.radius){path.hit.add(e);hit(s,e,path.damage);break;}
  }
 }
 s.paths=s.paths.filter(path=>path.until>s.t);
}
function slotRadius(i){return i===3?3.5:4.5;}
function level(s){
 if(s.xp<s.need)return;
 s.xp-=s.need;s.level++;s.need=6+Math.floor((s.level-1)*2.5);
 if(!s.build)s.choices=Object.keys(builds);
 else{const pool=upgrades.map((_,i)=>i);s.choices=Array.from({length:3},()=>pool.splice(Math.floor(s.rng()*pool.length),1)[0]);}
 s.phase='upgrade';s.events.push('level');
}
function choose(s,id){
 if(s.phase!=='upgrade'||!s.choices.includes(id))return false;
 if(typeof id==='string'){s.build=id;}else upgrades[id].apply(s);
 s.buildTier=buildTier(s.level);s.choicesTaken.push(id);s.choices=[];s.phase='playing';level(s);return true;
}
function harm(s,damage){
 if(s.inv>0||s.dashLeft>0)return;
 s.hp=Math.max(0,s.hp-damage);s.inv=.71;s.events.push('hit');s.chain=0;s.chainLeft=0;
}
function step(s,dt,x=0,y=0,dash=false,target=null){
 if(s.phase!=='playing'||!Number.isFinite(dt)||dt<=0)return;
 s.events.length=0;
 dt=Math.min(dt,.05);s.t=clamp(s.t+dt,0,DURATION);
 if(DURATION-s.t<1e-8)s.t=DURATION;
 const round=Math.floor((s.t+1e-8)/PERIOD);
 if(round!==s.round&&s.t<DURATION){
  s.round=round;Object.assign(s,roll(s.rng,s.slot));
  if(s.cores>0){s.cores--;s.rank=2;s.events.push('coreUsed');}
  s.cd=0;s.swapFlash=1.35;s.events.push('switch');
 }
 const wave=Math.min(waves.length-1,Math.floor((s.t+1e-8)/30));
 if(wave!==s.wave){s.wave=wave;s.waveFlash=2.6;s.events.push('wave');}
 s.waveFlash=Math.max(0,s.waveFlash-dt);
 s.chainLeft=Math.max(0,s.chainLeft-dt);if(s.chainLeft===0)s.chain=0;
 s.swapFlash=Math.max(0,s.swapFlash-dt);s.inv=Math.max(0,s.inv-dt);
 const p=s.player,mag=Math.hypot(x,y);
 if(mag>.001)p.heading=Math.atan2(y,x);
 s.dashCd=Math.max(0,s.dashCd-dt);s.dashLeft=Math.max(0,s.dashLeft-dt);
 if(s.activePath&&s.dashLeft===0){
  const track=s.activePath;s.activePath=null;
  if(track.tier===3){
   for(const e of s.enemies)if(dist(p,e)<82+e.r)hit(s,e,32);
   s.fx.push({x:p.x,y:p.y,kind:'nova',rank:2,reach:82,color:builds.phase.color,life:.43,max:.43});
   s.events.push('phaseBurst');
  }
 }
 if(dash&&s.dashCd<=1e-8){
  s.dashCd=s.dashMax;s.dashLeft=.18;s.dashX=Math.cos(p.heading);s.dashY=Math.sin(p.heading);s.events.push('dash');
  if(s.build==='phase'){
   const tier=s.buildTier,duration=tier===1?.85:1.45;
   s.activePath={points:[{x:p.x,y:p.y}],tier,radius:[0,15,24,30][tier],damage:[0,29,36,46][tier],duration,until:s.t+duration,hit:new Set()};
   s.paths.push(s.activePath);
  }
 }
 if(s.dashLeft>0){
  s.fx.push({x:p.x,y:p.y,kind:'trail',color:mods[s.slot].color,life:.2,max:.2});
  p.x=clamp(p.x+s.dashX*635*dt,14,s.w-14);p.y=clamp(p.y+s.dashY*635*dt,14,s.h-14);
  if(s.activePath)s.activePath.points.push({x:p.x,y:p.y});
 }else if(mag>.001){const f=215*s.speed*dt/Math.max(1,mag);p.x=clamp(p.x+x*f,14,s.w-14);p.y=clamp(p.y+y*f,14,s.h-14);}
 p.manualAim=Boolean(target&&Number.isFinite(target.x)&&Number.isFinite(target.y));
 if(p.manualAim){
  const dx=target.x-p.x,dy=target.y-p.y;
  if(Math.hypot(dx,dy)>1)p.aim=Math.atan2(dy,dx);
 }
 if(s.caches){
  const zone=sectorIndex(s);
  if(s.sector!==zone){
   const index=s.sector;s.sector=zone;
   if(index>=0)s.events.push('sector');
  }
  for(const c of s.caches){
   if(c.used||dist(p,c)>33)continue;
   if(c.type==='repair'&&s.hp>=s.maxHp)continue;
   c.used=true;
   if(c.type==='repair'){s.hp=Math.min(s.maxHp,s.hp+35);s.events.push('cacheRepair');}
   else{s.xp+=10;s.events.push('cacheXp');}
   s.fx.push({x:c.x,y:c.y,kind:'nova',rank:1,reach:72,color:c.type==='repair'?'#ffcc9c':'#9becd8',life:.42,max:.42});
  }
 }
 if(s.elites<2&&s.t+1e-8>=[60,150][s.elites]){s.elites++;spawn(s,true);s.events.push('boss');}
 s.spawnCd-=dt;
 if(s.spawnCd<=0){
  if(s.enemies.length<115){spawn(s);if(s.rng()<waves[s.wave].pack)spawn(s);}
  s.spawnCd=waves[s.wave].pace*s.tuning.pace;
 }
 for(const e of s.enemies){
  if(e.hp<=0)continue;
  const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy);
  const ranged=e.kind===3||e.kind===4;
  const inside=e.x>e.r&&e.y>e.r&&e.x<s.w-e.r&&e.y<s.h-e.r;
  if(e.wind>0){
   e.wind-=dt;
   if(e.wind<=0){
    const fan=e.kind===3?1:0;
    for(let i=-fan;i<=fan;i++){
     const a=e.angle+i*.24;const v=e.kind===3?222:185;const r=e.kind===3?7:5;
     s.bolts.push({x:e.x+Math.cos(a)*(e.r+r),y:e.y+Math.sin(a)*(e.r+r),vx:Math.cos(a)*v,vy:Math.sin(a)*v,r,life:3.9,damage:e.kind===3?13:8});
    }
    s.events.push('enemyShot');e.fire=e.kind===3?2.1:2.7;
   }
  }else if(ranged&&inside&&d<415&&(e.fire-=dt)<=0){e.wind=e.kind===3?.75:.58;e.angle=Math.atan2(dy,dx);s.events.push('danger');}
  if(d>.01&&e.wind<=0&&(e.kind!==4||!inside||d>154)){e.x+=dx/d*e.speed*dt;e.y+=dy/d*e.speed*dt;}
  e.hit=Math.max(0,e.hit-dt);
  if(d<e.r+10)harm(s,e.damage);
 }
 // Prevent entire waves from collapsing into a single unreadable stack.
 for(let i=0;i<s.enemies.length;i++)for(let j=i+1;j<s.enemies.length;j++){
  const a=s.enemies[i],b=s.enemies[j],x=a.x-b.x,y=a.y-b.y,r=(a.r+b.r)*.68;
  if(Math.abs(x)>=r||Math.abs(y)>=r)continue;
  const d=Math.hypot(x,y);if(d>=r)continue;
  const k=(r-d)*Math.min(.42,dt*7.2),nx=d>.01?x/d:1,ny=d>.01?y/d:0;
  const av=a.kind===3?.25:1,bv=b.kind===3?.25:1;
  a.x+=nx*k*av;a.y+=ny*k*av;b.x-=nx*k*bv;b.y-=ny*k*bv;
 }
 pathsStep(s);
 if(s.echoes.length){const pending=[];for(const echo of s.echoes){if(echo.at<=s.t+1e-8){release(s,echo,echo.factor,echo.spread,true);s.events.push('echoFire');}else pending.push(echo);}s.echoes=pending;}
 s.cd-=dt;
 if(s.cd<=0){attack(s);s.cd=stats(s).interval;}
 for(const b of s.shots){
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
  if(b.x < -45||b.x>s.w+45||b.y < -45||b.y>s.h+45)b.life=0;
  if(b.life<=0)continue;
  for(const e of s.enemies)if(e.hp>0&&!b.seen.has(e)&&dist(e,b)<e.r+b.r){b.seen.add(e);hit(s,e,b.damage,b.rank);b.pierce--;if(b.pierce<=0){b.life=0;break;}}
 }
 for(const b of s.bolts){
  b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
  if(b.x<-20||b.x>s.w+20||b.y<-20||b.y>s.h+20)b.life=0;
  if(b.life>0&&dist(b,p)<b.r+10){harm(s,b.damage);b.life=0;}
 }
 s.bolts=s.bolts.filter(b=>b.life>0);
 s.enemies=s.enemies.filter(e=>e.hp>0);s.shots=s.shots.filter(o=>o.life>0);
 for(const g of s.gems){
  const dx=p.x-g.x,dy=p.y-g.y,d=Math.hypot(dx,dy);
  if(d<19){s.xp+=g.value;s.pickups++;s.events.push('gem');if(g.core){s.cores++;s.events.push('core');}if(s.regen&&s.pickups%10===0)s.hp=Math.min(s.maxHp,s.hp+s.regen);g.value=0;continue;}
  if(d<s.magnet){const n=Math.min(d,(180+(s.magnet-d)*2.2)*dt);g.x+=dx/d*n;g.y+=dy/d*n;}
 }
 s.gems=s.gems.filter(o=>o.value>0);
 for(const f of s.fx)f.life-=dt;s.fx=s.fx.filter(o=>o.life>0);
 if(s.hp===0){s.phase='lost';s.events.push('lost');return;}
 if(s.t>=DURATION){s.phase='won';s.events.push('won');return;}
 level(s);
}
const api={create,createWorld,step,choose,resize,setView,camera,sectorIndex,spawnPoint,sectors,FIELD,builds,buildTier,mods,ranks,roll,stats,upgrades,waves,difficulties,DASH_COOLDOWN,PERIOD,DURATION,TAU,clamp};
if(typeof module==='object'&&module.exports)module.exports=api;else root.Switch12=api;
})(globalThis);
