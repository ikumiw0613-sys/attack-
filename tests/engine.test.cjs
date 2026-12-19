const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../engine.js');
const dt=1/60;
const quiet=()=>{const s=E.create(960,600,()=>.39);s.spawnCd=1000;return s;};
test('rerolls every 720 frames and excludes previous weapon',()=>{
 const s=quiet();
 for(let phase=1;phase<=6;phase++){
  const previous=s.slot;
  for(let i=0;i<719;i++)E.step(s,dt);
  assert.equal(s.slot,previous);
  E.step(s,dt);assert.notEqual(s.slot,previous);assert.ok(s.events.includes('switch'));
 }
});
test('each module uses its own damage or projectile pattern',()=>{
 const expected=[1,0,0,5];for(let i=0;i<4;i++){
  const s=quiet(),e={x:530,y:300,r:10,hp:100,damage:7,speed:0,hit:0,value:1};
  s.slot=i;s.enemies.push(e);E.step(s,dt);
  assert.equal(s.shots.length,expected[i]);
  assert.equal(e.hp,[100,76,61,100][i]);
 }
});
test('movement is normalized and constrained to arena',()=>{
 const a=quiet(),b=quiet();E.step(a,dt,1,0);E.step(b,dt,1,1);
 const d=s=>Math.hypot(s.player.x-480,s.player.y-300);
 assert.ok(Math.abs(d(a)-d(b))<.001);
 for(let i=0;i<300;i++)E.step(b,dt,-1,-1);
 assert.deepEqual([b.player.x,b.player.y],[14,14]);
});
test('XP pickup pauses until a distinct valid upgrade is chosen',()=>{
 const s=quiet();s.gems.push({x:480,y:300,value:6});
 E.step(s,dt);assert.equal(s.phase,'upgrade');assert.equal(s.level,2);
 assert.deepEqual(s.choices,['echo','phase','surge']);
 const t=s.t;E.step(s,dt);assert.equal(s.t,t);
 assert.equal(E.choose(s,-1),false);
 assert.equal(E.choose(s,s.choices[0]),true);assert.equal(s.phase,'playing');
});
test('defeated enemy drops experience only once',()=>{
 const s=quiet();
 s.enemies.push({x:545,y:300,r:10,hp:1,speed:0,damage:9,hit:0,value:3});
 s.slot=2;E.step(s,dt);
 assert.equal(s.kills,1);assert.equal(s.enemies.length,0);assert.equal(s.gems[0].value,3);
 E.step(s,dt);assert.equal(s.kills,1);
});
test('contact damage has a cooldown and can end the run',()=>{
 const s=quiet();s.cd=100;s.hp=20;
 s.enemies.push({x:480,y:300,r:10,hp:100,speed:0,damage:10,hit:0});
 E.step(s,dt);E.step(s,dt);assert.equal(s.hp,10);
 for(let i=0;i<60;i++)E.step(s,dt);
 assert.equal(s.hp,0);assert.equal(s.phase,'lost');
});
test('elite arrives at 1:00; survival at 3:00 wins and resets cleanly',()=>{
 const s=quiet();s.t=60-dt/2;s.round=4;
 E.step(s,dt);assert.equal(s.elites,1);assert.equal(s.enemies[0].kind,7);
 s.t=180-dt;E.step(s,dt);assert.equal(s.phase,'won');
 assert.equal(E.create().slot,0);assert.equal(E.create().hp,100);
});
test('resizing preserves relative locations',()=>{
 const s=quiet();E.resize(s,480,720);assert.deepEqual([s.player.x,s.player.y],[240,360]);
});
test('rank probability boundaries and eligible weapon pool',()=>{
 const roll=(a,b,prev=-1)=>{const a2=[a,b];return E.roll(()=>a2.shift(),prev);};
 assert.deepEqual(roll(0,.64999),{slot:0,rank:0});
 assert.deepEqual(roll(0,.65,0),{slot:1,rank:1});
 assert.deepEqual(roll(.999,.91999,3),{slot:5,rank:1});
 assert.deepEqual(roll(.999,.92,3),{slot:5,rank:2});
});
test('epic prism increases shot count and epic nova reaches farther',()=>{
 const s=quiet();s.slot=3;s.rank=2;
 s.enemies.push({x:680,y:300,r:10,hp:100,speed:0,damage:5,hit:0});
 E.step(s,dt);assert.equal(s.shots.length,9);
 s.slot=2;s.cd=0;E.step(s,dt);assert.equal(s.enemies[0].hp,100-39*1.65);
});
test('rank upgrades base damage, fire interval and relevant count or range',()=>{
 const s=quiet();
 for(let i=0;i<4;i++){
  s.slot=i;s.rank=0;const normal=E.stats(s);s.rank=2;const epic=E.stats(s);
  assert.ok(epic.damage>normal.damage);
  assert.ok(epic.interval<normal.interval);
  assert.ok(epic.count>normal.count||epic.range>normal.range);
 }
});
test('wave progression, elapsed time goal and final elite',()=>{
 const s=quiet();s.t=30-dt;E.step(s,dt);
 assert.equal(s.wave,1);assert.ok(s.events.includes('wave'));
 s.t=150-dt;s.elites=1;E.step(s,dt);
 assert.equal(s.wave,5);assert.equal(s.elites,2);assert.equal(s.enemies[0].kind,8);assert.equal(s.enemies[0].max,560);
});
test('dash ignores contact and cannot be repeated before recovery',()=>{
 const s=quiet();
 s.cd=600;s.enemies.push({x:480,y:300,r:50,hp:100,speed:0,damage:10,hit:0,kind:0});
 E.step(s,dt,1,0,true);
 assert.ok(s.events.includes('dash'));assert.equal(s.hp,100);
 assert.ok(s.player.x>489);assert.ok(s.dashCd>3);
 E.step(s,dt,1,0,true);assert.ok(!s.events.includes('dash'));
 for(let i=0;i<200;i++)E.step(s,dt,1,0);
 E.step(s,dt,-1,0,true);assert.ok(s.events.includes('dash'));
});
test('turret telegraphs a volley before it launches',()=>{
 const s=quiet();s.cd=600;
 const turret={x:365,y:300,r:12,hp:100,speed:0,damage:10,hit:0,kind:4,fire:0,wind:0,angle:0};
 s.enemies.push(turret);E.step(s,dt);
 assert.ok(turret.wind>0);assert.equal(s.bolts.length,0);
 for(let i=0;i<37;i++)E.step(s,dt);
 assert.equal(s.bolts.length,1);assert.equal(s.hp,100);
 for(let i=0;i<45;i++)E.step(s,dt);
 assert.equal(s.hp,92);
});
test('elite core only changes a later roll and is consumed once',()=>{
 const s=quiet();s.cd=600;s.gems.push({x:480,y:300,value:1,core:true});
 E.step(s,dt);assert.equal(s.cores,1);assert.equal(s.rank,0);
 s.t=12-dt;E.step(s,dt);
 assert.equal(s.cores,0);assert.equal(s.rank,2);
 s.t=24-dt;s.rng=()=>.12;E.step(s,dt);assert.equal(s.rank,0);
});
test('score chain builds from kills and resets on hit',()=>{
 const s=quiet();s.slot=2;
 for(let i=0;i<5;i++)s.enemies.push({x:520+i,y:302,r:10,hp:1,speed:0,damage:9,hit:0,value:1,kind:0});
 E.step(s,dt);assert.equal(s.score,540);assert.equal(s.chain,5);
 s.enemies.push({x:480,y:300,r:10,hp:100,speed:0,damage:9,hit:0,kind:0});
 E.step(s,dt);assert.equal(s.chain,0);assert.equal(s.maxChain,5);
});
test('overdrive increases enemy health and speed, and reduces spawn delay',()=>{
 const a=E.create(960,580,()=>.3),b=E.create(960,580,()=>.3,'overdrive');
 a.spawnCd=b.spawnCd=0;E.step(a,dt);E.step(b,dt);
 assert.ok(b.enemies[0].hp>a.enemies[0].hp);
 assert.ok(b.enemies[0].speed>a.enemies[0].speed);
 assert.ok(b.spawnCd<a.spawnCd);
});
test('aim directs automatic fire away from a nearer enemy without moving the ship',()=>{
 const s=quiet();s.enemies.push({x:550,y:300,r:10,hp:50,speed:0,damage:9,hit:0,kind:0});
 E.step(s,dt,0,0,false,{x:480,y:140});
 assert.deepEqual([s.player.x,s.player.y],[480,300]);
 assert.equal(s.shots.length,1);assert.ok(s.shots[0].vy<-580);
 assert.ok(Math.abs(s.shots[0].vx)<.001);
});
test('keyboard movement and dash ignore the direction of cursor aim',()=>{
 const s=quiet();s.slot=3;
 E.step(s,dt,1,0,true,{x:480,y:120});
 assert.ok(s.player.x>489);assert.equal(s.player.y,300);
 assert.equal(s.shots.length,5);assert.ok(s.shots.every(b=>b.vy<0));
});
test('without a pointer, directional weapons still auto-aim at the nearest enemy',()=>{
 const s=quiet();s.enemies.push({x:480,y:260,r:8,hp:60,speed:0,damage:8,hit:0,kind:1});
 E.step(s,dt);
 assert.equal(s.shots.length,1);assert.ok(s.shots[0].vy<0);assert.equal(s.player.manualAim,false);
});

