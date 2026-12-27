// One run. Two ways of moving, one hand.
// On the land the rabbit runs: the hand leads it sideways, a flick up is a jump, a flick down a dive that hugs the slopes and turns their fall into momentum.
// In the steps of light it is light: the hand stays down and slides to where the steps go on, and a flick up throws it on, far higher than paws can jump. Whoever falls out lands in the grass and runs on.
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
    for(const n of this.N)n.st=0;for(const q of this.Q){q.st=0;q.got=0}for(const g of this.gems)g.st=0}
  emit(type,o={}){this.ev.push({type,...o});const k=type+(o.why?':'+o.why:'')+(o.far?':far':'');(this.cnt||(this.cnt={}))[k]=(this.cnt[k]||0)+1}
  score(p){this.points+=p;this.gain=this.gainT>.9?p:this.gain+p;this.gainT=0}
  get aloft(){return !!this.f||!this.onG}
  get onRoad(){return !!this.road}
  get share(){return this.w0?Math.min(1,this.w1/this.w0):0}
  // ---- the hand
  grip(on){this.hold=on;if(!on){this.tx=this.txR=null;this.off=0;this.dive=false}}
  // the hand says how far it has gone; where the light has carried the rabbit meanwhile is added to that
  aim(x){this.txR=x;const e=x+(this.off||0),c=clamp(e,-BOUND,BOUND);if(c!==e)this.off-=e-c;this.tx=c}
  anchor(){this.x0n=this.x;if(this.txR!=null){this.off=this.x-this.txR;this.tx=this.x}}
  jump(){this.jq=.16;this.dive=false}
  setDive(on){if(on&&this.in){this.leave('drop');this.vH=-8}this.dive=on}
  reset(){} drift(){}
  good(){this.streak++;this.best=Math.max(this.best,this.streak);const m=1+STEPS.filter(s=>this.streak>=s).length;if(m>this.mult)this.emit('mult',{m});this.mult=m;this.hitT=0;this.sing=1}
  leave(why){const q=this.in.q;this.in=null;this.cool=why==='end'?.10:.30;this.relT=0;this.light=.30;this.vH=why==='end'?clamp(this.topV,-12,22)+3:why==='slip'?Math.min(this.topV,3):this.topV;this.apex=0;this.emit('exit',{why,q})}
  update(t,dt){const c=this.c,ch=this.ch,px=this.x,pH=this.H,was=this.fw;this.t=t;this.relT+=dt;this.hitT+=dt;this.gainT+=dt;this.jumpT+=dt;this.cool-=dt;this.jq-=dt;this.coy-=dt;this.light-=dt;this.rush=Math.max(0,this.rush-dt*.7);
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
    if(this.jq>0){if(this.in){const q=this.in.q,p=q.pieces[this.in.k],nx=q.runs[p.r+1],T=nx?nx.t0-tr:0;let v;
        if(nx&&T>.22&&T<2.1){const Hb=ch.top(q.pieces[nx.p0],nx.t0)+.3;v=clamp((Hb-this.H+.5*G*T*T)/T,12,56);this.aimR=nx;this.light=T+.25}else{v=25+11*this.M;this.aimR=null;this.light=.75}
        this.in=null;this.cool=.14;this.vH=v;this.apex=0;this.relT=0;this.rush=1;this.jq=0;this.jumpT=0;this.emit('throw',{vx:this.vx,vz:v,far:!!nx,n:{pw:1+.4*this.M}})}
      else if(this.onG||this.coy>0){this.vH=Math.max(this.vF,0)*.6+13+11*this.M;this.onG=false;this.coy=0;this.jq=0;this.jumpT=0;this.apex=0;this.road=null;this.emit('leap',{pw:this.M})}}
    // ---- in the light
    if(this.in){const q=this.in.q;let p=q.pieces[this.in.k];while(p&&tr>=p.t1){const n=q.pieces[this.in.k+1];if(n&&n.t0-p.t1<.03){this.in.k++;if(!n.kind&&Math.abs(this.x-n.xa)>n.w/2+this.LV.m)break;p=n;if(!p.kind)this.anchor()}else p=null}
      if(!p)this.leave('end');else if(tr>=p.t1)this.leave('slip');else{const cx=ch.cx(p,tr),top=ch.top(p,tr);
        // a step holds the light between its rims. Where the steps go on to a side, the light is carried there, if the hand has slid that way since the note began
        if(!p.kind){const e=p.w/2-.25;if(Math.abs(this.x-cx)>e){this.x=clamp(this.x,cx-e,cx+e);this.vx*=.5}}
        else{const d=Math.sign(p.xb-p.xa);if(d&&(((this.tx??this.x)-(this.x0n??this.x))*d>.8||this.kx*d>.3||this.vx*d>5)){const o=clamp((this.x0n??p.xa)-p.xa,-1.2,1.2);this.x+=(cx+o-this.x)*(1-Math.exp(-dt*34));this.carry=1}}
        if(!this.hold)this.leave('letgo');
        else{this.topV+=(clamp((top-this.H)/dt,-60,60)-this.topV)*(1-Math.exp(-dt*20));this.H=top;this.vH=this.topV;this.onG=false;for(const n of q.notes)if(n.st===0&&n.t<=tr+.02&&n.t>tr-.16){n.st=1;q.got++;this.got++;this.w1++;this.M=Math.min(1,this.M+.022);this.score(20*this.mult);this.good();this.emit('catch',{n,cl:true})}}}}
    // ---- or drawn into it: whoever comes near a step with the hand down is taken in
    if(!this.in&&this.cool<=0&&this.hold){out:for(let i=Math.max(0,this.qi-1);i<Math.min(this.Q.length,this.qi+2);i++){const q=this.Q[i];if(tr<q.t0-.02||tr>q.t1)continue;for(let k=0;k<q.pieces.length;k++){const p=q.pieces[k];if(tr<p.t0||tr>=p.t1)continue;const cx=ch.cx(p,tr),top=ch.top(p,tr),aim=this.aimR&&this.aimR===q.runs[p.r];
        if(Math.abs(this.x-cx)<p.w/2+this.LV.m+(aim?.9:0)&&this.H>top-(aim?5:1.8)&&this.H<top+(aim?5:1.7)){this.in={q,k};this.anchor();this.onG=false;this.dive=false;this.aimR=null;this.road=null;this.topV=this.vF;this.H=top;if(!q.st){q.st=1;this.tried++;this.row=0;this.sing=1}this.emit('enter',{q,ramp:!!p.ramp});break out}}}}
    // ---- on the land and in the air
    if(!this.in){if(this.aimR&&tr>this.aimR.t0+.3)this.aimR=null;
      if(this.onG){const free=this.H+this.vH*dt-.5*G*dt*dt;if(!this.dive&&F<free-.05&&!f){this.onG=false;this.H=free;this.vH-=G*dt;this.coy=.12;this.apex=0}else{this.H=F;this.vH=this.vF;
          // a dive on a slope: the fall of the land becomes momentum
          if(this.dive){if(this.vF<-2.5)this.M=Math.min(1,this.M+dt*.20*clamp(-this.vF/20,0,1.3));else if(this.vF>2.5)this.M=Math.max(0,this.M-dt*.12*clamp(this.vF/20,0,1))}}}
      else{this.vH-=G*(this.dive?2.6:1)*dt;if(this.dive&&this.vH>-10)this.vH-=50*dt;if(this.aimR){const p=this.Q.find(q=>q.runs.includes(this.aimR)).pieces[this.aimR.p0],d=p.xa-this.x,T=this.aimR.t0-tr;if(T<.45&&Math.abs(d)<p.w/2+2.6&&this.tx===null)this.vx+=d*10*dt}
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
    const lv=(this.x-px)/dt,uv=(this.H-pH)/dt;this.lat+=(clamp(lv,-130,130)-this.lat)*(1-Math.exp(-dt*24));this.vh+=(clamp(uv,-130,130)-this.vh)*(1-Math.exp(-dt*22));this.sp=Math.hypot(this.lat,this.in?this.vh:0);this.airT=this.aloft&&!this.in?this.airT+dt:0;
    const li=this.in?1:this.light>0?.85:0;this.liq+=(li-this.liq)*(1-Math.exp(-dt*(li>this.liq?30:9)));this.dim*=Math.exp(-dt*1.2);this.diveS+=((this.dive?1:0)-this.diveS)*(1-Math.exp(-dt*14));
    this.M=Math.max(.1,this.M-dt*(.012+.022*this.M));this.pace=this.M;const tg=clamp(.15+.5*this.M+.3*this.rush+(this.in?.2:0),0,1);this.flow+=(tg-this.flow)*(1-Math.exp(-dt*2.4));this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.6));this.life+=(lerp(.5,1,this.M)-this.life)*(1-Math.exp(-dt*.8));
    this.Kb+=((.72+.80*Math.pow(this.M,.85)+.08*this.rush+.10*this.diveS*(this.vF<0?1:0))-this.Kb)*(1-Math.exp(-dt*1.4));this.K=this.Kb*this.kM;
    // ---- what the hand could learn next
    const q=this.Q[this.qi];this.cue=this.in?(tr>this.in.q.runs[this.in.q.pieces[this.in.k].r].t1-.8?'launch':''):q&&!q.st&&q.t0-tr<1.7&&q.t0-tr>-.2?'in':!this.dive&&(this.onG?this.vF<-7&&(!q||q.t0-tr>1.2):this.above>6&&this.vH<0&&!this.aimR)?'dive':''}
}
// a hand for tests. lag: how late it follows (s); err: how far beside the middle (m); miss: how many runs of steps it lets go by; jump, dive: whether it does those at all
export class Auto{constructor(run,o={}){this.r=run;this.o=o;this.lag=o.lag??.10;this.err=o.err??0;this.miss=o.miss??0;this.jp=o.jump??1;this.dv=o.dive??1;this.done=new Set()}
  rnd(k){const s=Math.sin(k*127.1+3.7)*43758.5;return s-Math.floor(s)}
  step(t,dt=1/90){const r=this.r,ch=r.ch,o=this.o;if(o.idle)return;if(!r.hold)r.grip(true);if(o.mash){r.aim(Math.sin(t*5)*8);if(Math.floor(t/.4)!==Math.floor((t-dt)/.4))r.jump();return}
    let q=null;for(let i=Math.max(0,r.qi-1);i<Math.min(r.Q.length,r.qi+2);i++){const c=r.Q[i];if(c.t1>t&&c.t0-t<1.4){q=c;break}}if(q&&this.rnd(q.i+.3)<this.miss)q=null;
    if(q){const ta=Math.max(q.t0,t+.18-this.lag);let p=q.pieces.find(p=>ta>=p.t0&&ta<p.t1);if(!p){const nx=q.runs.find(R=>R.t0>t);p=nx?q.pieces[nx.p0]:null}
      if(p)r.aim(ch.cx(p,clamp(ta,p.t0,p.t1))+this.err*Math.sin(t*3.1+q.i));
      if(r.in&&this.jp){const pc=q.pieces[r.in.k],R=q.runs[pc.r],key=q.i*10+pc.r;if(t>R.t1-.10&&!this.done.has(key)){this.done.add(key);if(this.rnd(key+.7)>=(o.nojump||0))r.jump()}}
      const fall=this.dv&&!r.in&&!r.onG&&!r.aimR&&r.above>1.5&&r.vH<6&&q.t0-t<1.1;if(fall!==r.dive)r.setDive(fall)}
    else{r.aim(r.x*.98);if(this.dv){const want=r.onG?r.vF<-4:r.vH<-4&&r.above>2;if(want!==r.dive)r.setDive(want)}}}}
