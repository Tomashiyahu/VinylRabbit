// One run, one light at a time. The rabbit is a body with weight. A light hangs ahead; when it is near enough, a line drawn into it turns the rabbit to liquid and it is sucked in, along the very line that was drawn, and is there on the beat.
// For half a beat it is held. Then the light lets go of it, and throws it the way the hand points: to where the line went on. From there on it flies, and nothing else happens: only the throw, its weight, and a little steering.
// Where that flight goes decides whether the next light can be reached at all. Thrown badly, or not drawn in time, it falls, lands and runs, and the next light comes down to meet it.
// From the ground a line drawn upward is a leap: it throws itself, with less force than a light can.
// x = metres to the side, z = metres above the lie of the land (where all flights and lights are measured), y = metres above the way itself.
import{clamp,lerp,smooth,PH,fly}from'./song.js';
export const FEET=1.2,STEPS=[4,9,16],LEAD=.26;
export class Run{
  constructor(course,chart){this.c=course;this.ch=chart;this.N=chart.notes;this.LV=chart.LV;this.lv=chart.level;this.B=course.song.beat;this.HOLD=clamp(this.B*.5,.13,.21);this.roads=chart.roads;
    this.x=this.vx=this.bx=0;this.y=this.vy=this.z=this.vz=0;this.base=this.H=this.fy=0;this.lim=chart.X*1.15+1.5;this.tier=0;this.peak=0;this.pull=0;this.pace=0;this.tilt=0;this.gems=chart.gems;this.gi=0;this.gemN=0;this.row=0;this.gain=0;this.gainT=9;this.ready=true;this.up1=1/(chart.notes.length*.42);this.kM=1;this.Kb=.62;this.kx=this.ky=0;this.hold=false;
    this.eye=(n,d=0)=>{const p=this.pos(n,n.t+d);return[p[0],p[1],1]};this.raw=[];this.down=false;this.free=false;this.sid=0;this.rl=0;this.px=this.py=0;this.slip=0;this.pure=0;this.air=0;this.air1=0;
    this.f=null;this.fo=0;this.ni=0;this.life=.62;this.streak=this.best=0;this.mult=1;this.sing=1;this.w0=this.w1=0;this.got=this.seen=0;this.lost=0;this.points=0;this.ups=0;
    this.rush=0;this.lead=0;this.lv_=0;this.flow=this.flowS=.35;this.K=.62;this.lat=0;this.vh=0;this.airT=0;this.liq=0;this.sp=0;this.hitT=9;this.relT=9;this.dim=0;this.ev=[];this.t=-3;this.dead=false;this.above=0;
    this.reset(-99)}
  emit(type,o={}){this.ev.push({type,...o})}
  get aloft(){return !!this.f||this.above>.35}
  // everything from this moment on is still to come
  reset(t){for(const n of this.N)if(n.t>=t){n.st=0;n.in=0;n.cl_=0;n.alt=null;n.asked=-1;n.aim=n.aim0;n.pw=n.pw0}{let i=this.gems.findIndex(g=>g.t>=t);this.gi=i<0?this.gems.length:i;for(let j=this.gi;j<this.gems.length;j++)this.gems[j].st=0}for(const r of this.roads)if(r.t0>=t)r.in=0;
    const i=this.N.findIndex(n=>n.t>=t);this.ni=i<0?this.N.length:i;this.raw=[];this.rl=0;this.want=null;this.ready=true;this.row=0;this.sing=1;this.tier=0;this.D=null;this.hd=null;this.s=null;this.last=null;this.alive=false;this.road=null;this.onRoad=false;this.vx=this.vz=0;this.gnd=true;this.rush=0;this.slip=0;this.air=0;
    this.w0=this.w1=0;this.got=this.seen=0;for(const n of this.N)if(n.st){this.seen++;const a=n.L?1/n.w:1;this.w0+=n.w;if(n.st===1){this.got++;this.w1+=n.w*a}if(n.L)this.w1+=n.w*(1-a)*n.in}}
  // where a light is: x, and z above the lie of the land. One that has been called down to a fallen rabbit is on its way there
  loc(n,t=n.t){let x=n.off?n.off(t):n.x,z=n.offY?n.offY(t):n.z;if(n.alt){const a=n.alt,k=smooth(0,.5,this.t-a.t);x+=lerp(a.fx,a.x,k)-n.x;z+=lerp(a.fz,a.z,k)-n.z}return[x,z,1]}
  pos(n,t=n.t){const p=this.loc(n,t),T=t+this.lead;return[p[0],p[1]+this.c.line(this.c.s(T))-this.c.base(T)]}
  score(p){this.points+=p;this.gain=this.gainT>.9?p:this.gain+p;this.gainT=0}
  // ---- the hand. x, y: where its tip is on the rabbit's plane, as the eye sees it
  penDown(x,y,free=true){this.sid++;this.down=true;this.free=free;this.raw=[{x,y,t:this.t}];this.rl=0;this.px=x;this.py=y;this.dt0=this.t}
  penUp(){this.down=false}
  penAt(x,y){this.px=x;this.py=y}
  penMove(x,y){const x0=this.px,y0=this.py,d=Math.hypot(x-x0,y-y0);if(!this.down||!this.free){this.px=x;this.py=y;return}if(d<.015||this.dead)return;const k=Math.min(24,Math.ceil(d/.9));let ax=x0,ay=y0;for(let i=1;i<=k;i++){const bx=x0+(x-x0)*i/k,by=y0+(y-y0)*i/k;this.rl+=d/k;
      {const D=this.D,n=D&&D.n;if(n&&this.lt===n){const A=this.eye(n);if(A)n.off_=Math.min(n.off_,Math.hypot(bx-A[0],by-A[1])/n.rr),n.pf=n.off_<.45}}
      const l=this.raw[this.raw.length-1];if(!l||Math.hypot(bx-l.x,by-l.y)>.28)this.raw.push({x:bx,y:by,t:this.t});this.cross(ax,ay,bx,by);ax=bx;ay=by}this.px=x;this.py=y;while(this.raw.length>90)this.raw.shift()}
  // the one light there is to think about now
  next(t){for(let i=this.ni;i<this.N.length;i++){const n=this.N[i];if(n.st===0&&!n.cl_&&n.t>t-this.LV.late)return n}return null}
  get busy(){return !!(this.D||this.hd||this.s)}
  far(n){const p=this.loc(n);return Math.hypot(p[0]-this.x,p[1]-this.z)}
  // can it be drawn into now? The time has come, and the flight has brought the rabbit near enough
  can(n,t=this.t){return !!n&&!this.busy&&n.t-t<=this.LV.win&&n.t-t>-this.LV.late&&this.far(n)<=this.LV.far}
  open(t){const n=this.next(t);return n&&!this.busy&&n.t-t<=this.LV.win+.3?[n]:[]}
  cross(ax,ay,bx,by){const t=this.t,n=this.next(t);if(!n||n.t-t>this.LV.win+.40||this.rl<1.1||this.s&&t<this.s.t+this.s.L-.2)return;const A=this.eye(n);if(!A)return;const dx=bx-ax,dy=by-ay,u=clamp(((A[0]-ax)*dx+(A[1]-ay)*dy)/(dx*dx+dy*dy||1),0,1),cx=ax+dx*u,cy=ay+dy*u,r=Math.max(this.LV.R*A[2],this.Rm||0);if(Math.hypot(A[0]-cx,A[1]-cy)>=r)return;
    const o={n,A,cx,cy,r,W:this.raw.slice(),t,sid:this.sid};this.raw=[{x:cx,y:cy,t}];this.rl=0;if(this.can(n))this.thread(o);else this.want=o}
  // the drawing becomes the way in
  thread(o){const{n,A,cx,cy,r,W}=o,p=this.loc(n),C=[0];for(let i=1;i<W.length;i++)C.push(C[i-1]+Math.hypot(W[i].x-W[i-1].x,W[i].y-W[i-1].y));const L=(C[C.length-1]||0)+1e-3,t=this.t,out=[{x:this.x,z:this.z,tm:t}],y0=this.y;
    for(let i=0;i<W.length;i++){const u=C[i]/L,q=W[i];out.push({x:lerp(q.x,p[0]+(q.x-A[0])/A[2],u),z:lerp(this.z+(q.y-y0),p[1]+(q.y-A[1])/A[2],u),tm:lerp(t,n.t,u)})}
    // however it was drawn, it ends in the heart of the light
    out.push({x:p[0],z:p[1],tm:n.t});for(let k=0;k<2;k++)for(let i=1;i<out.length-1;i++){out[i].x=(out[i-1].x+2*out[i].x+out[i+1].x)/4;out[i].z=(out[i-1].z+2*out[i].z+out[i+1].z)/4}const D=[0];for(let i=1;i<out.length;i++)D.push(D[i-1]+Math.hypot(out[i].x-out[i-1].x,out[i].z-out[i-1].z));
    n.off_=Math.hypot(cx-A[0],cy-A[1])/r;n.rr=r;n.pf=n.off_<.45;n.cl_=1;n.sid=o.sid;this.lt=n;this.want=null;const a=out[Math.max(0,out.length-6)],b=out[out.length-1];let ex=b.x-a.x,ez=b.z-a.z;const el=Math.hypot(ex,ez)||1;
    this.D={n,W:out,C:D,t0:t,t1:Math.max(n.t,t+.15),ex:ex/el,ez:ez/el,late:t>n.t-.02};this.gnd=false;this.emit('dash',{n})}
  // the way the light will throw it: toward the hand, if the hand has gone on; else the way it came in
  aim(){const o=this.D||this.hd;if(!o)return null;const n=o.n,p=this.loc(n,n.t+(this.hd?n.L:0));let x=o.ex,z=o.ez;if(this.kx||this.ky){const l=Math.hypot(this.kx,this.ky);x=this.kx/l;z=this.ky/l}else if(this.free||this.down){const A=this.eye(n,this.hd?n.L:0);if(A){const dx=this.px-A[0],dy=this.py-A[1],l=Math.hypot(dx,dy);if(l>1.3&&n.sid===this.sid){const k=smooth(1.3,3,l);x=lerp(x,dx/l,k);z=lerp(z,dy/l,k)}}}
    z=Math.max(z,-.55);{const l=Math.hypot(x,z)||1;x/=l;z/=l}
    // a kind light turns the throw a little toward where the next one is waiting
    if(n.aim){const a=Math.atan2(z,x);let d=Math.atan2(n.aim[1],n.aim[0])-a;d=Math.atan2(Math.sin(d),Math.cos(d));const m=[1.0,.62,.30][this.lv],k=[.62,.42,.2][this.lv]*smooth(m*1.35,m*.7,Math.abs(d)),b=a+d*k;x=Math.cos(b);z=Math.sin(b)}
    if(z<.22&&z>-.3){z=.22;const l=Math.hypot(x,z);x/=l;z/=l}const S=PH.S*n.pw*(n.pf?1.04:1)*(o.late?.9:1);return[x*S,z*S,p[0],p[1]]}
  release(t){const v=this.aim(),n=this.hd.n;this.hd=null;this.vx=v[0];this.vz=v[1];this.gnd=false;this.relT=0;this.rel=t;this.rsid=this.sid;this.raw=[];this.rush=Math.max(this.rush,.74);this.ready=true;this.last=n;this.emit('throw',{n,vx:v[0],vz:v[1]})}
  // a key gives a direction: a light that lies there and is near enough draws the rabbit in; on the ground it is a leap
  key(dx,dy){const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;const n=this.next(this.t);if(this.busy)return;if(n&&n.t-this.t<this.LV.win+.25){const A=this.eye(n);if(A){const x=A[0]-this.x,y=A[1]-this.y,d=Math.hypot(x,y);if(d<1||(x*dx+y*dy)/d>.35){this.sid++;const W=[],b=n.i%2?.16:-.16;for(let i=0;i<=8;i++){const u=i/8,w=Math.sin(u*Math.PI)*b;W.push({x:this.x+x*u-y*w,y:this.y+y*u+x*w,t:this.t})}const o={n,A,cx:A[0],cy:A[1],r:1,W,t:this.t,sid:this.sid};if(this.can(n)){this.thread(o);n.pf=Math.abs(n.t-this.t-.3)<.13;this.lt=null;return}if(this.gnd&&dy>.2);else{this.want=o;return}}}}
    if(this.gnd&&dy>.2)this.leap(dx,dy)}
  leap(dx,dy){const l=Math.hypot(dx,dy)||1,S=PH.S*.80;this.vx=dx/l*S*.85;this.vz=Math.max(.35,dy/l)*S;this.gnd=false;this.ready=false;this.raw=[];this.rl=0;this.relT=0;this.rush=Math.min(1,this.rush+.4);this.emit('leap',{})}
  bound(x){return clamp(x,-this.lim-(this.onRoad?16:0),this.lim+(this.onRoad?16:0))}
  // ---- what it does to the light
  good(n,l){this.streak+=n;this.best=Math.max(this.best,this.streak);const m=1+STEPS.filter(s=>this.streak>=s).length;if(m>this.mult)this.emit('mult',{m});this.mult=m;this.life=Math.min(1,this.life+l);this.row=0;this.sing=1;this.hitT=0}
  bad(l){if(this.mult>1||this.streak>2)this.emit('break',{n:this.streak});this.streak=0;this.mult=1;this.life-=l;this.pace=Math.max(0,this.pace-this.up1*2);
    // the song itself is only touched when the thread is really lost: three in a row
    if(++this.row>=3)this.sing=Math.max(.12,.66-.27*(this.row-3));this.dim=Math.min(1,this.dim+.3);this.rush*=.35;if(this.lv===0)this.life=Math.max(.18,this.life);else if(this.life<=0&&!this.dead){this.life=0;this.dead=true;this.emit('dead')}}
  take(n,t,late){n.st=1;n.cT=t;this.got++;this.seen++;this.w0+=n.w;this.w1+=n.L?1:n.w;this.gain=0;if(n.pf)this.pure++;this.score((n.pf?60:late?25:40)*this.mult*(1+this.tier));this.pace=Math.min(1,this.pace+this.up1*(n.pf?1.2:.95));this.good(1,.075);this.last=n;this.alive=true;this.air1=Math.max(this.air1,++this.air);{const m=this.N[n.i+1];if(m&&m.alt&&m.st===0)this.call(m,{x:m.alt.x,z:m.alt.z,pw:m.pw},m.alt.t)}this.emit('catch',{n,cl:!late,up:this.tier});if(this.air>2&&this.air%4===3)this.emit('whole',{n,k:this.air})}
  // a light is called to another place, and with it those after it: each is always the answer to the throw before
  place(n,x,z,t){const o=n.alt;if(o&&Math.hypot(o.x-x,o.z-z)<.1)return;const p=this.loc(n);n.alt={t,x,z,fx:p[0],fz:p[1]}}
  call(n,a,t){const x0=n.x,z0=n.z;this.place(n,a.x,a.z,t);n.pw=a.pw;const m=this.N[n.i+1];if(!m||m.st)return;const e=n.L?[n.off(n.t+n.L)+a.x-x0,n.offY(n.t+n.L)+a.z-z0]:[a.x,a.z],b=this.ch.answer(m.i,{x:e[0],z:e[1]},PH.S*n.pw,n.t+n.L+this.HOLD);n.aim=b.aim;if(Math.hypot(b.x-m.x,b.z-m.z)>2.5||m.alt){this.place(m,b.x,b.z,t);m.pw=b.pw}}
  // where it will be after d seconds, if nobody does anything
  ahead(d){const p={x:this.x,z:this.z,vx:this.vx,vz:this.vz};for(let i=0,h=d/16;i<16;i++){fly(p,h);const z=this.ch.floor(this.t+h*(i+1),p.x,p.z);if(p.z<z){p.z=z;p.vz=0}}return p}
  update(t,dt){const c=this.c,LV=this.LV,px=this.x,pH=this.H,was=this.f;this.t=t;
    // ---- how far ahead of the song it has got: flung forward by every throw, drawn back while a light holds it
    this.rush=Math.max(0,this.rush-dt*(this.busy?1.3:.55));{const w=this.rush*LEAD>this.lead?5.5:2.4,e=this.lead-this.rush*LEAD,k=Math.exp(-w*dt),q=this.lv_+w*e;this.lead=this.rush*LEAD+(e+q*dt)*k;this.lv_=(this.lv_-w*q*dt)*k}
    const tr=t+this.lead,s=c.s(tr),f=this.f=c.flightAt(tr);this.base=c.base(tr);const ln=c.line(s),up=ln-this.base;this.stand=c.standAt(s);if(this.gnd&&this.z0!==undefined)this.z=this.y-up;this.z0=1;this.y=this.z+up;
    this.relT+=dt;
    // ---- the floor under it: the ground, the line of a flight, or a high path if it came from above
    const act=this.act=this.roads.filter(r=>tr>r.t0&&tr<r.t1);let rd=null,ry=0;for(const r of act){const h=r.h(s)-this.base;if(Math.abs(this.x-r.x)<r.w+.5&&this.y>h-1.8&&(!rd||h>ry)){rd=r;ry=h}}
    this.road=rd;let g=0;if(f){this.fo*=Math.exp(-dt*7);g=this.fo}else{const q=c.ground(s,this.x)-this.base;if(was)this.fc=this.fo-q;this.fc=(this.fc||0)*Math.exp(-dt*9);g=q+this.fc;this.fo=g}
    let on=false;if(rd&&(this.y<=ry+.05||this.onRoad&&this.y<ry+.4||this.vz<=0||this.gnd)){on=this.y<=ry+.05||this.onRoad;g=Math.max(g,ry)}
    if(rd&&!rd.in&&this.y>ry-.9){rd.in=1;this.ups++;this.emit('up',{r:rd})}
    // ---- a line that led nowhere fades; one that was drawn a little too soon is kept
    if(this.want){const w=this.want;if(w.n.st||w.n.cl_||t-w.t>.62)this.want=null;else if(this.can(w.n,t))this.thread(w)}
    while(this.raw.length>1&&t-this.raw[0].t>.55)this.raw.shift();if(!this.down&&this.raw.length&&t-this.raw[this.raw.length-1].t>.25)this.raw=[];
    let dash=false;const D=this.D;
    if(D){// sucked in: it lets go of its shape at once, hangs back for an instant, and then nothing can hold it
      const u=clamp((t-D.t0)/Math.max(.02,D.t1-D.t0),0,1),e=.26*(1-Math.pow(1-u,2.2))+.74*Math.pow(u,2.9),len=D.C[D.C.length-1],w=e*len;let i=1;while(i<D.C.length-1&&D.C[i]<w)i++;const a=D.W[i-1],b=D.W[i],k=clamp((w-D.C[i-1])/((D.C[i]-D.C[i-1])||1),0,1);D.i=i;this.x=lerp(a.x,b.x,k);this.z=Math.max(g-up,lerp(a.z,b.z,k));dash=len>1;this.pull=u;this.vx=this.vz=0;
      if(u>=1){this.D=null;const n=D.n;this.take(n,t,D.late);if(n.L&&t<n.t+n.L-.1)this.s=n;else this.hd={n,t1:Math.max(t+.10,n.t+this.HOLD),t0:t,ex:D.ex,ez:D.ez,late:D.late}}}
    else if(this.hd){const p=this.loc(this.hd.n,this.hd.n.t+this.hd.n.L),k=1-Math.exp(-dt*30);this.x+=(p[0]-this.x)*k;this.z+=(p[1]-this.z)*k;this.vx=this.vz=0;if(t>=this.hd.t1)this.release(t)}
    else if(this.s){const n=this.s,q=this.loc(n,t),p=this.pos(n,t),ok=this.hold||this.down&&Math.hypot(this.px-p[0],this.py-p[1])<LV.R*1.7+(this.Rm||0);this.slip=ok?0:this.slip+dt;const x0=this.x,z0=this.z;
      if(t>=n.t+n.L){this.s=null;if(n.in>.8){this.good(0,.04);this.emit('through',{n})}const e=.12,a=this.loc(n,n.t+n.L-e),b=this.loc(n,n.t+n.L);let ex=n.aim?n.aim[0]:b[0]-a[0],ez=n.aim?n.aim[1]:b[1]-a[1];const l=Math.hypot(ex,ez)||1;n.sid=this.sid;this.hd={n,t0:t,t1:t+this.HOLD,ex:ex/l,ez:ez/l}}
      else if(this.slip<LV.late+.16){const k=1-Math.exp(-dt*22);this.x+=(q[0]-this.x)*k;this.z+=(q[1]-this.z)*k;n.on=true;const d=dt/n.L;n.in=Math.min(1,n.in+d);this.w1+=(n.w-1)*d;this.life=Math.min(1,this.life+dt*.05);this.score(40*dt*this.mult*(1+this.tier));this.pace=Math.min(1,this.pace+this.up1*.5*d);this.vx=(this.x-x0)/dt;this.vz=(this.z-z0)/dt}
      else{n.on=false;this.s=null;this.slip=0;this.vx=clamp(this.vx,-9,9);this.vz=clamp(this.vz,-4,7);this.emit('letgo',{n})}}
    else{
      // the hand on the ground leads from side to side; an upward stroke is a leap
      const pen=this.down&&this.free&&(this.sid!==this.rsid),n=this.next(t),st=clamp(this.tilt+this.kx,-1,1);
      if(this.raw.length>2&&this.free&&!this.want&&this.ready&&this.gnd){const a=this.raw[0],b=this.raw[this.raw.length-1],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy);if(l>2.4&&dy>l*.34&&(!this.down||t-a.t>.13&&!this.can(n,t)||t-a.t>.34))this.leap(dx,dy)}
      if(this.gnd){this.bx=pen&&!(this.raw.length>2&&this.raw[this.raw.length-1].y-this.raw[0].y>1.5)?this.px:this.bx;this.bx=this.bound(this.bx+st*24*dt);const e=this.bx-this.x,v=clamp(e*9,-30,30);this.vx+=(v-this.vx)*(1-Math.exp(-dt*14));this.x+=this.vx*dt;this.y=g;this.z=g-up;this.vz=0;if(on)this.onRoad=true}
      else{// in the air: its weight, and as much steering as a body in the air has
        let a=st;if(pen&&!a)a=clamp((this.px-this.x)/7,-1,1)*.8;const q={x:this.x,z:this.z,vx:this.vx+clamp(a*17-this.vx,-1,1)*Math.abs(a)*24*dt,vz:this.vz};fly(q,dt);this.x=clamp(q.x,-30,30);this.vx=q.vx;this.z=q.z;this.vz=q.vz;this.bx=this.x}}
    this.y=this.z+up;
    if(!this.busy&&!this.gnd&&this.vz<=2&&this.y<=g+.02){const v=-(this.vz)+Math.max(0,-0);this.y=g;this.z=g-up;this.gnd=true;this.vz=0;this.bx=this.bound(this.x+this.vx*.22);this.air=0;this.alive=false;this.emit('land',{k:clamp(v/24,.25,1.3),road:on||rd&&g===ry})}
    if(!this.gnd)this.onRoad=false;else{this.onRoad=!!rd&&Math.abs(g-ry)<.3;this.ready=true}
    if(this.y<g){this.y=g;this.z=g-up}
    if(this.gnd&&this.onRoad)this.tier=rd.tier;else if(this.gnd&&!f)this.tier=0;{const A=c.ascents.find(A=>t>=A.t0&&t<A.te+.4);if(A)for(let k=1;k<=A.top;k++)if(this.z>[0,24,52,88][k]-1){this.tier=Math.max(this.tier,k);this.peak=Math.max(this.peak,k)}if(!A&&this.tier&&!this.onRoad&&this.z<20)this.tier=0}
    // land is solid: from below and from the side it is gone round, never through
    if(!this.busy)for(const r of act){const h=r.h(s)-this.base,dp=r.w*1.35,e=this.x-r.x;if(Math.abs(e)<r.w+1.4&&this.y<h-1.8&&this.y>h-dp-2.5){if(h-this.y<5){this.y+=(h+.1-this.y)*(1-Math.exp(-dt*22));this.z=this.y-up;this.vz=Math.max(this.vz,2)}else{const z=e>=0?1:-1,x=r.x+z*(r.w+1.6);this.x+=(x-this.x)*(1-Math.exp(-dt*24));this.vx=z*Math.abs(this.vx)*.5;this.bx=this.x}}}
    if(was&&!f&&!was.final&&this.y<g+.3)this.emit('land',{k:clamp(.25+(was.e-was.t)*.22,.3,1.1),f:was});if(f&&!was&&this.gnd)this.emit('fly',{f});
    this.fy=g;this.above=Math.max(0,this.y-g);
    // ---- a light that has not been drawn passes by. The next one comes down to where the rabbit is heading
    for(let i=this.ni;i<this.N.length;i++){const n=this.N[i];if(n.t>t)break;if(n.st||n.cl_)continue;if(t>n.t+LV.late){n.st=-1;n.cT=t;this.seen++;this.w0+=n.w;this.miss=(this.miss||0)+1;this.bad(LV.miss);this.emit('miss',{n})}}
    while(this.ni<this.N.length&&this.N[this.ni].st!==0&&t>this.N[this.ni].t+this.N[this.ni].L+.1)this.ni++;
    {const n=this.next(t),w=n?n.t-t:9;if(n&&n.asked!==this.miss&&!this.busy&&(this.row>0||!this.last||this.lv===0)&&w<1.7&&w>LV.win*.8){const p=this.ahead(w-.40);n.asked=this.miss;const l=this.loc(n);if(Math.hypot(p.x-l[0],p.z-l[1])>LV.far-2)this.call(n,this.ch.answer(n.i,this,0,t),t)}}
    // ---- diamonds: they mark the flight a good throw makes, and lie in the grass where there is time to run
    this.gainT+=dt;while(this.gi<this.gems.length&&this.gems[this.gi].t<=(this.gems[this.gi].fl?t:tr)){const q=this.gems[this.gi++];if(q.st)continue;const h=q.fl?q.h+up:(q.r?q.r.h(c.s(q.t)):q.h)-this.base,R=q.fl?3.4:2.1;if(Math.hypot(q.x-this.x,(h-this.y)*(q.fl?1:.8))<R){q.st=1;this.jewel(q)}}
    // ---- how it feels from outside
    this.H=this.base+this.y;const lv=(this.x-px)/dt,uv=(this.H-pH)/dt;this.lat+=(clamp(lv,-130,130)-this.lat)*(1-Math.exp(-dt*24));this.vh+=(clamp(uv,-130,130)-this.vh)*(1-Math.exp(-dt*22));this.sp=Math.hypot(this.lat,dash?this.vh:0);this.hitT+=dt;this.airT=this.aloft?this.airT+dt:0;
    const li=dash||this.hd?1:this.s&&this.s.on?.55:smooth(.30,.05,this.relT)*.9;this.liq+=(li-this.liq)*(1-Math.exp(-dt*(li>this.liq?30:11)));this.dim*=Math.exp(-dt*1.7);
    const tg=clamp(.08+.34*this.life+.12*(this.mult-1)+.28*this.rush,0,1);this.flow+=(tg-this.flow)*(1-Math.exp(-dt*2.4));this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.6));this.Kb+=((.62+.86*Math.pow(this.pace,.85)+.08*this.rush)-this.Kb)*(1-Math.exp(-dt*1.1));this.K=this.Kb*this.kM}
  jewel(q){this.gemN++;this.score(5*this.mult);this.pace=Math.min(1,this.pace+this.up1*.05);this.life=Math.min(1,this.life+.004);this.emit('gem',{q})}
  // no hand on it: the record is being turned back
  drift(t,dt){const c=this.c;this.t=t;this.lead*=Math.exp(-dt*5);this.lv_=0;const tr=t+this.lead;this.f=c.flightAt(tr);this.base=c.base(tr);this.bx=0;this.x*=Math.exp(-dt*3);this.vx=this.vz=0;this.D=this.hd=this.s=null;this.alive=false;this.want=null;this.raw=[];this.tier=0;this.onRoad=false;this.gnd=true;const g=this.f?0:c.ground(c.s(tr),this.x)-this.base;this.fy=this.fo=g;this.y=g+Math.max(0,this.y-g)*Math.exp(-dt*5);this.z=this.y+this.base-c.line(c.s(tr));this.above=0;this.H=this.base+this.y;this.lat=this.vh=this.sp=0;this.liq*=Math.exp(-dt*6);this.airT=0;this.dim=Math.max(this.dim,.5);this.flow=.12;this.flowS+=(.12-this.flowS)*Math.min(1,dt*2)}
  get share(){return this.w0?Math.min(1,this.w1/this.w0):0}
}
// a hand for tests. early = how long before the beat it draws (s), jit = how unsteady that is, err = how far beside the middle it passes (in radii), ang = how far off it aims the throw (rad), slip = how often it does nothing, v = how fast it moves (m/s)
export class Auto{constructor(run,o={}){this.r=run;this.early=o.early||.42;this.jit=o.jit||0;this.err=o.err||0;this.ang=o.ang||0;this.slip=o.slip||0;this.v=o.v||60;this.done=new Set();this.p=null;this.n=null;this.lt=-9}
  rnd(k){const s=Math.sin(k*127.1+3.7)*43758.5;return s-Math.floor(s)}
  to(x,y,dt){const r=this.r,dx=x-this.p[0],dy=y-this.p[1],d=Math.hypot(dx,dy),go=Math.min(d,this.v*dt);if(d<.05)return true;const b=clamp(d/12,0,.4)*(this.n.i%2?1:-1),c=Math.cos(b),q=Math.sin(b);this.p[0]+=(dx*c-dy*q)/d*go;this.p[1]+=(dx*q+dy*c)/d*go;r.penMove(this.p[0],this.p[1]);return d<.3}
  step(t,dt=1/90){const r=this.r;if(r.s&&t<r.s.t+r.s.L-.06){const p=r.pos(r.s,t);r.hold=true;if(!r.down)r.penDown(p[0],p[1]);this.p=[p[0],p[1]];r.penAt(p[0],p[1]);return}r.hold=false;
    if(r.s){r.hold=true;return}if(r.D||r.hd){const n=(r.D||r.hd).n;if(n.aim&&this.p){const A=r.eye(n,r.hd?n.L:0),a=Math.atan2(n.aim[1],n.aim[0])+(this.rnd(n.i+.5)*2-1)*this.ang;if(A)this.to(A[0]+Math.cos(a)*3.6,A[1]+Math.sin(a)*3.6,dt)}return}
    const n=r.next(t);if(!n||this.done.has(n)||n.t-t>Math.min(this.early,r.LV.win-.02)+(this.rnd(n.i)*2-1)*this.jit||this.rnd(n.i+.3)<this.slip){if(r.down&&t-this.lt>.1){r.penUp();this.p=null}return}
    if(!r.can(n,t)){if(r.gnd&&n.t-t>.12&&this.lp!==n){const A=r.eye(n);this.lp=n;if(A)r.leap(A[0]-r.x,Math.max(1,A[1]-r.y))}return}
    const A=r.eye(n);if(!A)return;this.n=n;const a=this.rnd(n.i+.7)*6.28,e=this.err*Math.sqrt(this.rnd(n.i+.9))*r.LV.R*A[2];if(!this.p||!r.down){this.p=[r.x,r.y];r.penDown(r.x,r.y)}this.lt=t;if(this.to(A[0]+Math.cos(a)*e,A[1]+Math.sin(a)*e,dt)&&!n.cl_)this.done.add(n)}}
