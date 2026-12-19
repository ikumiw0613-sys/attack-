const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createAudio,weaponCues}=require('../audio.js');
const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(n){this.value=n;}});
class Audio {
 constructor(){this.currentTime=0;this.sampleRate=44100;this.state='suspended';this.destination={};this.voices=[];this.gains=[];Audio.last=this;}
 resume(){this.state='running';return Promise.resolve();}
 createGain(){const k={gain:param(),connect(){},disconnect(){}};this.gains.push(k);return k;}
 createDynamicsCompressor(){return {threshold:param(),knee:param(),ratio:param(),connect(){}};}
 createBuffer(c,n){return {getChannelData(){return new Float32Array(n);}};}
 createBiquadFilter(){return {frequency:param(),Q:param(),connect(){},disconnect(){}};}
 source(){const k={frequency:param(),connect(){},disconnect(){},start:t=>this.voices.push(t),stop(){}};return k;}
 createOscillator(){return this.source();}
 createBufferSource(){return this.source();}
}
test('weapon sounds are scheduled only after a user gesture enables audio',async()=>{
 const s=createAudio(Audio);assert.equal(s.cue('pulse'),false);
 assert.equal(await s.unlock(),true);
 for(const w of weaponCues){assert.equal(s.cue(w),true);assert.equal(s.cue(w),false);}
 assert.ok(Audio.last.voices.length>=7);
 s.setEffects(false);Audio.last.currentTime=1;assert.equal(s.cue('pulse'),false);
});
test('music only schedules while enabled and during play, independently of effects',async()=>{
 const s=createAudio(Audio);s.setEffects(false);s.setMusic(true);await s.unlock();
 const a=Audio.last;s.frame();assert.equal(a.voices.length,0);
 s.setPlaying(true);s.frame(3);assert.ok(a.voices.length>0);
 assert.equal(a.gains[1].gain.value,0);assert.ok(a.gains[2].gain.value>0);
 s.setPlaying(false);const n=a.voices.length;a.currentTime=2;s.frame(3);
 assert.equal(a.gains[2].gain.value,0);assert.equal(a.voices.length,n);
 s.setMusic(false);s.setEffects(true);assert.equal(s.cue('repair'),true);
});
test('browser without Web Audio keeps game playable',async()=>{
 const s=createAudio();assert.equal(await s.unlock(),false);
 s.setMusic(true);s.setPlaying(true);s.frame();
 assert.equal(s.cue('epic'),false);
});

