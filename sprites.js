/* Cold Signal low-poly sprite atlas, drawn in local +X-forward axes. */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, INK = '#0a1020';
  function poly(c, points, fill, edge, width = 0.9) {
    c.beginPath();
    points.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.closePath();
    if (fill) { c.fillStyle=fill; c.fill(); }
    if (edge) { c.lineWidth=width; c.strokeStyle=edge; c.stroke(); }
  }
  function line(c, points, color, width = 1) {
    c.beginPath();
    points.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.lineWidth=width; c.strokeStyle=color; c.stroke();
  }
  function ring(c, x,y,r,fill,edge,width=1) {
    c.beginPath(); c.arc(x,y,r,0,TAU);
    if(fill){ c.fillStyle=fill; c.fill(); }
    if(edge){ c.strokeStyle=edge; c.lineWidth=width; c.stroke(); }
  }
  const palettes = [
    ['#2a2039','#6f3e66','#ff9dc9','#ffe5f0'], // drone
    ['#322632','#865347','#ffcf85','#fff0bd'], // needle
    ['#242445','#574d89','#b5a6ff','#f3eaff'], // armored
    ['#3b2636','#89514e','#ffad8f','#fff0bd'], // gunship
    ['#17303e','#326378','#8ce9ff','#e1fbff'], // turret
    ['#243445','#507566','#a5f4c0','#edffde'], // splitter
    ['#40212c','#993e55','#ff8ea1','#ffe0ba'], // charger
    ['#403029','#986747','#ffd9a0','#fff2cd'], // sentinel
    ['#2c1d45','#75458e','#f1a8ff','#fff0ff']  // final
  ];
  const scaleByKind=[12,12,15,22,14,15,16,25,29];
  function enemy(c,e,time=0,reduced=false){
    c.save();c.lineJoin='round';c.lineCap='round';
    const k=Math.trunc(e.kind), p=palettes[k] || palettes[0], [base,shade,lit,status]=p;
    const bright=e.hit>0 ? '#ffffff' : lit;
    const r=Math.max(1,Number(e.r)||12), s=r/(scaleByKind[k]||12);
    c.scale(s,s);
    const shield = (pts)=>poly(c,pts,base,bright,1.15);
    const shell = (pts)=>poly(c,pts,shade,base,.65);
    const lamp = (pts)=>poly(c,pts,status);
    const pair = (points,fn)=>{fn(points);fn(points.map(([x,y])=>[x,-y]));};
    const central = (x,y,r)=>{ring(c,x,y,r+1,INK,lit,.75);ring(c,x,y,r,status);};
    const pulse=reduced?1:.75+.25*Math.cos(time*7+k);
    switch(k){
    case 1: // split fork nose and long forward fins
      shield([[-11,-7],[-6,-5],[2,-6],[13,-2],[8,0],[13,2],[2,6],[-6,5],[-11,7],[-8,0]]);
      pair([[-9,-6],[1,-4],[10,-2],[-4,-1]],shell);
      pair([[-10,-4],[-14,-2],[-8,-1]],lamp);
      central(2,0,2.2);break;
    case 2: // blunt armor, hydraulic seams
      shield([[-13,-7],[-8,-13],[7,-13],[13,-7],[12,7],[7,13],[-8,13],[-13,7]]);
      pair([[-10,-8],[-6,-12],[7,-12],[10,-7],[3,-6],[-1,-8]],shell);
      shield([[-6,-4],[8,-5],[12,-3],[12,3],[8,5],[-6,4]]);
      line(c,[[-6,0],[-1,0],[2,-2],[9,-2]],status,1.4);
      central(8,1,1.5);break;
    case 3: // gunship, separated engine nacelles
      pair([[-18,-6],[-16,-14],[-4,-19],[11,-16],[18,-8],[10,-6],[-8,-8]],shield);
      pair([[-14,-10],[-6,-16],[8,-14],[12,-10],[3,-9],[-7,-12]],shell);
      pair([[-17,-12],[-22,-11],[-17,-9]],lamp);
      shield([[-17,-5],[-5,-11],[9,-6],[21,-2],[21,2],[9,6],[-5,11],[-17,5]]);
      central(5,0,4);
      pair([[9,-5],[17,-3],[11,-3]],lamp);break;
    case 4: // flat turret with paired emitter rails
      shield([[-13,-8],[-7,-12],[4,-12],[8,-7],[8,7],[4,12],[-7,12],[-13,8]]);
      pair([[-12,-6],[-7,-10],[2,-10],[5,-7],[-6,-5]],shell);
      shield([[-2,-5],[12,-5],[15,-2],[14,0],[15,2],[12,5],[-2,5]]);
      pair([[2,-3],[13,-3],[13,-1],[8,-1]],lamp);
      central(-5,0,2.6);break;
    case 5: // bifurcated shell telegraphs splitting
      pair([[-13,-2],[-13,-8],[-5,-14],[8,-12],[14,-6],[6,-2],[-2,-4]],shield);
      pair([[-10,-6],[-4,-12],[7,-10],[10,-7],[4,-5]],shell);
      pair([[-5,-8],[1,-8],[4,-6],[-2,-6]],lamp);
      line(c,[[-9,0],[-5,0],[-2,2],[2,-2],[6,0],[10,0]],lit,1.4);
      central(2,0,2);break;
    case 6: // red lance with long rear fins
      pair([[-14,-3],[-13,-11],[-4,-13],[6,-8],[4,-5],[-4,-4]],shield);
      pair([[-12,-10],[-5,-11],[2,-7],[-3,-6]],shell);
      shield([[-16,-3],[-9,-6],[1,-6],[17,0],[1,6],[-9,6],[-16,3]]);
      shell([[-12,-3],[0,-4],[14,0],[0,1],[-9,1]]);
      line(c,[[-6,0],[13,0]],status,1.5);
      pair([[-15,-3],[-21,-2],[-15,-1]],lamp);break;
    case 7: // sentinel, broad gate-like open arms
      pair([[-19,-4],[-18,-15],[-9,-21],[8,-21],[20,-14],[23,-7],[17,-5],[11,-13],[-8,-13],[-11,-4]],shield);
      pair([[-16,-14],[-8,-18],[8,-18],[17,-13],[13,-11],[5,-14],[-9,-15]],shell);
      pair([[14,-13],[20,-8],[19,-7],[16,-8]],lamp);
      shield([[-15,-4],[-5,-11],[7,-9],[14,0],[7,9],[-5,11],[-15,4]]);
      ring(c,0,0,5.5,INK,lit,1);
      c.save();c.translate(0,0);c.rotate(reduced?0:time*.75);
      poly(c,[[4,0],[0,4],[-4,0],[0,-4]],status);c.restore();break;
    case 8: // final boss: cruciform crown and phased inner core
      pair([[-19,-6],[-25,-12],[-19,-21],[-11,-19],[-7,-26],[2,-23],[10,-19],[20,-21],[27,-13],[25,-7],[17,-7],[12,-12],[2,-11],[-5,-14],[-12,-11]],shield);
      pair([[-20,-13],[-16,-18],[-10,-16],[-7,-23],[1,-21],[7,-17],[-4,-17],[-9,-13]],shell);
      pair([[13,-15],[20,-18],[24,-13],[22,-10],[18,-13]],shell);
      pair([[20,-15],[24,-12],[22,-9],[18,-12]],lamp);
      shield([[-21,0],[-12,-6],[-6,-13],[4,-13],[13,-6],[29,0],[13,6],[4,13],[-6,13],[-12,6]]);
      shell([[-13,0],[-2,-10],[4,-10],[12,-4],[19,-1],[4,0]]);
      ring(c,0,0,8,INK,lit,1);
      c.save();c.translate(0,0);c.rotate(reduced?0:time*.7);
      poly(c,[[6,0],[0,5],[-6,0],[0,-5]],shade,status);
      c.globalAlpha*=pulse;ring(c,0,0,2.5,status);c.restore();break;
    default: // small standard enemy, rounded wings and triangular front scan
      shield([[-11,-6],[-6,-11],[5,-9],[10,-5],[13,0],[10,5],[5,9],[-6,11],[-11,6]]);
      pair([[-9,-6],[-5,-9],[4,-7],[8,-4],[4,-3],[-1,-5]],shell);
      lamp([[1,-3],[8,-2],[10,0],[8,2],[1,3],[-2,0]]);
      line(c,[[-9,-2],[-6,-1],[-6,1],[-9,2]],lit,1.1);break;
    }
    c.restore();
  }
  function pilot(c,p,mod,build,tier=0,time=0,reduced=false,dashing=false){
    c.save();c.lineJoin='round';c.lineCap='round';
    const accent=mod?.color||'#a9f2ff', bcol=typeof build==='object'?build?.color:build==='phase'?'#8cf7de':'#d0b5ff';
    const plasma=(dashing?15:6)+(reduced?0:2*Math.sin(time*26));
    for(const n of [-1,1]){
      poly(c,[[-10,n*9],[-13-plasma,n*6],[-10,n*3]],'#4599bf');
      poly(c,[[-11,n*7],[-11-plasma*.65,n*6],[-11,n*5]],'#d7fcff');
      poly(c,[[-13,n*4],[-14,n*12],[-9,n*14],[-4,n*8],[5,n*4]],'#889cba',INK,1);
      poly(c,[[-13,n*10],[-9,n*12],[-3,n*7],[4,n*4],[-4,n*5]],'#c7d7ed');
      line(c,[[-12,n*10],[-9,n*11],[-7,n*9]],accent,1.35);
      if(build&&tier){
        for(let j=0;j<Math.min(3,tier);j++){
          const x=-17-j*4.5,y=n*(10+j*2.5);
          poly(c,[[x+2.7,y],[x,y-2.5],[x-2.7,y],[x,y+2.5]],'#111b31',bcol,.85);
        }
      }
    }
    poly(c,[[-14,-5],[-9,-8],[1,-7],[9,-4],[17,0],[9,4],[1,7],[-9,8],[-14,5]],'#e1eefc',INK,1.05);
    poly(c,[[-11,2],[-1,3],[8,2],[14,0],[7,3],[0,5],[-8,5]],'#8198b5');
    poly(c,[[-8,0],[-5,-3],[3,-3],[10,0],[3,3],[-5,3]],'#192b41',INK,.65);
    poly(c,[[-5,0],[-2,-1.8],[3,-1.8],[7,0],[3,1.2],[-2,1.1]],'#92e3f9');
    line(c,[[-12,0],[-8,0]],accent,1.5);
    c.restore();
  }
  function weapon(c,slot,rank=0,color='#b0cbff',time=0){
    c.save();c.lineJoin='round';c.lineCap='round';
    const base='#202c42', highlight=rank===2?'#ffffff':color, paint=(p)=>poly(c,p,base,color,1.1);
    switch(slot){
    case 0:
      paint([[10,-3],[14,-5],[23,-4],[27,-2],[27,2],[23,4],[14,5],[10,3]]);
      line(c,[[15,-2],[24,-2],[25,-1]],highlight,1.1);
      for(let i=0;i<=rank;i++)ring(c,16+i*2.8,1.6,.68,highlight);break;
    case 1:
      for(let i=0;i<3+rank;i++){
        c.save();c.rotate(i*TAU/(3+rank));
        paint([[17,-4],[22,-7],[25,-3],[20,3],[16,2]]);
        line(c,[[19,-3],[22,-5]],highlight,1);c.restore();
      }break;
    case 2:
      for(let i=0;i<2+rank;i++){
        c.beginPath();c.arc(0,0,16+i*3.2,-.73,.73);c.strokeStyle=i%2?highlight:color;c.lineWidth=i===0?1.8:1.05;c.stroke();
      }
      ring(c,15,0,2,highlight);break;
    case 3:
      paint([[12,0],[19,-7],[27,0],[19,7]]);
      poly(c,[[16,0],[20,-3.5],[24,0],[20,3.5]],highlight);
      if(rank)ring(c,19,0,8,null,color,.8);break;
    case 4:
      paint([[11,-4],[17,-4],[18,-2],[23,-2],[24,0],[23,2],[18,2],[17,4],[11,4]]);
      line(c,[[14,1],[17,-1],[19,1],[22,-1]],highlight,1.35);
      for(const v of [-1,1])ring(c,24,v*3.6,1.3,highlight);
      if(rank)line(c,[[14,-5],[18,-5],[22,-4]],color);break;
    case 5:
      for(const n of [-1,1]){
        c.save();c.translate(0,n*4);
        paint([[11,-2],[23,-2],[26,0],[23,2],[11,2]]);
        line(c,[[15,-.6],[22,-.6]],highlight,1);
        if(rank)ring(c,21,.7,.7,highlight);
        c.restore();
      }break;
    }
    c.restore();
  }
  root.ColdSprites=Object.freeze({enemy,pilot,weapon});
})(globalThis);
