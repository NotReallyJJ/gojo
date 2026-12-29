// Absolute Solver. Right hand: a live transform glyph (TRANSLATE, ROTATE, SCALE) that becomes a [NULL] black hole when it
// closes. Left hand: Red and Blue merging into a purple ball. Touch them together for HOLLOW [NULL].
const Y='255,232,74',V='176,40,240',MONO="'Share Tech Mono',ui-monospace,Menlo,Consolas,monospace";
const isSolver=()=>caster==='solver';
const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};

// ---- What each hand is holding. Returns undefined when the ordinary fingertip rules should decide.
function solverTarget(o,p){
 if(o===red&&p.mode==='fist'){o.fingerLock=null;const a=p.roll;return {x:p.palm.x+Math.cos(a)*p.size*.95,y:p.palm.y+Math.sin(a)*p.size*.95,size:p.size,mode:'fist',name:'[NULL]'};}
 if(o===blue&&p.pair){o.fingerLock=null;return {...p.pair,size:p.size,mode:'palm',name:'Two fingers'};}
 return undefined;
}
const isNull=o=>o===red&&o.charge>1&&(o.target?.mode==='fist'||o.target?.mode==='finger');

// ---- Sprites, each drawn once
const solverArt={};
function art(name,size,paint){
 let c=solverArt[name];
 if(!c){c=solverArt[name]=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');g.translate(size/2,size/2);paint(g,size/2);}
 return c;
}
function glyph(kind){
 return art('glyph-'+kind,320,g=>{
  const hex=(x,y,r,turn=0)=>{g.moveTo(x+r*Math.cos(turn),y+r*Math.sin(turn));for(let i=1;i<=6;i++)g.lineTo(x+r*Math.cos(turn+i*Math.PI/3),y+r*Math.sin(turn+i*Math.PI/3));};
  const lines=()=>{
   g.beginPath();
   if(kind==='loading'){for(const s of [-1,1]){g.moveTo(0,s*6);g.lineTo(-62,s*96);g.lineTo(62,s*96);g.closePath();}g.moveTo(-26,72);g.lineTo(0,42);g.lineTo(26,72);}
   else if(kind==='rotate'){g.arc(0,0,74,0,7);g.moveTo(58,0);g.arc(0,0,58,0,7);for(let i=0;i<12;i++){const a=i*Math.PI/6;g.moveTo(Math.cos(a)*78,Math.sin(a)*78);g.quadraticCurveTo(Math.cos(a+.1)*96,Math.sin(a+.1)*96,Math.cos(a+.3)*106,Math.sin(a+.3)*106);}for(let i=0;i<=3;i++){const a=i*Math.PI*2/3-Math.PI/2;g[i?'lineTo':'moveTo'](Math.cos(a)*56,Math.sin(a)*56);}hex(0,0,18);}
   else{hex(0,0,34,Math.PI/6);hex(0,0,15,Math.PI/6);
    for(let i=0;i<3;i++){const a=i*Math.PI*2/3-Math.PI/2,c=Math.cos(a),s=Math.sin(a),end=kind==='translate'?92:84;g.moveTo(c*36,s*36);g.lineTo(c*end,s*end);if(kind==='null')hex(c*102,s*102,18,Math.PI/6);}}
   g.stroke();
   if(kind==='translate'||kind==='scale')for(let i=0;i<3;i++){g.save();g.rotate(i*Math.PI*2/3);g.beginPath();if(kind==='translate'){g.moveTo(0,-124);g.lineTo(17,-90);g.lineTo(-17,-90);g.closePath();}else g.rect(-13,-110,26,26);g.fill();g.restore();}
  };
  g.lineJoin=g.lineCap='round';g.strokeStyle=g.fillStyle=`rgb(${Y})`;g.shadowColor=`rgba(${Y},1)`;g.shadowBlur=26;g.lineWidth=11;lines();
  g.shadowBlur=0;g.strokeStyle=g.fillStyle='#fffbd0';g.lineWidth=4;lines();
 });
}
// A black hole: glow, far side of the disc, dark core, photon ring, then the near side of the disc.
function hole(hollow){
 return art(hollow?'hollow':'null',720,g=>{
  const soft=(x,y,rx,ry,stops)=>{g.save();g.translate(x,y);g.scale(1,ry/rx);const f=g.createRadialGradient(0,0,0,0,0,rx);for(const [at,c] of stops)f.addColorStop(at,c);g.fillStyle=f;g.fillRect(-rx,-rx,rx*2,rx*2);g.restore();};
  const R=104,main=hollow?V:Y;
  const halo=g.createRadialGradient(0,0,R*.9,0,0,350);halo.addColorStop(0,'rgba(255,255,255,.95)');halo.addColorStop(.1,`rgba(${main},.7)`);halo.addColorStop(.35,`rgba(${main},.2)`);halo.addColorStop(1,`rgba(${main},0)`);g.fillStyle=halo;g.fillRect(-360,-360,720,720);
  const blade=(near)=>{g.save();g.rotate(-.27);g.beginPath();g.rect(-360,near?0:-360,720,360);g.clip();g.globalCompositeOperation='lighter';
   soft(0,near?6:-6,350,66,[[0,`rgba(${Y},.75)`],[.45,`rgba(${Y},.5)`],[.8,`rgba(${Y},.14)`],[1,`rgba(${Y},0)`]]);
   soft(0,near?6:-6,310,30,[[0,'rgba(255,253,225,1)'],[.5,'rgba(255,248,190,.9)'],[.85,`rgba(${Y},.3)`],[1,`rgba(${Y},0)`]]);
   g.restore();};
  if(hollow){g.save();g.globalCompositeOperation='lighter';for(const a of [-2.25,.9]){g.save();g.rotate(a);soft(R*1.35,0,215,92,[[0,'rgba(236,150,255,.95)'],[.25,`rgba(${V},.8)`],[.6,`rgba(${V},.28)`],[1,`rgba(${V},0)`]]);g.restore();}g.restore();}
  blade(false);
  const core=g.createRadialGradient(0,-R*.3,0,0,0,R);core.addColorStop(0,'#000');core.addColorStop(.62,'#020104');core.addColorStop(1,hollow?'#4a1390':'#1c1704');g.fillStyle=core;g.beginPath();g.arc(0,0,R,0,Math.PI*2);g.fill();
  g.strokeStyle='#fff';g.shadowColor=hollow?`rgb(${V})`:'#fff6b0';g.shadowBlur=26;g.lineWidth=15;g.beginPath();g.arc(0,0,R,0,Math.PI*2);g.stroke();g.shadowBlur=0;
  blade(true);
 });
}
function purpleBall(){
 return art('ball',360,g=>{
  const f=g.createRadialGradient(0,0,0,0,0,180);for(const [at,c] of [[0,'#fff'],[.13,'#fff'],[.24,'#ffc4ff'],[.36,'rgba(214,62,250,.98)'],[.56,'rgba(158,24,214,.95)'],[.64,'rgba(150,30,225,.45)'],[1,'rgba(120,20,220,0)']])f.addColorStop(at,c);
  g.fillStyle=f;g.fillRect(-180,-180,360,360);g.strokeStyle='rgba(255,170,255,.14)';g.lineWidth=1.5;for(let i=0;i<7;i++){g.beginPath();g.ellipse(0,0,46+i*8,40+i*8.6,i*.5,0,Math.PI*2);g.stroke();}
 });
}
const sprite=(img,x,y,size,angle=0,alpha=1)=>{ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=alpha;ctx.drawImage(img,-size/2,-size/2,size,size);ctx.restore();};

// ---- Bends the camera picture around a point, as light bends round a mass. inner is the radius where it is strongest.
const lensBuffer=document.createElement('canvas');
let lensAt=0,framePace=16;// recent milliseconds per frame; slow devices get fewer steps
function lens(x,y,inner,outer,steps){
 if(domainActive()||video.readyState<2||!video.videoWidth||inner<4)return;
 const at=performance.now(),gap=at-lensAt;lensAt=at;if(gap>5&&gap<250)framePace+=(gap-framePace)*.08;if(framePace>30)steps=Math.ceil(steps*.45);
 const n=Math.round(Math.min(520,outer*1.3)),g=lensBuffer.getContext('2d');
 if(lensBuffer.width!==n)lensBuffer.width=lensBuffer.height=n;
 g.setTransform(-n/(2*outer),0,0,n/(2*outer),n/2,n/2);g.drawImage(video,-(canvas.width-x),-y,canvas.width,canvas.height);
 g.setTransform(1,0,0,1,0,0);
 ctx.save();
 for(let i=0;i<steps;i++){// nested circles, each a little more magnified than the one around it; the outermost is the plain picture
  const u=(i+1)/steps,r=outer+(inner-outer)*u,m=1+1.5*u*u*u;
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();ctx.drawImage(lensBuffer,x-outer*m,y-outer*m,2*outer*m,2*outer*m);
 }
 ctx.restore();
}
// Bright flecks spiralling in towards a point. seed keeps each caller's flecks separate.
function infall(x,y,r,t,count,color,seed=0){
 ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';ctx.strokeStyle=color;ctx.lineCap='round';ctx.lineWidth=Math.max(1.4,r*.035);ctx.globalAlpha=.85;ctx.beginPath();
 for(let i=0;i<count;i++){const k=i*.618+seed,life=(t*(.55+(k%1)*.5)+k)%1,d=r*(3.4-2.5*life),a=k*17+life*life*4.5,l=.05+.13*life;ctx.moveTo(Math.cos(a)*d,Math.sin(a)*d*.75);ctx.lineTo(Math.cos(a+l)*d*.94,Math.sin(a+l)*d*.94*.75);}
 ctx.stroke();ctx.restore();
}

// ---- Readouts: a line from the object to a title and two rows of data, typed out and glitching when they change
const readout={title:'',since:0,x:0,y:0};
const NOISE='0123456789ABCDEF#<>/_?!%$';
const scramble=(s,p)=>[...s].map(c=>c!==' '&&Math.random()<p?NOISE[Math.floor(Math.random()*NOISE.length)]:c).join('');
function callout(x,y,r,title,rows,now,unstable=0){
 if(cardAge<1.9&&!domainActive())return;// the name card is on screen
 const v=onScreen(),m=Math.min(v.w,v.h),px=Math.max(17,m*.052);
 if(title!==readout.title){readout.title=title;readout.since=now;if(running)sound.glitch();}
 const age=(now-readout.since)/1000,noise=Math.max(unstable,clamp(.9-age*2.2,0,1)),typed=title.slice(0,Math.ceil(age*26));
 ctx.save();ctx.font=`600 ${px}px ${MONO}`;
 let w=Math.max(ctx.measureText(title+'_').width,px*4.6);ctx.font=`500 ${px*.62}px ${MONO}`;w=Math.max(w,...rows.map(row=>ctx.measureText(row).width))*1.03;
 const flip=x+r*1.1+w>v.x+v.w-6;
 const bx=clamp(flip?x-r*1.1-w:x+r*1.1,v.x+8,v.x+v.w-w-8),by=clamp(y-r*2.6,v.y+px*2+58,v.y+v.h-px*3),edge=flip?bx+w:bx;
 ctx.strokeStyle='#fff6a8';ctx.shadowColor=`rgba(${Y},.9)`;ctx.shadowBlur=mobile?0:8;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+(flip?-1:1)*r*.35,y-r*.45);ctx.lineTo(edge,by);ctx.lineTo(flip?bx:bx+w,by);ctx.stroke();
 const text=()=>{ctx.fillStyle='#fff8b8';ctx.font=`600 ${px}px ${MONO}`;ctx.fillText(scramble(typed,noise*.3)+(now%700<420?'_':''),bx+2,by-px*.28);ctx.font=`500 ${px*.62}px ${MONO}`;rows.forEach((row,i)=>ctx.fillText(scramble(row,noise),bx+2,by+px*(.8+i*.72)));};
 // While it is unstable the block is cut into strips that slip sideways.
 if(noise>.05){const top=by-px*1.3,h=px*3.3,n=7;for(let i=0;i<n;i++){ctx.save();ctx.beginPath();ctx.rect(v.x,top+h*i/n,v.w,h/n+.5);ctx.clip();ctx.translate((Math.random()-.5)*px*1.5*noise*(Math.random()<.55?1:0),0);text();ctx.restore();}}
 else text();
 ctx.restore();
}
const signed=(n,d)=>(n<0?'-':'+')+Math.abs(n).toFixed(d);

