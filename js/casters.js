// Who you are playing as. Gestures are shared; each sorcerer changes what they summon, throw and fuse, and their domain.
// colors: red = right hand, blue = left hand, purple = both hands together. tone: colours of the fused effect.
const casters={
 gojo:{name:'Gojo',title:'Satoru Gojo',technique:'Limitless',labels:{red:'Red',blue:'Blue',purple:'Hollow Purple'},
  colors:{red:'255,35,55',blue:'35,125,255',purple:'170,55,255'},
  tone:{core:'157,45,255',deep:'117,30,240',light:'213,132,255',pale:'247,224,255',smoke:'85,32,125',shade:'35,8,60'}},
 naoya:{name:'Naoya',title:'Naoya Zenin',technique:'Projection Sorcery',labels:{red:'Right frame',blue:'Left frame',purple:'24 frames'},
  colors:{red:'240,210,120',blue:'95,220,190',purple:'235,240,225'},
  tone:{core:'90,200,175',deep:'40,120,110',light:'240,215,140',pale:'255,252,235',smoke:'40,70,65',shade:'10,30,30'}},
 yuta:{name:'Yuta',title:'Yuta Okkotsu',technique:'Copy and Rika',labels:{red:'Right blade',blue:'Left blade',purple:'Pure Love'},
  colors:{red:'255,95,175',blue:'255,150,215',purple:'255,120,195'},
  tone:{core:'255,60,150',deep:'215,40,130',light:'255,150,205',pale:'255,235,246',smoke:'120,35,80',shade:'50,6,30'}},
 solver:{name:'Solver',title:'Absolute Solver',technique:'[NULL] and Hollow Purple',labels:{red:'Solver',blue:'Purple',purple:'Hollow [NULL]'},
  colors:{red:'255,232,74',blue:'176,40,240',purple:'190,90,255'},
  tone:{core:'157,45,255',deep:'117,30,240',light:'213,132,255',pale:'247,224,255',smoke:'85,32,125',shade:'35,8,60'}}
};
let caster='gojo',cardAge=9;
try{const saved=localStorage.getItem('hollow-purple-caster');if(casters[saved])caster=saved;}catch{}
const cast=who=>casters[who||caster];
function setCaster(who){
 if(!casters[who])return;
 caster=who;try{localStorage.setItem('hollow-purple-caster',who);}catch{}
 clearFusion();for(const o of [red,blue,purple]){reset(o);o.color=cast().colors[kindOf(o)];o.trail=null;o.solver=null;}
 domain.held=0;cardAge=0;
}
function nextCaster(){const all=Object.keys(casters);setCaster(all[(all.indexOf(caster)+1)%all.length]);}

// Yuta reuses the energy sprites in pink. Tinted once per sheet, when it has loaded.
const tinted=new Map();
function skin(img,who){
 if((who||caster)!=='yuta'||!img.complete||!img.naturalWidth)return img;
 let c=tinted.get(img);
 if(!c){
  c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const g=c.getContext('2d');
  g.drawImage(img,0,0);g.globalCompositeOperation='color';g.fillStyle='#ff4fa8';g.fillRect(0,0,c.width,c.height);
  g.globalCompositeOperation='screen';g.fillStyle='rgba(255,90,170,.22)';g.fillRect(0,0,c.width,c.height);
  g.globalCompositeOperation='destination-in';g.drawImage(img,0,0);tinted.set(img,c);
 }
 return c;
}
// Copies a piece of the mirrored camera picture, given in canvas coordinates.
function snapshot(x,y,w,h,scale=1){
 const c=document.createElement('canvas');c.width=Math.max(2,Math.round(w*scale));c.height=Math.max(2,Math.round(h*scale));
 if(video.readyState<2||!video.videoWidth)return c;
 const g=c.getContext('2d');g.translate(c.width,0);g.scale(-c.width/w,c.height/h);
 g.drawImage(video,canvas.width-x-w,y,w,h,0,0,w,h);return c;
}

