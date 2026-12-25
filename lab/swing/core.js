// The swing: a body with weight in a valley that is shaped like half a pipe. No drawing in here, so that it can be tried without a screen.
//
// Where it is across the valley is one number, u: metres along the ground from the lowest line (left is minus). Weight pulls it back to the middle, a hand leans it to a side,
// and a side pressed on a note throws it that way. Nothing puts it anywhere: where it ends up follows from how fast it was and how high it already hung.
// A phrase is three bars of that; every push on a note is stored, and at the end of the third bar the ground runs out and it flies with all that was stored.
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const R=15,U=23.5,G=40,LEAN=40,DRAG=.55,PUSH=15,TAP=5.5,V=50,AG=42,WIN=.17;
export const sinU=(u,k)=>Math.abs(u)*k/R>Math.PI/2?Math.sign(u):Math.sin(u*k/R);
// one step of the swing. lean −1…1; k: how much of a pipe the ground is here
export function step(b,lean,k,dt){const out=Math.abs(b.u)>U;let a=-G*sinU(b.u,k)*(k>.02?1:0)-DRAG*b.v;
  // a lean carries far, but never over the edge by itself: high on the wall only what was gathered before counts
  const hi=clamp(Math.abs(b.u)/U,0,1),same=lean*b.u>0;a+=lean*LEAN*(out?.12:same?1-.75*hi*hi:1);b.v+=a*dt;b.u+=b.v*dt;return b}
export function makeSong(m){const B=60/m.bpm,bar=4*B,P=[],N=[];const t=b=>m.t0+b*bar;
  // four bars to a phrase: three to play, one to fly
  for(let p=0;p<7;p++){const b0=4+p*4,A=t(b0),L=t(b0+3),E=t(b0+4);const seq=m.melody.filter(n=>n[0]>A-.05&&n[0]<L-.10).map(n=>({t:n[0],d:n[1],p:n[2]}));
    const q=[];for(const n of seq){const l=q[q.length-1];if(l&&n.t-l.t<B*.45)continue;q.push(n)}
    let dir=p%2?-1:1,run=1;const ns=q.map((n,i)=>{if(i){const g=n.t-q[i-1].t;if(g<B*.6&&run<2)run++;else{dir=-dir;run=1}}return{t:n.t,dir,p:n.p,ph:p,i:0,st:0,q:0}});
    // the last push is on the edge itself, together with the first beat of the bar that is flown
    const l=ns[ns.length-1];ns.push({t:L,dir:l.t<L-B*.6?-l.dir:l.dir,p:80,ph:p,i:0,st:0,q:0,jump:true});P.push({A,L,E,ns,p});for(const n of ns){n.i=N.length;N.push(n)}}
  const S={B,bar,P,N,start:t(3),end:P[P.length-1].E,t0:m.t0};
  // the line a rabbit would swing that pushes on every note: the lights hang on it
  S.path=[];S.dt=1/120;for(const p of P){const b={u:0,v:0};p.path=[];let i=0,lean=0;for(let x=p.A-.25;x<=p.L+.5;x+=S.dt){while(i<p.ns.length&&x>=p.ns[i].t-1e-6){const n=p.ns[i];n.u=b.u;lean=n.dir;b.v=thrown(b.v,n.dir,1);i++}step(b,lean,pipe(S,x),S.dt);p.path.push(b.u)}}
  return S}
// a push does not add up without end: against the way it was going it turns the body round, along it it adds
export const thrown=(v,dir,q)=>{const w=v*dir;return dir*(w<0?w*.35+PUSH*q:Math.min(Math.max(w,34),w+PUSH*.8*q))};
export const phraseAt=(S,t)=>S.P.find(p=>t<p.E)||S.P[S.P.length-1];
export function pathAt(S,t){const p=S.P.find(p=>t>=p.A-.25&&t<=p.L+.4);if(!p)return null;const x=(t-p.A+.25)/S.dt,i=Math.floor(x);if(i<0||i>=p.path.length-1)return null;return lerp(p.path[i],p.path[i+1],x-i)}
// ---- the ground. k: 1 = pipe, 0 = open field. It opens under the flight and closes again just before the next phrase
export function pipe(S,t){if(t<S.P[0].A-1.2)return smooth(S.start-1,S.P[0].A-.6,t);const p=phraseAt(S,t);if(t<=p.L)return 1;const T=p.E-p.L,x=(t-p.L)/T;return p.p===S.P.length-1&&x>.5?0:Math.max(1-smooth(0,.16,x),smooth(.80,1,x))}
export const DROP=36;
export function height(S,t){let y=0;for(const p of S.P){const T=p.E-p.L;if(t<=p.A)break;
    // the pipe runs down, with long waves in it, and turns up at its end
    const x=clamp((t-p.A)/(p.L-p.A),0,1);y+=-22*x+2.6*Math.sin(x*Math.PI*3)*Math.sin(Math.PI*x)+8*smooth(.90,1,x);
    // behind the edge: a hollow, a ridge, and then far down to where the next phrase begins
    if(t>p.L){const z=clamp((t-p.L)/T,0,1);y+=-11*smooth(0,.16,z)+13*smooth(.17,.44,z)-(DROP+2)*smooth(.47,.92,z)}}return y}