test('camera follows the ship over a larger fixed world and clamps at its edges',()=>{
 const s=E.createWorld(960,600,()=>.25);
 const start=E.camera(s);assert.ok(s.w>start.w*2);
 s.spawnCd=999;for(let i=0;i<120;i++)E.step(s,dt,1,0);
 assert.ok(E.camera(s).x>start.x+400);
 const x=s.player.x;E.setView(s,420,480);assert.equal(s.player.x,x);
 s.player.x=0;s.player.y=0;assert.deepEqual(E.camera(s),{x:0,y:0,w:420,h:480});
 s.player.x=s.w;s.player.y=s.h;assert.deepEqual(E.camera(s),{x:s.w-420,y:s.h-480,w:420,h:480});
});
test('world waves enter just outside the camera and remain inside the map',()=>{
 const s=E.createWorld(960,600,()=>.35);
 for(const [x,y] of [[1175,780],[20,20],[2300,60],[20,1510],[2300,1510]]){
  s.player.x=x;s.player.y=y;const v=E.camera(s),[a,b]=E.spawnPoint(s);
  assert.ok(a>=0&&a<=s.w&&b>=0&&b<=s.h);
  assert.ok(a<v.x||a>v.x+v.w||b<v.y||b>v.y+v.h);
  assert.ok(Math.min(Math.abs(a-v.x),Math.abs(a-v.x-v.w),Math.abs(b-v.y),Math.abs(b-v.y-v.h))<=30);
 }
});
test('repair can be saved and XP pickup can only be used once per run',()=>{
 const s=E.createWorld(420,480,()=>.42);s.spawnCd=999;
 const repair=s.caches.find(c=>c.type==='repair');s.player.x=repair.x;s.player.y=repair.y;
 E.step(s,dt);assert.equal(repair.used,false);
 s.hp=50;E.step(s,dt);assert.equal(s.hp,85);assert.equal(repair.used,true);
 s.hp=50;E.step(s,dt);assert.equal(s.hp,50);
 const xp=s.caches.find(c=>c.type==='xp');s.player.x=xp.x;s.player.y=xp.y;
 E.step(s,dt);assert.equal(xp.used,true);assert.equal(s.level,2);assert.ok(s.events.includes('cacheXp'));
 E.choose(s,s.choices[0]);E.step(s,dt);assert.equal(s.level,2);
});

