// One run, and one rule: be where the light is when it arrives.
// Slide to meet the lights: they are the syllables of the song. Flick up exactly as a wave comes: you leap. Flick down as you come out of a big leap: you slam.
// Miss, and the voice leaves the song and your own light burns lower. When it goes out, the needle is set back a few bars.
// x = metres to the side, y = metres above the way (the ground, or the arc of a leap).
import{clamp,lerp,smooth}from'./song.js';
export const FEET=1.2,HOP=1.9,STEPS=[10,25,45];
export class Run{
  constructor(course,chart){this.c=course;this.ch=chart;this.N=chart.notes;this.Q=chart.cues;this.X_=chart.cuts;this.LV=chart.LV;this.lv=chart.level;this.B=course.song.beat;
    this.x=this.vx=this.bx=0;this.y=0;this.oy=this.oT=0;this.voy=0;this.base=0;this.H=0;this.fy=0;this.lim=chart.X*1.1+.7;this.kx=0;this.kh=0;this.abs=false;
    this.hop=null;this.f=null;this.low=0;this.ni=0;this.qi=0;this.xi=0;this.s=null;this.life=.62;this.streak=0;this.best=0;this.mult=1;this.sing=1;this.w0=this.w1=0;this.got=0;this.seen=0;this.clean=0;this.leaps=0;this.leapN=0;this.slams=0;this.lost=0;this.trip=0;this.points=0;
    this.flow=.35;this.flowS=.35;this.K=.98;this.lat=0;this.vh=0;this.airT=0;this.liq=0;this.sp=0;this.hitT=9;this.dim=0;this.ev=[];this.t=-3;this.dead=false;this.stunT=9;
    this.reset(-99)}
  emit(type,o={}){this.ev.push({type,...o})}
  get aloft(){return !!this.f||!!this.hop}
  get cc(){return this.y+FEET}
  // everything from this moment on is still to come
  reset(t){for(const n of this.N)if(n.t>=t){n.st=0;n.in=0}for(const q of this.Q)if(q.t>=t)q.st=0;for(const x of this.X_)if(x.t>=t)x.st=0;for(const f of this.c.flights)if(f.t>=t)f.low=0;const ix=A=>{let i=A.findIndex(n=>n.t>=t);return i<0?A.length:i};this.ni=ix(this.N);this.qi=ix(this.Q);this.xi=ix(this.X_);this.s=null;this.hop=null;this.pend=null;this.low=0;this.w0=this.w1=0;this.got=this.seen=0;for(const n of this.N)if(n.st){this.seen++;const a=n.L?1/n.w:1;this.w0+=n.w;if(n.st===1){this.got++;this.w1+=n.w*a}if(n.L)this.w1+=n.w*(1-a)*n.in}}
  // ---- the hand
  move(dx,dy,t){this.abs=false;this.bx=clamp(this.bx+dx,-this.lim,this.lim);if(this.f)this.oT=clamp(this.oT+dy,-3.2,4.2)}
  to(x,y,t){this.abs=true;this.bx=clamp(x,-this.lim,this.lim);if(this.f&&y!==null)this.oT=clamp(y-FEET,-3.2,4.2)}
  next(t){for(let i=this.ni;i<this.N.length;i++){const n=this.N[i];if(n.st===0&&n.t>t-.03)return n}return null}
  // a key goes from light to light, the way a finger goes from fret to fret
  step(d,t){this.abs=false;let to=null;for(let i=this.ni;i<this.N.length&&this.N[i].t<t+1.25;i++){const n=this.N[i];if(n.st===0&&n.t>t-.05&&(n.x-this.bx)*d>.7){to=n.x;break}}this.bx=clamp(to??this.bx+d*2.6,-this.lim,this.lim);this.kh=0}
  up(t){if(this.dead)return;const W=this.LV.win;for(let i=this.qi;i<this.Q.length;i++){const q=this.Q[i];if(q.t>t+.5)break;if(q.k!=='up'||q.st)continue;const e=t-q.t;if(Math.abs(e)<=W){q.st=1;q.e=e;const p=Math.abs(e)<W*.45;q.p=p;this.leaps++;this.good(p?2:1,p?.05:.035);this.points+=(p?150:80)*this.mult;this.emit('leap',{q,p});return}}
    if(!this.f&&!this.hop){const n=this.Q.slice(this.qi).find(q=>q.k==='up'&&!q.st&&q.t>t),L=Math.min(.95*this.B,.72,n?Math.max(.24,n.t-t-.02):9);this.hop={t0:t,L,H:HOP*Math.min(1,L/.5)};this.emit('hop',{L})}}
  down(t){if(this.dead)return;const W=this.LV.win*1.15;for(let i=this.qi;i<this.Q.length;i++){const q=this.Q[i];if(q.t>t+.5)break;if(q.k!=='down'||q.st)continue;const e=t-q.t;if(Math.abs(e)<=W){q.st=2;q.e=e;q.p=Math.abs(e)<W*.45;if(e>=0)this.slam(q);return}}
    if(this.hop&&t-this.hop.t0>.08){const h=this.hop,u=(t-h.t0)/h.L;if(u<.8){const y=4*h.H*u*(1-u);this.hop={t0:t-.5*.2,L:.2,H:y}}}}
  slam(q){q.st=1;this.slams++;this.good(2,.09);this.points+=(q.p?400:250)*this.mult;this.emit('slam',{q})}
  // ---- what it does to the light
  good(n,l){this.streak+=n;this.best=Math.max(this.best,this.streak);const m=1+STEPS.filter(s=>this.streak>=s).length;if(m>this.mult)this.emit('mult',{m});this.mult=m;this.life=Math.min(1,this.life+l);this.sing=1;this.hitT=0}
  bad(l,hard){if(this.mult>1||this.streak>7)this.emit('break',{n:this.streak});this.streak=0;this.mult=1;this.life-=l;this.sing=hard?.0:.12;this.dim=Math.min(1,this.dim+(hard?.7:.35));if(this.lv===0)this.life=Math.max(.18,this.life);else if(this.life<=0&&!this.dead){this.life=0;this.dead=true;this.emit('dead')}}
  update(t,dt){const c=this.c,LV=this.LV,px=this.x,pH=this.H;this.t=t;const f=c.flightAt(t),s=c.s(t);this.base=c.base(t);const was=this.f;
    // ---- sideways
    if(this.kx){this.kh+=dt;if(this.kh>.20)this.bx=clamp(this.bx+this.kx*lerp(7,17,smooth(.2,.6,this.kh))*dt,-this.lim,this.lim)}
    const st=c.standAt(s);this.stand=st;if(st>.1&&this.lv&&!this.abs){const w=c.walls.find(w=>t>w.t-1&&t<w.e+1);if(w)this.bx=clamp(this.bx-w.side*(this.lv*1.0)*st*dt,-this.lim,this.lim)}
    const nx=this.next(t);if(nx&&nx.t-t<.16&&LV.R>1.5&&!this.abs){const d=nx.x-this.bx;if(Math.abs(d)<LV.R*1.3)this.bx+=d*(1-Math.exp(-dt*(this.lv?4:7)))}
    {const w=this.stunT<.3?9:27,e=this.x-this.bx,k=Math.exp(-w*dt),q=this.vx+w*e;this.x=this.bx+(e+q*dt)*k;this.vx=(this.vx-w*q*dt)*k}
    // ---- up and down
    this.f=f;if(f&&!was){this.hop=null;this.oT=this.oy=0;this.leapN++}if(was&&!f&&!was.final){const q=this.Q.find(q=>q.k==='down'&&q.f===was);if(q&&q.st===2)this.slam(q);this.emit('land',{k:clamp(.35+(was.e-was.t)*.34,.4,1.7),f:was,low:was.low})}
    let y=0;if(f){const u=(t-f.t)/(f.e-f.t),q=this.Q.find(q=>q.k==='up'&&q.f===f);const need=f.final?0:q&&q.st===1?0:q&&q.st===-1?1:smooth(0,LV.win,t-f.t);f.low=need;this.low+=(need-this.low)*(1-Math.exp(-dt*11));const en=smooth(0,.14,u)*smooth(1,.84,u);this.oy+=(this.oT-this.oy)*(1-Math.exp(-dt*22));y=this.oy*en-this.low*.50*4*f.H*Math.min(u,.75)*(1-Math.min(u,.75))*smooth(1,.8,u)}else{this.low=0;this.oy=this.oT=0}
    if(this.hop){const h=this.hop,u=(t-h.t0)/h.L;if(u>=1){this.hop=null;this.emit('land',{k:.28,small:true})}else y=4*h.H*u*(1-u)}
    this.fy=c.ground(s,this.x)-this.base;if(f)this.fy=Math.min(this.fy,y);this.y=f?y:this.fy+y;this.above=y;
    // ---- waves that were not answered
    while(this.qi<this.Q.length){const q=this.Q[this.qi];if(q.st===0&&t<=q.t+LV.win)break;if(q.st===2&&t<q.t+.3)break;if(q.st===1&&t<q.t)break;if(q.st===0){q.st=-1;if(q.k==='up'){this.bad(LV.miss*1.4);this.emit('late',{q})}}this.qi++}
    // ---- the lights
    for(let i=this.ni;i<this.N.length;i++){const n=this.N[i];if(n.t>t+.07)break;if(n.st===0){const dx=Math.abs(this.x-n.x),dy=Math.abs((f?y:y)-n.y),ok=dx<LV.R&&dy<(n.air?LV.R*1.35:2.9);
        if(ok&&(t>=n.t-.022||dx>LV.R*.72)){n.st=1;n.cT=t;this.got++;this.seen++;this.w0+=n.w;this.w1+=n.L?1:n.w;const cl=dx<LV.R*.5;if(cl)this.clean++;this.points+=(cl?60:40)*this.mult;this.good(1,.016);this.emit('catch',{n,cl});if(n.L)this.s=n}
        else if(t>n.t+.075){n.st=-1;n.cT=t;this.seen++;this.w0+=n.w;this.bad(LV.miss);this.emit('miss',{n});if(n.L)this.s=n}}}
    while(this.ni<this.N.length&&this.N[this.ni].st!==0&&t>this.N[this.ni].t+this.N[this.ni].L+.1)this.ni++;
    // ---- a stream: stay in it
    if(this.s){const n=this.s;if(t>=n.t+n.L){if(n.in>.85&&n.st===1){this.good(1,.02);this.emit('whole',{n})}this.s=null}else if(t>=n.t){const d=Math.abs(this.x-n.off(t)),on=d<LV.R*1.05;n.on=on;if(on){const k=dt/n.L;n.in=Math.min(1,n.in+k);this.w1+=(n.w-1)*k;this.life=Math.min(1,this.life+dt*.035);this.points+=90*dt*this.mult;this.sing=1}else{this.sing=.12;this.dim=Math.max(this.dim,.25)}}}
    // ---- scratches
    while(this.xi<this.X_.length&&t>=this.X_[this.xi].t){const x=this.X_[this.xi++];if(x.st)continue;const on=x.full||Math.abs(this.x-x.x)<x.w*.5+.35;if(on&&!f&&this.above<.75){if(x.full){this.pend={x,t};continue}x.st=-1;this.trip++;this.stunT=0;this.bad(this.lv>1?.17:.13,true);this.emit('trip',{x})}else{x.st=1;if(on){this.good(1,.015);this.emit('clear',{x})}}}
    if(this.pend){const p=this.pend;if(this.hop){p.x.st=1;this.pend=null;this.good(1,.015);this.emit('clear',{x:p.x})}else if(t>p.t+LV.win*.85){p.x.st=-1;this.pend=null;this.trip++;this.stunT=0;this.bad(this.lv>1?.17:.13,true);this.emit('trip',{x:p.x})}}
    this.stunT+=dt;
    // ---- how it feels from outside
    this.H=this.base+this.y;const lv=(this.x-px)/dt;this.lat+=(clamp(lv,-60,60)-this.lat)*(1-Math.exp(-dt*24));this.vh+=(clamp((this.H-pH)/dt,-90,90)-this.vh)*(1-Math.exp(-dt*22));this.sp=Math.abs(this.lat);this.hitT+=dt;this.airT=this.aloft?this.airT+dt:0;
    const on=this.sp>17?1:this.s&&this.s.on&&t>this.s.t+.1?.42:0;this.liq+=(on-this.liq)*(1-Math.exp(-dt*(on?22:7.5)));this.dim*=Math.exp(-dt*1.7);
    const tg=clamp(.10+.42*this.life+.17*(this.mult-1),0,1);this.flow+=(tg-this.flow)*(1-Math.exp(-dt*2.4));this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.6));this.K+=((.92+.36*this.flowS)-this.K)*(1-Math.exp(-dt*1.2))}
  // no hand on it: the record is being turned back
  drift(t,dt){const c=this.c;this.t=t;this.f=c.flightAt(t);this.hop=null;this.base=c.base(t);this.bx=0;this.x*=Math.exp(-dt*3);this.vx=0;this.fy=c.ground(c.s(t),this.x)-this.base;this.y=this.f?0:this.fy;this.above=0;this.H=this.base+this.y;this.lat=this.vh=this.sp=0;this.liq*=Math.exp(-dt*6);this.s=null;this.airT=0;this.dim=Math.max(this.dim,.5);this.flow=.12;this.flowS+=(.12-this.flowS)*Math.min(1,dt*2)}
  get share(){return this.w0?Math.min(1,this.w1/this.w0):0}
}
// a hand that never tires: for tests. v = speed of the hand (m/s), late = reaction (s), wob = how far it misses (m), slip = how often it forgets
export class Auto{constructor(run,o={}){this.r=run;this.v=o.v??30;this.late=o.late??0;this.wob=o.wob??0;this.slip=o.slip??0;this.jit=o.jit??0;this.done=new Set()}
  rnd(k){const s=Math.sin(k*127.1+3.7)*43758.5;return s-Math.floor(s)}
  step(t,dt=1/60){const r=this.r;if(r.s&&r.s.off&&t<r.s.t+r.s.L){const g=r.s.off(t+.03);r.bx+=clamp(g-r.bx,-this.v*dt,this.v*dt)}else{let n=null;for(let i=r.ni;i<r.N.length;i++){const q=r.N[i];if(q.st===0&&q.t>t-.02&&this.rnd(q.i)>=this.slip){n=q;break}}if(n&&n.t<t+1.6-this.late){const g=n.x+this.wob*(this.rnd(n.i+.5)*2-1);r.bx+=clamp(g-r.bx,-this.v*dt,this.v*dt);if(r.f)r.oT+=clamp(n.y-r.oT,-this.v*dt,this.v*dt)}}
    for(let i=r.qi;i<r.Q.length&&r.Q[i].t<t+.3;i++){const q=r.Q[i],a=q.t+(this.rnd(q.t)*2-1)*this.jit;if(!this.done.has(q)&&t>=a-.004){this.done.add(q);if(this.rnd(q.t+9)>=this.slip)q.k==='up'?r.up(t):r.down(t)}}
    for(let i=r.xi;i<r.X_.length&&r.X_[i].t<t+.4;i++){const q=r.X_[i];if(q.full&&!this.done.has(q)&&t>=q.t-.05+(this.rnd(q.t)*2-1)*this.jit){this.done.add(q);if(this.rnd(q.t+5)>=this.slip)r.up(t)}}}}
