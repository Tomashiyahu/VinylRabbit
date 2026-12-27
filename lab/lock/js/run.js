// One run. The rabbit crosses land; the land ends. Lights come on the notes of the song and hang ahead; a line drawn through one locks it. When the hand lets go (or the last of them is locked) the rabbit
// turns to light and flies the very line that was drawn, through every locked light, each on a beat of its own, and comes down on new land. All of them: a storey higher. Half: the same height. Fewer: lower.
// x = metres to the side, z = metres above the lie of the land, y = metres above the way itself. The hand draws on the picture: X to the right, Y up, both in half heights of the screen
import{clamp,lerp,smooth}from'./song.js';
export const FEET=1.2,STEPS=[6,14,26];
const N=22;
export class Run{
  constructor(course,chart){this.c=course;this.ch=chart;this.N=chart.notes;this.F=chart.figs;this.LV=chart.LV;this.lv=chart.level;this.B=course.song.beat;this.roads=chart.roads;this.gems=chart.gems;this.R0=.075*chart.LV.R;
    this.x=this.vx=this.y=this.z=this.base=this.H=0;this.tilt=this.kx=this.ky=0;this.pace=0;this.kM=1;this.Kb=.66;this.K=.66;this.life=.7;this.dead=false;this.lost=0;this.w0=this.w1=0;this.got=this.seen=0;this.points=0;this.gemN=0;this.peak=0;this.best=0;this.streak=0;this.mult=1;this.full=0;this.tried=0;
    this.rush=0;this.lead=0;this.flow=this.flowS=.4;this.lat=this.vh=0;this.airT=0;this.liq=0;this.sp=0;this.hitT=9;this.relT=9;this.dim=0;this.sing=1;this.gain=0;this.gainT=9;this.ev=[];this.above=0;this.pull=0;this.row=0;this.air1=0;
    this.up1=1/(chart.figs.length*.40);this.down=false;this.px=this.py=0;this.ink=[];this.used=0;this.free=true;this.t=-3;this.path=null;this.tier=0;this.road=null;this.gi=0;this.fi=0;this.L=[];this.pend=null;this.gnd=true;this.fo=0;
    for(const n of this.N){n.st=0;n.mx=n.my=n.vx=n.vy=0;n.hx=n.ax;n.hy=n.ay;n.lk=0}for(const g of this.gems)g.st=0}
  emit(type,o={}){this.ev.push({type,...o})}
  score(p){this.points+=p;this.gain=this.gainT>.9?p:this.gain+p;this.gainT=0}
  get fig(){return this.F[this.fi]||null}
  get aloft(){return !!this.path||!!this.f||this.above>.35}
  get busy(){return this.L.length>0&&!this.path}
  // ---- the hand
  penDown(x,y){this.down=true;this.px=x;this.py=y;if(!this.L.length){this.ink=[];this.used=0}else if(this.pend&&!this.pend.all)this.pend=null;this.ink.push([x,y])}
  penUp(){if(!this.down)return;this.down=false;if(this.L.length)this.let()}
  penMove(x,y){const x0=this.px,y0=this.py,d=Math.hypot(x-x0,y-y0);this.px=x;this.py=y;if(!this.down||d<.001||this.pend&&this.pend.all)return;const k=Math.min(30,Math.ceil(d/.03));for(let i=1;i<=k;i++){const u=i/k;if(!this.seg(x0+(x-x0)*(i-1)/k,y0+(y-y0)*(i-1)/k,x0+(x-x0)*u,y0+(y-y0)*u))return}}
  seg(ax,ay,bx,by){const I=this.ink,l=I[I.length-1],f=this.fig;if(!l||Math.hypot(bx-l[0],by-l[1])>.012)I.push([bx,by]);
    // before anything is locked the line is only a trace of the hand
    if(!this.L.length)while(I.length>26)I.shift();
    if(!f)return true;const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1e-9;for(const n of f.orbs){if(n.st||!this.ripe(n))continue;const u=clamp(((n.hx-ax)*dx+(n.hy-ay)*dy)/L2,0,1);if(Math.hypot(ax+dx*u-n.hx,ay+dy*u-n.hy)<Math.max(this.R0,this.Rm||0))this.lock(n)}
    if(this.pend&&this.pend.all)return false;
    if(this.L.length){this.used+=Math.sqrt(L2);if(this.used>this.max){this.emit('snap',{});this.let(true);return false}}return true}
  get max(){return this.fig?this.fig.ink*this.LV.ink+.35:9}
  // a light can be taken from the moment its note has sounded
  ripe(n){return this.t>n.a-.10}
  lock(n){const f=this.fig;n.st=2;n.lt=this.t;n.at=this.ink.length-1;n.o=this.L.length;if(!this.L.length){this.used=0;this.ink=this.ink.slice(-1);n.at=0;this.sing=1}this.ink[this.ink.length-1]=[n.hx,n.hy];n.at=this.ink.length-1;this.L.push(n);this.emit('lock',{n,k:this.L.length});if(f.orbs.every(q=>q.st===2))this.let(true)}
  // the hand has let go: on the next sixteenth the flight begins, but never before there is land under the paws
  let(all=false){const f=this.fig;if(!f||!this.L.length||this.path&&this.path.f===f)return;const t=this.t,u=this.ch.u,w=Math.max(t+(all?.05:.16),(this.path?this.path.end:t)+.03),T0=this.c.song.t0;this.pend={t:Math.min(f.d,T0+Math.ceil((w-T0)/u-.02)*u),all}}
  // ---- where a flight ends
  land(f,k,t){const R=f.roads[k],s=this.c.s(t);return R?{x:R.x,z:R.H,w:R.w}:{x:clamp(this.x*.4,-5,5),z:this.c.ground(s,0)-this.c.line(s),w:8}}
  // to stay on the highest land nearly every light is needed; lower down, half of them
  need(reg){return this.tier>=3?Math.max(1,reg-1):Math.ceil(reg/2)}
  // which storey what is locked now leads to
  goal(f=this.fig){const L=this.L,reg=f.orbs.filter(n=>!n.gold).length,got=L.filter(n=>!n.gold).length;return clamp(this.tier+(got===reg?1+(L.some(n=>n.gold)?1:0):got>=this.need(reg)||L.some(n=>n.gold)?0:-1),0,f.top)}
  // a picture point in metres, beside and above the middle of the flight
  M(p){const c=this.ch;return[p[0]*c.HS*1.12,(p[1]-c.y0)*c.HS+3.6]}
  launch(f){const L=this.L,t0=this.t,m=L.length,reg=f.orbs.filter(n=>!n.gold).length,got=L.filter(n=>!n.gold).length,gold=L.some(n=>n.gold),whole=got===reg,half=gold||got>=this.need(reg);
    const to=this.goal(f),x0=this.x,z0=this.z;
    // each light gets a moment of the music
    const g=Math.min(.17,(f.c1-.42-t0-.16)/Math.max(1,m)),a=t0+Math.max(.16,Math.min(.30,g*1.5)),b=Math.min(f.c1-.46,Math.max(a+g*(m-1),Math.min(a+(m-1)*(f.slow?.52:.37),f.c1-.60))),T=this.ch.moments(a,b,m,g);
    for(let i=0;i<m;i++)T[i]=Math.min(T[i],f.c1-.44-g*(m-1-i));for(let i=1;i<m;i++)if(T[i]<T[i-1]+.05)T[i]=T[i-1]+.05;
    const S=[];for(let i=0;i<m-1;i++){const A=L[i],B=L[i+1],q=resample(this.ink.slice(A.at,B.at+1),N),a0=[A.hx,A.hy],b0=[B.hx,B.hy];for(let j=0;j<=N;j++){const u=j/N;q[j]=[q[j][0]+lerp(a0[0]-q[0][0],b0[0]-q[N][0],u),q[j][1]+lerp(a0[1]-q[0][1],b0[1]-q[N][1],u)]}S.push(q)}
    // the land begins a little before the landing: as soon as the last light has been flown through, on the next beat that can be reached without going through other land
    const u=this.ch.u,s0=this.c.song.t0,ends=[f.c1];if(to){for(let k=1;f.c1-k*u>=f.c1-f.lap-.01;k++)if(f.c1-k*u>=T[m-1]+.48)ends.unshift(f.c1-k*u)}let P=null,best=1e9;
    for(const end of ends){for(const r0 of[t0+.10,Math.max(t0,Math.min(this.edge??t0,end-.8))]){const e=this.land(f,to,end),E1=Math.max(r0+.35,Math.min(end-.40,to?f.roads[to].t0-.02:9e9)),up=t=>lerp(z0,e.z,smooth(r0,E1,t)),sx=t=>lerp(x0,e.x,smooth(t0+.1,end-.2,t)),Z=[];
      for(let i=0;i<m;i++){const n=L[i],p=this.M([n.hx,n.hy]);n.t=T[i];n.x=sx(T[i])+p[0];n.z=up(T[i])+p[1];n.fly=t0}
      const Q=this.path={f,t0,x0,z0,vx0:clamp(this.vx,-14,14),L:L.slice(),S,up,sx,e,to,from:this.tier,end,i:0,whole,gold,m,vx:0,vz:8};{const l=L[m-1],q=m>1,b=q?this.at(T[m-1]-.05):null;let vx=q?(l.x-b[0])/.05:(l.x-x0)*1.5,vz=q?(l.z-b[1])/.05:18;const v=Math.hypot(vx,vz)||1,k=Math.min(1,24/v);Q.vx=vx*k;Q.vz=Math.max(6,vz*k);e.x+=clamp(vx*k*.12,-e.w*.4,e.w*.4)}
      const bad=this.inside(Q);if(bad<best){best=bad;P=Q;P.pos=L.map(n=>[n.x,n.z])}if(!best)break}if(!best)break}
    this.path=P;L.forEach((n,i)=>{[n.x,n.z]=P.pos[i]});
    for(const n of f.orbs)if(n.st===0){n.st=-1;n.cT=t0;this.miss=(this.miss||0)+1}for(const n of f.orbs){this.seen++;this.w0+=n.w}
    this.tried++;this.neat=whole&&this.used<f.ink*1.45;if(whole)this.full++;if(whole)this.row=0;else if(!half)this.row++;else this.row=0;if(!half){this.streak=0;this.mult=1;this.emit('break',{})}
    this.pace=clamp(this.pace+this.up1*(whole?1.15:half?.2:-1.2),0,1);this.rush=1;this.relT=0;this.gnd=false;this.gain=0;this.gainT=9;this.road=null;this.trace={t:t0,p:this.ink.map(p=>p.slice())};this.L=[];this.ink=[];this.pend=null;this.used=0;this.fi++;this.emit('throw',{m,whole,gold,vx:(L[0].x-x0)*2,vz:20,n:{pw:whole?1.2:1}})}
  // how much of a way goes through land
  inside(P){let k=0;for(let t=P.t0+.05;t<P.end-.04;t+=1/40){const a=this.at(t);for(const q of this.roads)if(t>q.t0&&t<q.t1&&Math.abs(a[0]-q.x)<q.w+.8&&a[1]<q.H+.2&&a[1]>q.H-q.w*1.3)k++}return k}
  // no line at all: the land ends, and it is a jump down, or, from the lowest land, only the jump there always is
  fall(f){for(const n of f.orbs){if(n.st!==1){n.st=-1;n.cT=this.t}this.seen++;this.w0+=n.w}this.tried++;this.row++;this.streak=0;this.mult=1;this.pace=Math.max(0,this.pace-this.up1*2);this.emit('miss',{});this.emit('break',{});this.dim=Math.min(1,this.dim+.5);if(this.fi>1)this.sing=this.row>1?.22:.45;this.L=[];this.ink=[];this.pend=null;this.used=0;this.fi++;
    if(this.tier){const to=Math.min(this.tier-1,f.top),e=this.land(f,to,f.c1);this.path={f,t0:this.t,x0:this.x,z0:this.z,vx0:this.vx,L:[],S:[],e,to,from:this.tier,end:f.c1,i:0,m:0,vx:0,vz:11};this.gnd=false;this.road=null;this.emit('leap',{})}}
  // where the flight is at a moment
  at(t){const P=this.path,L=P.L,m=L.length;const her=(ta,tb,xa,za,va,wa,xb,zb,vb,wb)=>{const h=tb-ta,u=clamp((t-ta)/h,0,1),a=1+2*u,b=1-u,h00=a*b*b,h10=u*b*b,h01=u*u*(3-2*u),h11=u*u*(u-1);return[h00*xa+h10*h*va+h01*xb+h11*h*vb,h00*za+h10*h*wa+h01*zb+h11*h*wb]};
    const tail=(ta,xa,za)=>{const h=P.end-ta;return her(ta,P.end,xa,za,P.vx,P.vz,P.e.x,P.e.z,0,-Math.min(20,14+h*4))};if(!m)return tail(P.t0,P.x0,P.z0);
    if(t<=L[0].t){const h=L[0].t-P.t0,n=L[0],u=clamp((t-P.t0)/h,0,1),e=.35*u+.65*u*u*(3-2*u),a=her(P.t0,n.t,P.x0,P.z0,P.vx0,16,n.x,n.z,(n.x-P.x0)/h*.8,(n.z-P.z0)/h*.8);return[lerp(a[0],lerp(P.x0,n.x,e),.4),lerp(a[1],lerp(P.z0,n.z,e),.4)]}
    if(t>=L[m-1].t)return tail(L[m-1].t,L[m-1].x,L[m-1].z);let i=0;while(t>L[i+1].t)i++;
    // drawn: it lingers in each light for an instant, and is pulled on to the next along the very line of the hand
    const A=L[i],B=L[i+1],u=(t-A.t)/(B.t-A.t),e=lerp(u,u*u*(3-2*u),.55),q=P.S[i],w=e*N,j=Math.min(N-1,Math.floor(w)),k=w-j,s=this.M([lerp(q[j][0],q[j+1][0],k),lerp(q[j][1],q[j+1][1],k)]),pa=this.M([A.hx,A.hy]),pb=this.M([B.hx,B.hy]);return[P.sx(t)+s[0]+lerp(A.x-P.sx(A.t)-pa[0],B.x-P.sx(B.t)-pb[0],e),P.up(t)+s[1]+lerp(A.z-P.up(A.t)-pa[1],B.z-P.up(B.t)-pb[1],e)]}
  good(k){this.streak+=k;this.best=Math.max(this.best,this.streak);const m=1+STEPS.filter(s=>this.streak>=s).length;if(m>this.mult)this.emit('mult',{m});this.mult=m;this.life=Math.min(1,this.life+.03);this.hitT=0;this.sing=1}
  bound(){return this.road?this.road.w*.62:7.5}
  update(t,dt){const c=this.c,px=this.x,pH=this.H,was=this.f;this.t=t;this.relT+=dt;this.hitT+=dt;this.gainT+=dt;
    // it runs a little ahead of the song while it is thrown, and has given it back by the time it lands
    this.rush=Math.max(0,this.rush-dt*.8);{const P=this.path,w=P?.17*Math.sin(Math.PI*clamp((t-P.t0)/(P.end-P.t0),0,1))**2:0;this.lead+=(w-this.lead)*(1-Math.exp(-dt*9));if(!P)this.lead*=Math.exp(-dt*12)}
    const tr=t+this.lead,s=c.s(tr),f=this.f=c.flightAt(tr);this.base=c.base(tr);const ln=c.line(s),up=ln-this.base;this.stand=0;this.act=this.roads.filter(r=>tr>r.t0-.4&&tr<r.t1+.2);
    // ---- the lights that hang ahead: heavy, drawn to a hand that comes near, and to the line once they are locked
    const g=this.fig;if(g)for(const n of g.orbs){if(n.st===-1)continue;const a=t-n.a;let X=n.ax,Y=n.ay;const w=g.sway*.030,q=t/this.B*Math.PI*.5+n.ph;X+=Math.sin(q)*w;Y+=Math.cos(q*.8+1)*w*.8;if(this.down&&n.st===0&&a>-.1){const dx=this.px-X,dy=this.py-Y,l=Math.hypot(dx,dy),k=smooth(.34,.10,l)*.34;X+=dx*k;Y+=dy*k}
      if(n.st===2){X=n.ax+(n.lx||0);Y=n.ay+(n.ly||0)}n.vx+=((X-n.hx)*170-n.vx*17)*dt;n.vy+=((Y-n.hy)*170-n.vy*17)*dt;n.hx+=n.vx*dt;n.hy+=n.vy*dt;if(n.st===2&&this.ink[n.at])this.ink[n.at]=[n.hx,n.hy];n.lk+=((n.st===2?1:0)-n.lk)*(1-Math.exp(-dt*18))}
    // ---- the flight begins, or the land ends
    if(g&&!this.path){if(this.pend&&t>=this.pend.t)this.launch(g);else if(t>=g.d-.001){if(this.L.length)this.launch(g);else this.fall(g)}}
    const P=this.path;let x=this.x,z=this.z;
    if(P){this.pull=0;[x,z]=this.at(t);while(P.i<P.L.length&&t>=P.L[P.i].t)this.take(P.L[P.i++]);
      if(t>=P.end){this.path=null;this.gnd=true;this.tier=P.to;this.road=P.e.w&&P.to?P.f.roads[P.to]:null;this.edge=this.road?this.road.t1:P.end;x=P.e.x;this.vx=0;const k=clamp(.35+.25*P.m/4+(P.to<P.from?.3:0),.3,1.2);this.emit('land',{k,road:!!this.road});if(P.to>P.from||P.whole&&P.to===3){this.emit('up',{k:P.to});this.score(100*this.mult*P.to)}if(P.whole){this.emit('whole',{neat:this.neat});if(this.neat)this.score(150*this.mult)}this.peak=Math.max(this.peak,P.to)}}
    if(!this.path){this.pull+=((this.L.length?1:0)-this.pull)*(1-Math.exp(-dt*8));const R=this.road,cx=R?R.x:0,st=clamp(this.tilt+this.kx,-1,1),tx=cx+st*this.bound()+(st?0:Math.sin(t*1.3)*.8);this.vx+=((tx-x)*30-this.vx*9)*dt;x+=this.vx*dt;
      if(R){z=R.h(s)-ln;this.fo=0}else{let y;if(f){this.fo*=Math.exp(-dt*7);y=this.fo}else{const q=c.ground(s,x)-this.base;if(was)this.fc=this.fo-q;this.fc=(this.fc||0)*Math.exp(-dt*9);y=q+this.fc;this.fo=y}z=y-up}
      if(was&&!f&&!was.final&&!R)this.emit('land',{k:clamp(.25+(was.e-was.t)*.22,.3,1.0),f:was});if(f&&!was&&!R)this.emit('fly',{f})}
    else if(!f)this.fo=0;
    this.x=x;this.z=z;this.y=z+up;this.above=this.path?Math.max(1,this.y):this.road?0:f?Math.max(0,this.y):0;if(this.path)this.gnd=false;
    // ---- diamonds in the grass
    while(this.gi<this.gems.length&&this.gems[this.gi].t<=tr){const q=this.gems[this.gi++];if(!this.path&&q.tier===this.tier&&Math.abs(q.x-this.x)<2.6){q.st=1;this.gemN++;this.score(5*this.mult);this.emit('gem',{q})}}
    // ---- how it feels from outside
    this.H=this.base+this.y;const lv=(this.x-px)/dt,uv=(this.H-pH)/dt;this.lat+=(clamp(lv,-130,130)-this.lat)*(1-Math.exp(-dt*24));this.vh+=(clamp(uv,-130,130)-this.vh)*(1-Math.exp(-dt*22));const run=P&&P.L.length&&t<P.L[P.L.length-1].t+.10;this.sp=Math.hypot(this.lat,run?this.vh:0);this.airT=this.aloft?this.airT+dt:0;
    const li=run?1:P&&P.L.length?smooth(.45,.05,t-P.L[P.L.length-1].t)*.9:0;this.liq+=(li-this.liq)*(1-Math.exp(-dt*(li>this.liq?30:10)));this.dim*=Math.exp(-dt*1.4);
    const tg=clamp(.12+.10*this.tier+.14*(this.mult-1)+.30*this.rush+.25*this.pace,0,1);this.flow+=(tg-this.flow)*(1-Math.exp(-dt*2.4));this.flowS+=(this.flow-this.flowS)*(1-Math.exp(-dt*1.6));this.life+=(lerp(.45,1,clamp(this.mult/4+.2*this.tier/3,0,1))-this.life)*(1-Math.exp(-dt*.8));this.Kb+=((.66+.84*Math.pow(this.pace,.85)+.10*this.rush)-this.Kb)*(1-Math.exp(-dt*1.1));this.K=this.Kb*this.kM}
  take(n){n.st=1;n.cT=this.t;this.got++;this.w1+=n.w;this.air1=Math.max(this.air1,this.path.i+1);this.score((n.gold?80:30)*this.mult*(1+this.tier*.5));this.good(1);this.emit('catch',{n,cl:true})}
  reset(){} drift(){}
  get share(){return this.w0?Math.min(1,this.w1/this.w0):0}
}
function resample(P,n){if(P.length<2)return Array.from({length:n+1},()=>P[0]?[...P[0]]:[0,0]);const C=[0];for(let i=1;i<P.length;i++)C.push(C[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const L=C[C.length-1]||1e-6,O=[];let j=0;for(let i=0;i<=n;i++){const w=i/n*L;while(j<P.length-2&&C[j+1]<w)j++;const k=clamp((w-C[j])/((C[j+1]-C[j])||1e-9),0,1);O.push([lerp(P[j][0],P[j+1][0],k),lerp(P[j][1],P[j+1][1],k)])}for(let q=0;q<3;q++){let a=O[0];for(let i=1;i<n;i++){const b=O[i];O[i]=[(a[0]+2*b[0]+O[i+1][0])/4,(a[1]+2*b[1]+O[i+1][1])/4];a=b}}return O}
// a hand for tests. react = how long after the last light has come it begins (s), v = how fast it draws (half screens a second), err = how far beside the middle it passes (radii), slip = how often it leaves one out, idle = how often it does nothing
export class Auto{constructor(run,o={}){this.r=run;this.react=o.react??.25;this.v=o.v||2.6;this.err=o.err||0;this.slip=o.slip||0;this.idle=o.idle||0;this.gold=o.gold??1;this.o=o;this.f=-1}
  rnd(k){const s=Math.sin(k*127.1+3.7)*43758.5;return s-Math.floor(s)}
  step(t,dt=1/90){const r=this.r,f=r.fig;if(!f)return;if(this.o.mash){this.k=(this.k||0)+dt;const a=t*19;if(!r.down)r.penDown(0,.3);r.penMove(Math.sin(a)*r.ch.hw,.3+.36*Math.sin(a*.231));return}
    if(this.f!==f.i){if(r.path&&t<r.path.t0+.35)return;this.f=f.i;this.k=0;this.up=false;this.Q=f.orbs.filter(n=>!(n.gold&&!this.gold)&&!(this.rnd(n.i)<this.slip));this.t0=f.orbs[0].a+this.react;if(this.rnd(f.i+.4)<this.idle)this.up=true}
    if(this.up||t<this.t0)return;const n=this.Q[this.k];if(!n||r.pend){if(r.down&&(n||t>this.end)){r.penUp();this.up=true}else if(!n)this.up=!r.down;return}
    if(!r.ripe(n)||t<n.a+this.react*.6)return;const a=this.rnd(n.i+.7)*6.28,e=this.err*Math.sqrt(this.rnd(n.i+.9))*r.R0,x=n.hx+Math.cos(a)*e,y=n.hy+Math.sin(a)*e;if(!r.down){this.p=[x-.08,y-.05];r.penDown(...this.p)}const dx=x-this.p[0],dy=y-this.p[1],d=Math.hypot(dx,dy),go=Math.min(d,this.v*dt);if(d>1e-4){this.p[0]+=dx/d*go;this.p[1]+=dy/d*go;r.penMove(...this.p)}if(d<.02||n.st===2){this.k++;this.end=t+.05}}}