// ---- Naoya: Projection Sorcery
const FRAME=1/24;
function filmFrame(img,x,y,w,h,angle,alpha,tint){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=alpha;
 ctx.fillStyle='#0b1110';ctx.fillRect(-w/2-6,-h/2-6,w+12,h+12);
 if(img)ctx.drawImage(img,-w/2,-h/2,w,h);
 ctx.fillStyle=`rgba(${tint},.16)`;ctx.fillRect(-w/2,-h/2,w,h);
 ctx.strokeStyle=`rgba(${tint},.95)`;ctx.lineWidth=2.5;ctx.strokeRect(-w/2-6,-h/2-6,w+12,h+12);
 ctx.restore();
}
// Held energy: snapshots of your own hand, stepped like animation frames and left behind as it moves.
function naoyaHeld(o,r,t,dt){
 const big=o===purple,w=r*(big?2.5:2),h=w*1.25,tr=o.trail||=[];
 o.trailClock=(o.trailClock||0)+dt;
 if(o.trailClock>=FRAME*2||!tr.length){o.trailClock=0;tr.unshift({img:snapshot(o.x-w/2,o.y-h/2,w,h,big?.6:.7),x:o.x,y:o.y});if(tr.length>6)tr.pop();}
 for(let i=tr.length-1;i>=0;i--){const q=tr[i],side=i%2?-1:1;filmFrame(q.img,q.x+side*i*r*.24,q.y-i*r*.1,w*(1-i*.05),h*(1-i*.05),side*i*.07+Math.sin(t*2+i)*.02,o.alpha*(1-i/7),o.color);}
 if(big){// Projection Sorcery divides one second into 24 frames, all decided in advance: this counts them off.
  const n=Math.min(24,1+Math.floor(o.charge/1.44*24));ctx.save();ctx.textAlign='center';ctx.fillStyle='#fff';ctx.shadowColor='#000';ctx.shadowBlur=8;
  ctx.font=`700 ${r*.62}px 'Zen Kaku Gothic New',system-ui,sans-serif`;ctx.fillText(n+'/24',o.x,o.y+h/2-r*.18);ctx.restore();}
}
function naoyaShot(s){
 s.img||=snapshot(s.x-s.r,s.y-s.r*1.25,s.r*2,s.r*2.5,.7);
 // Moves in whole frames, with the frames before it still visible.
 for(let i=5;i>=0;i--){const age=Math.max(0,(Math.floor(s.age/FRAME)-i)*FRAME),back=s.age-age;
  filmFrame(s.img,s.x-s.vx*back,s.y-s.vy*back,s.r*1.7,s.r*2.1,Math.sin(i*2.1)*.12,(1-i/6)*.9,casters.naoya.colors[kindOf(s.o)]);}
}
// The hit freezes a piece of the scene for one second, then it breaks like glass.
const HOLD=1,BREAK=.95;
function naoyaImpact(q){
 const all=q.o===purple,color=casters.naoya.colors[kindOf(q.o)];
 if(!q.pane){
  const v=onScreen(),w=all?v.w:q.r*4.6,h=all?v.h:q.r*5.6;
  const x=all?v.x:clamp(q.x-w/2,v.x,Math.max(v.x,v.x+v.w-w)),y=all?v.y:clamp(q.y-h/2,v.y,Math.max(v.y,v.y+v.h-h));
  const cols=all?6:4,rows=all?8:5,pts=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const e=i%cols===0||j%rows===0;pts.push([w*(i/cols+(e?0:(Math.random()-.5)*.7/cols)),h*(j/rows+(e?0:(Math.random()-.5)*.7/rows))]);}
  const shards=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;for(const t of (i+j)%2?[[a,b,c],[b,d,c]]:[[a,b,d],[a,d,c]]){
   const p=t.map(k=>pts[k]),mx=(p[0][0]+p[1][0]+p[2][0])/3,my=(p[0][1]+p[1][1]+p[2][1])/3;
   shards.push({p,mx,my,vx:(mx-w/2)*(1+Math.random()*1.6),vy:(my-h/2)*(1+Math.random())-90,spin:(Math.random()-.5)*7});}}
  q.pane={img:snapshot(x,y,w,h),x,y,w,h,shards,angle:all?0:(Math.random()-.5)*.14};
 }
 const f=q.pane,t=q.age;ctx.save();ctx.translate(f.x+f.w/2,f.y+f.h/2);ctx.rotate(f.angle);ctx.translate(-f.w/2,-f.h/2);
 if(t<HOLD){
  ctx.drawImage(f.img,0,0,f.w,f.h);ctx.fillStyle=`rgba(${color},.17)`;ctx.fillRect(0,0,f.w,f.h);
  ctx.strokeStyle=`rgba(${color},1)`;ctx.lineWidth=all?14:6;ctx.strokeRect(0,0,f.w,f.h);
  if(t<.1){ctx.fillStyle=`rgba(255,255,255,${.6*(1-t/.1)})`;ctx.fillRect(0,0,f.w,f.h);}
  if(t>HOLD*.7){ctx.globalAlpha=(t-HOLD*.7)/(HOLD*.3);ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=1.6;ctx.beginPath();for(const s of f.shards){ctx.moveTo(...s.p[0]);ctx.lineTo(...s.p[1]);ctx.lineTo(...s.p[2]);}ctx.stroke();}
 }else{
  if(!f.broken){f.broken=true;sound.shatter();}
  const u=t-HOLD;ctx.globalAlpha=Math.max(0,1-u/BREAK);
  for(const s of f.shards){ctx.save();ctx.translate(s.mx+s.vx*u,s.my+s.vy*u+620*u*u);ctx.rotate(s.spin*u);ctx.translate(-s.mx,-s.my);
   ctx.beginPath();ctx.moveTo(...s.p[0]);ctx.lineTo(...s.p[1]);ctx.lineTo(...s.p[2]);ctx.closePath();ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=1.4;ctx.stroke();ctx.clip();ctx.drawImage(f.img,0,0,f.w,f.h);ctx.restore();}
 }
 ctx.restore();
}

