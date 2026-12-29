const video=document.querySelector('#video'),canvas=document.querySelector('#canvas'),ctx=canvas.getContext('2d'),stage=document.querySelector('#stage'),status=document.querySelector('#status'),start=document.querySelector('#start');
const CDN='https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/';
const MODEL_FILES=['hand_landmark_lite.tflite','hand_landmark_full.tflite'];
// Where the hand tracker's files come from. A page that ships its own copy sets window.handTracker first,
// and can add manualStart (wait for a tap) and blocked (what to say when the camera is refused).
const tracker=window.handTracker||{url:f=>CDN+f,need:async q=>{const r=await fetch(CDN+MODEL_FILES[q]);if(!r.ok)throw Error('Hand model '+r.status);await r.arrayBuffer();}};// fills the cache, so switching models does not stall
const mobile=matchMedia('(pointer:coarse)').matches;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function image(src){const i=new Image();i.onerror=()=>{status.textContent='Missing asset: '+src;console.error('Missing asset',src);};i.src="assets/"+src;return i;}
const kindOf=o=>o===red?'red':o===blue?'blue':'purple';
function orbState(color,loop,summon){return {color,loop:image(loop),summon:image(summon),target:null,seen:0,armed:false,key:'',count:0,x:0,y:0,vx:0,vy:0,alpha:0,charge:0,particles:[],emit:0,heading:0,arcSeed:0,arcTime:0,wrist:null};}
const red=orbState('255,35,55','loop.png','summoning.png'),blue=orbState('35,125,255','blue-loop.png','blue-summoning.png'),orbs=[red,blue];
const purple=orbState('170,55,255','purple-loop.png','purple-summoning.png');
let owner=null, contact=0, blocked=false;
let gravityParticles=[], gravityEmit=0;
const shots=[], impacts=[];
function purpleGrowthRadius(start,end,charge){const u=clamp(charge/1.44,0,1);const ease=u*u*(3-2*u);return start+(Math.max(start,end)-start)*ease;}
function clearFusion(){purple.startRadius=0;purple.fingerLock=null;purple.palmSince=null;purple.aimSince=0;gravityParticles=[];gravityEmit=0;owner=null;contact=0;blocked=false;reset(purple);}
function tipPair(a,b){
 if(!a||!b)return null;
 let best=null;
 for(const x of a.tips||[])for(const y of b.tips||[]){
  const d=Math.hypot(x.x-y.x,x.y-y.y);
  if(!best||d<best.d)best={d,x:(x.x+y.x)/2,y:(x.y+y.y)/2};
 }
 return best;
}
function fusionStep(matches,now){
 const a=matches.find(([o])=>o===red)?.[1].pose,b=matches.find(([o])=>o===blue)?.[1].pose;
 const pair=isSolver()?red.target&&blue.target&&{d:Math.hypot(red.target.x-blue.target.x,red.target.y-blue.target.y),x:(red.target.x+blue.target.x)/2,y:(red.target.y+blue.target.y)/2}:tipPair(a,b), scale=Math.max(25,((a?.size||0)+(b?.size||0))/2);
 const ready=red.armed&&blue.armed&&!red.locked&&!blue.locked;
 const valid=a&&b&&(isSolver()?isNull(red)&&blue.charge>1.1:a.mode!=='fist'&&b.mode!=='fist');
 const guard=valid&&ready&&pair&&pair.d<Math.max(65,scale*1.7);
 const near=guard&&pair.d<(isSolver()?Math.max(60,scale*1.05):Math.max(30,scale*.55));
 if(blocked){
  let q=owner===red?a:b,other=owner===red?b:a;
  const usable=p=>p&&(isSolver()||p.mode!=='fist');
  if(!usable(q)&&other?.mode==='finger'&&(!q||!purple.fingerLock||now-purple.seen>100)){
   owner=owner===red?blue:red;q=other;purple.fingerLock=null;purple.aim=null;purple.palmSince=null;
  }
  if(q){
   const lock=purple.fingerLock;
   let chosen=null;
   if(q.mode==='finger'){
    if(lock!==q.name){purple.aim=null;purple.aimSince=now;}
    purple.fingerLock=q.name;purple.palmSince=null;chosen=q;
   }else if(lock&&q.fingers?.[lock]){
    if(purple.palmSince==null)purple.palmSince=now;
    if(q.mode!=='fist')chosen=q.fingers[lock];
   }
   if(chosen){
    const old=purple.aim;purple.aim={...chosen,time:now};
    if(!old||old.name!==chosen.name)purple.aimSince=now;
    else if(purple.charge>=1.44&&now-purple.aimSince>=180){
     const d=flickDirection(old,chosen,now);
     if(d){launch(purple,chosen.x,chosen.y,d);clearFusion();return true;}
    }
    purple.target={...chosen,size:chosen.size*1.65};purple.seen=now;
   }else if(other?.mode==='finger'){
    owner=owner===red?blue:red;purple.fingerLock=other.name;purple.palmSince=null;purple.aim={...other,time:now};purple.aimSince=now;
    purple.target={...other,size:other.size*1.65};purple.seen=now;
   }else if(usable(q)&&!purple.fingerLock){
    purple.fingerLock=null;purple.aim=null;purple.palmSince=null;
    purple.target={...q,size:q.size*1.65};purple.seen=now;
   }else if(now-purple.seen>lostMs()){clearFusion();}
  }else if(other?.mode==='finger'){
   owner=owner===red?blue:red;purple.fingerLock=other.name;purple.aim=null;purple.palmSince=null;
   purple.target={...other,size:other.size*1.65};purple.seen=now;
  }else if(now-purple.seen>lostMs()){clearFusion();}
  return true;
 }
 if(near){
  if(!contact)contact=now;
  if(now-contact>=45){
   owner=a.mode==='finger'?red:b.mode==='finger'?blue:red;
   reset(purple);purple.startRadius=Math.max(red.radius||clamp(a.size*.65,canvas.width*.03125,canvas.width*.09375),blue.radius||clamp(b.size*.65,canvas.width*.03125,canvas.width*.09375));purple.x=pair.x;purple.y=pair.y;purple.alpha=1;purple.seen=now;
   purple.target={x:pair.x,y:pair.y,size:Math.max(a.size,b.size)*1.65,name:'Summoning'};
   hide(red);hide(blue);red.fistReady=blue.fistReady=false;red.fingerLock=blue.fingerLock=null;red.armed=blue.armed=false;red.aim=blue.aim=null;
   contact=0;blocked=true;sound.summon('purple',caster);return true;
  }
 }else contact=0;
 if(guard){red.aim=blue.aim=null;return true;}
 return false;
}
function gravityField(o,r,t,dt){
 const tone=cast().tone;
 if(r<4)return;
 const R=r*2.4;
 if(document.getElementById('lens').checked&&running&&video.readyState>=2&&video.videoWidth){
  const W=canvas.width,H=canvas.height,vw=video.videoWidth,vh=video.videoHeight;
  const x=Math.max(0,o.x-R),y=Math.max(0,o.y-R),w=Math.min(W,o.x+R)-x,h=Math.min(H,o.y+R)-y;
  if(w>0&&h>0){ctx.save();ctx.beginPath();ctx.arc(o.x,o.y,R,0,Math.PI*2);ctx.clip();
   ctx.globalAlpha=.55;ctx.translate(o.x,o.y);ctx.scale(1.07,1.07);ctx.translate(-o.x,-o.y);ctx.translate(W,0);ctx.scale(-1,1);
   ctx.drawImage(video,(W-x-w)*vw/W,y*vh/H,w*vw/W,h*vh/H,W-x-w,y,w,h);ctx.restore();}
 }
 ctx.save();ctx.translate(o.x,o.y);
 for(let j=0;j<3;j++){ctx.save();ctx.rotate(t*(j%2?-.75:.65)+j*1.1);ctx.strokeStyle=`rgba(${tone.shade},.65)`;ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(0,0,r*(1.65+j*.22),r*(.65+j*.12),0,.2,4.8);ctx.stroke();ctx.strokeStyle=`rgba(${tone.light},.85)`;ctx.shadowColor=`rgb(${tone.core})`;ctx.shadowBlur=14;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,r*(1.65+j*.22),r*(.65+j*.12),0,.2,3.5);ctx.stroke();ctx.restore();}ctx.restore();
 gravityEmit+=dt*30;
 while(gravityEmit>=1&&gravityParticles.length<44){gravityEmit--;let a=Math.random()*Math.PI*2;gravityParticles.push({x:o.x+Math.cos(a)*R,y:o.y+Math.sin(a)*R,vx:0,vy:0,life:1.5});}gravityEmit=Math.min(gravityEmit,1);
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgb(${tone.light})`;ctx.shadowColor=`rgb(${tone.core})`;ctx.shadowBlur=0;ctx.lineWidth=1.8;ctx.globalAlpha=.8;ctx.beginPath();
 for(const p of gravityParticles){p.life-=dt;let dx=o.x-p.x,dy=o.y-p.y,d=Math.hypot(dx,dy)||1;if(d<r*.65){p.life=0;continue;}let a=420+14000/(d+30);p.vx+=(dx/d*a-dy/d*150)*dt;p.vy+=(dy/d*a+dx/d*150)*dt;const drag=Math.exp(-1.6*dt);p.vx*=drag;p.vy*=drag;let x=p.x,y=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;ctx.moveTo(p.x+1.5,p.y);ctx.arc(p.x,p.y,1.5,0,Math.PI*2);}ctx.stroke();ctx.restore();gravityParticles=gravityParticles.filter(p=>p.life>0);
}
function purpleAir(o,r,t,flight=false){
 const tone=cast(o.who).tone;
 if(r<4)return;
 const tick=Math.floor(t*11), phase=t*11-tick;
 const rand=(n)=>{const v=Math.sin((tick*83+n*19.17)*12.9898)*43758.5453;return v-Math.floor(v);};
 ctx.save();ctx.translate(o.x,o.y);ctx.globalCompositeOperation='lighter';
 const R=r*2.15, g=ctx.createRadialGradient(0,0,r*.55,0,0,R);
 g.addColorStop(0,`rgba(${tone.deep},0)`);g.addColorStop(.35,`rgba(${tone.core},.15)`);g.addColorStop(.7,`rgba(${tone.deep},.065)`);g.addColorStop(1,`rgba(${tone.deep},0)`);
 ctx.fillStyle=g;ctx.fillRect(-R,-R,R*2,R*2);
 const arcs=[];
 for(let k=0;k<4;k++){
  if(rand(k*30)<.18)continue;
  const start=rand(k*30+1)*Math.PI*2, span=(.42+rand(k*30+2)*.75)*(k%2?1:-1);
  const base=r*(1.05+rand(k*30+3)*.48), pts=[];
  for(let j=0;j<=8;j++){
   const u=j/8,a=start+span*u,rad=base+r*(.22*Math.sin(Math.PI*u)+(rand(k*30+4+j)-.5)*.22);
   pts.push([Math.cos(a)*rad,Math.sin(a)*rad]);
  }
  arcs.push(pts);
  const p=pts[4], a=start+span*.5;
  if(rand(k*30+15)>.35)arcs.push([p,[p[0]+Math.cos(a+.45)*r*.18,p[1]+Math.sin(a+.45)*r*.18],[p[0]+Math.cos(a+.1)*r*.35,p[1]+Math.sin(a+.1)*r*.35]]);
 }
 ctx.globalAlpha=(.45+.55*Math.sin(Math.PI*phase))*(flight?.85:1);
 for(const [color,width] of [[`rgba(${tone.core},.23)`,7],[`rgba(${tone.light},.8)`,2.8],[`rgba(${tone.pale},.95)`,.95]]){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
  for(const pts of arcs){ctx.moveTo(...pts[0]);for(let j=1;j<pts.length;j++)ctx.lineTo(...pts[j]);}ctx.stroke();
 }
 ctx.restore();
}
function purpleImpact(q){
 const tone=cast(q.who).tone;
 const t=q.age, r=q.r, f=t/2.4, R=Math.min(r*8,canvas.width*.9);
 glow({...q,color:cast(q.who).colors.purple},r*(2+Math.min(t,1)),Math.max(0,1-f)*1.5);
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.translate(q.x,q.y);
 if(t<.20){ctx.fillStyle=`rgba(${tone.pale},${.28*(1-t/.20)})`;ctx.fillRect(-q.x,-q.y,canvas.width,canvas.height);}
 if(t<1.05){ctx.globalAlpha=Math.min(1,(1.05-t)*2);fxFrame(skin(assetsFor(purple).impact,q.who),Math.min(3,Math.floor(t/1.05*4)),r*(5+5*t));}
 for(let k=0;k<3;k++){let a=t-k*.14;if(a<0||a>1.45)continue;ctx.globalAlpha=1-a/1.45;ctx.strokeStyle=`rgb(${tone.light})`;ctx.shadowColor=`rgb(${tone.core})`;ctx.shadowBlur=20;ctx.lineWidth=5*(1-a/1.45)+1;ctx.beginPath();ctx.arc(0,0,R*a/1.45+r*.25,0,Math.PI*2);ctx.stroke();}
 ctx.shadowBlur=0;ctx.strokeStyle=`rgb(${tone.light})`;ctx.lineWidth=2;ctx.globalAlpha=(1-f)*.8;ctx.beginPath();for(const p of q.sparks){let d=p.v*(1-Math.exp(-t*1.8))/1.8;ctx.moveTo(Math.cos(p.a)*d,Math.sin(p.a)*d+t*t*16);ctx.lineTo(Math.cos(p.a)*(d+9),Math.sin(p.a)*(d+9)+t*t*16);}ctx.stroke();
 ctx.restore();ctx.save();ctx.translate(q.x,q.y);for(let k=0;k<4;k++){let a=k*2.39996, d=r*(.3+t*.65), x=Math.cos(a)*d,y=Math.sin(a)*d-t*12,rad=r*(.5+t*.45);let g=ctx.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,`rgba(${tone.smoke},${.10*(1-f)*Math.min(1,t*3)})`);g.addColorStop(1,`rgba(${tone.smoke},0)`);ctx.fillStyle=g;ctx.fillRect(x-rad,y-rad,rad*2,rad*2);}ctx.restore();
}

function renderPurple(now,dt){
 if(!purple.target||(!mouse&&now-purple.seen>lostMs())){purple.particles=[];gravityParticles=[];gravityEmit=0;return;}
 const q=purple.target, ox=purple.x, oy=purple.y;
 const k=1-Math.exp(-dt*21), b=1-Math.exp(-dt*14);
 purple.x+=(q.x-purple.x)*k;purple.y+=(q.y-purple.y)*k;
 purple.vx+=((purple.x-ox)/dt-purple.vx)*b;purple.vy+=((purple.y-oy)/dt-purple.vy)*b;
 purple.charge+=dt;
 const finalRadius=clamp(q.size*.65,canvas.width*.052,canvas.width*.155);
 const r=purpleGrowthRadius(purple.startRadius||finalRadius/1.65,finalRadius,purple.charge);
 purple.radius=r; if(caster==='yuta')rikaBehind(purple,r);if(caster!=='naoya'&&!isSolver()){purpleAir(purple,r,now/1000); gravityField(purple,r,now/1000,dt);}glow(purple,r,.95);particles(purple,dt);
 drawOrb(purple,r*(1+.018*Math.sin(now*.009)),now/1000,dt);
 status.textContent=cast().labels.purple+' • '+(purple.charge<1.44?'Summoning':q.name);
}
let hands,stream,running=false,mouse=false,generation=0;
function reset(o){o.fistReady=false;o.fingerLock=null;o.aim=null;o.locked=false;o.cooldown=0;o.target=null;o.armed=false;o.count=0;o.key='';o.seen=0;o.solver=null;o.hand=null;o.alpha=0;o.charge=0;o.particles=[];o.vx=o.vy=0;o.wrist=null;o.emit=0;} 
function pose(lm){
 const pt=p=>({x:(1-p.x)*canvas.width,y:p.y*canvas.height});
 const d=(a,b)=>Math.hypot((a.x-b.x)*canvas.width,(a.y-b.y)*canvas.height,((a.z||0)-(b.z||0))*canvas.width);
 const palm=d(lm[0],lm[9]);
 const extended=[8,12,16,20].filter(id=>{const a=lm[id-3],b=lm[id-2],c=lm[id-1],t=lm[id];const straight=d(a,t)/(d(a,b)+d(b,c)+d(c,t)+.001);return straight>.73&&d(t,lm[0])>d(b,lm[0])+.05*palm;});
 const thumb=d(lm[4],lm[2])/(d(lm[2],lm[3])+d(lm[3],lm[4])+.001)>.86&&d(lm[4],lm[5])>.62*palm&&d(lm[4],lm[9])>.85*palm;
 const pts=[0,5,9,13,17].map(i=>pt(lm[i]));
 const knuckles=pts.slice(1).reduce((a,p)=>({x:a.x+p.x/4,y:a.y+p.y/4}),{x:0,y:0});
 const center={x:pts[0].x*.46+knuckles.x*.54,y:pts[0].y*.46+knuckles.y*.54};
 const size=Math.hypot(knuckles.x-pts[0].x,knuckles.y-pts[0].y);
 if(extended.length>=3)return {...center,size,mode:'palm',name:'Palm'};
 if(extended.length===1||(!extended.length&&thumb)){const id=extended[0]||4,p=pt(lm[id]),j=pt(lm[id-1]),dx=p.x-j.x,dy=p.y-j.y,len=Math.hypot(dx,dy)||1;return {x:p.x+dx/len*size*.13,y:p.y+dy/len*size*.13,size,dx:dx/len,dy:dy/len,z:lm[id].z-lm[0].z,mode:'finger',name:({4:'Thumb',8:'Index',12:'Middle',16:'Ring',20:'Little'})[id]};}
 return {...center,mode:!extended.length&&!thumb?'fist':'transition',name:!extended.length&&!thumb?'Fist':'Transition',size,two:extended.length===2&&extended[0]===8&&extended[1]===12,sign:crossedSign(lm,extended)};
}
let trackingInfo='Waiting for hand tracking…', lastResult=0;
// How long an orb survives while its hand is briefly out of sight (motion blur, a turned wrist, a missed frame).
const LOST_MS=450, REACQUIRE_MS=900;
// A slow phone can take longer than LOST_MS per tracker result, which would look like the hand vanishing
// between frames, so the time limits stretch with the measured gap between results.
let trackGap=0;
const lostMs=()=>clamp(trackGap*2.5,LOST_MS,700);
function assignHands(detections,now){
 const cost=(o,d)=>{
  const expected=d.label==='Left'?red:d.label==='Right'?blue:null;
  if(o.wrist&&now-o.seen<REACQUIRE_MS){
   return Math.hypot(d.wrist.x-o.wrist.x,d.wrist.y-o.wrist.y)/(Math.max(.09,o.wrist.size))+(expected && expected!==o ? .15 : 0);
  }
  return expected===o?0:expected?3:1;
 };
 if(detections.length===2){const [a,b]=detections;return cost(red,a)+cost(blue,b)<=cost(blue,a)+cost(red,b)?[[red,a],[blue,b]]:[[blue,a],[red,b]];}
 if(detections.length===1){const d=detections[0];return [[cost(red,d)<=cost(blue,d)?red:blue,d]];}
 return [];
}
function hide(o){o.target=null;o.solver=null;o.alpha=0;o.charge=0;o.particles=[];o.emit=0;o.vx=o.vy=0;}
function lockedTarget(o,p){
 if(isSolver()){const q=solverTarget(o,p);if(q)return q;}
 if(p.mode==='finger'){o.fingerLock=p.name;return p;}
 if(o.fingerLock)return p.fingers?.[o.fingerLock]||null;
 return p.mode==='palm'?p:null;
}
function updateGesture(o,p,now){
 if(isSolver()&&o===red&&o.armed&&p.mode==='fist'){o.aim=null;o.target=lockedTarget(o,p);return;}// closes into [NULL]
 if(p.mode==='fist'){
  if(o.count>=3){o.fistReady=true;o.armed=false;o.locked=false;o.fingerLock=null;o.aim=null;hide(o);}
  return;
 }
 if(!o.armed){
  if(isSolver()&&o===blue&&p.pair&&o.count>=4){o.armed=true;o.locked=false;o.fistReady=false;o.target=lockedTarget(o,p);sound.summon('blue',caster);return;}
  if(p.mode==='palm'&&o.fistReady&&o.count>=2){o.fistReady=false;o.locked=false;o.fingerLock=null;o.aim=null;o.armed=true;o.target=p;sound.summon(kindOf(o),caster);}
  else if(p.mode==='finger'&&o.count>=2)o.fistReady=false;
  return;
 }
 const q=lockedTarget(o,p);
 if(!q)return;
 if(q.mode==='finger'&&!o.locked){checkFlick(o,q,now);if(o.locked){o.fistReady=false;o.fingerLock=null;return;}}
 else o.aim=null;
 o.target=q;
}
// One Euro style smoothing per hand: steady hands stop jittering, while quick moves such as a flick pass almost untouched.
function smooth(o,lm,now){
 const old=o.smooth,dt=(now-(o.smoothTime||0))/1000;o.smoothTime=now;
 if(!old||dt>.4||dt<=0)return o.smooth=lm.map(p=>({x:p.x,y:p.y,z:p.z||0}));
 return o.smooth=lm.map((p,i)=>{
  const q=old[i],speed=Math.hypot(p.x-q.x,p.y-q.y)/dt,cutoff=1.5+30*speed,a=1/(1+1/(2*Math.PI*cutoff*dt));
  return {x:q.x+(p.x-q.x)*a,y:q.y+(p.y-q.y)*a,z:q.z+((p.z||0)-q.z)*a};
 });
}
const FINGERS={Thumb:4,Index:8,Middle:12,Ring:16,Little:20};
// The tracker sometimes reports one hand twice, which would otherwise look like Red and Blue touching.
function sameHand(a,b){
 const size=Math.hypot(a[9].x-a[0].x,a[9].y-a[0].y)||1;
 return [0,5,9,13,17].reduce((sum,i)=>sum+Math.hypot(a[i].x-b[i].x,a[i].y-b[i].y),0)/5<size*.35;
}
// The pose plus what fusion and fingertip switching need: which tips can touch, and where each fingertip would hold an orb.
function readPose(lm){
 const p=pose(lm),ids=p.mode==='finger'?[FINGERS[p.name]]:[8,12,16,20];
 p.tips=ids.map(id=>({x:(1-lm[id].x)*canvas.width,y:lm[id].y*canvas.height}));p.fingers={};
 for(const [name,id] of Object.entries(FINGERS)){
  const x=(1-lm[id].x)*canvas.width,y=lm[id].y*canvas.height,dx=(lm[id-1].x-lm[id].x)*canvas.width,dy=(lm[id].y-lm[id-1].y)*canvas.height,len=Math.hypot(dx,dy)||1;
  p.fingers[name]={x:x+dx/len*p.size*.13,y:y+dy/len*p.size*.13,dx:dx/len,dy:dy/len,z:lm[id].z-lm[0].z,size:p.size,mode:'finger',name};
 }
 // For the Solver: the palm itself, which way the hand points, where the fingers reach, and the spot between two raised fingers.
 const W=canvas.width,H=canvas.height,at=ids=>ids.reduce((a,i)=>({x:a.x+(1-lm[i].x)*W/ids.length,y:a.y+lm[i].y*H/ids.length}),{x:0,y:0}),base=at([0]),knuckles=at([5,9,13,17]);
 p.palm=at([0,5,9,13,17]);p.roll=Math.atan2(knuckles.y-base.y,knuckles.x-base.x);p.reach=at([4,8,12]);p.pair=p.two&&!p.sign?at([8,12]):null;
 return p;
}
function results(res){
 if(!running)return;
 const now=performance.now();if(lastResult)trackGap+=(Math.min(now-lastResult,600)-trackGap)*.2;lastResult=now;
 const detections=(res.multiHandLandmarks||[]).map((lm,i)=>{
  const h=res.multiHandedness?.[i];
  return {lm,label:h?.label||h?.classification?.[0]?.label,wrist:{x:lm[0].x,y:lm[0].y,size:Math.hypot(lm[9].x-lm[0].x,lm[9].y-lm[0].y)}};
 }).filter((d,i,all)=>!all.slice(0,i).some(e=>sameHand(d.lm,e.lm))).slice(0,2);
 const matches=assignHands(detections,now), found=new Set(),info=[];
 for(const [o,d] of matches){
  d.pose=readPose(smooth(o,d.lm,now));
  // A closed fist often leaves the thumb out. Only a hand already holding energy can use the thumb as a fingertip.
  if(!blocked&&(!o.armed||isSolver()&&o===red)&&d.pose.name==='Thumb')Object.assign(d.pose,{mode:'fist',name:'Fist'});
  o.hand=d.pose;
 }
 watchDomainSign(matches.find(([,d])=>d.pose.sign)?.[1].pose||null,now);
 const suppress=fusionStep(matches,now);
 for(const [o,d] of matches){
  found.add(o);const p=d.pose;
  if(now-o.seen>lostMs()){o.armed=false;o.fistReady=false;o.fingerLock=null;o.key='';o.count=0;o.aim=null;}
  o.seen=now;o.wrist=d.wrist;
  if(p.name===o.key)o.count++;else{o.key=p.name;o.count=1;}
  info.push(cast().labels[kindOf(o)]+': '+p.name);
  if(suppress){
   if(blocked){hide(o);o.fistReady=false;}
   else if(o.armed){const q=lockedTarget(o,p);if(q)o.target=q;o.aim=null;}
   continue;
  }
  updateGesture(o,p,now);

 }
 for(const o of orbs){if(found.has(o))continue;
  if(now-o.seen>lostMs()){hide(o);o.armed=false;o.fistReady=false;o.fingerLock=null;o.aim=null;}
  if(now-o.seen>REACQUIRE_MS){o.armed=false;o.wrist=null;o.key='';o.count=0;}
 }
 trackingInfo=info.length?info.join(' • '):'No hand detected — show your palm';
}
// Phones swap the video's width and height on rotation; effects still in flight use the old coordinates, so drop them.
function syncCanvas(){
 const w=video.videoWidth,h=video.videoHeight;
 if(!w||!h||(canvas.width===w&&canvas.height===h))return;
 canvas.width=w;canvas.height=h;
 damage.length=shots.length=impacts.length=0;gravityParticles=[];
 for(const o of [red,blue,purple]){o.particles=[];o.aim=null;}
}
video.addEventListener('resize',syncCanvas);
// Playing is hands-free, so without a wake lock a phone would dim and lock mid-gesture.
let wakeLock=null;
async function keepAwake(token){
 if(!navigator.wakeLock)return;
 try{const lock=await navigator.wakeLock.request('screen');if(running&&token===generation){releaseWake();wakeLock=lock;}else lock.release().catch(()=>{});}catch(e){console.warn('Wake lock unavailable',e);}
}
function releaseWake(){wakeLock?.release().catch(()=>{});wakeLock=null;}
// Phones can end the camera when the app is backgrounded or a call comes in.
function cameraEnded(s){if(s===stream&&running&&document.visibilityState==='visible')stop();}
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState!=='visible'||!running)return;
 if(stream.getVideoTracks()[0]?.readyState!=='live'){stop();start.click();return;}
 video.play().catch(()=>{});keepAwake(generation);
});
// Hand model: 1 is the accurate one, 0 the light one. Phones start light and move up if they are quick enough;
// any device that cannot keep up moves down and stays there.
let quality=mobile?0:1,qualityFixed=false,sendMs=0,sends=0,nextQuality=null;
function tuneQuality(ms){
 if(nextQuality!==null){hands.setOptions({modelComplexity:quality=nextQuality});nextQuality=null;sends=0;sendMs=0;return;}
 if(qualityFixed||++sends<=5)return;// the first results include start-up work
 sendMs+=(ms-sendMs)/Math.min(sends-5,30);
 if(sends<45||orbs.some(o=>o.target)||purple.target)return;
 const next=quality?(sendMs>80?0:1):(sendMs<35?1:0);
 if(next===quality){if(sends>200)qualityFixed=true;return;}
 qualityFixed=true;// no more decisions until this one lands
 tracker.need(next).then(()=>{nextQuality=next;qualityFixed=next===0;},e=>console.warn('Keeping the current hand model',e));
}
async function track(token){if(!running||token!==generation)return;try{if(video.readyState>=2){const t=performance.now();await hands.send({image:video});tuneQuality(performance.now()-t);}}catch(e){if(token===generation){stop();document.getElementById('error').textContent='Tracking error: '+e.message;}return;}if(running&&token===generation)requestAnimationFrame(()=>track(token));}
function stop(){releaseWake();endDomain(0);damage.length=0;clearFusion();shots.length=impacts.length=0;generation++;running=false;if(stream)stream.getTracks().forEach(t=>t.stop());video.srcObject=null;start.textContent='Start camera';start.disabled=false;start.hidden=false;orbs.forEach(reset);}
start.onclick=async()=>{if(running){stop();status.textContent='Camera off';return;}orbs.forEach(reset);start.disabled=true;try{if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera access needs an https:// address (or localhost).');status.textContent='Loading camera…';stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:960},height:{ideal:720}},audio:false});const s=stream;s.getVideoTracks()[0].addEventListener('ended',()=>cameraEnded(s));video.srcObject=stream;await video.play();syncCanvas();if(!hands){await tracker.need(quality).catch(e=>{if(window.handTracker)throw e;});hands=new Hands({locateFile:tracker.url});nextQuality=null;hands.setOptions({maxNumHands:2,modelComplexity:quality,selfieMode:false,minDetectionConfidence:.4,minTrackingConfidence:.35});hands.onResults(results);}lastResult=0;trackGap=0;trackingInfo='Waiting for hand tracking…';running=true;start.disabled=false;start.hidden=true;document.getElementById('error').textContent='';track(++generation);keepAwake(generation);}catch(e){stop();document.getElementById('error').textContent=e.name==='NotAllowedError'?tracker.blocked||'The camera is blocked. Allow it for this site in your browser settings, then tap Start camera.':e.name==='NotFoundError'?'No camera found on this device.':e.message;}};
function frame(sheet,i,size,a){if(!sheet.complete||!sheet.naturalWidth||a<=0)return;const img=skin(sheet),w=sheet.naturalWidth/4,h=sheet.naturalHeight/3;ctx.save();ctx.globalAlpha*=a;ctx.drawImage(img,(i%4)*w,Math.floor(i/4)*h,w,h,-size/2,-size/2,size,size);ctx.restore();}
function rgba(o,a){return `rgba(${o.color},${a})`;}
function glow(o,r,power){ctx.save();ctx.globalCompositeOperation='screen';let g=ctx.createRadialGradient(o.x,o.y,0,o.x,o.y,r*3.6);g.addColorStop(0,rgba(o,.40*power));g.addColorStop(.35,rgba(o,.23*power));g.addColorStop(1,rgba(o,0));ctx.fillStyle=g;ctx.fillRect(o.x-r*3.6,o.y-r*3.6,r*7.2,r*7.2);ctx.restore();}
function lightning(o,r,t){
 const phase=Math.floor(t*12);for(let k=0;k<5;k++){const seed=phase*17+k*39+(o===red?0:181);const rand=n=>{const v=Math.sin(seed*12.9898+n*78.233)*43758.5453;return v-Math.floor(v);};if(rand(0)<.38)continue;const a=rand(1)*Math.PI*2,len=r*(.4+rand(2)*.65);let x=Math.cos(a)*r*.85,y=Math.sin(a)*r*.85;const points=[[x,y]];for(let j=1;j<=5;j++){const f=j/5,off=(rand(j+3)-.5)*r*.25;x=Math.cos(a)*(r*.85+len*f)-Math.sin(a)*off;y=Math.sin(a)*(r*.85+len*f)+Math.cos(a)*off;points.push([x,y]);}ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha*=.85*(1-(t*12%1));ctx.strokeStyle=rgba(o,.9);ctx.shadowColor=rgba(o,1);ctx.shadowBlur=16;ctx.lineWidth=3.8;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#fff';ctx.lineWidth=1.2;ctx.stroke();ctx.restore();}}
function drawOrb(o,r,t,dt){const speed=Math.hypot(o.vx,o.vy),stretch=clamp(speed/950,0,1);if(speed>35){const a=Math.atan2(o.vy,o.vx);o.heading+=Math.atan2(Math.sin(a-o.heading),Math.cos(a-o.heading))*(1-Math.exp(-dt*12));}if(caster==='naoya')naoyaHeld(o,r,t,dt);else if(isSolver())solverHeld(o,r,t,dt);else if(!(caster==='yuta'&&o!==purple&&yutaHeld(o,r))){if(o.target?.mode!=='finger')o.drawn=0;ctx.save();ctx.globalAlpha=o.alpha;ctx.translate(o.x,o.y);if(stretch>.03){ctx.save();ctx.rotate(o.heading);const g=ctx.createLinearGradient(-r*(1+stretch*2),0,r,0);g.addColorStop(0,rgba(o,0));g.addColorStop(1,rgba(o,.25*stretch));ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(-r*stretch,0,r*(1+stretch),r*.55,0,0,Math.PI*2);ctx.fill();ctx.restore();}ctx.save();ctx.rotate(o.heading);ctx.scale(1+stretch*.14,1-stretch*.07);ctx.rotate(-o.heading+t*.65);const size=r*3.2;if(o===purple){const f=o.charge*12,i=Math.floor(f)%12;frame(o.loop,i,size,1);frame(o.loop,(i+1)%12,size,f%1);}else if(o.charge<1.44){const f=o.charge/.12,i=Math.min(11,Math.floor(f));frame(o.summon,i,size,1);if(i<11)frame(o.summon,i+1,size,f%1);}else{const f=(o.charge-1.44)*12,i=Math.floor(f)%12;frame(o.loop,i,size,1);frame(o.loop,(i+1)%12,size,f%1);}ctx.restore();if(o!==purple&&o.charge>.28)lightning(o,r*Math.min(1,o.charge/1.44),t);ctx.restore();}
 if(o.target&&o.alpha>.1){o.emit+=dt*(8+Math.min(speed,1000)*.035);while(o.emit>=1&&o.particles.length<120){o.emit--;let a=Math.random()*Math.PI*2,l=.2+Math.random()*.35;o.particles.push({x:o.x+Math.cos(a)*r*.8,y:o.y+Math.sin(a)*r*.8,vx:Math.cos(a)*45-o.vx*.45,vy:Math.sin(a)*45-o.vy*.45,life:l,max:l});}o.emit=Math.min(o.emit,1);}}
function particles(o,dt){ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=rgba(o,1);ctx.shadowColor=rgba(o,1);ctx.shadowBlur=mobile?0:6;ctx.lineWidth=1.5;for(const p of o.particles){p.life-=dt;if(p.life<=0)continue;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=Math.exp(-2*dt);p.vy*=Math.exp(-2*dt);ctx.globalAlpha=p.life/p.max;ctx.beginPath();if(o===purple){ctx.arc(p.x,p.y,1.4,0,Math.PI*2);ctx.fillStyle=rgba(o,1);ctx.fill();}else{ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.035,p.y-p.vy*.035);ctx.stroke();}}ctx.restore();o.particles=o.particles.filter(p=>p.life>0);}

const fxAssets=orbs.map((o,i)=>({shoot:image((i?'blue':'red')+'-shoot.png'),impact:image((i?'blue':'red')+'-impact.png')}));
fxAssets.push({shoot:image("purple-shoot.png"),impact:image("purple-impact.png")});
const assetsFor=o=>fxAssets[o===purple?2:orbs.indexOf(o)];

function flickDirection(previous,p,now){
 if(!previous||previous.name!==p.name)return null;
 const dt=(now-previous.time)/1000;if(dt<.012||dt>Math.max(.18,trackGap*.0015))return null;
 const vx=(p.x-previous.x)/dt,vy=(p.y-previous.y)/dt;
 const speed=Math.hypot(vx,vy), threshold=Math.max(620,p.size*5.5);
 const forward=(previous.z-p.z)/dt;
 if(forward>0.65&&speed<threshold*.8)return {x:0,y:0,front:true};
 if(speed<threshold)return null;
 return {x:vx/speed,y:vy/speed,front:false};
}
function checkFlick(o,p,now){
 const old=o.aim; o.aim={...p,time:now};
 if(!old||old.name!==p.name){o.aimSince=now;return;}
 if(o.charge<.65||now-o.aimSince<180||now<(o.cooldown||0))return;
 const d=flickDirection(old,p,now);if(!d)return;
 launch(o,p.x,p.y,d);o.locked=true;o.armed=false;o.cooldown=now+650;hide(o);
}
function launch(o,x,y,d){
 if(shots.length>=24)return;
 const speed=Math.max(canvas.width,canvas.height)*1.65;
 shots.push({o,who:caster,ox:x,oy:y,x,y,vx:d.x*speed,vy:d.y*speed,front:d.front,age:0,r:(o.radius||40)*(domainActive()?1.5:1)});sound.fire(kindOf(o),caster);
}
const damage=[];
const envEnabled=document.getElementById('environment');
const dustSprite=document.createElement('canvas');dustSprite.width=dustSprite.height=128;
const dc=dustSprite.getContext('2d');
for(let i=0;i<24;i++){const a=i*2.39996,d=12+24*Math.sqrt(i/24),x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,r=18+Math.random()*20;const g=dc.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(177,166,155,.15)');g.addColorStop(1,'rgba(177,166,155,0)');dc.fillStyle=g;dc.fillRect(x-r,y-r,2*r,2*r);}
function makeDamage(s){
 const kind=s.o===purple?2:s.o===blue?1:0, R=clamp(s.r*(kind===2?3.2:2.5),65,Math.min(canvas.width,canvas.height)*.43);
 const x=clamp(s.x,0,canvas.width),y=clamp(s.y,0,canvas.height);
 const tile=document.createElement('canvas');tile.width=tile.height=512;const c=tile.getContext('2d');c.translate(256,256);
 const radius=220, count=kind===2?16:10, paths=[];
 const core=c.createRadialGradient(0,0,3,0,0,94);core.addColorStop(0,'rgba(17,13,12,.93)');core.addColorStop(.35,'rgba(35,29,26,.75)');core.addColorStop(1,'rgba(40,32,28,0)');c.fillStyle=core;c.fillRect(-94,-94,188,188);
 for(let i=0;i<count;i++){const a=i*Math.PI*2/count+(Math.random()-.5)*.28;let px=0,py=0;const pts=[[0,0]];for(let j=1;j<=7;j++){const d=radius*j/7*(.80+Math.random()*.2),off=(Math.random()-.5)*25;px=Math.cos(a)*d-Math.sin(a)*off;py=Math.sin(a)*d+Math.cos(a)*off;pts.push([px,py]);if(j>1&&j<6&&Math.random()<.8){const b=a+(Math.random()<.5?-1:1)*(.45+Math.random()*.9),l=25+Math.random()*45;paths.push({pts:[[px,py],[px+Math.cos(b)*l*.5,py+Math.sin(b)*l*.5],[px+Math.cos(b+.3)*l,py+Math.sin(b+.3)*l]],w:1.6});}}paths.push({pts,w:3.5});}
 function trace(p,dx,dy){c.beginPath();p.pts.forEach(([x,y],i)=>i?c.lineTo(x+dx,y+dy):c.moveTo(x+dx,y+dy));}
 c.lineJoin='round';for(const p of paths){trace(p,1.4,2);c.strokeStyle='rgba(220,208,190,.48)';c.lineWidth=p.w+1;c.stroke();trace(p,0,0);c.strokeStyle='rgba(25,20,18,.94)';c.lineWidth=p.w;c.stroke();}
 const heat=document.createElement('canvas');heat.width=heat.height=512;const h=heat.getContext('2d');h.translate(256,256);const burn={color:cast(s.who).colors[kindOf(s.o)]};h.strokeStyle=rgba(burn,.85);h.shadowColor=rgba(burn,1);h.shadowBlur=12;h.lineWidth=2;for(const p of paths){h.beginPath();p.pts.forEach(([x,y],i)=>i?h.lineTo(x,y):h.moveTo(x,y));h.stroke();}
 const rubble=Array.from({length:kind===2?42:24},(_,i)=>{const a=Math.random()*Math.PI*2,d=R*(.1+Math.random()*.8),v=R*(1+Math.random()*2.8),sz=3+Math.random()*(kind===2?17:10);return {a,d,v,sz,spin:(Math.random()-.5)*12,angle:Math.random()*6.28,life:1.3+Math.random()*1.8,shape:Array.from({length:6},(_,j)=>.65+Math.random()*.4)};});
 const dust=Array.from({length:kind===2?12:7},()=>({a:Math.random()*6.28,v:R*(.3+Math.random()*.8),size:R*(.3+Math.random()*.5),delay:Math.random()*.24}));
 damage.push({x,y,R,kind,tile,heat,rubble,dust,age:0});if(damage.length>6)damage.shift();
}
function renderDamage(dt){
 for(let i=damage.length-1;i>=0;i--){const q=damage[i];q.age+=dt;const t=q.age;if(t>9){damage.splice(i,1);continue;}if(!envEnabled.checked)continue;
 const fade=clamp((9-t)/2,0,1), grow=.22+.78*(1-Math.exp(-t*15)),r=q.R*grow;
 ctx.save();ctx.globalAlpha=fade;ctx.drawImage(q.tile,q.x-r,q.y-r,2*r,2*r);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.exp(-t*1.4)*.85;ctx.drawImage(q.heat,q.x-r,q.y-r,2*r,2*r);ctx.restore();
 if(t<3.5){ctx.save();for(const p of q.rubble){if(t>p.life)continue;const inward=q.kind===1;const dist=inward?Math.max(0,p.d*(1-t/.75)):p.v*(1-Math.exp(-t*1.2))/1.2;if(inward&&t>.75)continue;const x=q.x+Math.cos(p.a)*dist,y=q.y+Math.sin(p.a)*dist+(inward?0:230*t*t);ctx.save();ctx.translate(x,y);ctx.rotate(p.angle+p.spin*t);ctx.globalAlpha=clamp((p.life-t)/.4,0,1);ctx.beginPath();p.shape.forEach((s,j)=>{let a=j*Math.PI/3;const x=Math.cos(a)*p.sz*s,y=Math.sin(a)*p.sz*s;j?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();ctx.fillStyle='#625a55';ctx.fill();ctx.strokeStyle='#a49a8c';ctx.lineWidth=1;ctx.stroke();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(p.sz*.7,-p.sz*.3);ctx.lineTo(-p.sz*.4,-p.sz*.7);ctx.closePath();ctx.fillStyle='#b2a79a';ctx.fill();ctx.restore();}ctx.restore();
 ctx.save();for(const p of q.dust){const a=t-p.delay;if(a<0||a>3.2)continue;const d=q.kind===1?p.v*Math.max(0,.7-a):p.v*(1-Math.exp(-a*1.6));const sz=p.size*(.5+a*.75);ctx.globalAlpha=Math.min(1,a*5)*Math.max(0,1-a/3.2)*.65;ctx.drawImage(dustSprite,q.x+Math.cos(p.a)*d-sz,q.y+Math.sin(p.a)*d-sz-a*10,sz*2,sz*2);}ctx.restore();}
 }
}

function impact(s){
 sound.impact(kindOf(s.o),s.who);
 if(envEnabled.checked&&s.who!=='naoya'&&!(s.who==='solver'&&s.o!==blue))makeDamage(s);
 impacts.push({o:s.o,who:s.who,ox:s.ox,oy:s.oy,x:clamp(s.x,0,canvas.width),y:clamp(s.y,0,canvas.height),r:s.r,age:0,sparks:Array.from({length:s.o===purple?72:28},(_,i)=>{let a=i*2.39996;return {a,v:90+Math.random()*330};})});if(impacts.length>16)impacts.shift();
}
function stepShot(s,dt,w,h){s.age+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;const k=Math.max(stage.clientWidth/w,stage.clientHeight/h)||1;const mx=Math.max(0,(w-stage.clientWidth/k)/2),my=Math.max(0,(h-stage.clientHeight/k)/2);const hit=s.front?s.age>=.28:s.x<=mx+12||s.x>=w-mx-12||s.y<=my+12||s.y>=h-my-12||s.age>1.5;if(hit){s.x=clamp(s.x,mx+12,w-mx-12);s.y=clamp(s.y,my+12,h-my-12);}return hit;}
function fxFrame(img,i,size){if(img.complete===false||!(img.naturalWidth||img.width))return;ctx.drawImage(img,i*256,0,256,256,-size/2,-size/2,size,size);}
function renderFX(dt){
 for(let i=shots.length-1;i>=0;i--){const s=shots[i],a=assetsFor(s.o);if(stepShot(s,dt,canvas.width,canvas.height)){impact(s);shots.splice(i,1);continue;}
 if(s.who==='naoya'){naoyaShot(s);continue;}if(s.who==='solver'){solverShot(s,performance.now());continue;}if(s.who==='yuta'){yutaShot(s);continue;}
 if(s.o===purple)purpleAir(s,s.r,performance.now()/1000,true);
 ctx.save();ctx.translate(s.x,s.y);ctx.rotate(Math.atan2(s.vy,s.vx));const size=s.r*3.8*(s.front?1+s.age*4:1);ctx.globalCompositeOperation='lighter';fxFrame(a.shoot,Math.min(3,Math.floor(s.age*15)),size);ctx.restore();glow({...s,color:cast(s.who).colors[kindOf(s.o)]},s.r,0.8);}
 for(let i=impacts.length-1;i>=0;i--){const q=impacts[i],a=assetsFor(q.who==='solver'&&q.o===blue?purple:q.o);q.age+=dt;if(q.who==='solver'&&q.o!==blue){if(q.age>solverLife(q))impacts.splice(i,1);else solverImpact(q,performance.now());continue;}if(q.who==='naoya'){if(q.age>HOLD+BREAK)impacts.splice(i,1);else naoyaImpact(q);continue;}if(q.o===purple){if(q.age>2.4)impacts.splice(i,1);else{if(q.who==='yuta'&&q.age<.9)pureLove(q,1-q.age/.9);purpleImpact(q);}continue;}if(q.age>.72){impacts.splice(i,1);continue;}const f=q.age/.72, size=q.r*(5+f*5);ctx.save();ctx.translate(q.x,q.y);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,(1-f)*2);const tint={color:cast(q.who).colors[kindOf(q.o)]};fxFrame(skin(a.impact,q.who),Math.min(3,Math.floor(f*4)),size);ctx.strokeStyle=rgba(tint,.65*(1-f));ctx.lineWidth=3*(1-f)+.5;ctx.beginPath();ctx.arc(0,0,q.r*(.5+f*5),0,Math.PI*2);ctx.stroke();for(const p of q.sparks){const r=p.v*q.age;ctx.fillStyle=rgba(tint,1-f);ctx.fillRect(Math.cos(p.a)*r,Math.sin(p.a)*r,2.5,2.5);}ctx.restore();glow({...q,color:tint.color},q.r*(2+f),1-f);}
}

const domainButton=document.getElementById('domain'),soundButton=document.getElementById('sound'),casterButton=document.getElementById('caster');
casterButton.onclick=nextCaster;
for(const o of [red,blue,purple])o.color=cast().colors[kindOf(o)];
domainButton.onclick=()=>expandDomain(canvas.width/2,canvas.height/2,performance.now());
// The pointerdown before this click already tried to unlock audio, so a tap on a silent but enabled button just starts it.
let wasAudible=false;
soundButton.addEventListener('pointerdown',()=>{wasAudible=sound.ready;},true);
soundButton.onclick=()=>{if(sound.on&&!wasAudible)sound.unlock();else sound.toggle();wasAudible=sound.on;};
function updateButtons(now){
 const label=!sound.on?'Sound off':sound.ready?'Sound on':'Tap for sound';if(soundButton.textContent!==label)soundButton.textContent=label;
 domainButton.disabled=domainActive()||now<domain.readyAt;
 soundButton.hidden=domainButton.hidden=casterButton.hidden=!running;
 if(casterButton.textContent!==cast().name)casterButton.textContent=cast().name;
}
let prev=performance.now();function animate(now){const dt=clamp((now-prev)/1000,.001,.05);prev=now;ctx.clearRect(0,0,canvas.width,canvas.height);renderDamage(dt);renderDomain(dt,now);const active=[];for(const o of orbs){if(!mouse&&o.seen>0&&now-o.seen>lostMs()){hide(o);o.armed=false;o.fistReady=false;o.fingerLock=null;o.aim=null;if(now-o.seen>REACQUIRE_MS){o.armed=false;o.wrist=null;o.count=0;o.key='';}}const visible=!!o.target&&(mouse||running);if(visible){if(o.alpha<.01){o.x=o.target.x;o.y=o.target.y;o.vx=o.vy=0;o.charge=0;}o.charge+=dt;const ox=o.x,oy=o.y,s=1-Math.exp(-dt*21);o.x+=(o.target.x-o.x)*s;o.y+=(o.target.y-o.y)*s;const b=1-Math.exp(-dt*14);o.vx+=((o.x-ox)/dt-o.vx)*b;o.vy+=((o.y-oy)/dt-o.vy)*b;o.alpha=Math.min(1,o.alpha+dt*7);const desired=clamp(o.target.size*.65,canvas.width*.03125,canvas.width*.09375);o.radius=(o.radius||desired)+(desired-(o.radius||desired))*(1-Math.exp(-dt*8));active.push(cast().labels[kindOf(o)]+': '+o.target.name);}else{o.alpha=Math.max(0,o.alpha-dt*5);o.vx*=Math.exp(-dt*8);o.vy*=Math.exp(-dt*8);}if(o.alpha>0)glow(o,(o.radius||40)*Math.min(1,.15+o.charge/1.44),o.alpha*(.8+.2*Math.sin(now*.009)));}
 for(const o of orbs){particles(o,dt);if(o.alpha>0)drawOrb(o,(o.radius||40)*(1+.018*Math.sin(now*.009)),now/1000,dt);}if(running&&!purple.target)status.textContent=active.join(' • ')||(lastResult&&now-lastResult<3000?trackingInfo+(isSolver()?' — right: fist, then open palm. Left: raise two fingers':' — close fist then open palm to summon'):'Loading hand tracking…');renderPurple(now,dt);renderFX(dt);for(const o of orbs)sound.hum(kindOf(o),caster==='naoya'?0:o.alpha);sound.hum('purple',purple.target&&caster!=='naoya'?1:0);renderCard(dt);renderDomainTitle();updateButtons(now);requestAnimationFrame(animate);}requestAnimationFrame(animate);
if(!tracker.manualStart)start.click();
