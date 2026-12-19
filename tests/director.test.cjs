const {test}=require('node:test');
const assert=require('node:assert/strict');
const D=require('../director.js');
test('each mode has reachable bosses and bounded stages',()=>{for(const [key,m] of Object.entries(D.modes)){
 assert.equal(D.stage(m.duration,key).index,m.stageCount-1);
 assert.ok(m.bossSchedule.at(-1).at<m.duration);
 assert.equal(m.bossSchedule.at(-1).kind,m.finalKind);
 assert.ok(m.bossSchedule.every((x,i)=>i===0||m.bossSchedule[i-1].at<x.at));
}});
test('elite phases escalate and the final radial volley preserves a marked gap',()=>{
 for(const k of [3,7,8])assert.ok(D.volley(k,2,0,0).length>D.volley(k,1,0,0).length);
 const a=.17;const ring=D.volley(8,2,1,a);
 assert.ok(ring.every(b=>Math.abs(Math.atan2(Math.sin(b.angle-a),Math.cos(b.angle-a)))>=Math.PI/8-1e-8));
 assert.equal(D.bossPhase(50,100),2);
});
test('late enemies include splitters and chargers without spawning random bosses',()=>{
 const kinds=new Set(Array.from({length:100},(_,i)=>D.enemyKind(i/100,7,'expedition')));
 assert.ok(kinds.has(5)&&kinds.has(6));assert.ok([...kinds].every(k=>!D.isBoss(k)));
 assert.ok(D.profile(6,7,'expedition').chargeSpeed>D.profile(6,7,'expedition').speed);
});

