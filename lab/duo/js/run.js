// One run, two hands.
// One hand moves the rabbit: it leads it sideways, a flick up is a jump, a flick down a dive that hugs the slopes and turns their fall into momentum. A flick up that is held, while there is light, turns the rabbit to light:
// it flies, higher the higher the hand is held, wherever the hand leads it, for as long as the light lasts.
// The other hand plays the song on four strings, and every light it takes is light to fly on.
// x = metres to the side, H = height in the world, y = above the way itself, z = above the lie of the land. M = momentum, 0..1. E = light, 0..1.
import{clamp,lerp,smooth}from'./song.js';
export const FEET=1.2,STEPS=[10,25,50];
const G=30,BOUND=9;
export class Run{
  constructor(course,chart){this.c=course;this.ch=chart;this.N=chart.notes;this.LV=chart.LV;this.lv=chart.level;this.B=course.song.beat;this.roads=chart.roads;this.gems=chart.gems;this.Q=[];
    this.x=this.vx=0;this.tx=null;this.H=this.vH=this.F=this.vF=0;this.onG=true;this.y=this.z=this.base=0;this.kx=this.ky=this.tilt=0;this.hold=false;this.dive=false;this.diveS=0;this.jq=0;this.coy=0;this.jumpT=9;this.apex=0;
    this.M=.2;this.pace=.2;this.kM=1;this.Kb=.72;this.K=.72;this.life=.7;this.dead=false;this.lost=0;this.w0=this.w1=0;this.got=this.seen=0;this.points=0;this.gemN=0;this.peak=0;this.best=0;this.streak=0;this.mult=1;this.full=0;this.tried=0;this.row=0;
    this.rush=0;this.lead=0;this.flow=this.flowS=.4;this.lat=this.vh=0;this.airT=0;this.liq=0;this.sp=0;this.hitT=9;this.relT=9;this.dim=0;this.sing=1;this.gain=0;this.gainT=9;this.ev=[];this.above=0;this.pull=0;
    this.t=-3;this.tier=0;this.road=null;this.gi=0;this.ni=0;this.in=null;this.gnd=true;this.cue='';this.act=[];this.first=true;this.nextB=null;this.phrase=0;
    this.E=.35;this.light=false;this.arm=false;this.pushV=0;this.down=[0,0,0,0];this.heldN=[null,null,null,null];this.flown=0;this.lit=0;
    for(const n of this.N){n.st=0;n.hT=0;n.cut=0;n.full=0}for(const g of this.gems)g.st=0}
  emit(type,o={}){this.ev.push({type,...o});(this.cnt||(this.cnt={}))[type]=(this.cnt[type]||0)+1}
  score(p){this.points+=p;this.gain=p;this.gainT=0}
  get aloft(){return !!this.f||!this.onG}
  get onRoad(){return !!this.road}
  get share(){return this.w0?Math.min(1,this.w1/this.w0):0}
  // up in the air every light is worth half as much again
  get boost(){return this.light||this.road||this.above>4?1.5:1}
  // ---- the hand that moves
  grip(on){if(on&&!this.hold){this.off=0;this.txR=null}if(!on){this.dive=false;this.arm=false;this.pushV=0}this.hold=on}
  aim(x){this.txR=x;const e=x+(this.off||0),c=clamp(e,-BOUND,BOUND);if(c!==e)this.off-=e-c;this.tx=c}
  jump(){this.jq=.16;this.dive=false;this.arm=true}
  // how high above the start of its flick the hand is held, in flicks
  push(p){this.pushV=p}
  setDive(on){this.dive=on;if(on){this.arm=false;this.pushV=0}}
  reset(){} drift(){}
  good(){this.streak++;this.best=Math.max(this.best,this.streak);const m=1+STEPS.filter(s=>this.streak>=s).length;if(m>this.mult)this.emit('mult',{m});this.mult=m;this.hitT=0;this.sing=1}
  // ---- the hand that plays: a touch on a string, as a light arrives there
  tap(l){this.down[l]=1;const t=this.t,w=this.LV.win;if(t<(this.lock||-9))return false;let best=null,bd=9,any=false;for(let i=this.ni;i<this.N.length;i++){const n=this.N[i];if(n.t>t+Math.max(w,1.2))break;any=true;if(n.t>t+w||n.st||n.l!==l)continue;const d=Math.abs(n.t-t);if(d<=w&&d<bd){bd=d;best=n}}
    if(!best){if(any){this.streak=0;this.mult=1;this.E=Math.max(0,this.E-.03);this.lock=t+.22;this.emit('empty',{l})}return false}
    const good=bd<w*.5,k=this.boost;best.st=1;best.hT=t;this.got++;this.w1++;this.E=Math.min(1,this.E+(good?.032:.022)*k);this.M=Math.min(1,this.M+.012);this.score((good?20:10)*this.mult*k);this.good();if(best.d)this.heldN[l]=best;this.emit('catch',{n:best,l,good,cl:true,k});return true}
  untap(l){this.down[l]=0;const n=this.heldN[l];if(n){this.heldN[l]=null;if(this.t<n.t+n.d-.12)n.cut=this.t;else n.full=1}}
  update(t,dt){const c=this.c,px=this.x,pH=this.H,was=this.fw;this.t=t;this.relT+=dt;this.hitT+=dt;this.gainT+=dt;this.jumpT+=dt;this.jq-=dt;this.coy-=dt;this.rush=Math.max(0,this.rush-dt*.7);
    const tr=t,s=c.s(tr),f=this.f=this.fw=c.flightAt(tr);this.base=c.base(tr);const ln=c.line(s);this.act=this.roads.filter(r=>tr>r.t0-.4&&tr<r.t1+.2);
    // ---- the song: lights that are held, and lights that went by
    for(let l=0;l<4;l++){const n=this.heldN[l];if(!n)continue;if(tr>=n.t+n.d){n.full=1;this.heldN[l]=null;this.score(15*this.mult);this.emit('held',{n,l})}else{this.E=Math.min(1,this.E+dt*.05*this.boost);this.points+=dt*30*this.mult;this.hitT=Math.min(this.hitT,.12)}}
    while(this.ni<this.N.length&&this.N[this.ni].t<tr-this.LV.win-.02){const n=this.N[this.ni++];this.seen++;this.w0++;if(n.st===0){n.st=-1;this.streak=0;this.mult=1;this.row++;if(this.row>=6)this.sing=.5;this.emit('miss',{n})}else this.row=0}
    // ---- sideways
    const ag=this.light?1.5:1;if(this.tx!==null)this.vx+=((this.tx-this.x)*90*ag-this.vx*17*ag)*dt;else{const st=clamp(this.kx+this.tilt,-1,1);this.vx+=(st*26-this.vx)*(1-Math.exp(-dt*10))}
    this.x+=this.vx*dt;if(Math.abs(this.x)>BOUND){this.x=clamp(this.x,-BOUND,BOUND);this.vx=0}
    // ---- what is under it: the land, the arc of a leap, or an island
    let F=f?this.base:c.ground(s,this.x),road=null;for(const r of this.act){if(tr<r.t0||tr>r.t1||Math.abs(this.x-r.x)>r.w*.85)continue;const h=r.h(s);if(h>F&&h<=this.H+.8){F=h;road=r}}
    if(this.first){this.H=F;this.F=F;this.first=false}const vF=clamp((F-this.F)/dt,-90,90);this.F=F;this.vF+=(vF-this.vF)*(1-Math.exp(-dt*14));
    // ---- a flick up: a jump from the land; in the air it only makes ready for the light
    if(this.jq>0&&(this.onG||this.coy>0)){this.vH=Math.max(this.vF,0)*.6+13+6*this.M;this.onG=false;this.coy=0;this.jq=0;this.jumpT=0;this.apex=0;this.road=null;this.emit('leap',{pw:this.M})}
    // ---- light: while the hand stays up and there is light left, there is no falling
    const p=Math.max(this.pushV,this.ky>0?2.2:0),may=this.arm&&(this.hold||this.ky>0)&&this.E>.02&&!this.onG;
    if(!this.light&&may&&p>.6){this.light=true;this.lit=0;this.emit('light',{})}else if(this.light&&!(may&&p>.25)){this.light=false;this.relT=0;if(this.E<=.02)this.arm=false;this.emit('dark',{})}
    if(this.onG){const free=this.H+this.vH*dt-.5*G*dt*dt;if(!this.dive&&F<free-.05&&!f){this.onG=false;this.H=free;this.vH-=G*dt;this.coy=.12;this.apex=0}else{this.H=F;this.vH=this.vF;
        if(this.dive){if(this.vF<-2.5)this.M=Math.min(1,this.M+dt*.20*clamp(-this.vF/20,0,1.3));else if(this.vF>2.5)this.M=Math.max(0,this.M-dt*.12*clamp(this.vF/20,0,1))}}}
    else{if(this.light){const vT=clamp((p-.25)*8.5,-3,21);this.vH+=(vT-this.vH)*(1-Math.exp(-dt*7));this.E=Math.max(0,this.E-dt*(.20+.50*Math.max(0,vT)/21));this.lit+=dt;this.flown+=dt}
      else{this.vH-=G*(this.dive?2.6:1)*dt;if(this.dive&&this.vH>-10)this.vH-=50*dt}
      this.H+=this.vH*dt;this.apex=Math.max(this.apex,this.H-F);
      if(this.H<=F){const rel=this.vH-vF,k=clamp(-rel/34,.15,1.2);this.onG=true;this.H=F;this.road=road;if(this.light){this.light=false;this.emit('dark',{})}this.arm=false;
        if(this.vF<-3&&this.apex>1.5&&!road){const g=clamp(-this.vF/20,0,1)*clamp(this.apex/9,.25,1)*(this.dive?.36:.15);this.M=Math.min(1,this.M+g);this.rush=Math.max(this.rush,.7);this.emit('surge',{g})}
        if(road&&road.isle&&!road.won){road.won=1;this.score(60*this.mult);this.M=Math.min(1,this.M+.05);this.E=Math.min(1,this.E+.04);this.emit('up',{k:road.step+1})}
        this.vH=this.vF;this.emit('land',{k,small:!!f||k<.3,road:!!road});this.apex=0}}
    if(this.onG){this.road=road;this.tier=road?road.tier:0}
    if(f&&!was&&this.onG)this.emit('fly',{f});
    // ---- diamonds
    while(this.gi<this.gems.length&&this.gems[this.gi].t<=tr){const g=this.gems[this.gi++],gh=g.r?g.r.h(s):F;if(Math.abs(g.x-this.x)<2.6&&Math.abs(this.H-gh)<2.8){g.st=1;this.gemN++;this.score((g.r?25:5)*this.mult);if(g.r)this.E=Math.min(1,this.E+.02);this.emit('gem',{q:g})}}
    // ---- how it feels from outside
    this.y=this.H-this.base;this.z=this.H-ln;this.above=Math.max(0,this.H-F);this.gnd=this.onG;this.peak=Math.max(this.peak,this.z);
    const lv=(this.x-px)/dt,uv=(this.H-pH)/dt;this.lat+=(clamp(lv,-130,130)-this.lat)*(1-Math.exp(-dt*24));this.vh+=(clamp(uv,-130,130)-this.vh)*(1-Math.exp(-dt*22));this.sp=Math.hypot(this.lat,this.light?this.vh:0);this.airT=this.aloft&&!this.light?this.airT+dt:0;
    const li=this.light?1:0;this.liq+=(li-this.liq)*(1-Math.exp(-dt*(li>this.liq?26:9)));this.dim*=Math.exp(-dt*1.2);this.diveS+=((this.dive?1:0)-this.diveS)*(1-Math.exp(-dt*14));this.phrase+=((this.light?1:0)-this.phrase)*(1-Math.exp(-dt*3));
    this.M=Math.max(.1,this.M-dt*(.012+.022*this.M));this.pace=this.M;const tg=clamp(.15+.5*this.M+.3*this.rush+(this.light?.25:0),0,1);this.flow+=(tg-this.flow)*(1-Math.exp(-dt*2.4));this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.6));this.life+=(lerp(.45,1,this.E)-this.life)*(1-Math.exp(-dt*2));
    this.Kb+=((.72+.80*Math.pow(this.M,.85)+.08*this.rush+.10*this.diveS*(this.vF<0?1:0)+(this.light?.12:0))-this.Kb)*(1-Math.exp(-dt*1.4));this.K=this.Kb*this.kM;
    // ---- what the hands could learn next
    const nn=this.N[this.ni],isle=this.act.find(r=>r.isle&&r.t0-tr>.2&&r.t0-tr<1.3)||this.roads.find(r=>r.isle&&r.t0-tr>.2&&r.t0-tr<1.3);this.isleN=isle||null;
    this.cue=nn&&nn.t-tr<1.2&&nn.t-tr>-.1?'tap':this.E>.3&&!this.light&&isle?'fly':!this.dive&&this.onG&&this.vF<-7?'dive':''}
}
// hands for tests. lag: how late the playing hand is (s); slip: how many lights it lets by; fly: whether the other hand flies to the islands; mash: it hits every string all the time
export class Auto{constructor(run,o={}){this.r=run;this.o=o;this.lag=o.lag??.02;this.slip=o.slip??0;this.i=0;this.up=[];this.P=null}
  rnd(k){const s=Math.sin(k*127.1+3.7)*43758.5;return s-Math.floor(s)}
  step(t,dt=1/90){const r=this.r,o=this.o;if(o.idle)return;if(!r.hold)r.grip(true);
    if(o.mash){const a=Math.floor(t/.14),b=Math.floor((t-dt)/.14);if(a!==b)for(let l=0;l<4;l++){r.untap(l);r.tap(l)}}
    else if(!o.notap){while(this.i<r.N.length&&r.N[this.i].t+this.lag<=t){const n=r.N[this.i++];if(this.rnd(n.i+.5)>=this.slip&&!n.st){r.tap(n.l);this.up.push([n.t+this.lag+Math.max(.07,n.d*(o.cut||1)),n.l])}}this.up=this.up.filter(u=>{if(t>=u[0]){r.untap(u[1]);return false}return true})}
    // the moving hand: to the next island, if there is light for it
    if(o.fly){const P=this.P;if(!P){const q=r.isleN;if(q&&r.E>.4&&q.t0-t<.75&&(r.onG||r.road)){this.P=q;r.jump()}else{r.aim(q&&r.E>.4?q.x:r.road?r.road.x:r.x*.97);r.push(0)}}
      else{const h=P.h(r.c.s(t));r.aim(P.x);r.push(r.H<h+1.2?2.7:t<P.t0?.95:0);if(t>P.t0+.15||r.onG&&t>P.t0-.2){r.push(0);this.P=null}}}
    else{r.aim(r.x*.98);const want=r.onG?r.vF<-4:r.vH<-4&&r.above>2;if(o.dive!==0&&want!==r.dive)r.setDive(want)}}}
