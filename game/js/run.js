// One run. The rabbit goes where your finger goes: along the ground when you drag to the side, up into the air as light when you draw
// through the orbs that hang around it. Where the stroke ends it is thrown higher still, and falls back into the world on the beat.
// x = metres to the side, c = height of the rabbit's heart above the course (the ground, or the arc of a leap), y = the same for its paws.
import{clamp,lerp,smooth}from'./song.js';
import{Body}from'./course.js';
export const FEET=1.2,REACH=2.4,EARLY=.24;
export class Run{
  constructor(course,chart,o={}){this.c=course;this.F=chart.figs;this.B=chart.beads;this.P=chart.tubes;this.total=chart.total;this.body=new Body(course);
    this.x=0;this.vx=0;this.y=0;this.base=0;this.H=0;this.mode='run';this.near=[];this.gx=0;this.gc=FEET;this.vc=0;this.bx=0;this.bc=FEET;this.path=[];this.up=0;this.abs=false;this.hold=false;this.letgo=false;this.kx=0;this.ky=0;this.ax=this.ac=0;this.bvx=this.bvc=0;this.debt=null;
    this.charge=true;this.hang=0;this.rel=null;this.fl=null;this.tube=null;this.ox=this.oy=this.tx=this.ty=0;this.fi=0;this.bi=0;this.cur=null;this.stage=0;this.lim=12;
    this.flow=.3;this.flowS=.3;this.K=.96;this.chain=0;this.best=0;this.got=0;this.orbs=0;this.full=0;this.figs=0;this.on=0;this.w1=0;this.w0=0;this.liq=0;this.hitT=9;this.sp=0;this.lat=0;this.vh=0;this.airT=0;this.dim=0;this.ev=[];this.t=-3}
  get cc(){return this.y+FEET}
  get aloft(){return this.body.air||this.mode==='tube'||this.y-this.fy>.5}
  emit(type,o={}){this.ev.push({type,...o})}
  // how far to the side one may go here: ridges are narrow, canyon walls can be ridden
  room(t){const c=this.c,z=c.get4(c.shape,c.s(t),this._s||(this._s=[0,0,0,0]));return Math.min(z[1]*1.16,lerp(9.5,14,z[2]))}
  floor(t,x){const g=this.c.ground(this.c.s(t),x)-this.body.h;return this.body.air?Math.max(0,g):g}
  live(n,t){return n.st===0&&t>n.t-EARLY&&t<n.f.end}
  get waiting(){const f=this.cur;return !!f&&f.left>0&&this.t<f.end&&this.t>f.t-.5}

