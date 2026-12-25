// One run. The lights of a phrase hang in the world at different heights and arrive one after another. Swipe toward the next one: the rabbit turns to light and pours itself into it.
// From there the next swipe begins. While the chain holds, the rabbit does not touch the ground, and every link throws it further ahead of the song: the camera has to run after it.
// Break the chain and it is a rabbit again: it falls, the camera catches up, and it waits for the next light.
// A swipe always turns the rabbit to liquid light that runs along the very line that was drawn. It is thrown energy: it carries only so far, further the faster the run is, and comes back when the paws
// touch the ground or a light has been caught. It starts as a rabbit running at an easy pace; every light and every diamond makes it faster.
// x = metres to the side, y = metres above the way (the ground, or the arc of a flight).
import{clamp,lerp,smooth}from'./song.js';
export const FEET=1.2,STEPS=[8,20,40],LEAD=.26;
export class Run{
  constructor(course,chart){this.c=course;this.ch=chart;this.N=chart.notes;this.LV=chart.LV;this.lv=chart.level;this.B=course.song.beat;this.roads=chart.roads;
    this.x=this.vx=this.bx=0;this.y=this.vy=0;this.base=this.H=this.fy=0;this.lim=chart.X*1.15+1.5;this.tier=0;this.peak=0;this.pull=0;this.pace=0;this.tilt=0;this.gems=chart.gems;this.gi=0;this.gemN=0;this.row=0;this.gain=0;this.gainT=9;this.path=[];this.ink=false;this.ready=true;this.E=0;this.inkT=0;this.up1=1/(chart.notes.length*.45);this.kx=0;this.kh=0;this.abs=false;this.cx=this.cy=0;this.gx=this.gy=0;this.hold=false;
    this.f=null;this.fo=0;this.ni=0;this.life=.62;this.streak=this.best=0;this.mult=1;this.sing=1;this.w0=this.w1=0;this.got=this.seen=0;this.lost=0;this.points=0;this.chains=0;this.ups=0;
    this.rush=0;this.lead=0;this.lv_=0;this.flow=this.flowS=.35;this.K=.62;this.lat=0;this.vh=0;this.airT=0;this.liq=0;this.sp=0;this.hitT=9;this.dim=0;this.ev=[];this.t=-3;this.dead=false;this.stun=0;this.above=0;
    this.reset(-99)}
  emit(type,o={}){this.ev.push({type,...o})}
  get aloft(){return !!this.f||this.above>.35}
  // everything from this moment on is still to come
  reset(t){for(const n of this.N)if(n.t>=t){n.st=0;n.in=0;n.cl_=0}{let i=this.gems.findIndex(g=>g.t>=t);this.gi=i<0?this.gems.length:i;for(let j=this.gi;j<this.gems.length;j++)this.gems[j].st=0}this.path=[];this.ink=false;this.ready=true;this.row=0;this.sing=1;for(const r of this.roads)if(r.t0>=t)r.in=0;this.tier=0;this.wc=0;this.wq=null;const i=this.N.findIndex(n=>n.t>=t);this.ni=i<0?this.N.length:i;this.q=[];this.D=null;this.s=null;this.last=null;this.alive=false;this.chain=null;this.road=null;this.onRoad=false;this.vy=0;this.rush=0;this.stun=0;this.gx=this.gy=0;
    this.w0=this.w1=0;this.got=this.seen=0;for(const n of this.N)if(n.st){this.seen++;const a=n.L?1/n.w:1;this.w0+=n.w;if(n.st===1){this.got++;this.w1+=n.w*a}if(n.L)this.w1+=n.w*(1-a)*n.in}}
  // where a light is, in the plane the rabbit moves in. Inside an ascent the same syllable has a light on every storey
  spot(n,k){return n.P?n.P[Math.min(k,n.P.length-1)]:null}
  pos(n,t=n.t){const p=this.spot(n,this.tier);if(!n.P||!p&&!n.P[0])return[n.off?n.off(t):n.x,n.offY?n.offY(t):n.y];const q=p||n.P[0],T=t+this.lead;const st=n.off&&p;return[q.x+(st?clamp((n.off(t)-n.x)*.5,-(q.w||4),q.w||4):0),this.c.line(this.c.s(T))-this.c.base(T)+q.y+(st?(n.offY(t)-n.y)*.7:0)]}
  score(p){this.points+=p;this.gain=this.gainT>.9?p:this.gain+p;this.gainT=0}
  // ---- the hand. dx, dy: how far it moved, in metres of the world
  move(dx,dy,v=99){this.abs=false;this.gx+=dx;this.gy+=dy;if(this.D||this.s&&this.t>=this.s.t)return;const d=Math.hypot(dx,dy);if((this.ink||v>15||dy>0&&v>8)&&this.pour(dx,dy,d))return;this.bx=this.bound(this.bx+dx)}
  // the line that is being drawn, and what is left of the throw
  pour(dx,dy,d){if(this.dead)return false;if(!this.ink){if(!this.ready)return false;this.ink=true;this.ready=false;this.E=7+9*this.pace+(this.f?3:0);this.path=[[this.x,this.y]];this.emit('ink')}if(this.E<=0)return true;const p=this.path[this.path.length-1]||[this.x,this.y],q=Math.min(1,this.E/Math.max(1e-3,d));this.E-=d;this.path.push([clamp(p[0]+dx*q,-this.lim*1.6,this.lim*1.6),p[1]+dy*q]);this.inkT=0;return true}
  to(x,y){if(this.abs){this.gx+=x-this.cx;this.gy+=y-this.cy}this.abs=true;this.cx=x;this.cy=y;if(!this.D&&!this.s)this.bx=this.bound(x)}
  key(dx,dy){this.abs=false;const l=Math.hypot(dx,dy)||1;this.gx=dx/l*6;this.gy=dy/l*6;this.gk=true;this.gn=2;this.kh=0}
  // a tap on the beat takes the next light, wherever it is
  tap(t){for(let i=this.ni;i<this.N.length;i++){const n=this.N[i];if(n.t>t+this.LV.win*1.7)break;if(n.st===0&&!n.cl_&&t<n.t+this.LV.late){this.claim(n,t);return}}}
  bound(x){const r=this.onRoad?null:!this.alive&&this.y>8?this.home:null;return r?clamp(x,r.x-r.w+.5,r.x+r.w-.5):this.y>8?clamp(x,-26,26):clamp(x,-this.lim,this.lim)}
  claim(n,t){n.cl_=1;n.ct=t;this.q.push(n);this.gx=this.gy=0;this.gk=false;this.alive=true;this.ink=false;this.path=[];this.emit('dash',{n})}
  aim(t){const LV=this.LV;if(this.dead||this.stun>0||this.s&&t<this.s.t+this.s.L-.30)return;const lastQ=this.q[this.q.length-1]||(this.D&&this.D.n),p0=lastQ?this.pos(lastQ,lastQ.t+lastQ.L):[this.x,this.y];const g=Math.hypot(this.gx,this.gy);let seen=0;
    for(let i=this.ni;i<this.N.length;i++){const n=this.N[i];if(n.t>t+LV.reach)break;if(n.st||n.cl_||n.t<t-LV.late)continue;if(lastQ&&n.t<=lastQ.t)continue;const p=this.pos(n),dx=p[0]-p0[0],dy=p[1]-p0[1],d=Math.hypot(dx,dy);if(d>LV.far)continue;
      if(this.abs&&Math.hypot(this.cx-p[0],(this.cy-FEET*.6-p[1])*.9)<LV.R*1.5&&(d>1||g>.3)){this.claim(n,t);return}
      if(g>Math.min(.32*d+.35,this.gk?0:1.5)&&d>.6){const c=(this.gx*dx+this.gy*dy)/(g*d);if(c>(this.gk?.58:LV.cone)){this.claim(n,t);return}}
      if(++seen>1)break}}
  // ---- what it does to the light
  good(n,l){this.streak+=n;this.best=Math.max(this.best,this.streak);const m=1+STEPS.filter(s=>this.streak>=s).length;if(m>this.mult)this.emit('mult',{m});this.mult=m;this.life=Math.min(1,this.life+l);this.row=0;this.sing=1;this.hitT=0}
  bad(l){if(this.mult>1||this.streak>5)this.emit('break',{n:this.streak});this.streak=0;this.mult=1;this.life-=l;this.pace=Math.max(0,this.pace-this.up1*2);
    // the song itself is only touched when the thread is really lost: three in a row
    if(++this.row>=3)this.sing=Math.max(.12,.72-.2*(this.row-3));this.dim=Math.min(1,this.dim+.3);this.rush*=.35;if(this.lv===0)this.life=Math.max(.18,this.life);else if(this.life<=0&&!this.dead){this.life=0;this.dead=true;this.emit('dead')}}
  take(n,t,late){n.st=1;n.cT=t;this.got++;this.seen++;this.w0+=n.w;this.w1+=n.L?1:n.w;const cl=!late;if(!n.q||n.L)this.gain=0;this.score((cl?10:6)*this.mult*(1+this.tier));this.pace=Math.min(1,this.pace+this.up1*(cl?1:.6));this.ready=true;this.good(1,.022);this.last=n;this.rush=Math.min(1,this.rush+(late?.05:.10));this.alive=true;
    if(n.c!==this.chain){this.chain=n.c;this.cn=0;this.whole=n.ci===0}this.cn++;this.emit('catch',{n,cl,up:this.tier});if(n.L)this.s=n;if(n.ci===n.cl-1&&this.whole&&this.cn===n.cl&&n.cl>2){this.chains++;this.rush=Math.min(1,this.rush+.12);this.emit('whole',{n,k:n.cl})}
    // enough of the stairs, and the last of them: that is the next storey
    if(n.A){const w=n.A.t0+n.q;if(this.wq!==w){this.wq=w;this.wc=0}this.wc++;const p=this.spot(n,this.tier);if(n.end&&p&&p.up&&this.wc>=Math.ceil(n.cl*[.35,.5,.65][this.lv])){this.tier=p.up.tier;this.peak=Math.max(this.peak,this.tier);this.emit('lift',{r:p.up})}}}
  update(t,dt){const c=this.c,LV=this.LV,px=this.x,pH=this.H,was=this.f;this.t=t;
    // ---- how far ahead of the song it has got: thrown forward by every link, drawn back when nothing holds it
    this.rush=Math.max(0,this.rush-dt*(this.alive?.035:.42));{const w=this.rush*LEAD>this.lead?6.5:2.6,e=this.lead-this.rush*LEAD,k=Math.exp(-w*dt),q=this.lv_+w*e;this.lead=this.rush*LEAD+(e+q*dt)*k;this.lv_=(this.lv_-w*q*dt)*k}
    const tr=t+this.lead,s=c.s(tr),f=this.f=c.flightAt(tr);this.base=c.base(tr);const st=this.stand=c.standAt(s);
    // the storey it is on: its land, while there is any; after that the long way down
    if(this.tier){const A=this.c.ascents.find(A=>t>=A.t0&&t<A.te+.4),r=A&&A.roads[this.tier];if(!r||t>r.tb+A.U*.98)this.tier=0}
    const act=this.act=this.roads.filter(r=>tr>r.t0&&tr<r.t1);let rd=null,ry=0;for(const r of act){const h=r.h(s)-this.base;if(Math.abs(this.x-r.x)<r.w+.5&&this.y>h-1.8&&(!rd||h>ry)){rd=r;ry=h}}
    const home=this.tier?act.find(r=>r.tier===this.tier)||null:null;if(rd!==this.road&&!rd)this.onRoad=false;this.road=rd;this.home=home;
    this.stun=Math.max(0,this.stun-dt);{const k=Math.exp(-dt*(this.abs?9:4.5));this.gx*=k;this.gy*=k}
    if(this.kx&&!this.D&&!this.s){this.kh+=dt;if(this.kh>.16)this.bx=this.bound(this.bx+this.kx*lerp(6,15,smooth(.16,.6,this.kh))*dt)}
    if(this.tilt&&!this.D&&!this.s&&!this.ink)this.bx=this.bound(this.bx+this.tilt*25*dt);
    this.aim(t);if(this.gk&&--this.gn<=0){this.gk=false;if(!this.D&&!this.q.length)this.pour(this.gx*1.1,this.gy*1.1,Math.hypot(this.gx,this.gy)*1.1)}
    // ---- the floor under it: the ground, the line of a flight, or an upper path if it came from above
    let g=0;if(f){this.fo*=Math.exp(-dt*7);g=this.fo}else{const q=c.ground(s,this.x)-this.base;if(was)this.fc=this.fo-q;this.fc=(this.fc||0)*Math.exp(-dt*9);g=q+this.fc;this.fo=g}
    let on=false;if(rd){if(this.y<=ry+.05||this.onRoad&&this.y<ry+.4)on=true;g=Math.max(g,ry)}
    if(rd&&!rd.in&&this.y>ry-.9){rd.in=1;this.ups++;this.emit('up',{r:rd})}
    // ---- it is light, and on its way
    let dash=false;if(!this.D&&this.q.length&&(!this.s||t>=this.s.t+this.s.L-.02)){if(this.s)this.endStream(t);const n=this.q.shift();this.D={n,b:n.i%2?1:-1,x:this.x,y:this.y,t0:t,t1:Math.max(n.t,t+.075)}}
    if(this.D){const D=this.D,u=clamp((t-D.t0)/Math.max(.02,D.t1-D.t0),0,1),e=.34*(1-Math.pow(1-u,3))+.66*Math.pow(u,3.2),p=this.pos(D.n),ex=p[0]-D.x,ey=p[1]-D.y,bow=Math.sin(Math.PI*u)*.13*D.b;this.x=D.x+ex*e-ey*bow;const ny=D.y+ey*e+ex*bow;this.y=Math.max(ny,g);dash=Math.hypot(ex,ey)>1.4;this.pull=u;this.vy=0;this.vx=0;if(u>=1){this.take(D.n,t,t>D.n.t+.05);this.D=null;this.bx=p[0];this.vy=clamp((p[1]-D.y)*1.1,-3,8)}}
    else if(this.s&&t>=this.s.t){const n=this.s;if(t>=n.t+n.L)this.endStream(t);else if(this.hold){const p=this.pos(n,t),k=1-Math.exp(-dt*20);this.x+=(p[0]-this.x)*k;this.y+=(p[1]-this.y)*k;this.y=Math.max(this.y,g);this.bx=this.x;this.vy=0;n.on=true;const d=dt/n.L;n.in=Math.min(1,n.in+d);this.w1+=(n.w-1)*d;this.life=Math.min(1,this.life+dt*.04);this.score(26*dt*this.mult*(1+this.tier));this.pace=Math.min(1,this.pace+this.up1*2.2*dt);this.rush=Math.min(1,this.rush+dt*.30)}else{n.on=false;this.s=null;this.alive=false;this.emit('letgo',{n})}}
    if(!this.D&&!(this.s&&t>=this.s.t)&&this.ink){
      // it runs along the drawing, faster the further behind it is
      this.inkT+=dt;let L=0,px_=this.x,py_=this.y;for(const p of this.path){L+=Math.hypot(p[0]-px_,p[1]-py_);px_=p[0];py_=p[1]}let go=Math.max(42,L/.075)*dt,dx=0,dy=0;while(go>0&&this.path.length){const p=this.path[0],d=Math.hypot(p[0]-this.x,p[1]-this.y);if(d<=go){dx=p[0]-this.x;dy=p[1]-this.y;this.x=p[0];this.y=p[1];go-=d;this.path.shift()}else{dx=(p[0]-this.x)/d*go;dy=(p[1]-this.y)/d*go;this.x+=dx;this.y+=dy;go=0}}
      this.y=Math.max(this.y,g);if(Math.hypot(dx,dy)>.02){const d=Math.hypot(dx,dy);this.dx=(this.dx||0)+(dx/d-(this.dx||0))*.4;this.dy=(this.dy||0)+(dy/d-(this.dy||0))*.4}dash=L>.4;this.pull=.6;this.vx=0;this.bx=this.x;this.vy=0;if(!this.path.length&&(this.inkT>.07||this.E<=0)){this.ink=false;this.bx=this.bound(this.x+(this.dx||0)*1.5);this.vy=clamp((this.dy||0)*15,-14,15);this.dx=this.dy=0}}
    else if(!this.D&&!(this.s&&t>=this.s.t)){
      const w=27,e=this.x-this.bx,k=Math.exp(-w*dt),q=this.vx+w*e;this.x=this.bx+(e+q*dt)*k;this.vx=(this.vx-w*q*dt)*k;
      // between two links it hangs in the air; with nothing to hold on to it falls
      const nx=this.next(t),hang=this.alive&&(nx&&nx.t-t<1.0&&this.last&&(nx.c===this.last.c||nx.A&&nx.A===this.last.A)&&!(this.home&&this.y<this.home.h(s)-this.base+4));
      if(this.y>g+.02||this.vy>0){if(hang)this.vy*=Math.exp(-dt*7);else{this.vy-=(this.vy>0?30:22+Math.min(26,(this.fallT=(this.fallT||0)+dt)*46))*dt;this.vy=Math.max(this.vy,-46)}this.y+=this.vy*dt;if(this.y<=g){const v=-this.vy;this.y=g;this.vy=0;if(v>5||on&&!this.onRoad)this.emit('land',{k:clamp(v/26,.2,1.3),road:on&&!this.onRoad});if(on)this.onRoad=true}}else{this.y=g;this.vy=0;if(on)this.onRoad=true}if(hang)this.fallT=0}else this.fallT=0;
    if(!on)this.onRoad=false;
    if(this.y<=g+.05&&!this.ink){this.ready=true;if(on)this.tier=rd.tier;else if(!f)this.tier=0}
    // land is solid: from below and from the side it is gone round, never through
    for(const r of act){const h=r.h(s)-this.base,dp=r.w*1.35,e=this.x-r.x;if(Math.abs(e)<r.w+1.4&&this.y<h-1.8&&this.y>h-dp-2.5){if(h-this.y<4.2&&this.vh>-4){this.y+=(h+.1-this.y)*(1-Math.exp(-dt*22))}else{const z=e>=0?1:-1,x=r.x+z*(r.w+1.6);this.x+=(x-this.x)*(1-Math.exp(-dt*24));if(!this.abs)this.bx=this.x}}}
    if(was&&!f&&!was.final&&this.y<g+.3)this.emit('land',{k:clamp(.25+(was.e-was.t)*.22,.3,1.1),f:was});if(f&&!was)this.emit('fly',{f});
    this.fy=g;this.above=Math.max(0,this.y-g);
    // ---- the lights that come to where it already is, and those that pass
    for(let i=this.ni;i<this.N.length;i++){const n=this.N[i];if(n.t>t+.02)break;if(n.st||n.cl_)continue;const p=this.pos(n);if(t>=n.t-.02&&!this.stun&&Math.hypot(p[0]-this.x,(p[1]-this.y)*.8)<LV.R)this.take(n,t,false);
      else if(t>n.t+LV.late){n.st=-1;n.cT=t;this.seen++;this.w0+=n.w;this.alive=false;this.stun=LV.stun;if(this.chain===n.c)this.whole=false;{const p=this.pos(n);if(Math.hypot(p[0]-this.x,p[1]-this.y)>LV.far){this.stun=0;continue}}this.bad(LV.miss);this.emit('miss',{n})}}
    while(this.ni<this.N.length&&this.N[this.ni].st!==0&&t>this.N[this.ni].t+this.N[this.ni].L+.1)this.ni++;
    if(this.alive&&!this.D&&!this.s&&!this.q.length&&this.last&&t>this.last.t+this.last.L+1.0&&!this.onRoad)this.alive=false;
    // ---- diamonds: they lie in the grass, and whoever runs over them has them
    this.gainT+=dt;while(this.gi<this.gems.length&&this.gems[this.gi].t<=tr){const q=this.gems[this.gi++];if(q.st)continue;const h=(q.r?q.r.h(c.s(q.t)):q.h)-this.base;if(Math.abs(q.x-this.x)<2.1&&Math.abs(h-this.y)<2.6){q.st=1;this.gemN++;this.score(2*this.mult);this.pace=Math.min(1,this.pace+this.up1*.09);this.life=Math.min(1,this.life+.002);this.emit('gem',{q})}}
    // ---- how it feels from outside
    this.H=this.base+this.y;const lv=(this.x-px)/dt,uv=(this.H-pH)/dt;this.lat+=(clamp(lv,-130,130)-this.lat)*(1-Math.exp(-dt*24));this.vh+=(clamp(uv,-130,130)-this.vh)*(1-Math.exp(-dt*22));this.sp=Math.hypot(this.lat,dash?this.vh:0);this.hitT+=dt;this.airT=this.aloft?this.airT+dt:0;
    const li=dash?1:this.s&&this.s.on&&t>=this.s.t?.38:0;this.liq+=(li-this.liq)*(1-Math.exp(-dt*(li?30:9)));this.dim*=Math.exp(-dt*1.7);
    const tg=clamp(.08+.34*this.life+.12*(this.mult-1)+.28*this.rush,0,1);this.flow+=(tg-this.flow)*(1-Math.exp(-dt*2.4));this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.6));this.K+=((.62+.86*Math.pow(this.pace,.85)+.12*this.rush)-this.K)*(1-Math.exp(-dt*1.1))}
  endStream(t){const n=this.s;this.s=null;this.last=n;this.alive=true;const p=this.pos(n,n.t+n.L);this.bx=this.bound(p[0]);this.vy=4;if(n.in>.85){this.good(1,.02);this.emit('through',{n})}}
  next(t){for(let i=this.ni;i<this.N.length;i++){const n=this.N[i];if(n.st===0&&!n.cl_&&n.t>t-this.LV.late)return n}return null}
  // no hand on it: the record is being turned back
  drift(t,dt){const c=this.c;this.t=t;this.lead*=Math.exp(-dt*5);this.lv_=0;const tr=t+this.lead;this.f=c.flightAt(tr);this.base=c.base(tr);this.bx=0;this.x*=Math.exp(-dt*3);this.vx=0;this.q=[];this.D=null;this.s=null;this.alive=false;this.ink=false;this.path=[];this.tier=0;this.onRoad=false;const g=this.f?0:c.ground(c.s(tr),this.x)-this.base;this.fy=this.fo=g;this.y=g+Math.max(0,this.y-g)*Math.exp(-dt*5);this.above=0;this.H=this.base+this.y;this.lat=this.vh=this.sp=0;this.liq*=Math.exp(-dt*6);this.airT=0;this.dim=Math.max(this.dim,.5);this.flow=.12;this.flowS+=(.12-this.flowS)*Math.min(1,dt*2)}
  get share(){return this.w0?Math.min(1,this.w1/this.w0):0}
}
// a hand for tests. early = how long before its moment it swipes (s), jit = how unsteady that is, err = how crooked (degrees), slip = how often it forgets
export class Auto{constructor(run,o={}){this.r=run;this.early=o.early??.22;this.jit=o.jit??0;this.err=o.err??0;this.slip=o.slip??0;this.done=new Set()}
  rnd(k){const s=Math.sin(k*127.1+3.7)*43758.5;return s-Math.floor(s)}
  step(t){const r=this.r;r.hold=true;for(let i=r.ni;i<r.N.length;i++){const n=r.N[i];if(n.t>t+.8)break;if(n.st||n.cl_||this.done.has(n))continue;if(t<n.t-this.early+(this.rnd(n.i)*2-1)*this.jit)continue;this.done.add(n);if(this.rnd(n.i+.3)<this.slip)continue;const l=r.q[r.q.length-1]||r.D&&r.D.n,p0=l?r.pos(l,l.t+l.L):[r.x,r.y],p=r.pos(n),a=Math.atan2(p[1]-p0[1],p[0]-p0[0])+(this.rnd(n.i+.7)*2-1)*this.err*Math.PI/180,d=Math.hypot(p[0]-p0[0],p[1]-p0[1]);r.gx=r.gy=0;if(d>.6)r.move(Math.cos(a)*Math.min(d,6),Math.sin(a)*Math.min(d,6))}}}
