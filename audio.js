/* Original synthesized score and effects. No audio downloads. */
(function(root){
'use strict';
const NOTE=n=>440*Math.pow(2,(n-69)/12);
const GRID=60/122/4;
const CHORDS=[[38,50,53,57],[34,46,50,53],[41,53,57,60],[36,48,52,55]];
const weaponCues=['pulse','orbit','nova','prism','arc','seeker'];
const patterns={
 buildUp:[[57,57,.12,.14,'triangle'],[64,64,.12,.13,'triangle',.10],[72,72,.27,.14,'sine',.20]],
 start:[[55,55,.14,.17,'triangle'],[62,62,.13,.14,'triangle',.09],[69,69,.27,.13,'sine',.17]],
 switch:[[64,62,.08,.11,'triangle'],[69,72,.16,.13,'triangle',.065]],
 rare:[[69,69,.09,.11,'triangle'],[74,74,.10,.12,'triangle',.07],[78,78,.24,.13,'sine',.14]],
 epic:[[62,62,.1,.12,'triangle'],[69,69,.08,.10,'triangle',.08],[74,74,.1,.12,'triangle',.15],[81,81,.38,.16,'sine',.22]],
 level:[[71,74,.09,.105,'triangle'],[76,76,.14,.105,'triangle',.07],[81,81,.22,.10,'sine',.15]],
 repair:[[60,60,.1,.14,'sine'],[67,67,.13,.13,'triangle',.09],[72,72,.22,.12,'triangle',.17]],
 xp:[[74,74,.07,.09,'triangle'],[79,79,.17,.13,'triangle',.075]],
 core:[[62,62,.11,.14,'triangle'],[69,69,.13,.12,'triangle',.08],[74,81,.28,.12,'sine',.15]],
 boss:[[38,36,.24,.21,'triangle'],[37,34,.34,.19,'triangle',.205]],
 danger:[[65,65,.10,.075,'triangle'],[68,68,.13,.074,'triangle',.075]],
 wave:[[43,43,.18,.10,'triangle'],[50,52,.18,.095,'triangle',.11]],
 win:[[62,62,.2,.13,'triangle'],[65,65,.16,.13,'triangle',.13],[69,69,.17,.12,'triangle',.25],[74,74,.43,.15,'sine',.38]],
 lost:[[60,55,.2,.11,'triangle'],[54,47,.36,.14,'triangle',.16]],
};
function createAudio(Context){
 let ctx=null,master=null,fx=null,music=null,noiseBuffer=null,started=null;
 let effectsOn=true,musicOn=false,playing=false,rhythm=0,tick=0,next=0,lastCue={};
 function bus(){
  if(ctx||!Context)return;
  ctx=new Context();
  master=ctx.createGain();fx=ctx.createGain();music=ctx.createGain();
  master.gain.value=.72;fx.gain.value=effectsOn?.7:0;music.gain.value=musicOn&&playing?.40:0;
  const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-15;limiter.knee.value=18;limiter.ratio.value=5;
  fx.connect(master);music.connect(master);master.connect(limiter);limiter.connect(ctx.destination);
  noiseBuffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.31),ctx.sampleRate);
  const raw=noiseBuffer.getChannelData(0);let seed=7919;
  for(let i=0;i<raw.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;raw[i]=seed/2147483648-1;}
 }
 async function unlock(){
  try{bus();if(!ctx)return false;if(ctx.state==='running')return true;
   if(!started)started=Promise.resolve(ctx.resume()).finally(()=>{started=null;});
   await started;return ctx.state==='running';
  }catch{return false;}
 }
 function fade(param,n){
  const t=ctx.currentTime;param.cancelScheduledValues(t);param.setTargetAtTime(n,t,.045);
 }
 function setEffects(on){effectsOn=Boolean(on);if(ctx)fade(fx.gain,effectsOn?.7:0);}
 function setMusic(on){musicOn=Boolean(on);if(ctx)fade(music.gain,musicOn&&playing?.40:0);}
 function setPlaying(on,reset=false){
  if(reset){tick=0;next=0;lastCue={};}
  if(playing!==on){playing=on;next=0;}
  if(ctx)fade(music.gain,musicOn&&playing?.40:0);
 }
 function tone(out,t,from,to,d,peak=0.10,type='sine',attack=.010){
  const o=ctx.createOscillator(),a=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+d);
  a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(peak,t+Math.min(attack,d*.6));a.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(a);a.connect(out);o.onended=()=>{o.disconnect();a.disconnect();};o.start(t);o.stop(t+d+.008);
 }
 function noise(out,t,d,peak,hz,q=.85){
  const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),a=ctx.createGain();
  n.buffer=noiseBuffer;f.type='bandpass';f.frequency.value=hz;f.Q.value=q;
  a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(peak,t+.006);a.gain.exponentialRampToValueAtTime(.0001,t+d);
  n.connect(f);f.connect(a);a.connect(out);n.onended=()=>{n.disconnect();f.disconnect();a.disconnect();};n.start(t);n.stop(t+d+.008);
 }
 function cue(name,rank=0){
  if(!effectsOn||ctx?.state!=='running')return false;
  const t=ctx.currentTime+.006,last=lastCue[name]??-1;
  const debounce={pulse:.1,orbit:.13,nova:.25,prism:.15,enemyShot:.15,danger:.65,kill:.18,gem:.08,hit:.30,echoFire:.24,phaseBurst:.35}[name]??.04;
  if(t-last<debounce)return false;lastCue[name]=t;
  const p=1+Math.max(0,Math.min(2,rank))*.09;
  if(patterns[name]){
   for(const [a,b,d,amp,type,offset=0] of patterns[name])tone(fx,t+offset,NOTE(a),NOTE(b),d,amp,type);
  }else if(name==='pulse'){tone(fx,t,650*p,175,.082,.085,'triangle');noise(fx,t,.052,.025,1650);}
  else if(name==='orbit'){tone(fx,t,290*p,390*p,.13,.056,'sine');noise(fx,t,.095,.032,940,2);}
  else if(name==='nova'){tone(fx,t,138*p,45,.27,.16,'sine');noise(fx,t,.17,.085,235,.6);}
  else if(name==='prism'){for(let j=0;j<3;j++)tone(fx,t+j*.015,(555+j*114)*p,200+j*70,.094,.044,'triangle');}
  else if(name==='echoFire'){tone(fx,t,570,440,.12,.033,'sine');}
  else if(name==='phaseBurst'){tone(fx,t,160,52,.25,.13,'triangle');noise(fx,t,.13,.06,370);}
  else if(name==='arc'){noise(fx,t,.12,.073,2250,1.4);tone(fx,t,990,410,.105,.068,'triangle');}
  else if(name==='seeker'){tone(fx,t,212,440,.18,.09,'sine');noise(fx,t,.13,.043,720);}
  else if(name==='dash'){noise(fx,t,.16,.11,420,.8);tone(fx,t,95,285,.16,.12,'triangle');}
  else if(name==='hit'){tone(fx,t,185,53,.19,.19,'triangle');noise(fx,t,.13,.08,350);}
  else if(name==='enemyShot'){tone(fx,t,280,125,.12,.075,'triangle');}
  else if(name==='kill'){tone(fx,t,185,68,.09,.055,'sine');noise(fx,t,.062,.033,760);}
  else if(name==='gem'){tone(fx,t,880,1320,.085,.043,'sine');}
  else if(name==='ui'){tone(fx,t,415,555,.095,.095,'triangle');}
  else return false;
  return true;
 }
 function frame(wave=0){
  rhythm=wave;
  if(!playing||!musicOn||ctx?.state!=='running')return;
  const now=ctx.currentTime;
  if(next<now)next=now+.04;
  // Schedule a short time ahead of the animation loop, avoiding catch-up bursts.
  while(next<now+.14){
   const p=tick%16,bar=Math.floor(tick/16), notes=CHORDS[Math.floor(bar/2)%4];
   if(p===0||p===8||(rhythm>=3&&p===11))tone(music,next,100,40,.22,.23);
   if([0,3,6,8,11,14].includes(p)){
    const n=notes[0]+(p===6||p===14?12:p===11?7:0);
    tone(music,next,NOTE(n),NOTE(n),.18,.13,'triangle');
   }
   if(p%2===0&&(rhythm>=2||p%4===2))noise(music,next,.045,.04,5100,.7);
   if(p===4||p===12)noise(music,next,.12,.09,1100,.62);
   if((rhythm>0||bar%2===1)&&[2,5,9,13].includes(p)){
    const n=notes[1+((Math.floor(p/4)+bar)%3)]+(p===13?12:0);
    tone(music,next,NOTE(n),NOTE(n),.34,rhythm>3?.075:.055,'triangle',.022);
   }
   if(p===0)for(const n of notes.slice(1))tone(music,next,NOTE(n),NOTE(n),.9,.031,'sine',.18);
   tick++;next+=GRID;
  }
 }
 return {unlock,setEffects,setMusic,setPlaying,cue,frame,weaponCues};
}
const api={createAudio,weaponCues};
if(typeof module==='object'&&module.exports)module.exports=api;else root.ColdAudio=api;
})(globalThis);