  // ---- the hand. Everything ends up here: a drag, the mouse, keys, a stick — as a small step of the brush
  move(dx,dc,t){if(!dx&&!dc)return;this.ax+=dx;this.ac+=dc;
    if(this.mode==='tube'){this.tx+=dx*.8;this.ty+=dc*.8;const l=Math.hypot(this.tx,this.ty);if(l>1.4){this.tx*=1.4/l;this.ty*=1.4/l}return}
    if(this.debt){const d=this.debt,l=Math.hypot(d.x,d.c),m=Math.hypot(dx,dc),a=(dx*d.x+dc*d.c)/(l||1);if(t-d.t<.3&&a>m*.55&&l>.05){const k=Math.min(a,l);dx-=d.x/l*k;dc-=d.c/l*k;d.x*=1-k/l;d.c*=1-k/l}else this.debt=null}
    const x0=this.bx,c0=this.bc;this.bx=clamp(this.bx+dx,-this.lim,this.lim);
    if(this.mode==='draw')this.bc=clamp(this.bc+dc,this.fy+FEET*.8,this.waiting?14:7);
    else{ // on the ground a slow wobble of the thumb means nothing; a clear pull upward lifts off
      this.up=Math.max(0,this.up+dc);this.bc=this.cc;const w=this.waiting;if(this.up>(w?.5:1.1)&&(w||this.charge)){const u=this.up;this.lift(t);this.bc=clamp(this.cc+u,FEET*.8,w?14:7)}}
    this.sweep(x0,this.mode==='draw'?c0:this.bc,this.bx,this.bc,t)}
  // a pointer that is always somewhere (the mouse): the rabbit goes to it
  to(x,c,press,t){this.abs=true;if(this.mode==='tube'){const o=this.tube.off(t);this.tx=x-o[0];this.ty=c-o[1];const l=Math.hypot(this.tx,this.ty);if(l>1.4){this.tx*=1.4/l;this.ty*=1.4/l}return}
    const free=this.mode==='draw'||this.waiting||press;if(!free||this.mode==='fall'&&!this.waiting)c=this.bc;else if(this.mode!=='draw'&&c>this.cc+.9&&(this.waiting||this.charge)){this.lift(t)}
    this.move(clamp(x,-this.lim,this.lim)-this.bx,this.mode==='draw'?c-this.bc:0,t)}
  down(t){this.hold=true;this.letgo=false;this.abs=false;if(this.mode!=='draw'){this.bx=this.x;this.bc=this.cc}else{const p=this.path[this.path.length-1];if(p){this.bx=p.x;this.bc=p.c}}this.up=0;this.debt=null}
  release(){this.hold=false;this.letgo=true;this.up=0;this.debt=null}
  // a key or a tap: reach for the light that lies in that direction
  tap(dx,dc,t){const l=Math.hypot(dx,dc)||1;dx/=l;dc/=l;this.letgo=false;if(this.mode==='tube')return;const q=this.path.filter(p=>p.n).pop(),n=this.aim(q?q.x:this.x,q?q.c:this.cc,dx,dc,.42,13,t);if(n)this.queue(n,t);else if(dc>.5&&this.mode!=='draw'&&this.charge){this.lift(t);this.bc=this.cc+3.4;this.path.push({x:this.bx,c:this.bc})}}
  aim(x,c,dx,dc,cos,far,t){let b=null,bs=1e9;const f=this.cur;if(!f)return null;for(const n of f.N){if(!this.live(n,t))continue;const ex=n.x-x,ec=n.y-c,d=Math.hypot(ex,ec);if(d<.01||d>far)continue;const k=(ex*dx+ec*dc)/d;if(k<cos)continue;const s=d*(1+2.2*(1-k));if(s<bs){bs=s;b=n}}return b}
  // which orbs does this piece of the stroke pass through?
  sweep(x0,c0,x1,c1,t){const f=this.cur,h=[];if(f)for(const n of f.N){if(!this.live(n,t))continue;const dx=x1-x0,dc=c1-c0,l=dx*dx+dc*dc,u=l>1e-6?clamp(((n.x-x0)*dx+(n.y-c0)*dc)/l,0,1):1;if(Math.hypot(x0+dx*u-n.x,c0+dc*u-n.y)<REACH)h.push([u,n])}
    h.sort((a,b)=>a[0]-b[0]);for(const[,n]of h)this.queue(n,t);
    if(this.mode==='draw'){const q=this.path[this.path.length-1];if(q&&q.n&&Math.hypot(q.x-x1,q.c-c1)<REACH*.85)return;if(q&&!q.n&&this.path.length>1&&Math.hypot(q.x-x1,q.c-c1)<.3){q.x=x1;q.c=c1}else this.path.push({x:x1,c:c1});if(this.path.length>60)this.path.shift()}}
  queue(n,t){if(this.mode!=='draw')this.lift(t);n.st=2;n.qT=t;this.path=this.path.filter((p,i)=>p.n||i<this.path.length-1||Math.hypot(p.x-n.x,p.c-n.y)>1.2);this.path.push({x:n.x,c:n.y,n})}
  lift(t){const from=this.mode;this.mode='draw';this.path=[];this.bc=this.cc;this.hang=.5;this.charge=false;this.up=0;this.debt=null;this.rel=null;this.fl=null;this.near=[];this.gx=this.x;this.gc=this.cc;this.vc=clamp(this.vh,-10,10)*.3;this.emit('lift',{from})}

