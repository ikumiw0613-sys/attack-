/* Encounter schedule and enemy patterns for SWITCH//12. No DOM dependencies. */
(function(root){
'use strict';
const TAU=2*Math.PI;
const FINAL=8;
const modes={
 short:{name:'短期戦',code:'QUICK',duration:180,stageCount:6,stageLength:30,finalKind:FINAL,requiresFinal:false,bossSchedule:[{at:60,kind:7},{at:147,kind:8}]},
 expedition:{name:'遠征',code:'EXPEDITION',duration:480,stageCount:8,stageLength:60,finalKind:FINAL,requiresFinal:true,bossSchedule:[{at:110,kind:7},{at:235,kind:3},{at:345,kind:7},{at:410,kind:8}]}
};
const stages={
 short:[['静かな侵入','INFILTRATION',1.12,0],['追跡部隊','PURSUIT',.83,.18],['監視機の包囲','ENCIRCLEMENT',.73,.30],['分裂群','MIRROR SWARM',.66,.38],['突進部隊','BREAKTHROUGH',.58,.48],['最後の交信','LAST SIGNAL',.74,.31]],
 expedition:[['起動区画','COLD ENTRY',1.14,.02],['周波数の歪み','DRIFT',.87,.15],['監視機の包囲','ENCIRCLEMENT',.78,.25],['反射する群れ','MIRROR SWARM',.69,.31],['切断線','SEVERANCE',.63,.37],['深層の掃射','DEEP CROSSFIRE',.57,.43],['最深部','THE VAULT',.53,.49],['無音の中枢','CORE BREACH',.77,.26]]
};
// name, radius, HP, speed, contact damage, XP, prep, reset, detection, hold, charge speed, charge length, fragments
const kinds=[
 ['ドローン',10,25,57,10,1,0,0,0,0,0,0,0],
 ['ニードル',8,17,91,8,1,0,0,0,0,0,0,0],
 ['重装機',16,62,40,16,3,0,0,0,0,0,0,0],
 ['ガンシップ',27,285,53,20,11,.75,2.1,415,95,0,0,0],
 ['砲台',12,43,54,12,3,.58,2.7,415,154,0,0,0],
 ['分裂機',15,64,53,13,3,0,0,0,0,0,0,2],
 ['突進機',13,54,55,15,3,.73,2.8,260,0,248,.51,0],
 ['中ボス・センチネル',30,310,49,22,13,.84,1.9,525,108,0,0,0],
 ['ラスボス・ノイズコア',37,560,56,25,18,.96,1.72,620,125,0,0,0]
];
const clampIndex=(n,a,b)=>Math.max(a,Math.min(b,Math.floor(Number.isFinite(n)?n:a)));
const modeKey=m=>m==='expedition'?'expedition':'short';
function stage(time,mode='short'){
 const key=modeKey(mode), data=modes[key];
 const i=clampIndex((time+1e-8)/data.stageLength,0,data.stageCount-1);
 const [name,tag,pace,pack]=stages[key][i];
 return {index:i,name,tag,pace,pack,bossOnly:key==='expedition'&&time>=data.bossSchedule.at(-1).at};
}
function isBoss(kind){return kind===3||kind===7||kind===8;}
function profile(kind,wave,mode='short'){
 const [name,r,rawHp,baseSpeed,damage,value,windup,fireDelay,attackRange,stopRange,chargeSpeed,chargeDuration,splitCount]=kinds[kind]??kinds[0];
 const index=clampIndex(wave,0,7), long=modeKey(mode)==='expedition';
 let hp=rawHp;
 if(isBoss(kind)){if(long)hp*=kind===8?2.3:1.20+index*.10;}else hp*=1+(long?.125:.09)*index;
 const speed=baseSpeed+(isBoss(kind)?0:index*(long?2.8:2.35));
 return {name,r,hp:Math.round(hp),speed,damage,value,windup,fireDelay,attackRange,stopRange,chargeSpeed,chargeDuration,splitCount};
}
function tierHp(kind,wave,mode='short'){return profile(kind,wave,mode).hp;}
const groups=[
 [[0,.59],[1,.41]],[[0,.34],[1,.37],[2,.29]],[[0,.27],[1,.32],[2,.24],[4,.17]],[[0,.21],[1,.24],[2,.19],[4,.16],[5,.20]],[[0,.15],[1,.18],[2,.17],[4,.14],[5,.17],[6,.19]],[[0,.13],[1,.13],[2,.18],[4,.15],[5,.20],[6,.21]],[[0,.10],[1,.13],[2,.17],[4,.19],[5,.19],[6,.22]],[[0,.07],[1,.14],[2,.19],[4,.18],[5,.19],[6,.23]]
];
function enemyKind(roll,wave,mode='short'){
 const i=clampIndex(wave,0,modeKey(mode)==='expedition'?7:5);
 for(const [kind,weight] of groups[i]){roll-=weight;if(roll<0)return kind;}
 return groups[i].at(-1)[0];
}
function bossPhase(hp,max){return hp<=max*.5?2:1;}
function volley(kind,phase,cycle,aim){
 const p=phase===2?2:1;
 const fan=(lanes,gap,speed,damage,r)=>lanes.map(i=>({angle:aim+i*gap,speed,damage,r}));
 // The circular sweep leaves an escape lane along the marked aim.
 const ring=(count,speed,damage,r)=>Array.from({length:count},(_,i)=>i).filter(i=>i>0&&i<count-1).map(i=>({angle:aim+i*TAU/count,speed,damage,r}));
 if(kind===4)return fan([0],.20,185,8,5);
 if(kind===3)return fan(p===1?[-1,0,1]:[-2,-1,0,1,2],.23,p===1?222:231,13,7);
 if(kind===7){if(cycle%2===0)return fan(p===1?[-2,-1,0,1,2]:[-3,-2,-1,0,1,2,3],.20,p===1?211:240,12,6);return fan([-3,-1,1,3],.17,p===1?187:224,12,6);}
 if(kind===8){if(cycle%3===1)return ring(p===1?12:16,p===1?176:209,13,6);if(cycle%3===2)return fan(p===1?[-3,-1,1,3]:[-5,-3,-1,1,3,5],.16,p===1?260:292,15,6);return fan(p===1?[-3,-2,-1,0,1,2,3]:[-4,-3,-2,-1,0,1,2,3,4],.16,p===1?224:250,14,7);}
 return [];
}
const api={modes,finalKind:FINAL,stage,profile,isBoss,enemyKind,bossPhase,volley,tierHp};
if(typeof module==='object'&&module.exports)module.exports=api;else root.ColdDirector=api;
})(globalThis);