// the shape across: x to the side, y up from the lowest line, and the way out of the ground
export function across(u,k,o={}){const a=Math.abs(u),s=u<0?-1:1,r=k<.004?1e6:R/k;let x,y,nx,ny;const lim=Math.min(U,r*1.62),i=Math.min(a,lim),q=i/r;if(k<.004){x=i;y=0;nx=0;ny=1}else{x=r*Math.sin(q);y=r*(1-Math.cos(q));nx=-Math.sin(q);ny=Math.cos(q)}
  if(a>lim){const e=a-lim;x+=-nx*0+ny*e;y+=-nx*e;}o.x=x*s;o.y=y;o.nx=nx*s;o.ny=ny;return o}
// u from x, on ground that is open enough to have only one answer
export const uOf=(x,k)=>{const r=R/Math.max(k,1e-4),q=clamp(x/r,-.999,.999);return clamp(r*Math.asin(q),-U,U)};
export class Swing{
  constructor(S){this.S=S;this.reset()}
  reset(){this.u=0;this.v=0;this.P=.08;this.lp=-9;this.lean=0;this.held={L:false,R:false,last:0};this.air=false;this.x=0;this.y=0;this.vx=0;this.vy=0;this.ni=0;this.ev=[];this.liq=0;this.hits=[];this.streak=0;this.best=0;this.tap=-9;this.off=0;this.fl=[];this.airT=0;this.landT=9;this.landK=0;this.o={};this.auto=-9;this.adir=0;for(const n of this.S.N){n.st=0;n.q=0;n.mu=0}this.t=this.S.start-.01;this.nx=0;this.ny=1;this.gy=height(this.S,this.t);this.y=this.gy;this.k=0;this.apex=0}
  emit(type,o={}){this.ev.push({type,...o})}
  dir(){const h=this.held;return h.L&&h.R?h.last:h.L?-1:h.R?1:0}
  // a side goes down at the moment t
  press(d,t){this.held[d<0?'L':'R']=true;this.held.last=d;const S=this.S;let n=null,bd=WIN;for(let i=Math.max(0,this.ni-2);i<S.N.length;i++){const m=S.N[i],e=t-this.off-m.t;if(e<-WIN)break;if(m.st===0&&m.dir===d&&Math.abs(e)<bd){bd=Math.abs(e);n=m}}
    if(this.air&&!n){this.vx+=d*5;return}
    if(!n){if(t-this.tap>.28){this.v=thrown(this.v,d,TAP/PUSH);this.emit('tap',{d})}this.tap=t;this.lp=t;this.P=Math.max(0,this.P-.015);return}
    // drumming on both sides at once is not playing
    const wild=t-(this.lp??-9)<.21;this.lp=t;
    const raw=t-n.t,e=raw-this.off,a=Math.abs(e);n.st=1;n.e=e;n.q=wild?.5:a<.055?1:a<.105?.8:.5;this.hits.push(e);
    // a hand and a loudspeaker have their own small delay; it is learned as one plays
    this.off=clamp(this.off+(raw-this.off)*.10,-.06,.09);
    this.streak++;this.best=Math.max(this.best,this.streak);const m=S.P[n.ph].ns.length;this.P=clamp(this.P+(wild?.12:n.q)*.92/m,0,1);this.liq=1;this.auto=t;this.adir=d;
    if(n.jump){if(!this.air)this.v=thrown(this.v,d,n.q*.6);n.late=true;this.boost=n.q;this.emit('hit',{n});return}
    // the push is just what it takes to reach the next light: exactly so when it was exactly on the note, and the worse the less
    const nx=S.N[n.i+1];let f=1;if(nx&&nx.ph===n.ph&&!this.air){let lo=.45,hi=1.75;const go=f=>{const b={u:this.u,v:thrown(this.v,d,f)};const h=1/90;for(let x=t;x<nx.t-1e-4;x+=h)step(b,d,pipe(S,x),Math.min(h,nx.t-x));return b.u};
      if((go(hi)-nx.u)*d<0)f=hi;else if((go(lo)-nx.u)*d>0)f=lo;else{for(let i=0;i<9;i++){f=(lo+hi)/2;if((go(f)-nx.u)*d<0)lo=f;else hi=f}}f=lerp(1,f,n.q===1?1:n.q===.8?.85:.35)}
    this.v=thrown(this.v,d,f*lerp(.62,1,smooth(.5,.8,n.q)));this.emit('hit',{n})}
  release(d){this.held[d<0?'L':'R']=false}
  releaseAll(){this.held.L=this.held.R=false}
  update(t,dt){const S=this.S,p=phraseAt(S,t),was=this.t;this.t=t;const k=this.k=pipe(S,t),h=this.gy=height(S,t);let d=this.dir();
    // a push goes on leaning by itself for an instant, so a short tap is a whole movement
    if(!d&&t-this.auto<.20)d=this.adir;this.lean+=(d-this.lean)*(1-Math.exp(-dt*26));
    while(this.ni<S.N.length&&t-this.off>S.N[this.ni].t+WIN){const n=S.N[this.ni++];if(n.st===0){n.st=-1;this.streak=0;this.P=Math.max(0,this.P-.30/S.P[n.ph].ns.length);this.emit('miss',{n})}}
    const o=this.o;if(!this.air){const n=6,q=dt/n;for(let i=0;i<n;i++)step(this,this.lean,k,q);
        if(k<.5){const L=20;if(Math.abs(this.u)>L){this.v+=(-Math.sign(this.u)*(Math.abs(this.u)-L)*30-this.v*3)*dt}}
        across(this.u,k,o);this.x=o.x;this.nx=o.nx;this.ny=o.ny;const y=h+o.y;this.vyg=(y-this.y)/Math.max(dt,1e-4);this.y=y;this.landT+=dt;
        // the edge: everything that was gathered goes into the flight
        if(was<p.L&&t>=p.L){this.air=true;this.airT=0;const T=p.E-p.L,full=(AG*T*T/2-(DROP)+(-0))/T,w=Math.pow(this.P,1.25);this.from=this.y;this.y0=this.y;
          // from where it stands now, the best flight comes down exactly on the first beat of the next phrase
          const land=height(S,p.E),best=(AG*T*T/2+(land-this.y))/T;this.vy=lerp(best*.30,best,w);this.vx=clamp(this.v*(o.ny),-16,16)*.7;this.top=0;this.power=this.P;this.P0=this.P;this.emit('fly',{p,P:this.P})}}
      else{this.airT+=dt;
        // a last push that comes a breath after the edge still counts
        if(this.boost&&this.airT<.2){this.vy+=(1-this.P0)*this.boost*3;this.boost=0}
        this.vx+=(this.lean*30-this.vx*1.1-(Math.abs(this.x)>15?Math.sign(this.x)*(Math.abs(this.x)-15)*6:0))*dt;this.vy-=AG*dt;this.x+=this.vx*dt;this.y+=this.vy*dt;this.top=Math.max(this.top,this.y-h);const f=1-Math.exp(-dt*5);this.nx+=(this.vx*.02-this.nx)*f;this.ny+=(1-this.ny)*f;
        const u=uOf(this.x,k);across(u,k,o);if(this.y<=h+o.y&&this.airT>.12){this.air=false;this.boost=0;this.u=u;this.v=this.vx;this.landT=0;const vg=(height(S,t+.01)-h)/.01;this.landK=clamp((vg-this.vy)/45,.15,1);this.y=h+o.y;this.fl.push({h:this.top,d:this.airT*V,T:this.airT,P:this.P0,cl:this.airT/(p.E-p.L)});this.emit('land',{k:this.landK,T:this.airT});
          // what was gathered is spent by flying; a good flight carries a little into the next phrase
          this.P=lerp(0,.14,this.P0)}}
    if(this.air)this.gx=uOf(this.x,k);this.liq*=Math.exp(-dt*(Math.abs(this.v)>16?2.6:4.2));this.rolled=was}
}
// a hand for tests. jit: how unsteady (s), bias: how late (s), slip: how often it leaves a note out, wrong: how often it takes the other side
export class Hand{constructor(sw,o={}){this.s=sw;this.o=o;this.i=0}rnd(k){const s=Math.sin(k*91.3+1.7)*43758.5;return s-Math.floor(s)}
  step(t){const N=this.s.S.N,o=this.o;while(this.i<N.length){const n=N[this.i],r=this.rnd(n.i*2+1)+this.rnd(n.i*2+2)+this.rnd(n.i+77)-1.5,at=n.t+(o.bias||0)+r*(o.jit||0)*1.6;if(t<at)break;this.i++;if(this.rnd(n.i+.3)<(o.slip||0))continue;const d=this.rnd(n.i+.6)<(o.wrong||0)?-n.dir:n.dir;this.s.release(-d);this.s.release(d);this.s.press(d,at);this.up=o.tap?at+.09:1e9;this.d=d}
    if(t>this.up){this.s.release(this.d);this.up=1e9}}}
