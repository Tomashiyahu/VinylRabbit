// Sound: the song in one or two stems, a clock you can trust, and a few soft sounds of motion.
import{clamp}from'./song.js';
export class Sound{
  constructor(){this.t=-3;this.playing=false;this.fake=false}
  ensure(){if(this.ctx)return this.ctx;const C=window.AudioContext||window.webkitAudioContext;this.ctx=new C({latencyHint:'interactive'});const c=this.ctx;
    this.lp=c.createBiquadFilter();this.lp.type='lowpass';this.lp.frequency.value=20000;this.lp.Q.value=.4;this.master=c.createGain();this.master.gain.value=.9;this.lp.connect(this.master);this.master.connect(c.destination);this.gB=c.createGain();this.gL=c.createGain();this.gB.connect(this.lp);this.gL.connect(this.lp);this.fxg=c.createGain();this.fxg.gain.value=.5;this.fxg.connect(this.master);this.sfx={};
    const sr=c.sampleRate,mk=(d,f)=>{const b=c.createBuffer(2,Math.ceil(d*sr),sr);for(let ch=0;ch<2;ch++){const x=b.getChannelData(ch);f(x,ch)}return b};
    const noise=(x,env,fc0,fc1)=>{let l=0,h=0;for(let i=0;i<x.length;i++){const u=i/x.length,k=1-Math.exp(-2*Math.PI*(fc0+(fc1-fc0)*u)/sr),k2=1-Math.exp(-2*Math.PI*(fc0*.35+(fc1-fc0)*u*.35)/sr),n=Math.random()*2-1;l+=(n-l)*k;h+=(l-h)*k2;x[i]=(l-h)*env(u)}};
    this.sfx.dash=mk(.26,x=>noise(x,u=>Math.sin(Math.PI*Math.min(1,u*3.2))**1*(1-u)**2.4*.9+.0,1400,5200));
    this.sfx.leap=mk(.55,x=>noise(x,u=>Math.min(1,u*9)*(1-u)**2*.9,700,4200));
    this.sfx.land=mk(.4,(x,ch)=>{noise(x,u=>(1-u)**6*.5,2200,500);let p=0;for(let i=0;i<x.length;i++){const t=i/sr;p+=2*Math.PI*(52+70*Math.exp(-t*26))/sr;x[i]+=Math.sin(p)*Math.exp(-t*13)*.5}});
    this.sfx.pull=mk(.34,x=>noise(x,u=>Math.sin(Math.PI*Math.min(1,u*1.6))**1.5*(1-u)**1.2,900,7600));
    this.sfx.drop=mk(.42,(x,ch)=>{let p=0;for(let i=0;i<x.length;i++){const t=i/sr;p+=2*Math.PI*(880*Math.exp(-t*22)+150)/sr;x[i]=Math.sin(p)*Math.exp(-t*12)*Math.min(1,t/.002)*.45+Math.sin(p*2.01+ch)*Math.exp(-t*24)*.12}});
    { // wind, always there, rising with speed
      const b=mk(3,(x,ch)=>{let a=0,q=0;for(let i=0;i<x.length;i++){a+=(Math.random()*2-1-a)*.30;q+=(a-q)*.02;x[i]=a-q}const f=Math.floor(.2*sr);for(let i=0;i<f;i++){const u=i/f;x[i]=x[i]*u+x[x.length-f+i]*(1-u)}});this.wn=c.createBufferSource();this.wn.buffer=b;this.wn.loop=true;this.wn.loopEnd=2.8;this.wf=c.createBiquadFilter();this.wf.type='bandpass';this.wf.frequency.value=500;this.wf.Q.value=.5;this.wg=c.createGain();this.wg.gain.value=0;this.wn.connect(this.wf);this.wf.connect(this.wg);this.wg.connect(this.master);this.wn.start()}
    this.sfx.pearl=mk(.7,(x,ch)=>{for(let i=0;i<x.length;i++){const t=i/sr;x[i]=(Math.sin(2*Math.PI*2349*t)*Math.exp(-t*9)*.10+Math.sin(2*Math.PI*3520*t+ch)*Math.exp(-t*13)*.06+Math.sin(2*Math.PI*5274*t)*Math.exp(-t*20)*.03)*Math.min(1,t/.002)}});return c}
  play(n,g=1,rate=1,pan=0){if(!this.ctx||this.fake)return;const c=this.ctx,s=c.createBufferSource(),v=c.createGain();s.buffer=this.sfx[n];s.playbackRate.value=rate;v.gain.value=g;s.connect(v);if(c.createStereoPanner&&pan){const p=c.createStereoPanner();p.pan.value=pan;v.connect(p);p.connect(this.fxg)}else v.connect(this.fxg);s.start()}
  load(back,lead,trim=0){this.stop();this.back=back;this.lead=lead;this.trim=trim}
  // from: song time to start at (may be negative: silence first)
  start(from){this.t=from;this.playing=true;if(this.fake)return;const c=this.ctx;c.resume();const at=c.currentTime+.06;this.zero=at-from;this.src=[];for(const[b,g]of[[this.back,this.gB],[this.lead,this.gL]]){if(!b)continue;const s=c.createBufferSource();s.buffer=b;s.connect(g);const o=from+this.trim;if(o<0)s.start(at-o);else s.start(at,o);this.src.push(s)}this.gL.gain.value=1;this.lp.frequency.value=20000}
  stop(){for(const s of this.src||[])try{s.stop()}catch(e){}this.src=[];this.playing=false}
  pause(){this.playing=false;this.ctx?.suspend()}
  resume(){this.playing=true;this.ctx?.resume()}
  get latency(){const c=this.ctx;return clamp((c.outputLatency||0)||(c.baseLatency||0)*1.5,0,.35)}
  // the audio clock moves in steps; glide between them
  tick(dt){if(!this.playing)return this.t;this.t+=dt;if(this.fake)return this.t;const raw=this.ctx.currentTime-this.zero-this.latency,e=raw-this.t;if(this.ctx.state!=='running'){this.t-=dt;return this.t}if(Math.abs(e)>.08)this.t=raw;else this.t+=e*Math.min(1,dt*5);return this.t}
  wind(speed,air){if(this.fake||!this.ctx)return;const n=this.ctx.currentTime;this.wg.gain.setTargetAtTime(this.playing?.020+.085*speed*speed+.05*air*speed:0,n,.12);this.wf.frequency.setTargetAtTime(380+900*speed+700*air,n,.15)}
  // how alive the song sounds follows how you play
  colour(lead,open){if(this.fake||!this.ctx)return;const n=this.ctx.currentTime;this.gL.gain.setTargetAtTime(lead,n,.03);this.lp.frequency.setTargetAtTime(open?20000:2400,n,open?.05:.09)}
}
// the first moment something is heard — used to cancel the few milliseconds of padding different browsers leave in an mp3
export const firstSound=(b,thr=.0025)=>{const x=b.getChannelData(0);for(let i=0;i<x.length;i++)if(Math.abs(x[i])>thr)return i/b.sampleRate;return 0};
export const mono=b=>{const n=b.length,x=new Float32Array(n),k=b.numberOfChannels;for(let c=0;c<k;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)x[i]+=d[i]/k}return x};
