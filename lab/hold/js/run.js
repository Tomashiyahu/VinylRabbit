// One run. Two ways of moving, one hand.
// On the land the rabbit runs: the hand leads it sideways, a flick up is a jump, a flick down a dive that hugs the slopes and turns their fall into momentum.
// Where boxes of light hang in the air, the hand plays them like notes: it presses while the rabbit is near one, and the rabbit is drawn in, becomes its light and drinks it while the hand holds.
// Letting go lets it out, a rabbit again; the hand leads it to a side and presses again at the next box. Whoever misses one falls into the grass and runs on.
// x = metres to the side, H = height in the world, y = above the way itself, z = above the lie of the land. M = momentum, 0..1: how fast it all feels, and how high the paws can jump.
import{clamp,lerp,smooth}from'./song.js';
export const FEET=1.2,STEPS=[8,20,40];
const G=30,BOUND=9;
export class Run{
  constructor(course,chart){this.c=course;this.ch=chart;this.Q=chart.seqs;this.N=chart.notes;this.LV=chart.LV;this.lv=chart.level;this.B=course.song.beat;this.roads=chart.roads;this.gems=chart.gems;
    this.x=this.vx=0;this.tx=null;this.H=this.vH=this.F=this.vF=0;this.onG=true;this.y=this.z=this.base=0;this.kx=this.ky=this.tilt=0;this.hold=false;this.dive=false;this.diveS=0;this.jq=0;this.coy=0;this.jumpT=9;this.apex=0;
    this.M=.2;this.pace=.2;this.kM=1;this.Kb=.72;this.K=.72;this.life=.7;this.dead=false;this.lost=0;this.w0=this.w1=0;this.got=this.seen=0;this.points=0;this.gemN=0;this.peak=0;this.best=0;this.streak=0;this.mult=1;this.full=0;this.tried=0;this.row=0;
    this.rush=0;this.lead=0;this.flow=this.flowS=.4;this.lat=this.vh=0;this.airT=0;this.liq=0;this.sp=0;this.hitT=9;this.relT=9;this.dim=0;this.sing=1;this.gain=0;this.gainT=9;this.ev=[];this.above=0;this.pull=0;
    this.t=-3;this.tier=0;this.road=null;this.gi=0;this.qi=0;this.ni=0;this.in=null;this.cool=0;this.aimR=null;this.light=0;this.gnd=true;this.cue='';this.act=[];this.first=true;this.topV=0;
    this.pq=0;this.ready=null;this.nextB=null;this.phrase=0;this.coyB=0;for(const n of this.N)n.st=0;for(const q of this.Q){q.st=0;q.got=0;for(const b of q.boxes){b.st=0;b.eT=0;b.oT=1e9}}for(const g of this.gems)g.st=0}
  emit(type,o={}){this.ev.push({type,...o});const k=type+(o.why?':'+o.why:'')+(o.far?':far':'');(this.cnt||(this.cnt={}))[k]=(this.cnt[k]||0)+1}
  score(p){this.points+=p;this.gain=p;this.gainT=0}
  get aloft(){return !!this.f||!this.onG}
  get onRoad(){return !!this.road}
  get share(){return this.w0?Math.min(1,this.w1/this.w0):0}
  // ---- the hand
  // a press: into a box, if one is near. Letting go: out of it
  grip(on){if(on&&!this.hold){this.off=0;this.txR=null;if(!this.in&&!this.enter())this.pq=.14}if(!on){this.dive=false;this.pq=0;if(this.in)this.leave('letgo')}this.hold=on}
  // the hand says how far it has gone; where the light has carried the rabbit meanwhile is added to that
  aim(x){this.txR=x;const e=x+(this.off||0),c=clamp(e,-BOUND,BOUND);if(c!==e)this.off-=e-c;this.tx=c}
  anchor(){this.x0n=this.x;if(this.txR!=null){this.off=this.x-this.txR;this.tx=this.x}}
  jump(){this.jq=.16;this.dive=false}
  setDive(on){if(!this.in)this.dive=on}
  // which box a dive would reach now: it has to be passing, or about to; near enough to the side; and not above the rabbit
  reach(){const t=this.t,ch=this.ch;if(this.in||this.cool>0)return null;for(let i=Math.max(0,this.qi-1);i<Math.min(this.Q.length,this.qi+2);i++)for(const b of this.Q[i].boxes){if(b.st||t<b.t0-.24||t>b.t1-.07)continue;const top=ch.top(b,t);if(Math.abs(this.x-b.x)<=b.w/2+this.LV.m&&this.H<=top+6&&this.H>=top-b.th-5.5)return b}return null}
  enter(){const b=this.reach();if(!b)return false;const q=b.q,n=b.n,good=this.t<b.t0+.14;this.in={q,b,t0:this.t,x:this.x,H:this.H};b.st=1;b.eT=this.t;b.oT=1e9;this.onG=false;this.dive=false;this.road=null;this.topV=0;this.anchor();
    if(!q.st){q.st=1;this.tried++;this.row=0}n.st=1;q.got++;this.got++;this.w1++;this.M=Math.min(1,this.M+(good?.026:.016));this.score((good?15:8)*this.mult);this.good();this.emit('enter',{b,good});this.emit('catch',{n,cl:true});return true}
  reset(){} drift(){}
  good(){this.streak++;this.best=Math.max(this.best,this.streak);const m=1+STEPS.filter(s=>this.streak>=s).length;if(m>this.mult)this.emit('mult',{m});this.mult=m;this.hitT=0;this.sing=1}
  // out of the far end it comes with a little hop, enough to carry it over the air to the next
  leave(why){const{q,b}=this.in,done=why==='end';b.oT=this.t;this.in=null;this.cool=.06;this.relT=0;this.light=.08;this.vH=clamp(this.vF,-8,8)+(done?5.5:2);this.apex=0;this.coyB=.2;if(done){this.M=Math.min(1,this.M+.012);this.score(10*this.mult)}this.emit('exit',{why,q,done})}
  update(t,dt){const c=this.c,ch=this.ch,px=this.x,pH=this.H,was=this.fw;this.t=t;this.relT+=dt;this.hitT+=dt;this.gainT+=dt;this.jumpT+=dt;this.cool-=dt;this.jq-=dt;this.coy-=dt;this.coyB-=dt;this.light-=dt;this.rush=Math.max(0,this.rush-dt*.7);
    const tr=t,s=c.s(tr),f=this.f=this.fw=c.flightAt(tr);this.base=c.base(tr);const ln=c.line(s);this.act=this.roads.filter(r=>tr>r.t0-.4&&tr<r.t1+.2);
    // ---- sideways: the rabbit goes where the hand has gone, with a little weight of its own
    if(this.tx!==null)this.vx+=((this.tx-this.x)*(this.in?130:90)-this.vx*(this.in?21:17))*dt;else{const st=clamp(this.kx+this.tilt,-1,1);this.vx+=(st*26-this.vx)*(1-Math.exp(-dt*10))}
    this.x+=this.vx*dt;if(Math.abs(this.x)>BOUND){this.x=clamp(this.x,-BOUND,BOUND);this.vx=0}
    // ---- what is under it: the land, the arc of a leap, or an island
    let F=f?this.base:c.ground(s,this.x),road=null;for(const r of this.act){if(tr<r.t0||tr>r.t1||Math.abs(this.x-r.x)>r.w*.85)continue;const h=r.h(s);if(h>F&&h<=this.H+.8){F=h;road=r}}
    if(this.first){this.H=F;this.F=F;this.first=false}const vF=clamp((F-this.F)/dt,-90,90);this.F=F;this.vF+=(vF-this.vF)*(1-Math.exp(-dt*14));
    // ---- the notes that have gone by
    while(this.ni<this.N.length&&this.N[this.ni].t<tr-.16){const n=this.N[this.ni++];this.seen++;this.w0++;if(n.st===0){n.st=-1;if(n.q.st)this.streak=0,this.mult=1}}
    while(this.qi<this.Q.length&&tr>this.Q[this.qi].t1+.2){const q=this.Q[this.qi++];if(!q.st){this.row++;this.M=Math.max(0,this.M-.06);this.dim=Math.min(1,this.dim+.3);if(this.row>=3)this.sing=.45;this.streak=0;this.mult=1;this.emit('break',{})}
      else if(q.got===q.n){this.full++;this.M=Math.min(1,this.M+.09);this.score(100*this.mult);this.emit('whole',{neat:true})}}
    // ---- a flick up
    if(this.jq>0){if(this.in||this.coyB>0){const b=this.in?this.in.b:null,late=!b||tr>b.t1-.22,v=17+3*this.M+(late?1:0);if(b){b.oT=tr;this.in=null}this.coyB=0;this.cool=.14;this.vH=v;this.apex=0;this.relT=0;this.rush=Math.max(this.rush,.6);this.light=.12;this.jq=0;this.jumpT=0;if(late)this.M=Math.min(1,this.M+.012);this.emit('throw',{vx:this.vx,vz:v,far:false,late,n:{pw:1+.3*this.M}})}
      else if(this.onG||this.coy>0){this.vH=Math.max(this.vF,0)*.6+13+6*this.M;this.onG=false;this.coy=0;this.jq=0;this.jumpT=0;this.apex=0;this.road=null;this.emit('leap',{pw:this.M})}}
    // a press that came a moment too soon still counts
    if(this.pq>0){this.pq-=dt;if(!this.in&&this.hold&&this.enter())this.pq=0;else if(this.pq<=0&&this.nextB&&this.nextB.t0-tr<1){this.cool=.24;this.streak=0;this.mult=1}}
    // ---- in the light: swallowed, it is carried to the far end of the box
    if(this.in){const I=this.in,b=I.b;if(tr>=b.t1)this.leave('end');else{const top=ch.top(b,tr),Hc=top-b.th*.5-.9,u=smooth(I.t0,Math.max(I.t0+.09,b.t0),tr),e=b.w/2-.9,bx=clamp(this.tx??b.x,b.x-e,b.x+e);
        this.points+=dt*40*this.mult;const px_=this.x,tg=lerp(I.x,lerp(b.x,bx,.5),u);this.x=tg;this.vx=(tg-px_)/dt*.5;const nh=lerp(I.H,Hc,u);this.topV+=(clamp((nh-this.H)/dt,-40,40)-this.topV)*(1-Math.exp(-dt*20));this.H=nh;this.vH=this.topV;this.onG=false}}
    // ---- on the land and in the air
    if(!this.in){
      if(this.onG){const free=this.H+this.vH*dt-.5*G*dt*dt;if(!this.dive&&F<free-.05&&!f){this.onG=false;this.H=free;this.vH-=G*dt;this.coy=.12;this.apex=0}else{this.H=F;this.vH=this.vF;
          // a dive on a slope: the fall of the land becomes momentum
          if(this.dive){if(this.vF<-2.5)this.M=Math.min(1,this.M+dt*.20*clamp(-this.vF/20,0,1.3));else if(this.vF>2.5)this.M=Math.max(0,this.M-dt*.12*clamp(this.vF/20,0,1))}}}
      else{this.vH-=G*(this.dive?2.6:1)*dt;if(this.dive&&this.vH>-10)this.vH-=50*dt;
        this.H+=this.vH*dt;this.apex=Math.max(this.apex,this.H-F);
        if(this.H<=F){const rel=this.vH-vF,k=clamp(-rel/34,.15,1.2);this.onG=true;this.H=F;this.road=road;
          // a slope gives back the height that was fallen
          if(this.vF<-3&&this.apex>1.5){const g=clamp(-this.vF/20,0,1)*clamp(this.apex/9,.25,1)*(this.dive?.36:.15);this.M=Math.min(1,this.M+g);this.rush=Math.max(this.rush,.7);this.emit('surge',{g})}else if(this.apex>10&&this.vF>-2)this.M=Math.max(0,this.M-.04);
          this.vH=this.vF;this.emit('land',{k,small:!!f||k<.3});this.apex=0}}}
    if(this.onG){this.road=road;this.tier=road?road.tier:0}
    if(f&&!was&&this.onG)this.emit('fly',{f});
    // ---- diamonds in the grass
    while(this.gi<this.gems.length&&this.gems[this.gi].t<=tr){const g=this.gems[this.gi++];if(Math.abs(g.x-this.x)<2.4&&this.H-F<2.5){g.st=1;this.gemN++;this.score(5*this.mult);this.emit('gem',{q:g})}}
    // ---- how it feels from outside
    this.y=this.H-this.base;this.z=this.H-ln;this.above=Math.max(0,this.H-F);this.gnd=this.onG;this.peak=Math.max(this.peak,this.z);
    const lv=(this.x-px)/dt,uv=(this.H-pH)/dt;this.lat+=(clamp(lv,-130,130)-this.lat)*(1-Math.exp(-dt*24));this.vh+=(clamp(uv,-130,130)-this.vh)*(1-Math.exp(-dt*22));this.sp=Math.hypot(this.lat,this.in?this.vh:0);this.ready=this.reach();this.airT=this.aloft&&!this.in?this.airT+dt:0;
    const li=this.in?1:this.light>0?.85:0;this.liq+=(li-this.liq)*(1-Math.exp(-dt*(li>this.liq?30:9)));this.dim*=Math.exp(-dt*1.2);this.diveS+=((this.dive?1:0)-this.diveS)*(1-Math.exp(-dt*14));
    this.M=Math.max(.1,this.M-dt*(.012+.022*this.M));this.pace=this.M;const tg=clamp(.15+.5*this.M+.3*this.rush+(this.in?.2:0),0,1);this.flow+=(tg-this.flow)*(1-Math.exp(-dt*2.4));this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.6));this.life+=(lerp(.5,1,this.M)-this.life)*(1-Math.exp(-dt*.8));
    this.Kb+=((.72+.80*Math.pow(this.M,.85)+.08*this.rush+.10*this.diveS*(this.vF<0?1:0))-this.Kb)*(1-Math.exp(-dt*1.4));this.K=this.Kb*this.kM;
    // ---- what is coming, and what the hand could learn next
    let nb=null;for(let i=Math.max(0,this.qi-1);i<Math.min(this.Q.length,this.qi+2)&&!nb;i++)for(const b of this.Q[i].boxes)if(!b.st&&b.t1-.12>tr){nb=b;break}this.nextB=nb;const near=nb&&nb.t0-tr<1.5;this.phrase+=((this.in||near?1:0)-this.phrase)*(1-Math.exp(-dt*4));
    this.cue=this.in?(this.in.b.q.boxes[this.in.b.k+1]?'launch':''):this.ready&&!this.hold?'in':this.ready?'again':!this.dive&&!near&&(this.onG?this.vF<-7:this.above>6&&this.vH<0)?'dive':''}
}
// a hand for tests. lag: how late it is (s); err: how far beside the middle it aims (m); miss: how many phrases it lets go by; slip: how often it forgets to press
export class Auto{constructor(run,o={}){this.r=run;this.o=o;this.lag=o.lag??.03;this.err=o.err??0;this.miss=o.miss??0;this.slip=o.slip??0;this.dv=o.dive??1;this.done=new Set()}
  rnd(k){const s=Math.sin(k*127.1+3.7)*43758.5;return s-Math.floor(s)}
  once(k){if(this.done.has(k))return false;this.done.add(k);return true}
  step(t,dt=1/90){const r=this.r,o=this.o;if(o.idle)return;if(o.mash){r.aim(Math.sin(t*5)*8);const a=Math.floor(t/.18),b=Math.floor((t-dt)/.18);if(a!==b)r.grip(a%2===0);return}if(o.holdall){if(!r.hold)r.grip(true)}
    if(r.in){const b=r.in.b,nb=b.q.boxes[b.k+1];r.aim(nb?nb.x:b.x);if(o.early&&t>b.t0+.08)r.grip(false);return}
    if(r.hold&&!o.holdall&&r.pq<=0)r.grip(false);let B=r.nextB;if(B&&this.rnd(B.q.i+.3)<this.miss)B=null;const k=B?B.n.i:-1;
    if(B&&B.t0-t<1.5){r.aim(B.x+this.err*Math.sin(t*3.1+k));if(r.dive)r.setDive(false);if(!r.hold&&t>=B.t0-.07+this.lag&&this.once('p'+k)&&this.rnd(k+.5)>=this.slip)r.grip(true)}
    else{r.aim(r.x*.98);if(this.dv){const want=r.onG?r.vF<-4:r.vH<-4&&r.above>2;if(want!==r.dive)r.setDive(want)}}}}
