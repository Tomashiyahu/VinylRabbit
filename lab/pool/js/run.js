// One run, one hand, on a way of hills that rise and fall with the song.
// The hand leads the rabbit sideways. A flick down is a slam: it comes down at once, and if that is on the falling side of a hill, the fall turns into speed. Over the light it is the way in.
// The light lies between two lines, and the second line is a moment of the song. Inside, the rabbit slides from side to side as fast as the hand goes, drinks light and gathers swing; at the line it has to leap.
// A flick up lets go: where the flick points is where it flies, and how hard it was is how high and how fast; the nearer to the line, the better. Who does not leap falls out of the light and has nothing of it.
// In the air a hand that simply stays down keeps the rabbit light: it drifts on in long waves for as long as the light it drank lasts. That is the reward.
// x = metres to the side, H = height in the world, z = above the rail. M = momentum, 0..1. S = swing, 0..1. E = light, 0..1.
import{clamp,lerp,smooth}from'./song.js';
export const FEET=1.2,STEPS=[3,7,14];
const G=30;
export class Run{
  constructor(course,chart){this.c=course;this.ch=chart;this.P=chart.pools;this.LV=chart.LV;this.lv=chart.level;this.B=course.song.beat;this.roads=chart.roads;this.gems=chart.gems;this.Q=[];
    this.x=this.vx=0;this.tx=null;this.H=this.vH=this.F=this.vF=0;this.onG=true;this.y=this.z=this.base=0;this.kx=this.ky=this.tilt=0;this.hold=false;this.dive=false;this.diveS=0;this.jq=0;this.jd=0;this.coy=0;this.jumpT=9;this.apex=0;
    this.M=.2;this.pace=.2;this.kM=1;this.Kb=.72;this.K=.72;this.life=.7;this.dead=false;this.lost=0;this.w0=this.w1=0;this.got=0;this.points=0;this.gemN=0;this.peak=0;this.best=0;this.streak=0;this.mult=1;
    this.rush=0;this.lead=0;this.flow=this.flowS=.4;this.lat=this.vh=0;this.airT=0;this.liq=0;this.sp=0;this.hitT=9;this.relT=9;this.dim=0;this.sing=1;this.gain=0;this.gainT=9;this.ev=[];this.above=0;
    this.t=-3;this.tier=0;this.road=null;this.gi=0;this.pi=0;this.fi=0;this.gnd=true;this.cue='';this.act=[];this.first=true;this.phrase=0;
    this.E=.3;this.S=0;this.light=false;this.wv=0;this.sear=null;this.want=false;this.out=9;this.lx=0;this.fling=0;this.fly_=0;this.lau=null;this.jp=.6;this.near=null;this.nearR=null;this.wall=null;this.slid=0;this.vP=0;this.press=false;this.slT=9;this.hopT=9;this.ed=[-20,20];
    for(const g of this.gems)g.st=0;for(const r of this.roads)r.won=0}
  emit(type,o={}){this.ev.push({type,...o});(this.cnt||(this.cnt={}))[type]=(this.cnt[type]||0)+1}
  score(p){this.points+=p;this.gain=p;this.gainT=0}
  get aloft(){return !!this.f||!this.onG}
  get onRoad(){return !!this.road}
  get share(){return this.w0?Math.min(1,this.w1/this.w0):0}
  lim(x){return clamp(x,this.ed[0],this.ed[1])}
  // ---- the hand. steer: it has gone so many metres to the side
  grip(on){if(on&&!this.hold)this.tx=this.x;if(!on){this.dive=false;this.want=false;this.tx=null;if(this.sear)this.leave('letgo')}this.hold=on}
  steer(d){this.tx=this.lim((this.tx??this.x)+d)}
  aim(x){this.tx=this.lim(x)}
  // a flick up. d: how far it slants, metres aside for each metre up; p: how hard, 0..1. The hand goes on for a moment after the leap has begun: boost tells how hard it really was
  jump(d=0,p=.6){this.jq=.16;this.jd=clamp(d,-1.8,1.8);this.jp=p;this.dive=false;this.want=false}
  boost(d,p){const l=this.lau;if(!l||this.t-l.t>.2||this.onG||p<=l.p)return;const q=p-l.p;this.vH+=l.up*q;this.fling+=clamp(d,-1.8,1.8)*l.sd*q;this.M=Math.min(1,this.M+.14*q);this.rush=Math.max(this.rush,.3+.7*p);l.p=p}
  setDive(on){this.dive=on;if(on){this.want=true;this.slT=0;if(!this.onG)this.vH=Math.min(this.vH,-30)}}
  tap(){} untap(){} reset(){} drift(){} push(){}
  good(){this.streak++;this.best=Math.max(this.best,this.streak);const m=1+STEPS.filter(s=>this.streak>=s).length;if(m>this.mult)this.emit('mult',{m});this.mult=m;this.hitT=0;this.sing=1}
  // how many metres inside the light a place is; on the land, or on an island
  depth(s,x,r){return(r?!r.p||s<r.p.s0||s>r.p.s1?-9:r.w*1.02-Math.abs(x-r.x):this.c.burn(s,x)>.4?Math.min(x-this.ed[0],this.ed[1]-x)+.6:-9)-(r?0:this.LV.cut)}
  leave(why){this.sear=null;this.relT=0;this.out=0;this.emit('exit',{why});if(why!=='jump'){this.S*=.25;if(why==='end'){this.streak=0;this.mult=1;this.M*=.88}}}
  // let go: up as hard as the hand threw, and that way
  launch(d,p,pool){this.H=Math.max(this.H,this.F);const s_=this.S,tm=pool?clamp(1-Math.abs(pool.t1-this.t)/.5,0,1):0;if(this.sear)this.leave('jump');this.vH=Math.max(clamp(this.vF,0,12)*.35+5+17*p+6*s_+4*tm,clamp(this.vP,0,30)*.85+3+9*p);this.fling=d*(7+17*p+10*s_);if(this.tx!==null)this.tx=this.x;this.vx=0;this.apex=0;this.onG=false;this.road=null;this.coy=0;this.jq=0;this.jumpT=0;this.hopT=0;this.wv=0;this.S*=.4;this.lau={t:this.t,p,up:17,sd:17};this.thr=true;
    this.M=Math.min(1,this.M+.02+.20*p+.08*s_+.06*tm);this.rush=Math.max(this.rush,.3+.5*p+.2*s_);if(tm>.35){this.good();this.score(Math.round(30+50*tm+40*s_)*this.mult);this.got++}this.emit('throw',{end:tm>.35,tm,pw:p,vx:this.fling,vz:this.vH,far:false,n:{pw:1+.5*p}})}
  update(t,dt){const c=this.c,px=this.x,pH=this.H,was=this.fw;this.t=t;this.relT+=dt;this.hitT+=dt;this.gainT+=dt;this.jumpT+=dt;this.out+=dt;this.jq-=dt;this.coy-=dt;this.rush=Math.max(0,this.rush-dt*.7);
    const s=c.s(t),f=this.f=this.fw=c.flightAt(t),ed=c.edges(s,this.ed);{const k=smooth(c.end0-3*this.B,c.end0-.6*this.B,t);ed[0]=lerp(ed[0],-7,k);ed[1]=lerp(ed[1],7,k)}const lim=x=>clamp(x,ed[0],ed[1]);this.slT+=dt;this.hopT+=dt;this.base=c.base(t);const ln=c.line(s);this.act=this.roads.filter(r=>t>r.t0-.4&&t<r.t1+.2);while(this.pi<this.P.length&&this.P[this.pi].t1<t)this.pi++;
    const pool=this.P[this.pi]&&this.P[this.pi].t0<=t?this.P[this.pi]:null;if(pool)this.w0+=dt;
    while(this.fi<this.P.length&&this.P[this.fi].t0-2.3<=t){const p=this.P[this.fi++];this.front=p.s1+30;this.emit('pulse',{p,first:true})}
    // ---- sideways
    this.fling*=Math.exp(-dt*1.5);if(Math.abs(this.fling)>.3&&!this.sear){this.x+=this.fling*dt;if(this.tx!==null)this.tx=lim(this.tx+this.fling*dt)}
    const key=clamp(this.kx+this.tilt,-1,1);
    if(this.sear){// in the light there is nothing between the hand and the rabbit; only the rim holds it
      let want=this.hold&&this.tx!==null&&!key?this.x+(this.tx-this.x)*(1-Math.exp(-dt*34)):this.x+key*85*dt;const r=this.road;want=clamp(want,this.x-190*dt,this.x+190*dt);let x=this.x,n=Math.ceil(Math.abs(want-x)/.4)||1,st=(want-x)/n;
      if(this.depth(s,x,r)<.5){// the burn has drawn in under it: carried along with its rim
        let k=0;for(let q=.25;q<4;q+=.25){if(this.depth(s,x+q,r)>=.5){k=q;break}if(this.depth(s,x-q,r)>=.5){k=-q;break}}if(k)x+=k;else x=NaN}
      let rim=0;if(x===x)for(let i=0;i<n;i++){if(this.depth(s,x+st,r)<.5){rim=Math.sign(st);break}x+=st}
      if(x!==x){const e=pool&&pool.s1-s<30||r&&r.s1-s<12;this.leave(e?'end':'edge');}
      else{const d=Math.abs(x-px);this.vx=(x-px)/dt;this.x=x;this.slid+=d;this.S=Math.min(1,this.S+d/62);this.E=Math.min(1,this.E+dt*.13+d*.0030);this.lx+=(this.vx-this.lx)*(1-Math.exp(-dt*22));
        if(rim&&this.tx!==null)this.tx=clamp(this.tx,this.x-3,this.x+3)}}
    else if(this.tx!==null&&!key){const ag=this.light?1.0:1.15;this.vx+=((this.tx-this.x)*90*ag-this.vx*17*ag)*dt;this.vx=clamp(this.vx,-75,75);this.x+=this.vx*dt}
    else if(key){this.tx=null;this.vx+=(key*(this.light?34:28)-this.vx)*(1-Math.exp(-dt*9));this.x+=this.vx*dt}
    else{// nobody steers: on a bank it runs down towards the middle of the way
      const sl=this.onG&&!this.road?(c.ground(s,this.x+1)-c.ground(s,this.x-1))/2:0;this.vx+=-clamp(sl,-1.2,1.2)*26*dt;this.vx*=Math.exp(-dt*(this.onG?1.6:.5));this.vx=clamp(this.vx,-30,30);this.x+=this.vx*dt}
    if(this.x!==lim(this.x)){this.x=lim(this.x);this.vx=0}
    // ---- what is under it: the land, or an island. A cliff that is too high to step up stops it
    let F=f?this.base:c.ground(s,this.x),road=null;if(!f&&!this.sear&&!this.first&&F>this.H+2.2&&c.ground(s,px)<F-1){this.x=px;this.vx*=.5;F=c.ground(s,px)}
    if(!this.sear||this.road)for(const r of this.act){if(t<r.t0||t>r.t1||Math.abs(this.x-r.x)>r.w)continue;const h=r.h(s);if(h>F&&h<=this.H+.8){F=h;road=r}}
    if(this.first){this.H=F;this.F=F;this.first=false}const vF=clamp((F-this.F)/dt,-90,90);{const h=road?q=>road.h(q):q=>c.ground(q,this.x),v=c.v(t);this.vP=f?0:(h(s+2)-h(s-2))/4*v}const vP=this.vP;if(this.dive&&this.onG&&this.slT>.25&&vP>-1.5||this.sear)this.dive=false;if(this.want&&this.onG&&this.slT>.55&&t-(this.fellT??-9)>.3)this.want=false;this.press=this.dive;this.F=F;this.vF+=(vF-this.vF)*(1-Math.exp(-dt*14));
    // ---- a flick up: out of the light with all the swing there is; from the grass, a jump
    if(this.jq>0&&(this.onG||this.coy>0)){const lit=this.sear||this.out<.16;if(lit)this.launch(this.jd,this.jp,pool||this.P[this.pi-1]);
      else{this.H=Math.max(this.H,F);this.vH=clamp(this.vF,0,20)*.45+7+10*this.jp+5*this.M;this.fling=this.jd*(5+9*this.jp);this.lau={t,p:this.jp,up:10,sd:9};this.hopT=0;this.onG=false;this.coy=0;this.jq=0;this.jumpT=0;this.apex=0;this.road=null;this.wv=0;this.emit('leap',{pw:this.M,vx:this.fling,vz:this.vH,n:{pw:1}})}}
    // ---- light in the air, while the hand simply stays down
    this.fly_=this.onG?0:this.fly_+dt;const may=(this.hold||this.ky>0)&&!this.onG&&!f&&!this.dive&&this.E>(this.light?.005:.05)&&this.fly_>.12&&(this.light||this.thr&&this.vH<26||this.H-F>3&&this.vH<2);
    if(!this.light&&may){this.light=true;this.emit('light',{})}else if(this.light&&!may){this.light=false;this.relT=0;this.emit('dark',{})}
    if(this.onG){const free=this.H+this.vH*dt-.5*G*dt*dt;if(!this.dive&&!this.sear&&!f&&vP>-3&&F<free-.004&&this.vP<this.vPm-1.5&&this.vPm>7){// off the crest
        this.onG=false;const up=Math.min(this.vPm*(.55+.5*this.M),11+8*this.M);this.vH=clamp(Math.max(this.vP,up),0,20);this.H+=this.vH*dt;this.coy=.14;this.apex=0;this.hopT=0;this.emit('hop',{up})}
      else{this.H=F;this.vH=clamp(this.vF,-60,30);this.vPm=Math.max(vP,(this.vPm||0)-60*dt);
        if(!this.sear&&!f){const w=this.dive?.34:.10;this.M=clamp(this.M+dt*w*(vP<-3?clamp(-vP/18,0,1.3):vP>3?-clamp(vP/18,0,1.3):0),0,1);
          // a slam on the ground, just where the hill begins to fall
          if(this.dive&&this.slT<dt*1.5&&t-(this.caT??-9)>.7*this.B&&vP<5&&vP>-16&&c.ground(s+c.v(t)*.35,this.x)<F-1.5)this.caught(clamp(1-Math.abs(vP+3)/16,.3,1)*.8)}}}
    else{if(this.light){// it rises on its swing, and then goes on in long waves, one to two beats, sinking a little
        this.wv+=dt;const w=2*Math.PI/(2*this.B),vT=7*Math.sin(this.wv*w)-5,k=this.vH>vT?1.7:3;this.vH+=(vT-this.vH)*(1-Math.exp(-dt*k));this.E=Math.max(0,this.E-dt*.31);const sw=Math.cos(this.wv*w*.5)*3.2*dt;this.x=lim(this.x+sw);if(this.tx!==null)this.tx=lim(this.tx+sw);this.points+=dt*15*this.mult}
      else this.vH-=G*(this.dive?3.2:1)*dt;
      this.H+=this.vH*dt;this.apex=Math.max(this.apex,this.H-F);
      if(this.H<=F){const rel=this.vH-vF,k=clamp(-rel/34,.15,1.2),fall=clamp(-this.vH/45,0,1);this.onG=true;this.H=F;this.road=road;this.fell=fall;if(this.light){this.light=false;this.emit('dark',{})}
        // where it comes down is what counts: on the falling side of a hill all of the fall turns into speed; on the rising side it is lost
        if(vP<-3&&this.apex>1.2&&!f)this.caught(clamp(-vP/20,0,1)*clamp(.35+this.apex/9,.4,1)*(this.dive?1:.45));else if(vP>6&&this.apex>2&&!road&&!this.want){this.M=Math.max(.08,this.M-.10*clamp(vP/22,0,1));this.streak=0;this.mult=1;this.emit('bump',{})}
        if(road&&road.isle&&!road.won){road.won=1;this.score(60*this.mult);this.M=Math.min(1,this.M+.05);this.emit('up',{k:road.step+1})}
        this.lau=null;this.thr=false;this.vPm=vP;this.vH=this.vF;this.emit('land',{k,small:!!f||k<.3||this.want,road:!!road});this.apex=0;this.fellT=t}}
    if(this.onG){if(!this.sear)this.road=road;else if(this.road&&!road)this.leave('end'),this.road=null;this.tier=this.road?1:0}
    if(f&&!was&&this.onG)this.emit('fly',{f});
    // ---- in the light, or into it. The way in is already swing: the fall, and the slide that led there
    if(this.sear){this.M=Math.min(1,this.M+dt*.09);this.points+=dt*(20+60*Math.min(1,Math.abs(this.lx)/80))*this.mult;if(!this.road)this.w1+=dt;this.hitT=Math.min(this.hitT,.15)}
    else if(this.hold&&!f&&this.out>.12&&this.want&&(this.onG||this.H-F<1.5)&&this.depth(s,this.x,this.road)>.6){this.onG=true;this.H=F;if(this.light){this.light=false;this.emit('dark',{})}this.sear=pool||{road:this.road};this.dive=false;this.want=false;this.inT=t;this.lx=this.vx;const fr=t-(this.fellT??-9)<.1?this.fell:0;this.S=clamp(Math.max(this.S,.12)+.28*fr+.25*clamp(Math.abs(this.vx)/45,0,1),0,1);this.tx=this.x;this.fling=0;this.emit('enter',{good:true,fall:fr})}
    if(!this.sear)this.S*=Math.exp(-dt*(this.onG?1.1:.35));else this.S=Math.max(0,this.S-dt*.09);
    // ---- diamonds
    while(this.gi<this.gems.length&&this.gems[this.gi].t<=t){const g=this.gems[this.gi++],gh=g.r?g.r.h(s):g.abs?g.h:c.ground(s,g.x)+(g.up||0);if(Math.abs(g.x-this.x)<3.4&&Math.abs(this.H-gh)<3.4){g.st=1;this.gemN++;this.score((g.r?25:g.abs?15:5)*this.mult);this.emit('gem',{q:g})}}
    // ---- an island lets a rising rabbit through and carries a falling one; who sinks against its side is lifted onto it, or slips off beside it
    if(!this.onG&&this.vH<-1)for(const r of this.act){if(t<r.t0||t>r.t1)continue;const h=r.h(s),e=this.x-r.x,q=h-this.H;if(Math.abs(e)>r.w+1||q<.2||q>r.w*.8+2)continue;if(q<2.6&&!this.dive){this.H+=Math.min(q+.1,40*dt)}else{const m=(e<0?-1:1)*46*dt;this.x=lim(this.x+m);if(this.tx!==null)this.tx=lim(this.tx+m);this.vH=Math.min(this.vH,3)}}
    // ---- how it feels from outside
    this.y=this.H-this.base;this.z=this.H-ln;this.above=Math.max(0,this.H-F);this.gnd=this.onG;this.peak=Math.max(this.peak,this.z);
    const lv=(this.x-px)/dt,uv=(this.H-pH)/dt;this.lat+=(clamp(lv,-160,160)-this.lat)*(1-Math.exp(-dt*20));this.vh+=(clamp(uv,-130,130)-this.vh)*(1-Math.exp(-dt*20));this.sp=Math.hypot(this.lat,this.light||this.sear?this.vh:0);this.airT=this.aloft&&!this.light?this.airT+dt:0;
    const li=this.light||this.sear?1:0;this.liq+=(li-this.liq)*(1-Math.exp(-dt*(li>this.liq?26:10)));this.dim*=Math.exp(-dt*1.2);this.diveS+=((this.dive&&!this.sear?1:0)-this.diveS)*(1-Math.exp(-dt*14));this.phrase+=((this.light?1:0)-this.phrase)*(1-Math.exp(-dt*3));
    this.M=Math.max(.1,this.M-dt*(.012+.075*this.M));this.pace=this.M;const tg=clamp(.15+.45*this.M+.25*this.rush+.25*this.S+(li?.2:0),0,1);this.flow+=(tg-this.flow)*(1-Math.exp(-dt*2.4));this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.6));this.life+=(lerp(.45,1,this.E)-this.life)*(1-Math.exp(-dt*2));
    this.Kb+=((.64+.86*Math.pow(this.M,.9)+.08*this.rush+.10*this.diveS*(this.vF<0?1:0)+(this.sear?.10+.12*this.S:this.light?.10:0))-this.Kb)*(1-Math.exp(-dt*1.6));this.K=this.Kb*this.kM;
    // ---- what the hand could learn next
    const nx=pool||(this.P[this.pi]&&this.P[this.pi].t0-t<1?this.P[this.pi]:null);this.near=nx;this.nearR=this.roads.find(r=>r.t0>t+.15&&r.t0<t+2)||null;
    this.cue=this.sear?(pool&&pool.t1-t<.62?'jump':'slide'):nx&&nx.t0-t<.55&&!this.want?'in':!this.onG&&!this.hold&&this.E>.2&&this.H-F>3?'fly':!this.onG&&!this.light&&vP<-6&&this.H-F>2&&!this.dive?'slam':''}
  // a slope well caught
  caught(q){this.caT=this.t;this.M=Math.min(1,this.M+.03+.17*q);this.E=Math.min(1,this.E+.05*q);this.rush=Math.max(this.rush,.4+.5*q);if(q>.42){this.good();this.got++;this.score(Math.round(20+40*q)*this.mult)}this.emit('surge',{g:q*.3,q})}
}
// a hand for tests. lag: how late it is (s); slip: how often it misses; sweep: metres a second it slides at; pw: how hard it throws; isles: whether it goes for the upper way
export class Auto{constructor(run,o={}){this.r=run;this.o=o;this.lag=o.lag??.05;this.slip=o.slip??0;this.sw=o.sweep??60;this.pw=o.pw??.8;this.dir=1;this.k=0;this.T=null;this.q=null}
  rnd(k){const s=Math.sin(k*127.1+3.7)*43758.5;return s-Math.floor(s)}
  step(t,dt=1/90){const r=this.r,o=this.o,c=r.c;if(o.idle)return;if(!r.hold)r.grip(true);if(o.hold)return;if(o.mash){r.aim(Math.sin(t*3)*14);const a=Math.floor(t/.25),b=Math.floor((t-dt)/.25);if(a!==b){if(a%2)r.jump(0,.6);else r.setDive(true)}return}
    const pool=r.P[r.pi],v=c.v(t);
    if(r.sear){if(!pool)return;if(t>pool.t1-.10-this.lag&&this.q!==pool.i+.5){this.q=pool.i+.5;const N=o.isles&&r.roads.find(q=>q.t0>t+.4&&q.t0<t+1.35&&(this.pw>.9?q.step===3||q.step===0:q.step!==3));this.T=N||null;if(this.rnd(++this.k)>=this.slip)r.jump(clamp(((N?N.x:0)-r.x)/20,-1.4,1.4),this.pw);return}
      if(r.x>r.ed[1]-1||r.road&&r.x>r.road.x+r.road.w-1.5)this.dir=-1;else if(r.x<r.ed[0]+1||r.road&&r.x<r.road.x-r.road.w+1.5)this.dir=1;r.steer(this.dir*this.sw*dt);return}
    // into the light: a slam just past the line
    if(pool&&t>pool.t0+.02+this.lag&&pool.t1-t>.35&&this.q!==pool&&this.q!==pool.i+.5){this.q=pool;if(this.rnd(++this.k+.3)>=this.slip)r.setDive(true);return}
    if(r.road&&o.isles){const N=r.roads.find(q=>q.t0>r.road.t1&&q.t0<r.road.t1+.9&&q.step!==3);r.aim(N?lerp(r.road.x,N.x,.6):r.road.x);if(r.road.t1-t<.12+this.lag*.5&&!r.road.p&&this.n!==r.road){this.n=r.road;this.T=N;r.jump(N?clamp((N.x-r.x)/16,-1.4,1.4):0,.5)}return}
    if(this.T){const N=this.T;r.aim(N.x);if(t>N.t0+.02&&r.H>N.h(c.s(t))+1.2&&Math.abs(r.x-N.x)<N.w*.8&&!r.dive&&!(pool&&N.p&&t<pool.t0))r.setDive(true);if(t>N.t1-.1||r.onG&&t>N.t0-.2)this.T=null;return}
    if(!r.onG&&!r.dive&&!r.light&&r.H-r.F>2&&!(r.lau&&t-r.lau.t<.5)){const s=c.s(t+.18),sl=(c.ground(s+4,r.x)-c.ground(s-4,r.x))/8*v;if(sl<-8&&this.rnd(Math.floor(t*2))>=this.slip)r.setDive(true)}
    r.aim(r.x*.99)}}