// ---- Yuta: katana, slash and Pure Love
function katana(g,length,glow){// drawn from the grip at 0,0 along +x
 const w=length*.026,grip=length*.2;
 g.save();g.lineJoin='round';
 if(glow){g.lineCap='round';for(const [k,a] of [[7,.07],[5,.1],[3.4,.16],[2.3,.25]]){g.strokeStyle=`rgba(${glow},${a})`;g.lineWidth=w*k;g.beginPath();g.moveTo(grip,0);g.quadraticCurveTo(length*.65,-length*.012,length*.97,-length*.05);g.stroke();}}
 g.fillStyle='#1c1620';g.fillRect(-grip*.15,-w*.75,grip*1.1,w*1.5);
 g.strokeStyle='#d9cfe0';g.lineWidth=Math.max(1,w*.28);g.beginPath();for(let i=0;i<6;i++){const x=-grip*.1+i*grip*.17;g.moveTo(x,-w*.7);g.lineTo(x+grip*.13,w*.7);g.moveTo(x+grip*.13,-w*.7);g.lineTo(x,w*.7);}g.stroke();
 g.fillStyle='#c9a24a';g.fillRect(grip*.94,-w*1.9,w*.8,w*3.8);
 const blade=g.createLinearGradient(0,-w,0,w);blade.addColorStop(0,'#8d93a6');blade.addColorStop(.45,'#f7f8ff');blade.addColorStop(1,'#ffffff');
 g.fillStyle=blade;g.beginPath();g.moveTo(grip+w*.8,-w*.8);g.quadraticCurveTo(length*.65,-length*.012-w*.8,length,-length*.062);g.quadraticCurveTo(length*.7,w*.75,grip+w*.8,w*.8);g.closePath();g.fill();
 g.restore();
}
function yutaHeld(o,r){
 const q=o.target;if(!q||q.mode!=='finger')return false;
 const a=Math.atan2(q.dy,q.dx);o.bladeAngle=o.bladeAngle==null?a:o.bladeAngle+Math.atan2(Math.sin(a-o.bladeAngle),Math.cos(a-o.bladeAngle))*.35;
 o.drawn=Math.min(1,(o.drawn||0)+.08);
 ctx.save();ctx.globalAlpha=o.alpha;ctx.translate(o.x,o.y);ctx.rotate(o.bladeAngle);const L=r*9*(.25+.75*o.drawn);ctx.translate(-L*.08,0);katana(ctx,L,o.color);ctx.restore();
 return true;
}
function yutaShot(s){
 const c=casters.yuta.colors.red,R=s.r*(2.6+s.age*3);
 if(s.o===purple){pureLove(s,1);return;}
 ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.front?-.6:Math.atan2(s.vy,s.vx));ctx.globalCompositeOperation='lighter';
 // A thin crescent: outer arc, then back along a flatter curve. w is its thickness.
 for(const [w,color] of [[1.25,`rgba(${c},.22)`],[.85,`rgba(${c},.6)`],[.42,'rgba(255,228,243,.95)']]){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(-R*.75,0,R,-1.25,1.25);ctx.quadraticCurveTo(R*(.94-w*.62),0,R*(-.75+Math.cos(1.25)),-R*Math.sin(1.25));ctx.fill();}
 ctx.restore();
}
// A beam from where it was released to where it is now. power falls from 1 to 0 as it fades.
function pureLove(s,power){
 const dx=s.x-s.ox,dy=s.y-s.oy,len=Math.hypot(dx,dy)||1,w=s.r*2.4*(.3+.7*power)*(1+.06*Math.sin(s.age*70)),t=casters.yuta.tone;
 ctx.save();ctx.translate(s.ox,s.oy);ctx.rotate(Math.atan2(dy,dx));ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,power*1.4);
 const stops=g=>{for(const [at,c] of [[0,'rgba(255,255,255,1)'],[.2,'rgba(255,250,253,.98)'],[.34,`rgba(${t.light},.85)`],[.55,`rgba(${t.core},.42)`],[1,`rgba(${t.core},0)`]])g.addColorStop(at,c);return g;};
 const half=(from,to)=>{ctx.fillStyle=stops(ctx.createLinearGradient(0,0,0,to));ctx.fillRect(0,Math.min(from,to),len,Math.abs(to-from));};
 half(0,-w);half(0,w);
 for(const [x,a] of [[0,Math.PI/2],[len,-Math.PI/2]]){ctx.fillStyle=stops(ctx.createRadialGradient(x,0,0,x,0,w));ctx.beginPath();ctx.arc(x,0,w,a,a+Math.PI);ctx.fill();}
 // Two strands of energy winding round it.
 ctx.lineJoin='round';for(let k=0;k<2;k++){ctx.strokeStyle=`rgba(${t.pale},${k?.55:.9})`;ctx.lineWidth=k?2:3.5;ctx.beginPath();const n=Math.max(8,Math.ceil(len/9));for(let i=0;i<=n;i++){const x=len*i/n,y=Math.sin(x/w*2.6-s.age*30+k*Math.PI)*w*.52;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();}
 ctx.restore();
}
// Rika, looming over you while Pure Love charges: a huge grin and claws coming out of cursed smoke. Drawn once.
let rikaArt=null;
function drawRika(){
 const c=document.createElement('canvas');c.width=800;c.height=560;const g=c.getContext('2d');g.translate(400,270);g.lineJoin='round';
 const rnd=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v);};
 const puff=(x,y,r,color,a)=>{const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,`rgba(${color},${a})`);f.addColorStop(1,`rgba(${color},0)`);g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r);};
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;puff(Math.cos(a)*215,Math.sin(a)*120,120+rnd(i)*25,'255,70,165',.3);}
 for(let i=0;i<34;i++){const a=i*2.4,d=Math.sqrt(i/34);puff(Math.cos(a)*d*225,Math.sin(a)*d*125,95+rnd(i+9)*40,'16,4,18',.62);}
 // The grin: two curves that meet at the corners, lined with long uneven teeth.
 const W=205,up=x=>-62*(x/W)**2+6,down=x=>-150*(x/W)**2+94;
 const path=()=>{g.beginPath();g.moveTo(-W,up(-W));for(let x=-W;x<=W;x+=5)g.lineTo(x,up(x));for(let x=W;x>=-W;x-=5)g.lineTo(x,down(x));g.closePath();};
 g.save();g.shadowColor='#ff4fa8';g.shadowBlur=34;path();g.fillStyle='#1a0312';g.fill();g.restore();
 g.save();path();g.clip();puff(0,50,190,'255,60,150',.75);
 const enamel=g.createLinearGradient(0,-60,0,100);enamel.addColorStop(0,'#fffaf4');enamel.addColorStop(.5,'#ead9e2');enamel.addColorStop(1,'#fff6fb');g.fillStyle=enamel;g.strokeStyle='rgba(70,10,45,.75)';g.lineWidth=2;
 for(let x=-W,i=0;x<W;i++){const w=19+rnd(i)*9,m=x+w/2,gap=Math.max(0,down(m)-up(m));
  for(const [edge,dir] of [[up,1],[down,-1]]){const L=gap*(.44+rnd(i+(dir>0?40:80))*.13);g.beginPath();g.moveTo(x,edge(x)-dir*6);g.quadraticCurveTo(x+w*.1,edge(m)+dir*L*.55,m+(rnd(i+5)-.5)*5,edge(m)+dir*L);g.quadraticCurveTo(x+w*.9,edge(m)+dir*L*.55,x+w,edge(x+w)-dir*6);g.closePath();g.fill();g.stroke();}
  x+=w;}
 g.restore();
 // Claws reaching in from both sides.
 for(const side of [-1,1])for(let i=0;i<4;i++){const x=side*(352-i*30),y=60+i*30,L=125-Math.abs(i-1.5)*16;
  g.save();g.translate(x,y);g.scale(side,1);g.rotate(.62-i*.1);const f=g.createLinearGradient(0,-60,0,L);f.addColorStop(0,'rgba(30,8,28,0)');f.addColorStop(.4,'rgba(66,28,62,.95)');f.addColorStop(1,'#ffd9ec');g.fillStyle=f;
  g.beginPath();g.moveTo(-13,-60);g.quadraticCurveTo(-19,L*.4,-4,L);g.quadraticCurveTo(15,L*.4,13,-60);g.closePath();g.fill();g.restore();}
 return c;
}
function rikaBehind(o,r){
 rikaArt||=drawRika();
 const v=onScreen(),u=clamp(o.charge/1.1,0,1),e=u*u*(3-2*u),w=Math.min(v.w*.98,r*7.5),h=w*.7,x=clamp(o.x,v.x+w*.42,v.x+v.w-w*.42);
 ctx.save();ctx.globalAlpha=e*.93;ctx.drawImage(rikaArt,x-w/2,o.y-r*.95-h*(.5+.38*e)+Math.sin(o.charge*3)*6,w,h);ctx.restore();
}