  // ---- the stroke is a road: the rabbit pours along it, quicker the further behind it is
  follow(dt,t){let L=0,px=this.gx,pc=this.gc;for(const p of this.path){L+=Math.hypot(p.x-px,p.c-pc);px=p.x;pc=p.c}
    let st=clamp(L*(1-Math.exp(-dt/.048)),Math.min(L,5*dt),140*dt),x=this.gx,c=this.gc;while(this.path.length){const p=this.path[0],d=Math.hypot(p.x-x,p.c-c);if(d<=st+1e-4){st-=d;x=p.x;c=p.c;this.path.shift();if(p.n)this.near.push(p.n)}else{if(st>0){x+=(p.x-x)*st/d;c+=(p.c-c)*st/d}break}}
    this.gx=x;this.gc=c;const w=52,k=Math.exp(-w*dt),ex=this.x-x,ec=this.cc-c,qx=this.vx+w*ex,qc=this.vc+w*ec;this.x=x+(ex+qx*dt)*k;this.y=c+(ec+qc*dt)*k-FEET;this.vx=(this.vx-w*qx*dt)*k;this.vc=(this.vc-w*qc*dt)*k;
    // an orb is taken as the body sweeps through it
    for(let i=0;i<this.near.length;i++){const n=this.near[i],d=Math.hypot(this.x-n.x,this.cc-n.y);if(d<.75||d>(n.d??99)){this.near.splice(i--,1);this.catch(n,t)}else n.d=d}}
  catch(n,t){n.st=1;n.cT=t;const f=n.f;f.left--;f.got++;this.orbs++;this.got++;this.w1+=n.w;this.w0+=n.w;const on=Math.abs(t-n.t)<.13;n.on=on;if(on){this.on++;f.on=(f.on||0)+1}this.chain++;this.best=Math.max(this.best,this.chain);this.flow=clamp(this.flow+(on?.055:.04),0,1);this.hitT=0;this.hang=f.left?.6:.09;this.charge=true;const full=f.left===0&&f.got===f.n;if(full){this.full++;this.flow=clamp(this.flow+.05,0,1)}if(!f.left&&!f.done){f.done=true;this.figs++}this.emit('catch',{n,on,full})}
  // the end of a stroke: thrown up from there, then gravity, then the ground exactly on a beat
  burst(t,big=0){const b=this.body,B=this.c.song.beat,z=this.c.song.t0,h=Math.max(.01,this.y-this.fy),G=40,f=this.cur||this.last,v=big||(this.hitT<.6&&f?6.6+f.got*.55+(f.on||0)*.85:3.5),need=(v+Math.sqrt(v*v+2*G*h))/G;let tL;
    if(b.air&&b.tL-t>=need*.9)tL=b.tL;else{tL=z+Math.ceil((t+need-z)/B*2)*B/2;const k=this.c.kicks.find(k=>k.t>t+.1);if(k&&tL>k.t-.1&&k.t-.12-t>=need*.8)tL=k.t-.12}
    const T=tL-t,v0=clamp(.5*G*T-h/T,v*.75,18),g=2*(h+v0*T)/(T*T);this.fl={t0:t,y0:this.y,fy:this.fy,v0,g,tL,h:this.y+v0*v0/(2*g)};this.mode='fall';this.path=[];this.bx=clamp(this.x+clamp(this.lat*.05,-2.6,2.6),-this.lim,this.lim);this.vx=clamp(this.lat,-20,20);this.stage=0;this.emit('burst',{big:!!big,n:f?f.got:0,h:this.fl.h,T,strong:this.hitT<.6||!!big})}

