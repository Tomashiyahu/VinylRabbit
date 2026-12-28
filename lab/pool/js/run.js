// One run, one hand, on a way of hills that rise and fall with the beat.
// The hand leads the rabbit sideways, and while it is down it is weight: it presses the rabbit into the slope. Pressed down a hill it gathers momentum, pressed up a hill it loses some; let go on the rise and it flies off the crest, further the more momentum there is.
// A flick down is a slam: straight down, to catch the slope that is just beginning. Over the sun's burn it is also the way in.
// The burn is short. In it the rabbit is light in light and slides from rim to rim as fast as the hand goes; every metre is swing. A flick up before it ends throws it out: the flick says where to, the swing says how high. Who stays too long just drops out of it.
// A flick up that stays: the rabbit leaps, becomes light, and drifts on in long waves for as long as its light lasts.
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
    this.E=.3;this.S=0;this.light=false;this.wv=0;this.arm=false;this.sear=null;this.want=false;this.out=9;this.lx=0;this.fling=0;this.near=null;this.nearR=null;this.wall=null;this.slid=0;this.vP=0;this.press=false;this.slT=9;this.hopT=9;this.ed=[-20,20];
    for(const g of this.gems)g.st=0;for(const r of this.roads)r.won=0}
  emit(type,o={}){this.ev.push({type,...o});(this.cnt||(this.cnt={}))[type]=(this.cnt[type]||0)+1}
  score(p){this.points+=p;this.gain=p;this.gainT=0}
  get aloft(){return !!this.f||!this.onG}
  get onRoad(){return !!this.road}
  get share(){return this.w0?Math.min(1,this.w1/this.w0):0}
  lim(x){return clamp(x,this.ed[0],this.ed[1])}
  // ---- the hand. steer: it has gone so many metres to the side
  grip(on){if(on&&!this.hold)this.tx=this.x;if(!on){this.dive=false;this.arm=false;this.want=false;this.tx=null;if(this.sear)this.leave('letgo')}this.hold=on}
  steer(d){this.tx=this.lim((this.tx??this.x)+d)}
  aim(x){this.tx=this.lim(x)}
  // a flick up. d: how far it slants, metres aside for each metre up
  jump(d=0){this.jq=.16;this.jd=clamp(d,-1.6,1.6);this.dive=false;this.arm=true;this.want=false}
  setDive(on){this.dive=on;if(on){this.arm=false;this.want=true;this.slT=0;if(!this.onG)this.vH=Math.min(this.vH,-30)}}
  tap(){} untap(){} reset(){} drift(){} push(){}
  good(){this.streak++;this.best=Math.max(this.best,this.streak);const m=1+STEPS.filter(s=>this.streak>=s).length;if(m>this.mult)this.emit('mult',{m});this.mult=m;this.hitT=0;this.sing=1}
  // how many metres inside the light a place is; on the land, or on an island
  depth(s,x,r){return(r?!r.lit?-9:r.w*1.02-Math.abs(x-r.x)+Math.min(0,Math.min(s-r.s0-3,r.s1-3-s)):this.c.burn(s,x))-this.LV.cut}
  leave(why){this.sear=null;this.relT=0;this.out=0;this.emit('exit',{why});if(why!=='jump'){this.S*=.25;if(why==='end'){this.streak=0;this.mult=1;this.M*=.88}}}
  // let go of the swing: up as high as it reaches, and that way
  launch(d,end){const s_=this.S;if(this.sear)this.leave('jump');this.vH=clamp(this.vF,0,16)*.5+13+16*s_;this.fling=d*(13+24*s_);if(this.tx!==null)this.tx=this.x;this.vx=0;this.apex=0;this.onG=false;this.road=null;this.coy=0;this.jq=0;this.jumpT=0;this.arm=true;this.wv=0;this.S*=.45;this.M=Math.min(1,this.M+.02+.20*s_);this.rush=Math.max(this.rush,.4+.5*s_);
    if((end||s_>.5)&&this.t-this.inT>.22){this.good();this.score(Math.round(30+90*s_)*this.mult);this.got++}this.emit('throw',{end,pw:s_,vx:this.fling,vz:this.vH,far:false,n:{pw:1+.4*s_}})}
  update(t,dt){const c=this.c,px=this.x,pH=this.H,was=this.fw;this.t=t;this.relT+=dt;this.hitT+=dt;this.gainT+=dt;this.jumpT+=dt;this.out+=dt;this.jq-=dt;this.coy-=dt;this.rush=Math.max(0,this.rush-dt*.7);
    const s=c.s(t),f=this.f=this.fw=c.flightAt(t),ed=c.edges(s,this.ed);{const k=smooth(c.end0-3*this.B,c.end0-.6*this.B,t);ed[0]=lerp(ed[0],-7,k);ed[1]=lerp(ed[1],7,k)}const lim=x=>clamp(x,ed[0],ed[1]);this.slT+=dt;this.hopT+=dt;this.base=c.base(t);const ln=c.line(s);this.act=this.roads.filter(r=>t>r.t0-.4&&t<r.t1+.2);while(this.pi<this.P.length&&this.P[this.pi].t1<t)this.pi++;
    const pool=this.P[this.pi]&&this.P[this.pi].t0<=t?this.P[this.pi]:null;if(pool)this.w0+=dt;
    while(this.fi<this.P.length&&this.P[this.fi].t0-3*this.B<=t){const p=this.P[this.fi++];this.front=p.s1+30;this.emit('pulse',{p,first:true})}
    // ---- sideways
    this.fling*=Math.exp(-dt*1.5);if(Math.abs(this.fling)>.3&&!this.sear){this.x+=this.fling*dt;if(this.tx!==null)this.tx=lim(this.tx+this.fling*dt)}
    const key=clamp(this.kx+this.tilt,-1,1);
    if(this.sear){// in the light there is nothing between the hand and the rabbit; only the rim holds it
      let want=this.hold&&this.tx!==null&&!key?this.x+(this.tx-this.x)*(1-Math.exp(-dt*34)):this.x+key*85*dt;const r=this.road;want=clamp(want,this.x-190*dt,this.x+190*dt);let x=this.x,n=Math.ceil(Math.abs(want-x)/.4)||1,st=(want-x)/n;
      if(this.depth(s,x,r)<.5){// the burn has drawn in under it: carried along with its rim
        let k=0;for(let q=.25;q<4;q+=.25){if(this.depth(s,x+q,r)>=.5){k=q;break}if(this.depth(s,x-q,r)>=.5){k=-q;break}}if(k)x+=k;else x=NaN}
      let rim=0;if(x===x)for(let i=0;i<n;i++){if(this.depth(s,x+st,r)<.5){rim=Math.sign(st);break}x+=st}
      if(x!==x){const e=pool&&pool.s1-s<30||r&&r.s1-s<12;this.leave(e?'end':'edge');}
      else{const d=Math.abs(x-px);this.vx=(x-px)/dt;this.x=x;this.slid+=d;this.S=Math.min(1,this.S+d/62);this.E=Math.min(1,this.E+dt*.16+d*.0042);this.lx+=(this.vx-this.lx)*(1-Math.exp(-dt*22));
        // the lip of a hill, reached at full slide
        if(rim&&!r&&rim*this.lx>34&&this.S>.45&&c.ground(s,x+rim*.5)-c.ground(s,x-rim*3)>1.6&&this.t-this.inT>.22){this.emit('lip',{});this.launch(rim*-.45,false)}
        else if(rim&&this.tx!==null)this.tx=clamp(this.tx,this.x-3,this.x+3)}}
    else if(this.tx!==null&&!key){const ag=this.light?1.0:1.15;this.vx+=((this.tx-this.x)*90*ag-this.vx*17*ag)*dt;this.vx=clamp(this.vx,-75,75);this.x+=this.vx*dt}
    else if(key){this.tx=null;this.vx+=(key*(this.light?34:28)-this.vx)*(1-Math.exp(-dt*9));this.x+=this.vx*dt}
    else{// nobody steers: on a bank it runs down towards the middle of the way
      const sl=this.onG&&!this.road?(c.ground(s,this.x+1)-c.ground(s,this.x-1))/2:0;this.vx+=-clamp(sl,-1.2,1.2)*26*dt;this.vx*=Math.exp(-dt*(this.onG?1.6:.5));this.vx=clamp(this.vx,-30,30);this.x+=this.vx*dt}
    if(this.x!==lim(this.x)){this.x=lim(this.x);this.vx=0}
    // ---- what is under it: the land, or an island. A cliff that is too high to step up stops it
    let F=f?this.base:c.ground(s,this.x),road=null;if(!f&&!this.sear&&!this.first&&F>this.H+2.2&&c.ground(s,px)<F-1){this.x=px;this.vx*=.5;F=c.ground(s,px)}
    if(!this.sear||this.road)for(const r of this.act){if(t<r.t0||t>r.t1||Math.abs(this.x-r.x)>r.w)continue;const h=r.h(s);if(h>F&&h<=this.H+.8){F=h;road=r}}
    if(this.first){this.H=F;this.F=F;this.first=false}const vF=clamp((F-this.F)/dt,-90,90);{const h=road?q=>road.h(q):q=>c.ground(q,this.x),v=c.v(t);this.vP=f?0:(h(s+2)-h(s-2))/4*v}const vP=this.vP;this.press=(this.hold&&!this.arm||this.ky<0)&&!this.sear;this.F=F;this.vF+=(vF-this.vF)*(1-Math.exp(-dt*14));
    // ---- a flick up: out of the light with all the swing there is; from the grass, a jump
    if(this.jq>0&&(this.onG||this.coy>0)){const lit=this.sear||this.out<.16;if(lit){const e=pool||this.P[this.pi-1];this.launch(this.jd,!!(e&&Math.abs(e.t1-t)<.35*this.B)||!!(this.road&&this.road.t1-t<.35*this.B))}
      else{this.vH=clamp(this.vF,0,20)*.6+13+9*this.M;this.fling=this.jd*10;this.hopT=0;this.onG=false;this.coy=0;this.jq=0;this.jumpT=0;this.apex=0;this.road=null;this.wv=0;this.emit('leap',{pw:this.M,vx:this.fling,vz:this.vH,n:{pw:1}})}}
    // ---- light in the air, while the hand stays down
    const may=this.arm&&(this.hold||this.ky>0)&&this.E>.01&&!this.onG&&!f;
    if(!this.light&&may&&this.jumpT>.10){this.light=true;this.emit('light',{})}else if(this.light&&!may){this.light=false;this.relT=0;if(this.E<=.01)this.arm=false;this.emit('dark',{})}
    if(this.onG){const free=this.H+this.vH*dt-.5*G*dt*dt;if(!this.press&&!this.dive&&!this.sear&&!f&&vP>-3&&F<free-.004&&this.vP<this.vPm-1.5){// off the crest
        this.onG=false;const up=clamp(this.vPm,0,34)*(.55+.75*this.M);this.vH=Math.max(this.vH,up);this.H+=this.vH*dt;this.coy=.14;this.apex=0;this.hopT=0;this.emit('hop',{up})}
      else{this.H=F;this.vH=clamp(this.vF,-60,30);this.vPm=Math.max(vP,(this.vPm||0)-60*dt);
        if(!this.sear&&!f){const g=vP<-3?.24*clamp(-vP/20,0,1.3):vP>3?-.42*clamp(vP/20,0,1.3):0;if(this.press)this.M=clamp(this.M+g*dt*(g>0?1:1),0,1);
          // a slam on the ground, just where the hill begins to fall
          if(this.dive&&this.slT<dt*1.5&&t-(this.caT??-9)>.7*this.B&&vP<5&&vP>-16&&c.ground(s+c.v(t)*.35,this.x)<F-1.5)this.caught(clamp(1-Math.abs(vP+3)/16,.3,1)*.8)}}}
    else{if(this.light){// it rises on its swing, and then goes on in long waves, one to two beats, sinking a little
        this.wv+=dt;const w=2*Math.PI/(2*this.B),vT=7*Math.sin(this.wv*w)-5,k=this.vH>vT?1.7:3;this.vH+=(vT-this.vH)*(1-Math.exp(-dt*k));this.E=Math.max(0,this.E-dt*.31);const sw=Math.cos(this.wv*w*.5)*3.2*dt;this.x=lim(this.x+sw);if(this.tx!==null)this.tx=lim(this.tx+sw);this.points+=dt*15*this.mult}
      else this.vH-=G*(this.dive?3.2:this.press?2.0:1)*dt;
      this.H+=this.vH*dt;this.apex=Math.max(this.apex,this.H-F);
      if(this.H<=F){const rel=this.vH-vF,k=clamp(-rel/34,.15,1.2),fall=clamp(-this.vH/45,0,1);this.onG=true;this.H=F;this.road=road;this.fell=fall;if(this.light){this.light=false;this.emit('dark',{})}this.arm=false;
        // where it comes down is what counts: on the falling side of a hill all of the fall turns into speed; on the rising side it is lost
        if(vP<-3&&this.apex>1.2&&!f)this.caught(clamp(-vP/20,0,1)*clamp(.35+this.apex/9,.4,1)*(this.dive||this.press?1:.5));else if(vP>6&&this.apex>2&&!road&&!this.want){this.M=Math.max(.08,this.M-.10*clamp(vP/22,0,1));this.streak=0;this.mult=1;this.emit('bump',{})}
        if(road&&road.isle&&!road.won){road.won=1;this.score(60*this.mult);this.M=Math.min(1,this.M+.05);this.emit('up',{k:road.step+1})}
        this.vPm=vP;this.vH=this.vF;this.emit('land',{k,small:!!f||k<.3||this.want,road:!!road});this.apex=0;this.fellT=t}}
    if(this.onG){if(!this.sear)this.road=road;else if(this.road&&!road)this.leave('end'),this.road=null;this.tier=this.road?1:0}
    if(f&&!was&&this.onG)this.emit('fly',{f});
    // ---- in the light, or into it. The way in is already swing: the fall, and the slide that led there
    if(this.sear){this.M=Math.min(1,this.M+dt*.09);this.points+=dt*(20+60*Math.min(1,Math.abs(this.lx)/80))*this.mult;if(!this.road)this.w1+=dt;this.hitT=Math.min(this.hitT,.15)}
    else if(this.hold&&!f&&this.out>.12&&(this.onG&&this.want||pool&&pool.sd&&pool.sd*this.vx>9&&!this.want&&this.out>.3||pool&&pool.sd&&this.want)&&(this.onG||this.H-F<4)&&this.depth(s,this.x,this.road)>.6){this.onG=true;this.H=F;if(this.light){this.light=false;this.emit('dark',{})}this.arm=false;this.sear=pool||{road:this.road};this.dive=false;this.want=false;this.inT=t;this.lx=this.vx;const fr=t-(this.fellT??-9)<.1?this.fell:0;this.S=clamp(Math.max(this.S,.12)+.28*fr+.25*clamp(Math.abs(this.vx)/45,0,1),0,1);this.tx=this.x;this.fling=0;this.emit('enter',{good:true,fall:fr})}
    if(!this.sear)this.S*=Math.exp(-dt*(this.onG?1.1:.35));else this.S=Math.max(0,this.S-dt*.09);
    // ---- diamonds
    while(this.gi<this.gems.length&&this.gems[this.gi].t<=t){const g=this.gems[this.gi++],gh=g.r?g.r.h(s):c.ground(s,g.x)+(g.up||0);if(Math.abs(g.x-this.x)<3.4&&Math.abs(this.H-gh)<3.4){g.st=1;this.gemN++;this.score((g.r?25:g.up?15:5)*this.mult);this.emit('gem',{q:g})}}
    // ---- the body of an island is not air: from below it is passed by its side, and close to its edge it lifts you up onto it
    if(!this.onG)for(const r of this.act){if(t<r.t0||t>r.t1)continue;const h=r.h(s),e=this.x-r.x,q=h-this.H;if(Math.abs(e)>r.w+1||q<.2||q>r.w*.8+2)continue;if(q<3&&this.vH>-6){this.H+=Math.min(q+.1,34*dt);this.vH=Math.max(this.vH,4)}else{const m=(e<0?-1:1)*46*dt;this.x=lim(this.x+m);if(this.tx!==null)this.tx=lim(this.tx+m);this.vH=Math.min(this.vH,3)}}
    // ---- how it feels from outside
    this.y=this.H-this.base;this.z=this.H-ln;this.above=Math.max(0,this.H-F);this.gnd=this.onG;this.peak=Math.max(this.peak,this.z);
    const lv=(this.x-px)/dt,uv=(this.H-pH)/dt;this.lat+=(clamp(lv,-160,160)-this.lat)*(1-Math.exp(-dt*20));this.vh+=(clamp(uv,-130,130)-this.vh)*(1-Math.exp(-dt*20));this.sp=Math.hypot(this.lat,this.light||this.sear?this.vh:0);this.airT=this.aloft&&!this.light?this.airT+dt:0;
    const li=this.light||this.sear||this.arm&&!this.onG&&this.E>.01&&this.hold?1:0;this.liq+=(li-this.liq)*(1-Math.exp(-dt*(li>this.liq?26:10)));this.dim*=Math.exp(-dt*1.2);this.diveS+=((this.dive&&!this.sear?1:this.press&&vP<-2?.75:this.press?.35:0)-this.diveS)*(1-Math.exp(-dt*14));this.phrase+=((this.light?1:0)-this.phrase)*(1-Math.exp(-dt*3));
    this.M=Math.max(.1,this.M-dt*(.012+.075*this.M));this.pace=this.M;const tg=clamp(.15+.45*this.M+.25*this.rush+.25*this.S+(li?.2:0),0,1);this.flow+=(tg-this.flow)*(1-Math.exp(-dt*2.4));this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.6));this.life+=(lerp(.45,1,this.E)-this.life)*(1-Math.exp(-dt*2));
    this.Kb+=((.64+.86*Math.pow(this.M,.9)+.08*this.rush+.10*this.diveS*(this.vF<0?1:0)+(this.sear?.10+.12*this.S:this.light?.10:0))-this.Kb)*(1-Math.exp(-dt*1.6));this.K=this.Kb*this.kM;
    // ---- what the hand could learn next
    const nx=pool||(this.P[this.pi]&&this.P[this.pi].t0-t<1?this.P[this.pi]:null);this.near=nx;this.nearR=this.roads.find(r=>r.t0>t+.15&&r.t0<t+2)||null;
    this.cue=this.sear?(pool&&pool.t1-t<.45||this.S>.55?'jump':'slide'):nx&&nx.t0-t<.7&&!this.want&&!this.light?(nx.sd?'wall':'in'):this.light?'fly':this.E>.55&&this.onG&&!this.press?'up':vP<-4&&!this.press?'press':vP>6&&this.press&&this.onG?'let':''}
  // a slope well caught
  caught(q){this.caT=this.t;this.M=Math.min(1,this.M+.03+.17*q);this.E=Math.min(1,this.E+.05*q);this.rush=Math.max(this.rush,.4+.5*q);if(q>.42){this.good();this.got++;this.score(Math.round(20+40*q)*this.mult)}this.emit('surge',{g:q*.3,q})}
}
// a hand for tests. lag: how late it is (s); slip: how often it misses; sweep: metres a second it slides at; hills: whether it presses and lets go with the hills; isles: whether it goes for the islands
export class Auto{constructor(run,o={}){this.r=run;this.o={hills:1,...o};this.lag=o.lag??.05;this.slip=o.slip??0;this.sw=o.sweep??60;this.dir=1;this.k=0;this.T=null;this.q=null}
  rnd(k){const s=Math.sin(k*127.1+3.7)*43758.5;return s-Math.floor(s)}
  step(t,dt=1/90){const r=this.r,o=this.o,c=r.c;if(o.idle)return;if(o.hold){if(!r.hold)r.grip(true);return}if(o.mash){if(!r.hold)r.grip(true);r.aim(Math.sin(t*3)*14);const a=Math.floor(t/.25),b=Math.floor((t-dt)/.25);if(a!==b){if(a%2)r.jump();else r.setDive(true)}return}
    const pool=r.P[r.pi],s=c.s(t-this.lag),v=c.v(t),sl=(c.ground(s+6,r.x)-c.ground(s-2,r.x))/8*v;
    if(r.sear){const te=r.road?r.road.t1:pool?pool.t1:t;if(t>te-.14-this.lag||pool&&pool.sd&&r.S>.75){const nx=r.P[r.pi+1],N=o.isles&&r.roads.find(q=>q.t0>t+.35&&q.t0<t+1.4&&q.H<26);this.T=N||null;const to=N?N.x:nx&&nx.sd&&nx.t0-t<1.2?nx.sd*13:0;if(this.rnd(++this.k)>=this.slip)r.jump(clamp((to-r.x)/22,-1.2,1.2));else r.grip(false);this.q=null;return}
      if(Math.abs((r.tx??r.x)-r.x)>2.4){this.dir=-Math.sign(r.tx-r.x)||-this.dir;r.tx=r.x}r.steer(this.dir*this.sw*dt);return}
    if(this.T){const N=this.T;r.aim(N.x);if(t>N.t0-.05&&!r.want&&r.H>N.h(c.s(t))-.3&&Math.abs(r.x-N.x)<N.w*.7)r.setDive(true);if(t>N.t1-.1||r.onG&&t>N.t0-.2)this.T=null;return}
    if(pool&&pool.t0<t+.45){if(!r.hold)r.grip(true);r.aim(pool.sd?pool.sd*13:Math.abs(r.x)<4?r.x+.5:clamp(r.x,-12,12));if(this.q!==pool&&t>pool.t0-(r.onG?.02:.12)+this.lag&&pool.t1-t>.3){this.q=pool;if(this.rnd(++this.k+.3)>=this.slip)r.setDive(true)}return}
    if(!o.hills){return}
    // the hills: down with the slope, up and off with the rise; and now and then, with light to spare, on through the air
    if(r.light){if(r.E<.15||pool&&pool.t0-t<.5)r.setDive(true);return}
    if(r.onG){if(sl<-2){if(!r.hold)r.grip(true)}else if(sl>3&&r.hold)r.grip(false);if(o.fly&&r.E>.6&&sl>8&&!r.light&&!(pool&&pool.t0-t<1.5)){r.grip(true);r.jump()}}
    else{// come down where the hill falls
      let tt=null;for(let q=.05;q<1.2;q+=.05){const y=r.H+r.vH*q*.6-30*q*q,gs=c.s(t+q),h=c.ground(gs,r.x);if(y<h){tt=(c.ground(gs+4,r.x)-c.ground(gs-4,r.x))/8*v;break}}if(tt!==null&&tt<-7){if(!r.hold)r.grip(true)}else if(r.hold)r.grip(false)}}}
