// One run, one hand.
// The hand leads the rabbit sideways; a flick up is a jump; a flick down a dive.
// Where the sun's light is burned into the land, a dive goes into it: the rabbit becomes a spot of light, glides there freely for as long as the hand stays down, and drinks light. A flick up throws it out, high, for nothing.
// And every pulse of the sun throws it up out of the burn by itself, on the beat: a moment in the air to see where the light goes on, and a flick down to be in it again.
// With the light it has drunk it can fly: a flick up that stays up, higher the higher the hand is held.
// x = metres to the side, H = height in the world, y = above the way itself, z = above the lie of the land. M = momentum, 0..1. E = light, 0..1.
import{clamp,lerp,smooth}from'./song.js';
export const FEET=1.2,STEPS=[3,7,14];
const G=30,BOUND=9;
export class Run{
  constructor(course,chart){this.c=course;this.ch=chart;this.Z=chart.zones;this.PU=chart.pulses;this.N=[];this.LV=chart.LV;this.lv=chart.level;this.B=course.song.beat;this.roads=chart.roads;this.gems=chart.gems;this.Q=[];
    this.x=this.vx=0;this.tx=null;this.H=this.vH=this.F=this.vF=0;this.onG=true;this.y=this.z=this.base=0;this.kx=this.ky=this.tilt=0;this.hold=false;this.dive=false;this.diveS=0;this.jq=0;this.coy=0;this.jumpT=9;this.apex=0;
    this.M=.2;this.pace=.2;this.kM=1;this.Kb=.72;this.K=.72;this.life=.7;this.dead=false;this.lost=0;this.w0=this.w1=0;this.got=this.seen=0;this.points=0;this.gemN=0;this.peak=0;this.best=0;this.streak=0;this.mult=1;this.full=0;this.tried=0;this.row=0;
    this.rush=0;this.lead=0;this.flow=this.flowS=.4;this.lat=this.vh=0;this.airT=0;this.liq=0;this.sp=0;this.hitT=9;this.relT=9;this.dim=0;this.sing=1;this.gain=0;this.gainT=9;this.ev=[];this.above=0;this.pull=0;
    this.t=-3;this.tier=0;this.road=null;this.gi=0;this.zi=0;this.pi=0;this.in=null;this.gnd=true;this.cue='';this.act=[];this.first=true;this.nextB=null;this.phrase=0;
    this.E=.25;this.light=false;this.arm=false;this.pushV=0;this.sear=null;this.want=false;this.out=9;this.down=[0,0,0,0];this.heldN=[];this.near=null;
    for(const g of this.gems)g.st=0;for(const r of this.roads)r.won=0}
  emit(type,o={}){this.ev.push({type,...o});(this.cnt||(this.cnt={}))[type]=(this.cnt[type]||0)+1}
  score(p){this.points+=p;this.gain=p;this.gainT=0}
  get aloft(){return !!this.f||!this.onG}
  get onRoad(){return !!this.road}
  get share(){return this.w0?Math.min(1,this.w1/this.w0):0}
  // ---- the hand
  grip(on){if(on&&!this.hold){this.off=0;this.txR=null}if(!on){this.dive=false;this.arm=false;this.pushV=0;this.want=false;if(this.sear)this.leave('letgo')}this.hold=on}
  aim(x){this.txR=x;const e=x+(this.off||0),c=clamp(e,-BOUND,BOUND);if(c!==e)this.off-=e-c;this.tx=c}
  // a flick up: out of the burn, high, for nothing; from the grass, a jump
  jump(){this.jq=.16;this.dive=false;this.arm=true;this.want=false}
  push(p){this.pushV=p}
  // a flick down: a dive, and into the burn wherever it meets one, for as long as the hand stays down
  setDive(on){this.dive=on;if(on){this.arm=false;this.pushV=0;this.want=true}}
  tap(){} untap(){} reset(){} drift(){}
  good(){this.streak++;this.best=Math.max(this.best,this.streak);const m=1+STEPS.filter(s=>this.streak>=s).length;if(m>this.mult)this.emit('mult',{m});this.mult=m;this.hitT=0;this.sing=1}
  // the burn under a place on a surface, if there is one
  zoneAt(t,x,road,m=.35){for(let i=this.zi;i<this.Z.length;i++){const z=this.Z[i];if(z.t0>t)break;if(t>z.t1||z.road!==road||t<z.born)continue;if(Math.abs(x-z.cx(t))<=z.hw(t)+m)return z}return null}
  leave(why){const z=this.sear;this.sear=null;this.relT=0;this.out=0;this.emit('exit',{why,z})}
  update(t,dt){const c=this.c,px=this.x,pH=this.H,was=this.fw;this.t=t;this.relT+=dt;this.hitT+=dt;this.gainT+=dt;this.jumpT+=dt;this.out+=dt;this.jq-=dt;this.coy-=dt;this.rush=Math.max(0,this.rush-dt*.7);
    const tr=t,s=c.s(tr),f=this.f=this.fw=c.flightAt(tr);this.base=c.base(tr);const ln=c.line(s);this.act=this.roads.filter(r=>tr>r.t0-.4&&tr<r.t1+.2);while(this.zi<this.Z.length&&this.Z[this.zi].t1<tr-.1)this.zi++;
    // how much of the light that was there to be had has been taken
    for(let i=this.zi;i<this.Z.length;i++){const z=this.Z[i];if(z.t0>tr)break;if(tr<=z.t1&&!z.road){this.w0+=dt;break}}
    // ---- sideways: in the burn it glides more freely
    const ag=this.light||this.sear?1.5:1;if(this.tx!==null)this.vx+=((this.tx-this.x)*90*ag-this.vx*17*ag)*dt;else{const st=clamp(this.kx+this.tilt,-1,1);this.vx+=(st*26-this.vx)*(1-Math.exp(-dt*10))}
    this.x+=this.vx*dt;if(Math.abs(this.x)>BOUND){this.x=clamp(this.x,-BOUND,BOUND);this.vx=0}
    // ---- what is under it: the land, the arc of a leap, or an island
    let F=f?this.base:c.ground(s,this.x),road=null;for(const r of this.act){if(tr<r.t0||tr>r.t1||Math.abs(this.x-r.x)>r.w*.85)continue;const h=r.h(s);if(h>F&&h<=this.H+.8){F=h;road=r}}
    if(this.first){this.H=F;this.F=F;this.first=false}const vF=clamp((F-this.F)/dt,-90,90);this.F=F;this.vF+=(vF-this.vF)*(1-Math.exp(-dt*14));
    // ---- the sun pulses: whoever is in the burn is thrown up out of it
    while(this.pi<this.PU.length&&this.PU[this.pi].t<=tr){const p=this.PU[this.pi++],inn=!!this.sear;this.emit('pulse',{p,in:inn,first:!!p.first});
      if(inn){this.leave('pulse');this.vH=Math.max(this.vF,0)*.5+15+3*this.M;this.onG=false;this.road=null;this.apex=0;this.jumpT=0;if(this.lv>1)this.want=false;this.dive=false;this.E=Math.min(1,this.E+.03);this.M=Math.min(1,this.M+.03);this.rush=Math.max(this.rush,.6);this.score(40*this.mult);this.good();this.got++;this.emit('bounce',{})}else if(!p.first){this.seen++}if(!p.first&&inn)this.seen++}
    // ---- a flick up
    if(this.jq>0&&(this.onG||this.coy>0)){const s_=!!this.sear||this.out<.12;if(this.sear)this.leave('jump');this.vH=Math.max(this.vF,0)*.6+(s_?22+4*this.M:13+6*this.M);this.onG=false;this.coy=0;this.jq=0;this.jumpT=0;this.apex=0;this.road=null;this.emit(s_?'throw':'leap',{pw:this.M,vx:this.vx,vz:this.vH,far:false,n:{pw:1.2}})}
    // ---- light to fly on: while the hand stays up and there is light left, there is no falling
    const p=Math.max(this.pushV,this.ky>0?2.2:0),may=this.arm&&(this.hold||this.ky>0)&&this.E>.02&&!this.onG;
    if(!this.light&&may&&p>.6){this.light=true;this.emit('light',{})}else if(this.light&&!(may&&p>.25)){this.light=false;this.relT=0;if(this.E<=.02)this.arm=false;this.emit('dark',{})}
    if(this.onG){const free=this.H+this.vH*dt-.5*G*dt*dt;if(!this.dive&&!this.sear&&F<free-.05&&!f){this.onG=false;this.H=free;this.vH-=G*dt;this.coy=.12;this.apex=0}else{this.H=F;this.vH=this.vF;
        if(this.dive&&!this.sear){if(this.vF<-2.5)this.M=Math.min(1,this.M+dt*.20*clamp(-this.vF/20,0,1.3));else if(this.vF>2.5)this.M=Math.max(0,this.M-dt*.12*clamp(this.vF/20,0,1))}}}
    else{if(this.light){const vT=clamp((p-.25)*8.5,-3,21);this.vH+=(vT-this.vH)*(1-Math.exp(-dt*7));this.E=Math.max(0,this.E-dt*(.20+.50*Math.max(0,vT)/21))}
      else{this.vH-=G*(this.dive?2.6:1)*dt;if(this.dive&&this.vH>-10)this.vH-=50*dt}
      this.H+=this.vH*dt;this.apex=Math.max(this.apex,this.H-F);
      if(this.H<=F){const rel=this.vH-vF,k=clamp(-rel/34,.15,1.2);this.onG=true;this.H=F;this.road=road;if(this.light){this.light=false;this.emit('dark',{})}this.arm=false;
        if(this.vF<-3&&this.apex>1.5&&!road){const g=clamp(-this.vF/20,0,1)*clamp(this.apex/9,.25,1)*(this.dive?.36:.15);this.M=Math.min(1,this.M+g);this.rush=Math.max(this.rush,.7);this.emit('surge',{g})}
        if(road&&road.isle&&!road.won){road.won=1;this.score(60*this.mult);this.M=Math.min(1,this.M+.05);this.emit('up',{k:road.step+1})}
        this.vH=this.vF;this.emit('land',{k,small:!!f||k<.3||this.want,road:!!road});this.apex=0}}
    if(this.onG){this.road=road;this.tier=road?road.tier:0}
    if(f&&!was&&this.onG)this.emit('fly',{f});
    // ---- in the burn, or into it
    const on=this.onG&&!f,z=on?this.zoneAt(tr,this.x,this.road):null;
    if(this.sear){if(!z)this.leave(on?'edge':'end');else{if(z!==this.sear)this.sear=z;this.E=Math.min(1,this.E+dt*.10);this.M=Math.min(1,this.M+dt*.05);this.points+=dt*30*this.mult;if(!z.road)this.w1+=dt;this.hitT=Math.min(this.hitT,.15)}}
    else if(z&&this.want&&this.hold){this.sear=z;this.dive=false;this.emit('enter',{z,good:true})}
    // ---- diamonds
    while(this.gi<this.gems.length&&this.gems[this.gi].t<=tr){const g=this.gems[this.gi++],gh=g.r?g.r.h(s):F;if(Math.abs(g.x-this.x)<2.6&&Math.abs(this.H-gh)<2.8){g.st=1;this.gemN++;this.score((g.r?25:5)*this.mult);this.emit('gem',{q:g})}}
    // ---- how it feels from outside
    this.y=this.H-this.base;this.z=this.H-ln;this.above=Math.max(0,this.H-F);this.gnd=this.onG;this.peak=Math.max(this.peak,this.z);
    const lv=(this.x-px)/dt,uv=(this.H-pH)/dt;this.lat+=(clamp(lv,-130,130)-this.lat)*(1-Math.exp(-dt*24));this.vh+=(clamp(uv,-130,130)-this.vh)*(1-Math.exp(-dt*22));this.sp=Math.hypot(this.lat,this.light?this.vh:0);this.airT=this.aloft&&!this.light?this.airT+dt:0;
    const li=this.light||this.sear?1:0;this.liq+=(li-this.liq)*(1-Math.exp(-dt*(li>this.liq?26:10)));this.dim*=Math.exp(-dt*1.2);this.diveS+=((this.dive&&!this.sear?1:0)-this.diveS)*(1-Math.exp(-dt*14));this.phrase+=((this.light?1:0)-this.phrase)*(1-Math.exp(-dt*3));
    this.M=Math.max(.1,this.M-dt*(.012+.022*this.M));this.pace=this.M;const tg=clamp(.15+.5*this.M+.3*this.rush+(li?.25:0),0,1);this.flow+=(tg-this.flow)*(1-Math.exp(-dt*2.4));this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.6));this.life+=(lerp(.45,1,this.E)-this.life)*(1-Math.exp(-dt*2));
    this.Kb+=((.72+.80*Math.pow(this.M,.85)+.08*this.rush+.10*this.diveS*(this.vF<0?1:0)+(this.sear?.22:this.light?.12:0))-this.Kb)*(1-Math.exp(-dt*1.6));this.K=this.Kb*this.kM;
    // ---- what is coming, and what the hand could learn next
    let nz=null,nr=null;for(let i=this.zi;i<this.Z.length;i++){const q=this.Z[i];if(q.t0-tr>1.6)break;if(q.t1<tr+.15||tr<q.born)continue;if(!q.road){if(!nz)nz=q}else if(!nr&&q.t0-tr>.15)nr=q}this.near=nz;this.nearR=nr;
    this.cue=this.sear?(nr&&nr.t0-tr<.9?'jump':''):z&&!this.want?'in':nz&&!this.want&&nz.t0-tr<1.0?'in':this.E>.35&&!this.light&&nr&&nr.t0-tr<1.1&&!this.onG?'fly':''}
}
// a hand for tests. lag: how late it is (s); slip: how often it forgets a flick; isles: whether it goes up to the burn on the islands; err: how far beside the middle it glides (m)
export class Auto{constructor(run,o={}){this.r=run;this.o=o;this.lag=o.lag??.05;this.slip=o.slip??0;this.err=o.err??0;this.due=-9;this.k=0;this.P=null}
  rnd(k){const s=Math.sin(k*127.1+3.7)*43758.5;return s-Math.floor(s)}
  step(t,dt=1/90){const r=this.r,o=this.o;if(o.idle)return;if(!r.hold)r.grip(true);if(o.mash){r.aim(Math.sin(t*3)*7);const a=Math.floor(t/.25),b=Math.floor((t-dt)/.25);if(a!==b){if(a%2)r.jump();else r.setDive(true)}return}
    const z=r.sear||r.near,P=this.P;
    // up to an island that carries light
    if(P){r.aim(P.cx(Math.max(t,P.t0)));const h=P.road.h(r.c.s(t));if(!r.onG&&r.E>.05&&r.H<h+1&&t<P.t0+.2){r.arm=true;r.push(2.6)}else r.push(0);if(t>P.t0-.05&&!r.want&&!r.sear)r.setDive(true);if(r.sear===P||t>P.t0+.5)this.P=null;return}
    if(o.isles&&r.sear&&r.nearR&&r.nearR.t0-t<.6&&this.rnd(r.nearR.i+.1)>=this.slip){this.P=r.nearR;r.jump();return}
    if(z){r.aim(z.cx(Math.min(z.t1,Math.max(z.t0,t+.2)))+this.err*Math.sin(t*2.3));if(!r.sear&&!r.want){if(this.due<t-1)this.due=t+this.lag+(r.onG?0:.12),this.k++;if(t>=this.due&&this.rnd(this.k+.3)>=this.slip){r.setDive(true);this.due=-9}else if(t>=this.due)this.due=t+.8}}
    else{r.aim(r.x*.98);if(r.want&&r.onG)r.setDive(false),r.want=false}}}
