// One run. The lights of a phrase hang before you as a figure, and the way through them has to be drawn: only a light that the line really passes through is taken.
// The rabbit pours itself along that very line, shape and all, and is at each light exactly on its beat. While the line goes on it does not touch the ground, and every link throws it further ahead of the song.
// Leave a light out, or draw past it, and the line breaks: it is a rabbit again and falls. A line drawn where there are no lights is thrown energy: it carries only so far, and comes back when the paws
// touch the ground or a light has been taken. It starts as a rabbit running at an easy pace; every light and every diamond makes it faster.
// Two places matter for a light: where it is (pos), in the plane the rabbit moves in, and where the eye sees it on that plane while it is still some way ahead (eye).
// x = metres to the side, y = metres above the way (the ground, or the arc of a flight).
import{clamp,lerp,smooth}from'./song.js';
export const FEET=1.2,STEPS=[8,20,40],LEAD=.26;
export class Run{
  constructor(course,chart){this.c=course;this.ch=chart;this.N=chart.notes;this.LV=chart.LV;this.lv=chart.level;this.B=course.song.beat;this.roads=chart.roads;
    this.x=this.vx=this.bx=0;this.y=this.vy=0;this.base=this.H=this.fy=0;this.lim=chart.X*1.15+1.5;this.tier=0;this.peak=0;this.pull=0;this.pace=0;this.tilt=0;this.gems=chart.gems;this.gi=0;this.gemN=0;this.row=0;this.gain=0;this.gainT=9;this.way=[];this.raw=[];this.ink=false;this.ready=true;this.E=0;this.inkT=0;this.up1=1/(chart.notes.length*.45);this.kM=1;this.Kb=.62;this.kx=0;this.kh=0;this.hold=false;this.eye=(n,d=0)=>{const p=this.pos(n,n.t+d);return[p[0],p[1],1]};this.raw=[];this.way=[];this.down=false;this.free=false;this.sid=0;this.rl=0;this.px=this.py=0;this.slip=0;this.pure=0;this.lines=0;
    this.f=null;this.fo=0;this.ni=0;this.life=.62;this.streak=this.best=0;this.mult=1;this.sing=1;this.w0=this.w1=0;this.got=this.seen=0;this.lost=0;this.points=0;this.chains=0;this.ups=0;
    this.rush=0;this.lead=0;this.lv_=0;this.flow=this.flowS=.35;this.K=.62;this.lat=0;this.vh=0;this.airT=0;this.liq=0;this.sp=0;this.hitT=9;this.dim=0;this.ev=[];this.t=-3;this.dead=false;this.stun=0;this.above=0;
    this.reset(-99)}
  emit(type,o={}){this.ev.push({type,...o})}
  get aloft(){return !!this.f||this.above>.35}
  // everything from this moment on is still to come
  reset(t){for(const n of this.N)if(n.t>=t){n.st=0;n.in=0;n.cl_=0;n.sid=0;if(n.jew)for(const j of n.jew)j.st=0}{let i=this.gems.findIndex(g=>g.t>=t);this.gi=i<0?this.gems.length:i;for(let j=this.gi;j<this.gems.length;j++)this.gems[j].st=0}this.way=[];this.raw=[];this.ink=false;this.ready=true;this.row=0;this.sing=1;for(const r of this.roads)if(r.t0>=t)r.in=0;this.tier=0;this.wc=0;this.wq=null;const i=this.N.findIndex(n=>n.t>=t);this.ni=i<0?this.N.length:i;this.q=[];this.D=null;this.s=null;this.last=null;this.alive=false;this.chain=null;this.road=null;this.onRoad=false;this.vy=0;this.rush=0;this.stun=0;this.raw=[];this.way=[];this.rl=0;this.slip=0;
    this.w0=this.w1=0;this.got=this.seen=0;for(const n of this.N)if(n.st){this.seen++;const a=n.L?1/n.w:1;this.w0+=n.w;if(n.st===1){this.got++;this.w1+=n.w*a}if(n.L)this.w1+=n.w*(1-a)*n.in}}
  // where a light is, in the plane the rabbit moves in. Inside an ascent the same syllable has a light on every storey
  spot(n,k){return n.P?n.P[Math.min(k,n.P.length-1)]:null}
  // … measured from the lie of the land (L) or from the way itself
  loc(n,t=n.t,k=this.tier){const p=this.spot(n,k);if(!n.P||!p&&!n.P[0])return[n.off?n.off(t):n.x,n.offY?n.offY(t):n.y,0];const q=p||n.P[0],st=n.off&&p;return[q.x+(st?n.off(t)-n.x:0),q.y+(st?n.offY(t)-n.y:0),1]}
  pos(n,t=n.t){const p=this.loc(n,t);if(p[2]){const T=t+this.lead;p[1]+=this.c.line(this.c.s(T))-this.c.base(T)}return p}
  score(p){this.points+=p;this.gain=this.gainT>.9?p:this.gain+p;this.gainT=0}
  // ---- the hand. x, y: where its tip is on the rabbit's plane, as the eye sees it
  penDown(x,y,free=true){this.sid++;this.down=true;this.free=free;this.raw=[{x,y,t:this.t}];this.rl=0;this.px=x;this.py=y;if(!this.ink)this.ink=false}
  penUp(){this.down=false}
  penAt(x,y){this.px=x;this.py=y}
  penMove(x,y){if(!this.down){this.penDown(x,y,false)}const x0=this.px,y0=this.py,d=Math.hypot(x-x0,y-y0);if(d<.015||this.dead)return;const k=Math.min(24,Math.ceil(d/.9));let ax=x0,ay=y0;for(let i=1;i<=k;i++){const bx=x0+(x-x0)*i/k,by=y0+(y-y0)*i/k;this.rl+=d/k;{const n=this.lt;if(n&&n.st===0&&n.cl_){const A=this.eye(n);if(A){const f=Math.hypot(bx-A[0],by-A[1])/n.rr;if(f<n.off_){n.off_=f;n.pf=f<.42;const e=n.it,p=this.pos(n);e.x=p[0]+(bx-A[0])/A[2];e.y=p[1]+(by-A[1])/A[2]+n.ref}else if(f>1.5)this.lt=null}}else this.lt=null}const l=this.raw[this.raw.length-1];if(!l||Math.hypot(bx-l.x,by-l.y)>.28)this.raw.push({x:bx,y:by,t:this.t});this.cross(ax,ay,bx,by);ax=bx;ay=by}this.px=x;this.py=y;while(this.raw.length>110)this.raw.shift()}
  // the lights that can be drawn through now, soonest first
  open(t){const o=[],l=this.lastQ();for(let i=this.ni;i<this.N.length&&o.length<3;i++){const n=this.N[i];if(n.t>t+this.LV.reach)break;if(n.st||n.cl_||n.t<t-this.LV.late||l&&n.t<=l.t)continue;o.push(n)}return o}
  lastQ(){return this.q[this.q.length-1]||this.D&&this.D.n||(this.s&&this.t<this.s.t+this.s.L?this.s:null)}
  cross(ax,ay,bx,by){const t=this.t;if(this.stun>0||this.s&&t<this.s.t+this.s.L-.45)return;const O=this.open(t);for(let i=0;i<O.length;i++){const n=O[i],A=this.eye(n);if(!A)continue;const dx=bx-ax,dy=by-ay,u=clamp(((A[0]-ax)*dx+(A[1]-ay)*dy)/(dx*dx+dy*dy||1),0,1),cx=ax+dx*u,cy=ay+dy*u,r=Math.max(this.LV.R*A[2],this.Rm||0);if(Math.hypot(A[0]-cx,A[1]-cy)<r&&(this.rl>.9||this.lastQ()?.sid===this.sid)){this.thread(n,A,cx,cy,r);return}
      // one that comes later cannot be taken while an earlier one is still waiting
      if(n.t>t+.12)return}}
  // the drawing up to this light becomes the way: from how it looked to where it really lies
  thread(n,A,cx,cy,r){const p=this.pos(n),l=this.lastQ();let A0=[this.x,this.y,1],P0=[this.x,this.y];if(l){P0=this.pos(l,l.t+l.L);A0=this.eye(l,l.L)||[P0[0],P0[1],1]}const W=this.raw,C=[0];for(let i=1;i<W.length;i++)C.push(C[i-1]+Math.hypot(W[i].x-W[i-1].x,W[i].y-W[i-1].y));const L=(C[C.length-1]||0)+1e-3,T=n.t+this.lead,ref=this.loc(n)[2]?this.c.base(T)-this.c.line(this.c.s(T)):0,t0=l?l.t+l.L:this.t;
    const map=(x,y,u)=>({x:lerp(P0[0]+(x-A0[0])/A0[2],p[0]+(x-A[0])/A[2],u),y:lerp(P0[1]+(y-A0[1])/A0[2],p[1]+(y-A[1])/A[2],u)+ref,L:!!this.loc(n)[2],tm:lerp(t0,n.t,u)});for(let i=0;i<W.length-1;i++)this.way.push(map(W[i].x,W[i].y,C[i]/L));
    const off=Math.hypot(cx-A[0],cy-A[1])/r,e=map(cx,cy,1);n.pf=off<.42;n.off_=off;e.n=n;n.rr=r;n.it=e;n.ref=ref;this.lt=n;n.sid=this.sid;n.ex=e.x;n.ey=e.y;this.way.push(e);n.cl_=1;n.ct=this.t;this.q.push(n);this.raw=[{x:cx,y:cy,t:this.t}];this.rl=0;this.alive=true;this.ink=false;this.emit('dash',{n})}
  // a key gives only a direction: a light that lies there is reached by a line drawn for it
  key(dx,dy){const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;if(this.s&&this.t<this.s.t+this.s.L-.45)return;const q=this.lastQ(),a=q?this.eye(q,q.L):[this.x,this.y,1];for(const n of this.open(this.t).slice(0,2)){const A=this.eye(n);if(!A)continue;const x=A[0]-a[0],y=A[1]-a[1],d=Math.hypot(x,y);if(d<.6||(x*dx+y*dy)/d>.55){this.sid=this.ksid||(this.ksid=1e6);this.raw=[];const b=n.i%2?.16:-.16;for(let i=0;i<=8;i++){const u=i/8,w=Math.sin(u*Math.PI)*b;this.raw.push({x:a[0]+x*u-y*w,y:a[1]+y*u+x*w,t:this.t})}this.thread(n,A,A[0],A[1],1);n.pf=Math.abs(n.t-this.t)<.16;this.raw=[];this.lt=null;return}}
    if(this.ready&&!this.D&&!this.q.length){const L=6+5*this.pace;this.raw=[];for(let i=1;i<=6;i++)this.raw.push({x:this.x+dx*L*i/6,y:this.y+dy*L*i/6,t:this.t-1});this.free=true;this.down=false}}
  bound(x){const r=this.onRoad?null:!this.alive&&this.y>8?this.home:null;return r?clamp(x,r.x-r.w+.5,r.x+r.w-.5):this.y>8?clamp(x,-26,26):clamp(x,-this.lim,this.lim)}
  // ---- what it does to the light
  good(n,l){this.streak+=n;this.best=Math.max(this.best,this.streak);const m=1+STEPS.filter(s=>this.streak>=s).length;if(m>this.mult)this.emit('mult',{m});this.mult=m;this.life=Math.min(1,this.life+l);this.row=0;this.sing=1;this.hitT=0}
  bad(l){if(this.mult>1||this.streak>5)this.emit('break',{n:this.streak});this.streak=0;this.mult=1;this.life-=l;this.pace=Math.max(0,this.pace-this.up1*2);
    // the song itself is only touched when the thread is really lost: three in a row
    if(++this.row>=3)this.sing=Math.max(.12,.72-.2*(this.row-3));this.dim=Math.min(1,this.dim+.3);this.rush*=.35;if(this.lv===0)this.life=Math.max(.18,this.life);else if(this.life<=0&&!this.dead){this.life=0;this.dead=true;this.emit('dead')}}
  // the figure as it was really drawn
  keep(n,x,y,L){if(this.tr_!==n.c){this.tr_=n.c;this.trace=[]}if(this.trace.length<400)this.trace.push([x,y,L])}
  take(n,t,late){n.st=1;n.cT=t;this.got++;this.seen++;this.w0+=n.w;this.w1+=n.L?1:n.w;const cl=!late;if(!n.q||n.L)this.gain=0;if(n.pf)this.pure++;this.score((n.pf?14:cl?9:6)*this.mult*(1+this.tier));this.pace=Math.min(1,this.pace+this.up1*(n.pf?1.15:cl?.9:.6));this.ready=true;this.good(1,.022);this.last=n;this.rush=Math.min(1,this.rush+(late?.05:.10));this.alive=true;
    if(n.c!==this.chain){this.chain=n.c;this.cn=0;this.whole=n.ci===0;this.one=n.sid}if(n.sid!==this.one)this.one=-1;this.cn++;this.emit('catch',{n,cl,up:this.tier});if(n.L)this.s=n;if(n.ci===n.cl-1&&this.whole&&this.cn===n.cl&&n.cl>2){this.chains++;const one=this.one>0;if(one)this.lines++;this.rush=Math.min(1,this.rush+(one?.18:.10));this.pace=Math.min(1,this.pace+this.up1*(one?1.2:.4));this.score((one?12:5)*n.cl*this.mult);this.emit('whole',{n,k:n.cl,one})}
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
    this.stun=Math.max(0,this.stun-dt);
    if(this.kx&&!this.D&&!this.s){this.kh+=dt;if(this.kh>.16)this.bx=this.bound(this.bx+this.kx*lerp(6,15,smooth(.16,.6,this.kh))*dt)}
    if(this.tilt&&!this.D&&!this.s&&!this.ink)this.bx=this.bound(this.bx+this.tilt*25*dt);
    // a hand low on the ground leads the rabbit from side to side; anywhere else it draws
    const near=this.open(t).length>0;if(this.down&&!this.D&&!this.s&&!this.ink&&!this.q.length&&this.above<2.5&&(!this.free||!near&&this.py<this.y+2.2)){this.bx=this.bound(this.px);if(this.free)this.raw=[]}
    // a line that led nowhere fades; one that was thrown from the ground carries the rabbit with it
    while(this.raw.length>1&&t-this.raw[0].t>(this.free?1.0:.42)&&!this.ink)this.raw.shift();
    if(!this.ink&&this.free&&this.raw.length>3&&!this.D&&!this.q.length&&!this.s&&!this.dead&&(this.ready||this.alive)&&(!near||t-this.raw[0].t>.30||!this.down)){this.ink=true;this.ready=false;this.E=8+9*this.pace+(this.f?3:0);this.inkT=0;this.emit('ink')}
    if(!this.down&&!this.ink&&this.raw.length&&t-this.raw[this.raw.length-1].t>.22)this.raw=[];
    // ---- the floor under it: the ground, the line of a flight, or an upper path if it came from above
    let g=0;if(f){this.fo*=Math.exp(-dt*7);g=this.fo}else{const q=c.ground(s,this.x)-this.base;if(was)this.fc=this.fo-q;this.fc=(this.fc||0)*Math.exp(-dt*9);g=q+this.fc;this.fo=g}
    let on=false;if(rd){if(this.y<=ry+.05||this.onRoad&&this.y<ry+.4)on=true;g=Math.max(g,ry)}
    if(rd&&!rd.in&&this.y>ry-.9){rd.in=1;this.ups++;this.emit('up',{r:rd})}
    // ---- it is light, and on its way
    const yy=q=>q.L?q.y+c.line(s)-this.base:q.y;
    let dash=false;if(!this.D&&this.q.length&&(!this.s||t>=this.s.t+this.s.L-.02)&&this.q[0].t-t<.56){if(this.s)this.endStream(t);const n=this.q.shift(),W=[];while(this.way.length){const q=this.way.shift();W.push(q);if(q.n)break}
      // where the rabbit is not at the beginning of the drawing, it flows into it
      const L=W.length?W[W.length-1].L:false;W.unshift({x:this.x,y:this.y-(L?c.line(s)-this.base:0),L,tm:t});const C=[0];for(let i=1;i<W.length;i++)C.push(C[i-1]+Math.hypot(W[i].x-W[i-1].x,W[i].y-W[i-1].y));const J=[];if(n.jew){const p=this.pos(n),ry=L?p[1]-(c.line(s)-this.base):p[1];for(const j of n.jew){let b=1.7,w=-1;for(let i=1;i<W.length;i++){const d=Math.hypot(W[i].x-p[0]-j.x,W[i].y-ry-j.y);if(d<b){b=d;w=C[i]}}if(w>=0)J.push([w,j])}}this.D={n,W,C,J,t0:t,t1:Math.max(n.t,t+.075)}}
    if(this.D){const D=this.D,u=clamp((t-D.t0)/Math.max(.02,D.t1-D.t0),0,1),e=.36*(1-Math.pow(1-u,2.4))+.64*Math.pow(u,2.7),len=D.C[D.C.length-1],w=e*len;let i=1;while(i<D.C.length-1&&D.C[i]<w)i++;const a=D.W[i-1],b=D.W[i],k=clamp((w-D.C[i-1])/((D.C[i]-D.C[i-1])||1),0,1);D.i=i;for(const j of D.J)if(!j[1].st&&j[0]<=w+.01){j[1].st=1;this.jewel(j[1])}const x0=this.x,y0=this.y;this.x=lerp(a.x,b.x,k);this.y=Math.max(g,lerp(yy(a),yy(b),k));dash=len>1.2;this.pull=u;this.vy=0;this.vx=0;if(u>=1){for(const q of D.W)this.keep(D.n,q.x,q.y,q.L);this.take(D.n,t,t>D.n.t+.05);this.D=null;this.bx=this.x;this.vy=clamp((this.y-y0)/dt*.10,-3,8)}}
    else if(this.s&&t>=this.s.t){const n=this.s,p=this.pos(n,t);const on=this.hold||this.down&&Math.hypot(this.px-p[0],this.py-p[1])<this.LV.R*1.9+(this.Rm||0);this.slip=on?0:this.slip+dt;if(t>=n.t+n.L)this.endStream(t);else if(this.slip<this.LV.late+.10){const k=1-Math.exp(-dt*20);{const q=this.loc(n,t),l=this.trace&&this.trace[this.trace.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>.4)this.keep(n,q[0],q[1],!!q[2])}this.x+=(p[0]-this.x)*k;this.y+=(p[1]-this.y)*k;this.y=Math.max(this.y,g);this.bx=this.x;this.vy=0;n.on=true;const d=dt/n.L;n.in=Math.min(1,n.in+d);this.w1+=(n.w-1)*d;this.life=Math.min(1,this.life+dt*.04);this.score(26*dt*this.mult*(1+this.tier));this.pace=Math.min(1,this.pace+this.up1*2.2*dt);this.rush=Math.min(1,this.rush+dt*.30)}else{n.on=false;this.s=null;this.slip=0;this.alive=false;this.emit('letgo',{n})}}
    if(!this.D&&!(this.s&&t>=this.s.t)&&this.ink){
      // it runs along the drawing, faster the further behind it is
      this.inkT+=dt;let L=0,px_=this.x,py_=this.y;for(const p of this.raw){L+=Math.hypot(p.x-px_,p.y-py_);px_=p.x;py_=p.y}let go=Math.min(this.E,Math.max(40,L/.085)*dt),dx=0,dy=0;while(go>0&&this.raw.length){const p=this.raw[0],d=Math.hypot(p.x-this.x,p.y-this.y);if(d<=go){dx=p.x-this.x;dy=p.y-this.y;this.x=p.x;this.y=p.y;go-=d;this.E-=d;if(this.raw.length===1&&this.down)break;this.raw.shift()}else{dx=(p.x-this.x)/d*go;dy=(p.y-this.y)/d*go;this.x+=dx;this.y+=dy;this.E-=go;go=0}}
      this.y=Math.max(this.y,g);if(Math.hypot(dx,dy)>.02){const d=Math.hypot(dx,dy);this.dx=(this.dx||0)+(dx/d-(this.dx||0))*.4;this.dy=(this.dy||0)+(dy/d-(this.dy||0))*.4}dash=L>.4;this.pull=.6;this.vx=0;this.bx=this.x;this.vy=0;if(!this.raw.length||this.E<=.05||this.raw.length===1&&this.down&&t-this.raw[0].t>.10){this.ink=false;this.free=false;this.bx=this.bound(this.x+(this.dx||0)*1.5);this.vy=clamp((this.dy||0)*15,-14,15);this.dx=this.dy=0}}
    else if(!this.D&&!(this.s&&t>=this.s.t)){
      const w=27,e=this.x-this.bx,k=Math.exp(-w*dt),q=this.vx+w*e;this.x=this.bx+(e+q*dt)*k;this.vx=(this.vx-w*q*dt)*k;
      // between two links it hangs in the air; with nothing to hold on to it falls
      const nx=this.next(t),hang=this.alive&&(nx&&nx.t-t<1.0&&this.last&&(nx.c===this.last.c||nx.A&&nx.A===this.last.A)&&!(this.home&&this.y<this.home.h(s)-this.base+4));
      if(this.y>g+.02||this.vy>0){if(hang)this.vy*=Math.exp(-dt*7);else{this.vy-=(this.vy>0?30:22+Math.min(26,(this.fallT=(this.fallT||0)+dt)*46))*dt;this.vy=Math.max(this.vy,-46)}this.y+=this.vy*dt;if(this.y<=g){const v=-this.vy;this.y=g;this.vy=0;if(v>5||on&&!this.onRoad)this.emit('land',{k:clamp(v/26,.2,1.3),road:on&&!this.onRoad});if(on)this.onRoad=true}}else{this.y=g;this.vy=0;if(on)this.onRoad=true}if(hang)this.fallT=0}else this.fallT=0;
    if(!on)this.onRoad=false;
    if(this.y<=g+.05&&!this.ink){this.ready=true;if(on)this.tier=rd.tier;else if(!f)this.tier=0}
    // land is solid: from below and from the side it is gone round, never through
    for(const r of act){const h=r.h(s)-this.base,dp=r.w*1.35,e=this.x-r.x;if(Math.abs(e)<r.w+1.4&&this.y<h-1.8&&this.y>h-dp-2.5){if(h-this.y<4.2&&this.vh>-4){this.y+=(h+.1-this.y)*(1-Math.exp(-dt*22))}else{const z=e>=0?1:-1,x=r.x+z*(r.w+1.6);this.x+=(x-this.x)*(1-Math.exp(-dt*24));this.bx=this.x}}}
    if(was&&!f&&!was.final&&this.y<g+.3)this.emit('land',{k:clamp(.25+(was.e-was.t)*.22,.3,1.1),f:was});if(f&&!was)this.emit('fly',{f});
    this.fy=g;this.above=Math.max(0,this.y-g);
    // ---- the lights that come to where it already is, and those that pass
    for(let i=this.ni;i<this.N.length;i++){const n=this.N[i];if(n.t>t+.02)break;if(n.st||n.cl_)continue;const p=this.pos(n);if(t>=n.t-.02&&!this.stun&&Math.hypot(p[0]-this.x,p[1]-this.y)<1.05)this.take(n,t,false);
      else if(t>n.t+LV.late){n.st=-1;n.cT=t;this.seen++;this.w0+=n.w;this.alive=false;this.stun=LV.stun;if(this.chain===n.c)this.whole=false;this.bad(LV.miss);this.emit('miss',{n})}}
    while(this.ni<this.N.length&&this.N[this.ni].st!==0&&t>this.N[this.ni].t+this.N[this.ni].L+.1)this.ni++;
    if(this.alive&&!this.D&&!this.s&&!this.q.length&&this.last&&t>this.last.t+this.last.L+1.0&&!this.onRoad)this.alive=false;
    // ---- diamonds: they lie in the grass, and whoever runs over them has them
    this.gainT+=dt;while(this.gi<this.gems.length&&this.gems[this.gi].t<=tr){const q=this.gems[this.gi++];if(q.st)continue;const h=(q.r?q.r.h(c.s(q.t)):q.h)-this.base;if(Math.abs(q.x-this.x)<2.1&&Math.abs(h-this.y)<2.6){q.st=1;this.jewel(q)}}
    // ---- how it feels from outside
    this.H=this.base+this.y;const lv=(this.x-px)/dt,uv=(this.H-pH)/dt;this.lat+=(clamp(lv,-130,130)-this.lat)*(1-Math.exp(-dt*24));this.vh+=(clamp(uv,-130,130)-this.vh)*(1-Math.exp(-dt*22));this.sp=Math.hypot(this.lat,dash?this.vh:0);this.hitT+=dt;this.airT=this.aloft?this.airT+dt:0;
    const li=dash?1:this.s&&this.s.on&&t>=this.s.t?.38:0;this.liq+=(li-this.liq)*(1-Math.exp(-dt*(li?30:9)));this.dim*=Math.exp(-dt*1.7);
    const tg=clamp(.08+.34*this.life+.12*(this.mult-1)+.28*this.rush,0,1);this.flow+=(tg-this.flow)*(1-Math.exp(-dt*2.4));this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.6));this.Kb+=((.62+.86*Math.pow(this.pace,.85)+.12*this.rush)-this.Kb)*(1-Math.exp(-dt*1.1));this.K=this.Kb*this.kM}
  jewel(q){this.gemN++;this.score(2*this.mult);this.pace=Math.min(1,this.pace+this.up1*.12);this.life=Math.min(1,this.life+.002);this.emit('gem',{q})}
  endStream(t){const n=this.s;this.s=null;this.last=n;this.alive=true;const p=this.pos(n,n.t+n.L);this.bx=this.bound(p[0]);this.vy=4;if(n.in>.85){this.good(1,.02);this.emit('through',{n})}}
  next(t){for(let i=this.ni;i<this.N.length;i++){const n=this.N[i];if(n.st===0&&!n.cl_&&n.t>t-this.LV.late)return n}return null}
  // no hand on it: the record is being turned back
  drift(t,dt){const c=this.c;this.t=t;this.lead*=Math.exp(-dt*5);this.lv_=0;const tr=t+this.lead;this.f=c.flightAt(tr);this.base=c.base(tr);this.bx=0;this.x*=Math.exp(-dt*3);this.vx=0;this.q=[];this.D=null;this.s=null;this.alive=false;this.ink=false;this.way=[];this.raw=[];this.tier=0;this.onRoad=false;const g=this.f?0:c.ground(c.s(tr),this.x)-this.base;this.fy=this.fo=g;this.y=g+Math.max(0,this.y-g)*Math.exp(-dt*5);this.above=0;this.H=this.base+this.y;this.lat=this.vh=this.sp=0;this.liq*=Math.exp(-dt*6);this.airT=0;this.dim=Math.max(this.dim,.5);this.flow=.12;this.flowS+=(.12-this.flowS)*Math.min(1,dt*2)}
  get share(){return this.w0?Math.min(1,this.w1/this.w0):0}
}
// a hand for tests. It draws: a tip that runs from light to light. early = how long before its moment it is after a light (s), err = how far beside the middle it passes (in radii), jit = how unsteady its timing is,
// slip = how often it draws past one, v = how fast it moves (m/s)
export class Auto{constructor(run,o={}){this.r=run;this.early=o.early||.62;this.jit=o.jit||0;this.err=o.err||0;this.slip=o.slip||0;this.v=o.v||48;this.done=new Set();this.p=null;this.lt=-9;this.id=-1}
  rnd(k){const s=Math.sin(k*127.1+3.7)*43758.5;return s-Math.floor(s)}
  step(t,dt=1/90){const r=this.r;if(r.s&&t<r.s.t+r.s.L-.25){const p=r.pos(r.s,t);r.down=true;r.hold=true;this.p=[p[0],p[1]];r.penAt(p[0],p[1]);return}r.hold=false;
    const n=r.open(t).find(n=>!this.done.has(n));if(!n||n.t-t>this.early+(this.rnd(n.i)*2-1)*this.jit){if(r.down&&t-this.lt>.3){r.penUp();this.p=null}return}
    const A=r.eye(n);if(!A)return;const bad=this.rnd(n.i+.3)<this.slip,a=this.rnd(n.i+.7)*6.28,e=(bad?1.7:this.err*Math.sqrt(this.rnd(n.i+.9)))*r.LV.R*A[2],tx=A[0]+Math.cos(a)*e,ty=A[1]+Math.sin(a)*e;
    if(!this.p||!r.down){const l=r.lastQ(),b=l?r.eye(l,l.L):[r.x,r.y];this.p=[b[0],b[1]];r.penDown(b[0],b[1])}this.lt=t;
    // the way of a wrist: never quite straight
    const dx=tx-this.p[0],dy=ty-this.p[1],d=Math.hypot(dx,dy),go=Math.min(d,this.v*dt),b=clamp(d/9,0,.5)*(n.i%2?1:-1);if(d<.12){if(!n.cl_&&!n.st)this.done.add(n);return}const c=Math.cos(b),q=Math.sin(b);this.p[0]+=(dx*c-dy*q)/d*go;this.p[1]+=(dx*q+dy*c)/d*go;r.penMove(this.p[0],this.p[1])}}