// The part of the canvas that is on screen: object-fit:cover crops the rest.
function onScreen(){const W=canvas.width,H=canvas.height,k=Math.max(stage.clientWidth/W,stage.clientHeight/H)||1,w=Math.min(W,stage.clientWidth/k),h=Math.min(H,stage.clientHeight/k);return {x:(W-w)/2,y:(H-h)/2,w,h};}
// Name card shown when you switch sorcerer.
function renderCard(dt){
 if(cardAge>2.2||domainActive())return;
 cardAge+=dt;const v=onScreen(),a=Math.min(clamp(cardAge/.2,0,1),clamp((2.2-cardAge)/.5,0,1)),px=Math.min(v.w,v.h)*.085,x=v.x+v.w/2,y=v.y+v.h*.24;
 ctx.save();ctx.globalAlpha=a;ctx.textAlign='center';ctx.shadowColor='rgba(0,0,0,.9)';ctx.shadowBlur=16;
 ctx.fillStyle='#fff';ctx.font=`700 ${px}px 'Zen Kaku Gothic New',system-ui,sans-serif`;ctx.fillText(cast().title,x,y,v.w*.9);
 ctx.fillStyle=`rgb(${cast().colors.red})`;ctx.font=`700 ${px*.55}px 'Zen Kaku Gothic New',system-ui,sans-serif`;ctx.fillText(cast().technique,x,y+px*.85,v.w*.9);ctx.restore();
}