test('two attack and two support slots unlock and coexist through a weapon swap',()=>{
 const s=quiet();const picks={2:'phase',3:'tractor',4:'train:phase',5:'echo',6:'guard'};
 for(let n=2;n<=6;n++){s.xp=s.need;E.step(s,dt);assert.equal(s.level,n);assert.equal(E.choose(s,picks[n]),true);}
 assert.deepEqual(s.attackSkills,['phase','echo']);
 assert.deepEqual(s.supportSkills,['tractor','guard']);
 assert.equal(E.tierOf(s,'phase'),2);assert.equal(E.tierOf(s,'echo'),1);
 s.t=12-dt;E.step(s,dt,1,0,true,{x:800,y:310});
 assert.notEqual(s.slot,0);assert.ok(s.echoes.length>0);assert.equal(s.paths.length,1);
});
test('expedition rank V requires both level 20 and 5:20; early power remains available',()=>{
 const ready=(t,level,mode='expedition')=>{
  const s=E.create(960,600,()=>.17,'standard',mode);
  s.t=t;s.round=Math.floor((t+1e-8)/12);s.spawnCd=999;
  s.elites=E.D.modes[mode].bossSchedule.filter(b=>b.at<=t).length;
  s.level=level-1;s.attackSkills=['echo','surge'];s.supportSkills=['repair','guard'];
  s.skillLevels={echo:4,surge:1,repair:4,guard:1};s.xp=s.need;
  E.step(s,dt);
  assert.equal(s.level,level);assert.equal(s.choices.length,new Set(s.choices).size);
  return s;
 };
 for(const s of [ready(319.9,30),ready(321,19)]){
  assert.ok(!s.choices.includes('train:echo'));assert.ok(!s.choices.includes('train:repair'));
  assert.ok(s.choices.some(x=>typeof x==='number'));assert.equal(E.choose(s,'train:echo'),false);
 }
 const late=ready(320-dt,20);
 assert.ok(late.choices.includes('train:repair'));assert.equal(E.choose(late,'train:echo'),true);
 assert.equal(E.tierOf(late,'echo'),5);
 assert.equal(E.gateFor(late,6),Infinity);
 assert.ok(ready(130,17,'short').choices.includes('train:echo'));
});
test('support collection and repair are active next to an attack skill',()=>{
 const s=quiet();s.skillLevels={echo:1,tractor:2,repair:1};s.hp=50;
 s.gems.push({x:590,y:300,value:2});s.t=12-dt;
 E.step(s,dt,0,0,false,{x:900,y:300});
 assert.equal(s.hp,53);assert.ok(s.gems[0].x<590);assert.equal(s.echoes.length,1);
});
test('reserve shield recharges separately from Surge and prevents damage once',()=>{
 const s=quiet();s.cd=100;s.skillLevels={surge:2,guard:5};s.shield=true;
 const contact={x:480,y:300,r:10,hp:400,speed:0,damage:15,hit:0,kind:0};s.enemies.push(contact);
 E.step(s,dt);assert.equal(s.shield,false);assert.equal(s.guardCd,0);
 s.inv=0;E.step(s,dt);assert.ok(s.guardCd>11.9);assert.equal(s.hp,100);
 s.inv=0;E.step(s,dt);assert.equal(s.hp,85);
});
test('echo stores its original weapon and tier 3 releases two distinct repeats',()=>{
 const s=quiet();s.build='echo';s.buildTier=3;s.slot=0;
 E.step(s,dt,0,0,false,{x:900,y:300});
 assert.equal(s.shots.length,1);assert.equal(s.echoes.length,2);
 s.slot=2;s.cd=100;
 const echos=[];
 for(let i=0;i<33;i++){
  E.step(s,dt);
  if(s.events.includes('echoFire'))echos.push(s.shots.filter(b=>b.echo).length);
 }
 assert.deepEqual(echos,[1,3]);assert.ok(s.shots.filter(b=>b.echo).every(b=>b.slot===0));
});
test('phase dashes damage with their trail once per enemy, then burst at tier 3',()=>{
 const s=quiet();s.cd=100;s.build='phase';s.buildTier=3;
 const target={x:523,y:310,r:10,hp:170,speed:0,damage:0,hit:0,kind:0,value:1};
 s.enemies.push(target);
 E.step(s,dt,1,0,true);
 let burst=false;
 for(let i=0;i<14;i++){E.step(s,dt);burst ||= s.events.includes('phaseBurst');}
 assert.equal(burst,true);assert.equal(target.hp,170-46-32);
 for(let i=0;i<100;i++)E.step(s,dt);
 assert.equal(target.hp,170-46-32);assert.equal(s.paths.length,0);
});
test('Expedition spawns the final at 6:50 and requires a final kill',()=>{
 const a=E.createWorld(960,580,()=>.42,'standard','expedition');a.spawnCd=999;a.elites=3;a.t=410-dt;
 E.step(a,dt);assert.ok(a.events.includes('finalBoss'));assert.equal(a.enemies[0].kind,8);
 assert.ok(a.enemies[0].max>1100);a.t=480-dt;E.step(a,dt);assert.equal(a.phase,'lost');
 const b=E.createWorld(960,580,()=>.42,'standard','expedition');b.spawnCd=999;b.elites=3;b.t=410-dt;
 E.step(b,dt);const final=b.enemies[0];final.x=b.player.x+40;final.y=b.player.y;final.hp=1;b.slot=2;b.cd=0;
 E.step(b,dt);assert.equal(b.phase,'won');assert.ok(b.finalDefeated);
});
test('normal split death queues two fresh children outside the current AOE',()=>{
 const s=quiet();s.slot=2;const spec=E.D.profile(5,3);
 s.enemies.push({x:520,y:300,r:spec.r,hp:1,speed:0,damage:0,hit:0,value:1,kind:5,spec});
 E.step(s,dt);assert.equal(s.kills,1);assert.equal(s.enemies.length,2);
 assert.ok(s.enemies.every(x=>x.kind===1&&x.hp===x.max));
});
test('arc chains among targets and seeker turns toward a lateral enemy',()=>{
 const ent=(x,y)=>({x,y,r:9,hp:100,speed:0,damage:9,hit:0,value:1,kind:0});
 const s=quiet();s.slot=4;s.enemies.push(ent(550,300),ent(620,330),ent(690,335));
 E.step(s,dt,0,0,false,{x:780,y:305});
 assert.ok(s.enemies.every(x=>x.hp<100));assert.equal(s.fx.some(x=>x.kind==='arc'),true);
 const b=quiet();b.slot=5;b.enemies.push(ent(600,370));
 E.step(b,dt,0,0,false,{x:790,y:300});
 assert.equal(b.shots.length,2);for(let i=0;i<9;i++)E.step(b,dt,0,0,false,{x:790,y:300});assert.ok(b.shots.every(x=>x.vy>0));
});
test('surge transforms weapon timing into attack and adds a one-hit shield',()=>{
 const s=quiet();s.t=12-dt;s.build='surge';s.buildTier=2;s.enemies.push({x:550,y:300,r:10,hp:260,speed:0,damage:9,hit:0,value:1,kind:0});
 E.step(s,dt);assert.equal(s.shield,true);assert.ok(s.events.includes('surge'));
 s.enemies[0].x=480;E.step(s,dt);assert.equal(s.shield,false);assert.equal(s.hp,100);
});

