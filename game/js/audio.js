// Sound: the song in one or two stems, a clock you can trust, and a few soft sounds of motion.
import{clamp}from'./song.js';
const lerpE=(a,b,t)=>a*Math.pow(b/a,Math.max(0,Math.min(1,t)));
export class Sound{
  constructor(){this.t=-3;this.playing=false;this.fake=false}
  ensure(){if(this.ctx)return this.ctx;const C=window.AudioContext||window.webkitAudioContext;this.ctx=new C({latencyHint:'interactive'});const c=this.ctx;
    this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=20000;this.lp.Q.value=.4;this.master=c.createGain();this.master.gain.value=.9;this.pre=c.createGain();this.lp.connect(this.pre);this.pre.connect(this.master);this.master.connect(c.destination);this.gB=c.createGain();this.gL=c.createGain();this.hp=c.createBiquadFilter();this.hp.type='highpass';this.hp.frequency.value=8;this.hp.Q.value=.5;this.hp.connect(this.lp);this.gB.connect(this.hp);this.gL.connect(this.lp);
    this.gD=c.createGain();this.gD.connect(this.hp);this.gS=c.createGain();{const dl=c.createDelay(.1),a=c.createGain(),b=c.createGain(),m=c.createChannelMerger(2);dl.delayTime.value=.013;this.gS.connect(a);this.gS.connect(dl);dl.connect(b);a.connect(m,0,0);b.connect(m,0,1);m.connect(this.lp)}   // the bright layer sits wide
    this.an=c.createAnalyser();this.an.fftSize=2048;this.an.smoothingTimeConstant=.62;this.an.minDecibels=-78;this.an.maxDecibels=-22;this.lp.connect(this.an);this.fd=new Uint8Array(this.an.frequencyBinCount);this.fxg=c.createGain();this.fxg.gain.value=.5;this.fxg.connect(this.master);this.sfx={};
    const sr=c.sampleRate,mk=(d,f)=>{const b=c.createBuffer(2,Math.ceil(d*sr),sr);for(let ch=0;ch<2;ch++){const x=b.getChannelData(ch);f(x,ch)}return b};
    const noise=(x,env,fc0,fc1)=>{let l=0,h=0;for(let i=0;i<x.length;i++){const u=i/x.length,k=1-Math.exp(-2*Math.PI*(fc0+(fc1-fc0)*u)/sr),k2=1-Math.exp(-2*Math.PI*(fc0*.35+(fc1-fc0)*u*.35)/sr),n=Math.random()*2-1;l+=(n-l)*k;h+=(l-h)*k2;x[i]=(l-h)*env(u)}};
    this.sfx.dash=mk(.26,x=>noise(x,u=>Math.sin(Math.PI*Math.min(1,u*3.2))**1*(1-u)**2.4*.9+.0,1400,5200));
    this.sfx.leap=mk(.55,x=>noise(x,u=>Math.min(1,u*9)*(1-u)**2*.9,700,4200));
    this.sfx.land=mk(.4,(x,ch)=>{noise(x,u=>(1-u)**6*.5,2200,500);let p=0;for(let i=0;i<x.length;i++){const t=i/sr;p+=2*Math.PI*(52+70*Math.exp(-t*26))/sr;x[i]+=Math.sin(p)*Math.exp(-t*13)*.5}});
    this.sfx.pull=mk(.34,x=>noise(x,u=>Math.sin(Math.PI*Math.min(1,u*1.6))**1.5*(1-u)**1.2,900,7600));
    this.sfx.drop=mk(.42,(x,ch)=>{let p=0;for(let i=0;i<x.length;i++){const t=i/sr;p+=2*Math.PI*(880*Math.exp(-t*22)+150)/sr;x[i]=Math.sin(p)*Math.exp(-t*12)*Math.min(1,t/.002)*.45+Math.sin(p*2.01+ch)*Math.exp(-t*24)*.12}});
    { // wind, always there, rising with speed
      const b=mk(3,(x,ch)=>{let a=0,q=0;for(let i=0;i<x.length;i++){a+=(Math.random()*2-1-a)*.30;q+=(a-q)*.02;x[i]=a-q}const f=Math.floor(.2*sr);for(let i=0;i<f;i++){const u=i/f;x[i]=x[i]*u+x[x.length-f+i]*(1-u)}});this.wn=c.createBufferSource();this.wn.buffer=b;this.wn.loop=true;this.wn.loopEnd=2.8;this.wf=c.createBiquadFilter();this.wf.type='bandpass';this.wf.frequency.value=500;this.wf.Q.value=.5;this.wg=c.createGain();this.wg.gain.value=0;this.wn.connect(this.wf);this.wf.connect(this.wg);this.wg.connect(this.master);this.wn.start()}
    // a glass bell at C5; every catch rings one note of the chord that is sounding
    this.sfx.glass=mk(1.5,(x,ch)=>{const f=523.251;for(let i=0;i<x.length;i++){const t=i/sr;x[i]=(Math.sin(2*Math.PI*f*t+1.4*Math.exp(-t*9)*Math.sin(2*Math.PI*f*2*t+ch*.3))*Math.exp(-t*4.4)*.34+Math.sin(2*Math.PI*f*3.01*t)*Math.exp(-t*9)*.09+Math.sin(2*Math.PI*f*.5*t)*Math.exp(-t*6)*.10)*Math.min(1,t/.003)*Math.min(1,(1.5-t)*8)}});
    // the record itself: a breath of light rising in the grooves, and the surface of old vinyl
    this.sfx.swell=mk(2.6,(x,ch)=>{let a=0,b=0;for(let i=0;i<x.length;i++){const t=i/sr,u=t/2.6,e=Math.pow(u,1.7)*Math.min(1,(1-u)*7);a+=(Math.random()*2-1-a)*(.02+.10*u);b+=(a-b)*.004;x[i]=(a-b)*e*.75+(Math.sin(2*Math.PI*(65.4+ch*.35)*t)*.16+Math.sin(2*Math.PI*(98.1-ch*.4)*t)*.10+Math.sin(2*Math.PI*(196.2+ch*.5)*t+2*Math.sin(t*1.3))*.035*u)*e}});
    this.sfx.rise=mk(2.4,(x,ch)=>{let a=0,b=0,p=0;for(let i=0;i<x.length;i++){const t=i/sr,u=t/2.4,e=Math.sin(Math.PI*Math.min(1,u*1.5)/2)*Math.pow(1-u,1.1);const k=.03+.30*Math.sin(Math.PI*Math.min(1,u*1.2));a+=(Math.random()*2-1-a)*k;b+=(a-b)*.012;p+=2*Math.PI*(48+46*u)/sr;x[i]=(a-b)*e*.62+Math.sin(p+ch*.2)*e*.26}});
    {const b=mk(4,(x,ch)=>{let l=0;for(let i=0;i<x.length;i++){l+=(Math.random()*2-1-l)*.18;x[i]=l*.020;}for(let k=0;k<46;k++){const at=Math.floor(Math.random()*(x.length-900)),g=.03+.22*Math.random()**5,f=1400+3200*Math.random();for(let i=0;i<500;i++)x[at+i]+=Math.sin(2*Math.PI*f*i/sr)*Math.exp(-i/40)*g*(Math.random()<.5?1:.6)}});this.cn=c.createBufferSource();this.cn.buffer=b;this.cn.loop=true;this.cg=c.createGain();this.cg.gain.value=0;this.cn.connect(this.cg);this.cg.connect(this.master);this.cn.start()}
    // a string that is touched but not held; the needle across the grooves; the whole record thrown backwards
    this.sfx.mute=mk(.16,x=>{let l=0,p=0;for(let i=0;i<x.length;i++){const t=i/sr;l+=(Math.random()*2-1-l)*.10;p+=2*Math.PI*(150-300*t)/sr;x[i]=(l*1.2+Math.sin(p)*.35)*Math.exp(-t*38)*Math.min(1,t/.001)}});
    this.sfx.scratch=mk(.34,x=>{let b=0,q=0;for(let i=0;i<x.length;i++){const t=i/sr,u=t/.34,f=700+2600*Math.abs(Math.sin(u*9.5));const k=1-Math.exp(-2*Math.PI*f/sr);const n=Math.random()*2-1;b+=(n-b)*k;q+=(b-q)*k*.4;x[i]=(b-q)*(1-u)*Math.min(1,t/.003)*.8}});
    this.sfx.spin=mk(1.2,x=>{let b=0,q=0,p=0;for(let i=0;i<x.length;i++){const t=i/sr,u=t/1.2,sp=Math.sin(Math.PI*Math.min(1,u*1.06))**.8,f=300+3600*sp,k=1-Math.exp(-2*Math.PI*f/sr),n=Math.random()*2-1;b+=(n-b)*k;q+=(b-q)*k*.35;p+=2*Math.PI*(70+520*sp)/sr;x[i]=((b-q)*.55+(Math.sin(p)+.5*Math.sin(p*2.7+1))*.13)*sp*(.75+.25*Math.sin(t*60))}});
    this.sfx.pearl=mk(.7,(x,ch)=>{for(let i=0;i<x.length;i++){const t=i/sr;x[i]=(Math.sin(2*Math.PI*2349*t)*Math.exp(-t*9)*.10+Math.sin(2*Math.PI*3520*t+ch)*Math.exp(-t*13)*.06+Math.sin(2*Math.PI*5274*t)*Math.exp(-t*20)*.03)*Math.min(1,t/.002)}});return c}
  play(n,g=1,rate=1,pan=0){if(!this.ctx||this.fake)return;const c=this.ctx,s=c.createBufferSource(),v=c.createGain();s.buffer=this.sfx[n];s.playbackRate.value=rate;v.gain.value=g;s.connect(v);if(c.createStereoPanner&&pan){const p=c.createStereoPanner();p.pan.value=pan;v.connect(p);p.connect(this.fxg)}else v.connect(this.fxg);s.start()}
  crackle(g){if(this.cg)this.cg.gain.setTargetAtTime(g,this.ctx.currentTime,.4)}
  // parts: {bed, dl (drums left, melody right), shine} or {bed} alone for a song of your own
  load(parts,trim=0){this.stop();this.parts=parts;this.trim=trim;this.layers=!!parts.dl}
  note(m,g,pan=0){this.play('glass',g,2**((m-72)/12),pan)}
  // from: song time to start at (may be negative: silence first)
  start(from){this.t=from;this.playing=true;if(this.fake)return;const c=this.ctx;c.resume();const at=c.currentTime+.06;this.zero=at-from;this.src=[];for(const[b,g]of[[this.parts.bed,this.gB],[this.parts.dl,null],[this.parts.shine,this.gS],[this.parts.lead,this.gL]]){if(!b)continue;const s=c.createBufferSource();s.buffer=b;if(g)s.connect(g);else{const k=c.createChannelSplitter(2);s.connect(k);k.connect(this.gD,0);k.connect(this.gL,1)}const o=from+this.trim;if(o<0)s.start(at-o);else s.start(at,o);this.src.push(s)}this.gL.gain.value=1;this.gD.gain.value=1;this.gB.gain.value=1;this.gS.gain.value=0;this.hp.frequency.value=8;this.lp.frequency.value=20000;this.hold=0;this.pre.gain.cancelScheduledValues(0);this.pre.gain.value=1;this.sg=null}
  stop(){for(const s of this.src||[])try{s.stop()}catch(e){}this.src=[];this.playing=false}
  pause(){this.playing=false;this.ctx?.suspend()}
  resume(){this.playing=true;this.ctx?.resume()}
  get latency(){const c=this.ctx;return clamp((c.outputLatency||0)||(c.baseLatency||0)*1.5,0,.35)}
  // the audio clock moves in steps; glide between them
  tick(dt){if(!this.playing)return this.t;this.t+=dt;if(this.fake)return this.t;const raw=this.ctx.currentTime-this.zero-this.latency,e=raw-this.t;if(this.ctx.state!=='running'){this.t-=dt;return this.t}if(Math.abs(e)>.08)this.t=raw;else this.t+=e*Math.min(1,dt*5);return this.t}
  wind(speed,air){if(this.fake||!this.ctx)return;const n=this.ctx.currentTime;this.wg.gain.setTargetAtTime(this.playing?.020+.085*speed*speed+.05*air*speed:0,n,.12);this.wf.frequency.setTargetAtTime(380+900*speed+700*air,n,.15)}
  // The voice is yours. While you are with it, it sings; when you lose it, it is gone from the song until the next light. When your own light is nearly out, everything sinks under water
  mix(run,t){if(this.fake||!this.ctx)return;const n=this.ctx.currentTime;if(n-(this.mt||0)<.03)return;this.mt=n;const set=(p,v,k=.09)=>p.setTargetAtTime(v,n,k),f=clamp(run.flowS,0,1),q=run.sing;
    if(q!==this.sg||n-(this.sgT||0)>.3){this.sg=q;this.sgT=n;set(this.gL.gain,(this.layers?.95+.15*f:1)*q,q>.5?.022:.035)}
    if(this.layers){set(this.gS.gain,clamp((run.mult-1)/3,0,1)*1.15,.25);if(t>=(this.hold||0)){set(this.gD.gain,.82+.22*f);set(this.gB.gain,1)}}
    if(n>=(this.skT||0))set(this.lp.frequency,run.lv&&run.life<.3?lerpE(900,20000,run.life/.3):20000,.10)}
  // a scratch: the needle jumps
  skip(){if(this.fake||!this.ctx)return;const n=this.ctx.currentTime,g=this.pre.gain;g.cancelScheduledValues(n);for(const[a,v]of[[0,0],[.07,1],[.12,0],[.19,.8],[.23,0],[.29,1]])g.setValueAtTime(v,n+a)}
  // a hand on the record
  brake(d){if(this.fake||!this.ctx)return;const n=this.ctx.currentTime;for(const s of this.src||[])try{s.playbackRate.setValueAtTime(1,n);s.playbackRate.linearRampToValueAtTime(.02,n+d);s.stop(n+d)}catch(e){}this.src=[];this.playing=false;this.pre.gain.setTargetAtTime(0,n+d*.75,.05)}
  // a long flight: the floor drops out of the music, and comes back with the paws
  hang(sec,t){if(this.fake||!this.ctx)return;const n=this.ctx.currentTime,z=n+sec;this.hold=t+sec+.03;const h=this.hp.frequency;h.cancelScheduledValues(n);h.setTargetAtTime(this.layers?210:300,n+.03,.16);h.setTargetAtTime(8,z-.012,.006);if(this.layers){const g=this.gD.gain;g.cancelScheduledValues(n);g.setTargetAtTime(.34,n+.03,.12);g.setTargetAtTime(1.05,z-.012,.006)}}
  // 64 bands, low to high, for the picture
  spectrum(o){if(this.fake||!this.ctx)return false;this.an.getByteFrequencyData(this.fd);const N=this.fd.length,ny=this.ctx.sampleRate/2;for(let i=0;i<64;i++){const f0=42*Math.pow(260,i/64),f1=42*Math.pow(260,(i+1)/64),a=Math.floor(f0/ny*N),b=Math.max(a+1,Math.ceil(f1/ny*N));let m=0;for(let k=a;k<b;k++)m=Math.max(m,this.fd[k]||0);const v=Math.min(255,m*(0.80+.0085*i));o[i]=Math.max(v,o[i]*.86)}return true}
}
// the first moment something is heard — used to cancel the few milliseconds of padding different browsers leave in an mp3
export const firstSound=(b,thr=.0025)=>{const x=b.getChannelData(0);for(let i=0;i<x.length;i++)if(Math.abs(x[i])>thr)return i/b.sampleRate;return 0};
export const mono=b=>{const n=b.length,x=new Float32Array(n),k=b.numberOfChannels;for(let c=0;c<k;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)x[i]+=d[i]/k}return x};