// ---- Right hand
function solverHand(o,r,t,dt,now){
 const h=o.hand;if(!h)return;
 const s=o.solver||={x:h.palm.x,y:h.palm.y,roll:h.roll,size:h.size,move:0,turn:0,grow:0,mode:'translate',spin:0,since:0,null:0};
 // Which kind of motion is strongest right now decides the mode, with a little stickiness so it does not flicker.
 const turnBy=Math.atan2(Math.sin(h.roll-(s.lastRoll??h.roll)),Math.cos(h.roll-(s.lastRoll??h.roll)));
 const k=1-Math.exp(-dt*7),rate=(a,b)=>Math.min(6,Math.abs(a-(b??a))/dt/h.size);// hand sizes per second
 s.move+=(rate(h.palm.x,s.lastX)+rate(h.palm.y,s.lastY)-s.move)*k;s.turn+=(Math.abs(turnBy)/dt*1.5-s.turn)*k;s.grow+=(rate(h.size,s.lastSize)*2.6-s.grow)*k;
 s.lastX=h.palm.x;s.lastY=h.palm.y;s.lastRoll=h.roll;s.lastSize=h.size;
 const best=s.turn>s.move&&s.turn>s.grow?'rotate':s.grow>s.move?'scale':'translate',strength={translate:s.move,rotate:s.turn,scale:s.grow};
 if(best!==s.mode&&strength[best]>.35&&strength[best]>strength[s.mode]*1.3&&t-s.since>.45){s.mode=best;s.since=t;}
 const nulled=isNull(o);s.null=clamp(s.null+(nulled?dt*4:-dt*5),0,1);s.spin+=dt*(s.mode==='rotate'?2.4:.25)+turnBy;
 const loading=o.charge<1,kind=loading?'loading':nulled?'null':s.mode,pop=ease(o.charge*4),flicker=loading&&Math.random()<.25?.45:1;
 const back=h.size*2.3*pop,angle=h.roll+Math.PI/2+(kind==='rotate'?s.spin:0);
 ctx.save();ctx.globalCompositeOperation='lighter';sprite(glyph(kind),h.palm.x,h.palm.y,back,angle,.95*o.alpha*flicker);ctx.restore();
 let x=o.x,y=o.y,R=r;
 if(s.null>0){
  const e=ease(s.null);R=r*1.15*e;
  lens(x,y,R,R*4,16);infall(x,y,R,t,22,'#fff3b0');sprite(hole(false),x,y,R*2*720/208,Math.sin(t*1.3)*.05,o.alpha);
 }
 if(s.null<1){x=nulled?x:h.reach.x;y=nulled?y:h.reach.y;ctx.save();ctx.globalCompositeOperation='lighter';sprite(glyph(kind),x,y,h.size*1.35*pop*(1-s.null),kind==='rotate'?-s.spin*1.3:0,o.alpha*flicker);ctx.restore();}
 const deg=a=>((a*180/Math.PI%360)+360)%360;
 const rows={
  loading:['|'.repeat(Math.floor(o.charge*14)).padEnd(14,'.'),Math.min(99,Math.floor(o.charge*100))+'%'],
  translate:[`X${signed((h.palm.x-s.x)/canvas.width,3)} Y${signed((s.y-h.palm.y)/canvas.height,3)}`,`Z${signed(h.size/s.size-1,3)}`],
  rotate:[`Y${deg(h.roll+Math.PI/2).toFixed(2).padStart(6,'0')}`,`X${deg(s.spin).toFixed(2).padStart(6,'0')}`],
  scale:[`XYZ x${(h.size/s.size).toFixed(3)}`,Math.round(h.size/s.size*100)+'%'],
  null:['SIZE 0.0000',now%2600<700?'MASS #ERR!':'MASS 9.9e99']}[kind];
 // While both hands hold something, one readout is enough; it belongs to this hand.
 callout(x,y,Math.max(R,h.size*.45),{loading:'LOADING...',translate:'TRANSLATE',rotate:'ROTATE',scale:'SCALE',null:'[NULL]'}[kind],rows,now);
}
// ---- Left hand: a blue and a red spark spiral together into the purple ball
function solverBall(o,r,t){
 const u=clamp(o.charge/1.1,0,1),size=r*4.4;
 if(u<1){const d=r*1.7*(1-ease(u)),a=u*7;ctx.save();ctx.globalCompositeOperation='lighter';for(const [s,c] of [[1,'40,215,255'],[-1,'255,50,40']]){const x=o.x+Math.cos(a)*d*s,y=o.y+Math.sin(a)*d*s,f=ctx.createRadialGradient(x,y,0,x,y,r*.9);f.addColorStop(0,'#fff');f.addColorStop(.25,`rgba(${c},1)`);f.addColorStop(1,`rgba(${c},0)`);ctx.globalAlpha=o.alpha*(1-ease((u-.75)*4));ctx.fillStyle=f;ctx.fillRect(x-r,y-r,2*r,2*r);}ctx.restore();}
 const b=ease((u-.6)/.4);if(b>0)sprite(purpleBall(),o.x,o.y,size*b*(1+.03*Math.sin(t*9)),t*.8,o.alpha);
 infall(o.x,o.y,r*1.1,t*.8,12,'#e9a8ff',.3);
}
function solverHeld(o,r,t,dt){
 const now=performance.now();
 if(o===red)solverHand(o,r,t,dt,now);else if(o===blue)solverBall(o,r,t);else solverFused(o,r,t,now);
}
// ---- Both together: two objects in one space
function solverFused(o,r,t,now){
 const u=clamp(o.charge/1.44,0,1),R=r*(u<1?.5+.1*Math.sin(t*40)*u:.62+.22*ease((o.charge-1.44)*3));
 lens(o.x,o.y,R,R*4.2,20);
 if(u<1){const d=r*(1-ease(u*1.6))*1.1;sprite(purpleBall(),o.x-d,o.y,r*3*(1-u*.6),t*6,1-u*.75);
  ctx.save();ctx.translate(o.x,o.y);ctx.globalCompositeOperation='lighter';ctx.lineWidth=2.2;for(const [c,n] of [[`rgb(${Y})`,1],['#fff',2],[`rgb(${V})`,3]]){ctx.strokeStyle=c;ctx.beginPath();for(let i=0;i<14;i++){const a=(i*2.4+n)*(1+Math.floor(t*14)*.37),q=r*(.8+((i*.37+t*3+n*.3)%1)*4*u);ctx.moveTo(Math.cos(a)*q,Math.sin(a)*q);ctx.lineTo(Math.cos(a)*(q+r*.35),Math.sin(a)*(q+r*.35));}ctx.stroke();}ctx.restore();}
 infall(o.x,o.y,R*1.2,t*1.3,34,'#f1c4ff',.1);sprite(hole(u>.35),o.x,o.y,R*2*720/208,Math.sin(t*2)*.08,1);
 const flash=(o.charge-1.44)/.35;if(flash>0&&flash<1){ctx.save();ctx.globalAlpha=(1-flash)*.6;ctx.fillStyle='#fbeaff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore();}
 if(u<1)callout(o.x,o.y,R*1.6,'ERROR',['2 OBJECTS / 1 SPACE','MASS '+Math.floor(Math.random()*1e6)],now,.28);
 else callout(o.x,o.y,R*1.6,'HOLLOW [NULL]',['TYPE ????????','MASS 9.9e999'],now);
}
// ---- Thrown
function solverShot(s,now){
 const r=s.r,t=now/1000;
 if(s.o===blue){sprite(purpleBall(),s.x,s.y,r*4.4,t*4);infall(s.x,s.y,r,t,14,'#e9a8ff');return;}
 const big=s.o===purple,R=r*(big?.85:1.1);lens(s.x,s.y,R,R*4,12);infall(s.x,s.y,R,t*2,24,big?'#f1c4ff':'#fff3b0');sprite(hole(big),s.x,s.y,R*2*720/208,t*.6);
}
const NULL_LIFE=1.7,HOLLOW_LIFE=4.6;
const solverLife=q=>q.o===purple?HOLLOW_LIFE:NULL_LIFE;
// Where it lands it opens up, pulls the scene in, then collapses to nothing.
function solverImpact(q,now){
 const big=q.o===purple,t=q.age,L=solverLife(q),v=onScreen(),m=Math.min(v.w,v.h),drift=big?ease(t/1.1):0;
 const x=q.x+(v.x+v.w/2-q.x)*drift,y=q.y+(v.y+v.h*.42-q.y)*drift,close=1-ease((t-(L-.45))/.45);
 const R=(big?q.r*.8+(m*.15-q.r*.8)*ease(t/1.2):q.r*(.7+1.1*ease(t/.4)))*close*(1+.02*Math.sin(t*23));
 lens(x,y,R,R*4.4,big?26:16);
 if(big){ctx.save();ctx.globalAlpha=.34*ease(t*2)*close;ctx.fillStyle='#1a0640';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore();}
 if(big){// light rings bent round it, and debris thrown out before it falls back
  ctx.save();ctx.translate(x,y);ctx.globalCompositeOperation='lighter';
  for(let i=0;i<6;i++){ctx.globalAlpha=(.5-i*.065)*close;ctx.strokeStyle=i%2?'#ffe98a':'#f0c8ff';ctx.lineWidth=2.4;ctx.beginPath();ctx.ellipse(0,0,R*(1.45+i*.24+.05*Math.sin(t*5+i)),R*(1.4+i*.22),-.2,0,Math.PI*2);ctx.stroke();}
  ctx.lineCap='round';ctx.lineWidth=2.6;for(const [k,c] of ['#fff','#ffe95a','#d58bff'].entries()){ctx.strokeStyle=c;ctx.globalAlpha=.9*close;ctx.beginPath();
   for(let i=k;i<q.sparks.length*2;i+=3){const p=q.sparks[i%q.sparks.length],a=p.a+i*.13+t*.25,far=m*(.3+p.v/420*.7),out=far*(1-Math.exp(-t*3.2))*(1-ease((t-1.5)/2.8)*.86),l=10+46*Math.exp(-t*2.4);ctx.moveTo(Math.cos(a)*(R+out),Math.sin(a)*(R+out));ctx.lineTo(Math.cos(a)*(R+out+l),Math.sin(a)*(R+out+l));}ctx.stroke();}
  ctx.restore();
 }
 infall(x,y,R*1.25,t*1.4,big?46:24,big?'#f1c4ff':'#fff3b0',.2);sprite(hole(big),x,y,R*2*720/208,Math.sin(t*1.1)*.06);
 if(big){
  const f=t<.4?.85*(1-t/.4):t>L-.2?.5*(1-(L-t)/.2):0;if(f>0){ctx.save();ctx.globalAlpha=f;ctx.fillStyle='#fbeaff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore();}
  if(t>.35&&close>.5)callout(x,y,R*1.1,'HOLLOW [NULL]',['TYPE ????????','MASS 9.9e999'],now,t>L-1.2?.5:0);
 }
}
// ---- Domain: space folded into a singularity
function singularity(v,m,open,out,dt,t){
 const cx=v.x+v.w/2,cy=v.y+v.h*.4,R=m*.17*open,pull=(x,y)=>{const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy)||1,k=Math.max(0,1-(R*2.6/(d+R*1.3))**2),a=.9*Math.exp(-d/(m*.42));return [cx+(dx*Math.cos(a)-dy*Math.sin(a))*k,cy+(dx*Math.sin(a)+dy*Math.cos(a))*k];};
 const gap=m/7,shift=(t*gap*.35)%gap;ctx.lineWidth=1.6;
 for(const [across,color] of [[true,'#cdbcff'],[false,'#8d6cff']]){ctx.strokeStyle=color;ctx.globalAlpha=.55*open*out;ctx.beginPath();const far=across?v.h:v.w,long=across?v.w:v.h;
  for(let p=-gap*2+shift;p<far+gap*2;p+=gap)for(let i=0;i<=26;i++){const q=long*(i/26*1.3-.15),[x,y]=across?pull(v.x+q,v.y+p):pull(v.x+p,v.y+q);i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();}
 ctx.save();ctx.globalCompositeOperation='lighter';sprite(glyph('null'),cx,cy,m*1.5*open,t*.22,.5*out*open);sprite(glyph('rotate'),cx,cy,m*1.02*open,-t*.5,.3*out*open);ctx.restore();
 infall(cx,cy,R*1.4,t,60,'#fff3b0');sprite(hole(true),cx,cy,R*2*720/208,Math.sin(t)*.05,out*open);
}
