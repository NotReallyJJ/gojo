// Sound effects, synthesised with Web Audio so there are no audio files to load.
const sound={
 ac:null,out:null,noise:null,hums:new Map(),
 on:(()=>{try{return localStorage.getItem('hollow-purple-sound')!=='off';}catch{return true;}})(),
 // Browsers only let audio start from a tap or key press, so this is called from those.
 unlock(){
  if(!this.on)return;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!this.ac){
   const ac=this.ac=new AC();
   this.out=ac.createGain();this.out.gain.value=.5;
   const limit=ac.createDynamicsCompressor();this.out.connect(limit);limit.connect(ac.destination);
   this.noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
   const d=this.noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  }
  this.ac.resume().catch(()=>{});
 },
 toggle(){
  this.on=!this.on;
  try{localStorage.setItem('hollow-purple-sound',this.on?'on':'off');}catch{}
  if(this.on)this.unlock();else this.ac?.suspend().catch(()=>{});
 },
 get ready(){return this.on&&this.ac?.state==='running';},
 envelope(peak,attack,length){
  const g=this.ac.createGain(),t=this.ac.currentTime;
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+length);
  g.connect(this.out);return g;
 },
 tone(type,from,to,length,peak,attack=.01){
  if(!this.ready)return;
  const o=this.ac.createOscillator(),t=this.ac.currentTime;
  o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+length);
  o.connect(this.envelope(peak,attack,length));o.start();o.stop(t+length+.05);
 },
 rush(filter,from,to,length,peak,attack=.01){
  if(!this.ready)return;
  const s=this.ac.createBufferSource(),f=this.ac.createBiquadFilter(),t=this.ac.currentTime;
  s.buffer=this.noise;s.loop=true;f.type=filter;f.Q.value=1.2;
  f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+length);
  s.connect(f);f.connect(this.envelope(peak,attack,length));s.start();s.stop(t+length+.05);
 },
 // Naoya: a run of camera shutters. Yuta: steel.
 shutter(n){if(!this.ready)return;for(let i=0;i<n;i++)setTimeout(()=>{this.rush('highpass',5200,2600,.05,.3,.002);this.tone('square',1500,700,.03,.05,.002);},i*42);},
 steel(){this.rush('highpass',2500,9000,.3,.3,.04);for(const f of [2350,3170,4410])this.tone('sine',f,f*.99,.9,.05,.005);},
 // Solver: interface blips and static.
 glitch(){if(!this.ready)return;for(let i=0;i<4;i++)setTimeout(()=>this.tone('square',700+Math.random()*1500,500+Math.random()*1500,.035,.035,.002),i*45);this.rush('highpass',3000,7000,.12,.1,.004);},
 summon(kind,who){
  if(who==='solver'&&kind==='red')return this.glitch();
  if(who==='solver'&&kind==='purple'){for(let i=0;i<8;i++)setTimeout(()=>this.glitch(),i*170);this.tone('sawtooth',38,190,1.45,.3,1.2);return;}
  if(who==='naoya')return this.shutter(kind==='purple'?24:6);
  if(who==='yuta'&&kind!=='purple')this.steel();
  if(kind==='red'){this.tone('sawtooth',70,240,.8,.16,.3);this.rush('bandpass',300,1800,.8,.25,.4);}
  else if(kind==='blue'){this.tone('sine',520,110,.9,.3,.2);this.rush('bandpass',2400,260,.9,.25,.3);}
  else{for(const f of [55,82.4,110,164.8])this.tone('sawtooth',f*.7,f,1.6,.1,.9);this.rush('lowpass',200,5000,1.5,.3,1.1);}
 },
 fire(kind,who){if(who==='solver'&&kind!=='blue'){this.tone('sine',210,34,.8,.7,.01);this.rush('lowpass',4000,120,.7,.5);return;}if(who==='naoya'){this.shutter(4);this.rush('bandpass',900,5200,.22,.6);return;}if(who==='yuta'){if(kind!=='purple')return this.steel();for(const f of [110,138.6,164.8,220])this.tone('sawtooth',f,f*1.5,1.5,.13,.05);}const p=kind==='purple';this.tone('square',p?320:620,p?40:90,p?.7:.35,.14);this.rush('bandpass',3200,p?200:500,p?.8:.4,.5);},
 impact(kind,who){if(who==='solver'&&kind!=='blue'){const p=kind==='purple',L=p?4.5:1.6;this.tone('sine',p?130:90,p?22:30,p?1.4:.6,p?1:.7);this.tone('sawtooth',34,46,L,p?.4:.2,.3);this.rush('bandpass',180,p?2400:1200,L,.35,L*.8);return;}if(who==='naoya'){this.shutter(1);this.tone('sine',180,60,.25,.6,.004);return;}const p=kind==='purple';this.tone('sine',p?95:130,p?24:38,p?1.8:.7,p?1:.7);this.rush('lowpass',p?2600:1800,p?60:120,p?1.9:.7,p?.9:.55);},
 domain(){this.tone('sine',48,28,3.2,.9,.05);this.rush('highpass',300,7000,1.4,.25,1.2);for(const f of [220,277.2,329.6,415.3])this.tone('sine',f,f*1.005,6.5,.05,1.6);},
 shatter(){this.rush('highpass',6500,1200,.9,.4);for(const f of [2100,2790,3520])this.tone('triangle',f,f*.6,.7,.07);},
 // A steady hum for each held orb; level is 0 to 1 and is updated every frame.
 hum(kind,level){
  let h=this.hums.get(kind);
  if(!this.ready||(!h&&level<=0))return;
  if(!h){
   const base={red:62,blue:93,purple:41}[kind],g=this.ac.createGain(),f=this.ac.createBiquadFilter();
   g.gain.value=0;f.type='lowpass';f.frequency.value=base*6;f.connect(g);g.connect(this.out);
   for(const m of [1,1.012,2.01]){const o=this.ac.createOscillator();o.type='sawtooth';o.frequency.value=base*m;o.connect(f);o.start();}
   h={g,last:-1};this.hums.set(kind,h);
  }
  level=Math.round(level*20)/20;
  if(level!==h.last){h.last=level;h.g.gain.setTargetAtTime(level*(kind==='purple'?.13:.07),this.ac.currentTime,.08);}
 }
};
for(const e of ['pointerdown','keydown'])addEventListener(e,()=>sound.unlock());
