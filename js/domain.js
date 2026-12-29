// Domain Expansion. Each sorcerer has their own. Cross your index and middle fingers and hold, or press the Domain button.
const domain={age:-1,readyAt:0,x:0,y:0,held:0,stars:[],hole:null,LENGTH:9,HOLD_MS:350,COOLDOWN_MS:2500};
const domainActive=()=>domain.age>=0;

// True when only the index and middle fingers are up and their tips are crossed (or pressed together, which is how the
// tracker often reads crossed fingers). lm is one hand's landmarks; extended is the list of raised fingertip ids.
function crossedSign(lm,extended){
 if(extended.length!==2||extended[0]!==8||extended[1]!==12)return false;
 const W=canvas.width,H=canvas.height,kx=(lm[9].x-lm[5].x)*W,ky=(lm[9].y-lm[5].y)*H,k=kx*kx+ky*ky;
 if(k<16)return false;
 // Tip spacing measured along the knuckle line: about 1 for straight fingers, more for a peace sign, below 0 when crossed.
 const spread=((lm[12].x-lm[8].x)*W*kx+(lm[12].y-lm[8].y)*H*ky)/k;
 // The Solver holds two fingers side by side for its purple ball, so there they must really cross.
 return spread<(caster==='solver'?0:.4);
}
function expandDomain(x,y,now){
 if(domainActive()||now<domain.readyAt)return false;
 Object.assign(domain,{age:0,x,y,held:0,who:caster,art:null});
 domain.stars=Array.from({length:mobile?130:220},()=>({a:Math.random()*Math.PI*2,d:Math.random(),v:.12+Math.random()*.3,c:Math.floor(Math.random()*3)}));
 sound.domain();return true;
}
// Called once per tracker result with the hand making the sign, or null.
function watchDomainSign(hand,now){
 if(!hand){if(domain.held&&now-domain.lastSign>lostMs())domain.held=0;return;}
 domain.lastSign=now;
 if(!domain.held)domain.held=now;
 else if(now-domain.held>=domain.HOLD_MS)expandDomain(hand.x,hand.y,now);
}
function endDomain(now){domain.age=-1;domain.held=0;domain.stars=[];domain.readyAt=now+domain.COOLDOWN_MS;}
function blackHole(){
 if(domain.hole)return domain.hole;
 const c=domain.hole=document.createElement('canvas');c.width=c.height=640;const g=c.getContext('2d');g.translate(320,320);
 const halo=g.createRadialGradient(0,0,80,0,0,320);halo.addColorStop(0,'rgba(190,220,255,.75)');halo.addColorStop(.18,'rgba(110,150,255,.34)');halo.addColorStop(.5,'rgba(70,70,200,.12)');halo.addColorStop(1,'rgba(40,40,120,0)');
 g.fillStyle=halo;g.fillRect(-320,-320,640,640);
 const disc=(from,to)=>{g.save();g.rotate(-.22);g.scale(1,.2);g.lineCap='round';for(let i=0;i<26;i++){const r=118+i*6.6;g.strokeStyle=`rgba(${225-i*4},${236-i*4},255,${.62*(1-i/26)})`;g.lineWidth=5;g.beginPath();g.arc(0,0,r,from,to);g.stroke();}g.restore();};
 disc(Math.PI,Math.PI*2);
 g.fillStyle='#000';g.beginPath();g.arc(0,0,94,0,Math.PI*2);g.fill();
 g.strokeStyle='rgba(240,247,255,.95)';g.lineWidth=5;g.stroke();
 disc(0,Math.PI);
 return c;
}
// Infinite Void: stars streaming past a black hole.
function infiniteVoid(v,m,open,out,dt,t,reach){
 const cx=v.x+v.w/2,cy=v.y+v.h*.38;
 // Three brightness groups, so each group is a single stroke.
 ctx.lineCap='round';
 ['#8fa8ff','#ffffff','#c9a6ff'].forEach((color,c)=>{
  ctx.strokeStyle=color;ctx.lineWidth=1.2+c*.5;ctx.globalAlpha=(.5+c*.2)*out;ctx.beginPath();
  for(const s of domain.stars){if(s.c!==c)continue;s.d+=s.v*dt*(.4+s.d*1.6);if(s.d>1){s.d=.08;s.a=Math.random()*Math.PI*2;}
   const r=s.d*reach*.6,l=4+s.d*s.d*70*s.v*4,x=Math.cos(s.a),y=Math.sin(s.a);ctx.moveTo(cx+x*r,cy+y*r);ctx.lineTo(cx+x*(r+l),cy+y*(r+l));}
  ctx.stroke();
 });
 const size=m*(1.05+.03*Math.sin(t*1.7))*(.3+.7*open);
 ctx.globalAlpha=open*out;ctx.drawImage(blackHole(),cx-size/2,cy-size/2,size,size);
}
// Time Cell Moon Palace: a huge moon, with film frames of you circling it.
function moonPalace(v,m,open,out,dt,t){
 const cx=v.x+v.w/2,cy=v.y+v.h*.36,R=m*.3;
 if(!domain.art){
  const c=domain.art=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.translate(256,256);
  const halo=g.createRadialGradient(0,0,120,0,0,256);halo.addColorStop(0,'rgba(200,235,210,.5)');halo.addColorStop(1,'rgba(90,190,170,0)');g.fillStyle=halo;g.fillRect(-256,-256,512,512);
  const face=g.createRadialGradient(-50,-50,20,0,0,150);face.addColorStop(0,'#fffbe6');face.addColorStop(.7,'#e9dfae');face.addColorStop(1,'#b9b284');
  g.fillStyle=face;g.beginPath();g.arc(0,0,150,0,Math.PI*2);g.fill();g.clip();
  for(let i=0;i<22;i++){const a=i*2.4,d=Math.sqrt(i/22)*135,q=8+((i*37)%25);g.fillStyle='rgba(120,115,80,.22)';g.beginPath();g.arc(Math.cos(a)*d,Math.sin(a)*d,q,0,Math.PI*2);g.fill();g.fillStyle='rgba(255,252,225,.2)';g.beginPath();g.arc(Math.cos(a)*d+2,Math.sin(a)*d+3,q*.8,0,Math.PI*2);g.fill();}
  domain.frames=[];domain.frameClock=0;
 }
 // One new frame of the camera a few times a second; the ring shows the last twelve.
 domain.frameClock-=dt;if(domain.frameClock<=0){domain.frameClock=FRAME*4;domain.frames.unshift(snapshot(v.x,v.y,v.w,v.h,120/v.w));if(domain.frames.length>12)domain.frames.pop();}
 const ring=front=>{for(let i=0;i<12;i++){const a=i*Math.PI/6+Math.floor(t/FRAME/2)*.022,z=Math.sin(a);if((z>0)!==front)continue;
  const k=.72+.28*z,w=m*.17*k,h=w*Math.min(1.5,Math.max(.75,v.h/v.w)),x=cx+Math.cos(a)*m*.5,y=cy+z*m*.17+Math.cos(a)*m*.1;
  filmFrame(domain.frames[i%domain.frames.length],x,y,w,h,Math.cos(a)*.16,(.45+.55*(z+1)/2)*open*out,i%2?'240,215,140':'95,220,190');}};
 ring(false);const size=R*2*512/300*(.4+.6*open);ctx.globalAlpha=open*out;ctx.drawImage(domain.art,cx-size/2,cy-size/2,size,size);ring(true);
}
// Authentic Mutual Love: a field of planted swords under red and white ceremonial cords.
function mutualLove(v,m,open,out,dt,t){
 if(!domain.art){
  const c=domain.art=document.createElement('canvas');c.width=Math.round(v.w);c.height=Math.round(v.h);const g=c.getContext('2d'),W=c.width,H=c.height,hz=H*.56;
  const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,'rgba(38,8,30,.55)');sky.addColorStop(.52,'rgba(255,120,185,.6)');sky.addColorStop(.565,'rgba(255,226,240,.8)');sky.addColorStop(.58,'rgba(70,18,48,.85)');sky.addColorStop(1,'rgba(14,4,12,.9)');
  g.fillStyle=sky;g.fillRect(0,0,W,H);
  g.lineCap='round';for(let k=0;k<4;k++)for(let j=0;j<5;j++){g.strokeStyle=j%2?'rgba(255,248,250,.9)':'rgba(214,30,66,.9)';g.lineWidth=m*.0065;const o=(j-2)*m*.0095,x=W*(.02+k*.32),y=H*(.1+(k%2)*.1);
   g.beginPath();g.moveTo(x-W*.3,y+m*.1+o);g.bezierCurveTo(x,y-m*.16+o,x+m*.26+o,y-m*.1,x+m*.18+o,y+m*.09);g.bezierCurveTo(x+m*.1+o,y+m*.24,x-m*.06+o,y+m*.08,x+m*.09,y+o*.8);g.bezierCurveTo(x+m*.2,y-m*.08+o,x+W*.3,y-m*.02+o,x+W*.42,y+m*.08+o);g.stroke();}
  const swords=Array.from({length:46},(_,i)=>({d:(i+.5)/46,x:((i*.618)%1)*1.1-.05,a:((i*.377)%1-.5)*.5}));
  for(const s of swords){const y=hz+(H-hz)*Math.pow(s.d,1.7)*.98+4,L=m*(.07+.42*Math.pow(s.d,1.5));
   g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(s.x*W,y,L*.12,L*.025,0,0,Math.PI*2);g.fill();
   g.save();g.beginPath();g.rect(0,0,W,y);g.clip();g.translate(s.x*W,y);g.rotate(s.a);g.translate(0,-L*.78);g.rotate(Math.PI/2);katana(g,L,'');g.restore();}
 }
 ctx.globalAlpha=open*out;const s=1.03+.012*Math.sin(t*.8),w=v.w*s,h=v.h*s;ctx.drawImage(domain.art,v.x-(w-v.w)/2,v.y-(h-v.h)/2,w,h);
 // Drifting petals of cursed energy.
 ctx.fillStyle='#ffd3e8';ctx.globalAlpha=.8*open*out;ctx.beginPath();
 for(const p of domain.stars){p.d+=p.v*dt*.35;if(p.d>1)p.d=0;const x=v.x+((p.a/6.283+Math.sin(t*.7+p.a*5)*.03+1)%1)*v.w,y=v.y+v.h*(1-p.d),q=1+p.c*1.1;ctx.moveTo(x+q,y);ctx.arc(x,y,q,0,Math.PI*2);}ctx.fill();
}
const domains={
 gojo:{jp:'無量空処',en:'Infinite Void',dark:'#03030c',title:.75,draw:infiniteVoid,ring:'#dfe8ff',glow:'#6f8cff'},
 naoya:{jp:'時胞月宮殿',en:'Time Cell Moon Palace',dark:'#04100f',title:.75,draw:moonPalace,ring:'#f3e7b4',glow:'#4fc9ae'},
 yuta:{jp:'真贋相愛',en:'Authentic Mutual Love',dark:'#12040e',title:.42,draw:mutualLove,ring:'#ffd9ec',glow:'#ff4fa8'},
 solver:{jp:'[NULL]',en:'Absolute Solver',dark:'#05020c',title:.76,draw:singularity,ring:'#fff3a0',glow:'#b028f0'}
};
// Draws behind the orbs and shots, over the camera.
function renderDomain(dt,now){
 if(!domainActive())return;
 domain.age+=dt;const t=domain.age,W=canvas.width,H=canvas.height,d=domains[domain.who];
 if(t>=domain.LENGTH){endDomain(now);return;}
 const v=onScreen(),m=Math.min(v.w,v.h),reach=Math.hypot(W,H),open=1-Math.pow(1-clamp(t/.9,0,1),3),out=clamp((domain.LENGTH-t)/.8,0,1);
 if(out===1)domain.broken=false;else if(!domain.broken){domain.broken=true;sound.shatter();}
 ctx.save();
 ctx.beginPath();ctx.arc(domain.x,domain.y,Math.max(1,reach*open),0,Math.PI*2);ctx.clip();
 ctx.globalAlpha=(domain.who==='yuta'?.6:.86)*out;ctx.fillStyle=d.dark;ctx.fillRect(0,0,W,H);
 d.draw(v,m,open,out,dt,t,reach);
 ctx.restore();
 ctx.save();
 if(t<1.1){ctx.globalAlpha=1-t/1.1;ctx.strokeStyle=d.ring;ctx.lineWidth=3+14*(1-t/1.1);ctx.beginPath();ctx.arc(domain.x,domain.y,Math.max(1,reach*open),0,Math.PI*2);ctx.stroke();}
 ctx.restore();
}
// The name of the technique, then this domain's own name. Drawn last, so orbs never cover it.
function renderDomainTitle(){
 if(!domainActive())return;
 const t=domain.age,d=domains[domain.who],v=onScreen(),m=Math.min(v.w,v.h);
 ctx.save();
 const title=(jp,en,from,to)=>{
  const a=Math.min(clamp((t-from)/.25,0,1),clamp((to-t)/.4,0,1));if(a<=0)return;
  const px=m*.15,x=v.x+v.w/2,y=v.y+v.h*d.title;ctx.globalAlpha=a;ctx.textAlign='center';ctx.fillStyle='#fff';ctx.shadowColor=d.glow;ctx.shadowBlur=24;
  ctx.font=`800 ${px}px 'Shippori Mincho','Hiragino Mincho ProN','Yu Mincho','Noto Serif CJK JP','Noto Serif JP',serif`;ctx.fillText(jp,x,y,v.w*.92);
  ctx.shadowBlur=8;ctx.font=`700 ${px*.36}px 'Zen Kaku Gothic New',system-ui,sans-serif`;ctx.fillText(en,x,y+px*.62,v.w*.92);
 };
 title('領域展開','Domain Expansion',.15,1.9);title(d.jp,d.en,2,4.4);
 ctx.restore();
}