  update(t,dt){const b=this.body,c=this.c;this.t=t;const px=this.x,pH=this.H,pc=this.cc;b.step(t,dt,0);this.base=b.h;const ev=b.ev;this.lim=this.room(t);this.fy=this.floor(t,this.x);
    // what is in play
    {let f=this.F[this.fi];while(f&&(f.done&&this.mode!=='draw'||t>f.end)){if(f.N.some(n=>n.st===2)&&t<f.end+.4&&this.mode==='draw')break;for(const n of f.N)if(n.st===0||n.st===2){if(n.st===2&&(this.near.includes(n)||this.path.some(p=>p.n===n))&&t<f.end+.4)continue;n.st=-1;n.cT=t;this.w0+=n.w;this.orbs++;this.chain=0;this.flow=clamp(this.flow-.03,0,1);this.dim=Math.min(1,this.dim+.4);this.emit('gone',{n})}if(!f.done){f.done=true;this.figs++}this.last=f;f=this.F[++this.fi]}this.cur=f&&t>f.t-1.6?f:null;this.stage=f&&t>f.t-1.05&&(!f.done||this.mode==='draw')&&this.mode!=='tube'?1:0}
    if(this.kx||this.ky)this.move(this.kx*19*dt,this.ky*21*dt,t);
    {const k=1-Math.exp(-dt*32);this.bvx+=(this.ax/dt-this.bvx)*k;this.bvc+=(this.ac/dt-this.bvc)*k;this.ax=this.ac=0;this.up*=Math.exp(-dt*3.4)}
    // a flick toward a light is enough: the magnet does the rest
    if(this.mode!=='tube'&&this.cur&&!this.path.some(p=>p.n)){const v=Math.hypot(this.bvx,this.bvc);if(v>15){const n=this.aim(this.bx,this.bc,this.bvx/v,this.bvc/v,.80,9.5,t);if(n){const d={x:n.x-this.bx,c:n.y-this.bc,t};this.queue(n,t);if(!this.abs){this.bx=n.x;this.bc=n.y;this.debt=d}}}
      // and a light that arrives right beside the rabbit is simply taken
      if(this.mode!=='tube')for(const n of this.cur.N)if(this.live(n,t)&&t>n.t-.05&&Math.hypot(n.x-this.x,n.y-this.cc)<REACH*.95){this.queue(n,t);if(!this.abs){this.bx=n.x;this.bc=n.y}break}}
    const spring=(w)=>{const e=this.x-this.bx,k=Math.exp(-w*dt),q=this.vx+w*e;this.x=this.bx+(e+q*dt)*k;this.vx=(this.vx-w*q*dt)*k};
    if(this.mode!=='tube')for(const p of this.P){if(t<p.t0)break;if(t<p.t1-.6&&!p.miss){const o=p.off(t);if(Math.abs(this.x-o[0])<10&&Math.abs(this.cc-o[1])<10){this.mode='tube';this.tube=p;this.ox=this.x-o[0];this.oy=this.cc-o[1];this.tx=this.ty=0;this.path=[];this.rel=this.fl=null;this.tubeT=t;this.emit('enter',{p})}break}}
    if(this.mode==='run'){spring(24);this.fy=this.floor(t,this.x);if(ev==='launch'){this.rel=this.fy>.05||this.y>.05?{y:this.y,t0:t,t1:b.tL}:null;this.emit('launch',{A:b.tL-t})}
      this.y=this.fy;if(this.rel&&b.air){const u=clamp((t-this.rel.t0)/(this.rel.t1-this.rel.t0),0,1);this.y=Math.max(this.fy,this.rel.y*(1-u)*(1-u))}
      if(ev==='land'){this.rel=null;this.charge=true;this.emit('land',{k:b.impact})}this.bc=this.cc}
    else if(this.mode==='draw'){this.follow(dt,t);this.fy=this.floor(t,this.x);if(this.y<this.fy)this.y=this.fy;
      const w=this.waiting;if(!w)this.hang-=dt;else this.hang=Math.max(this.hang,.12);if(!this.near.length&&!this.path.some(p=>p.n)&&(this.hang<=0||this.letgo&&!this.path.length&&this.hitT>.05))this.burst(t)}
    else if(this.mode==='fall'){spring(15);this.fy=this.floor(t,this.x);const q=this.fl,u=t-q.t0;this.y=q.y0+q.v0*u-.5*q.g*u*u+(this.fy-q.fy)*smooth(0,q.tL-q.t0,u);this.bc=this.cc;if(u>.1&&(this.y<=this.fy||t>=q.tL)){this.y=this.fy;this.mode='run';this.charge=true;this.rel=null;if(!b.air)this.emit('land',{k:clamp((q.g*u-q.v0)/20,.4,1.7),high:true})}}
    else{const p=this.tube,o=p.off(t),k=1-Math.exp(-dt*11);if(!this.hold&&!this.abs){this.tx*=Math.exp(-dt*2.4);this.ty*=Math.exp(-dt*2.4)}this.ox+=(this.tx-this.ox)*k;this.oy+=(this.ty-this.oy)*k;this.x=o[0]+this.ox;this.y=o[1]+this.oy-FEET;this.fy=this.floor(t,this.x);this.bx=this.x;this.bc=this.cc;this.flow=clamp(this.flow+dt*.03,0,1);
      if(t>=p.t1){this.tube=null;this.charge=true;this.hitT=0;this.cur=this.cur;this.burst(t,12);this.emit('exit',{p})}}
    // small lights: the ones on the ground, and the ones inside the pipes
    while(this.bi<this.B.length&&t>=this.B[this.bi].t){const n=this.B[this.bi++];this.w0+=n.w;if(Math.abs(this.x-n.x)<2.2&&this.y-this.fy<2.8&&this.mode!=='tube'){n.st=1;n.cT=t;this.w1+=n.w;this.flow=clamp(this.flow+.008,0,1);this.emit('bead',{n})}else n.st=-1}
    for(const p of this.P){if(p.t0>t)break;for(const n of p.B)if(n.st===0&&t>=n.t){this.w0+=n.w;if(this.mode==='tube'&&this.tube===p&&Math.hypot(this.ox-n.ox,this.oy-n.oy)<1.35){n.st=1;n.cT=t;this.w1+=n.w;this.flow=clamp(this.flow+.02,0,1);this.emit('bead',{n,tube:true})}else n.st=-1}}
    // how it feels from outside
    this.H=this.base+this.y;const ts=t<0?1:0;if(ts){this.bx*=Math.exp(-dt*2)}
    const lv=(this.x-px)/dt,cv=(this.cc-pc)/dt;this.lat+=(clamp(lv,-60,60)-this.lat)*(1-Math.exp(-dt*24));this.vh+=(clamp((this.H-pH)/dt,-90,90)-this.vh)*(1-Math.exp(-dt*22));const mv=this.mode==='draw'?Math.hypot(lv,cv):0;this.sp+=(mv-this.sp)*(1-Math.exp(-dt*(mv>this.sp?34:16)));this.hitT+=dt;
    this.airT=this.aloft?this.airT+dt:0;const on=this.mode==='tube'||this.mode==='draw'&&this.sp>11?1:0;this.liq+=(on-this.liq)*(1-Math.exp(-dt*(on?26:7.5)));
    this.dim*=Math.exp(-dt*1.6);this.flow=clamp(this.flow-dt*.009,0,1);this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.7));const Kt=.94+.34*this.flowS;this.K+=(Kt-this.K)*(1-Math.exp(-dt*1.3))}
  get share(){return this.w0?Math.min(1,this.w1/this.w0):0}
}
// a hand that never tires: for tests. sp = speed of the hand (m/s), late = reaction (s), wob = how far it misses (m)
export class Auto{constructor(run,o={}){this.r=run;this.v=o.v??48;this.late=o.late??0;this.wob=o.wob??0;this.k=0;run.hold=true}
  step(t,dt=1/60){const r=this.r;let gx=null,gc=null,v=this.v;if(r.mode==='tube'){const n=r.tube.B.find(n=>n.st===0&&n.t<t+.5);if(n)r.move((n.ox-r.tx)*.2,(n.oy-r.ty)*.2,t);return}
    const f=r.cur,n=f&&f.N.find(n=>n.st===0&&t>n.t-.10+this.late&&t<f.end);if(n){gx=n.x+this.wob*Math.sin(n.i*7);gc=n.y+this.wob*Math.cos(n.i*5)}else if(!f||t<f.t-.4){const q=r.B.slice(r.bi,r.bi+3).find(n=>n.t<t+.5);if(q){gx=q.x;v=20}}
    if(gx!==null){const dx=gx-r.bx,dc=gc===null?0:gc-(r.mode==='draw'?r.bc:r.cc),l=Math.hypot(dx,dc),s=Math.min(1,v*dt/(l||1));if(l>.05)r.move(dx*s,dc*s,t)}}}
