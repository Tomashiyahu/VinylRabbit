// One minute of the song as a run: the way ahead belongs to the music, the height belongs to the player.
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const hyp=Math.hypot,TAU=Math.PI*2,wrap=a=>a-Math.round(a/TAU)*TAU;
export const N=48,REACH=64,CLOUD=29,ALT=38;
// ---- the valley. The same words stand in the shader, so keep the two alike
export const cx=z=>9*Math.sin(z*.0045)+5*Math.sin(z*.011+1);
export const height=(x,z)=>{const d=Math.abs(x-cx(z));return 1.6*Math.sin(z*.045+.4)*Math.cos(x*.05)+.9*Math.sin(x*.11+z*.07)+2.5*Math.sin(z*.013)+27*smooth(30,96,d)+5*Math.sin(z*.03+x*.02)*smooth(26,60,d)};
// ---- where to hold. Every hold is let go on a strong beat
//        [bar of release, bars held, kind, side]
const PLAN=[[6,.62,'tree',1],[7,.5,'tree',-1],[8,.5,'spire',1],[9,.5,'arch',0],[10,.5,'tree',-1],[11,.5,'spire',1],[12,.5,'tree',-1],[13,.5,'arch',0],[14,.5,'spire',1],[16,1.35,'tree',-1],
  [17,.42,'arch',0],[17.75,.38,'spire',-1],[18.5,.38,'tree',1],[19.25,.38,'spire',-1],[20,.38,'arch',0],[21,.45,'tree',1],[21.75,.38,'spire',-1],[22.5,.38,'tree',1],[24,1.1,'arch',0]];
export const DIM={tree:{r:2.3,h:62},spire:{r:2.0,h:58},arch:{r:1.7,rad:17,leg:18}};
export function makeRun(m){const B=60/m.bpm,bar=4*B,t0=m.t0,T=b=>t0+b*bar,S={B,bar,t0,start:T(4),drop:T(16),end:T(24),T};
  // the pace: it grows with the song
  const pace=t=>lerp(34,38,smooth(T(4),T(12),t))+4*smooth(T(12),T(16),t)+9*smooth(T(15.9),T(16.4),t);const dt=1/60,n=Math.ceil((T(28)-S.start)/dt),W=new Float64Array(n+1);for(let i=0;i<n;i++)W[i+1]=W[i]+pace(S.start+i*dt)*dt;S.V=pace;S.at=t=>{const f=clamp((t-S.start)/dt,-1e4,n-1.001);if(f<0)return f*dt*34;const i=Math.floor(f);return lerp(W[i],W[i+1],f-i)};
  S.A=PLAN.map(([b,h,kind,side],i)=>{const R=T(b),H=h*bar,tc=R-H,s=S.at(tc)+25,z=-s,x=cx(z)+side*6.8,y=height(x,z),k=DIM[kind];return{i,R,H,tc,s,x,z,y,kind,side,long:h>1,need:h>1?Math.PI*3.6:Math.PI*.95,...k,top:y+(kind==='arch'?k.leg+k.rad:k.h),st:0,bloom:0,glow:0,q:0}});return S}
// ---- a round thing to be held off by
function push(a,p,r){if(a.kind!=='arch'){const dx=p[0]-a.x,dz=p[2]-a.z,l=hyp(dx,dz)||1e-4,q=postR(a,p[1])+r;if(l<q&&p[1]<a.top){p[0]=a.x+dx/l*q;p[2]=a.z+dz/l*q;return[dx/l,0,dz/l]}return null}
  const u=p[0]-a.x,v=p[1]-a.y-a.leg,w=p[2]-a.z;if(v<0){const e=u>0?1:-1,dx=u-e*a.rad,l=hyp(dx,w)||1e-4,q=a.r+r;if(l<q){p[0]=a.x+e*a.rad+dx/l*q;p[2]=a.z+w/l*q;return[dx/l,0,w/l]}return null}
  const q=hyp(u,v)||1e-4,e=q-a.rad,l=hyp(e,w)||1e-4,k=a.r+r;if(l<k){const nu=u/q*e/l,nv=v/q*e/l,nw=w/l,d=k-l;p[0]+=nu*d;p[1]+=nv*d;p[2]+=nw*d;return[nu,nv,nw]}return null}
export const postR=(a,y)=>{const h=Math.max(0,y-a.y);return a.kind==='tree'?a.r*(1+.75*Math.exp(-h*.33))*lerp(1,.66,smooth(8,58,h)):a.r*lerp(1.3,.62,clamp(h/a.h,0,1))};
// a place along the arch: 0..pi over the top, a little less or more is down on a leg
export const archAt=(a,n,k=0)=>{const e=n<0?1:n>Math.PI?-1:0,u=e||Math.cos(n),v=e?(e>0?n:Math.PI-n)*a.rad:Math.sin(n)*a.rad;return[a.x+u*(a.rad+k),a.y+a.leg+v+(e?0:Math.sin(n)*k),a.z]};
export const archMeet=(a,B)=>{const y=B[1]+5.5-a.y-a.leg,r=B[0]>a.x,n=y<0?Math.max(y,3.5-a.leg)/a.rad:Math.asin(Math.min(1,y/a.rad));return r?n:Math.PI-n};
// ---- the rabbit: it runs, holds on as light, and is thrown
export class Run{
  constructor(S){this.S=S;this.pts=[...Array(N)].map(()=>[0,0,0]);this.tmp=[...Array(N)].map(()=>[0,0,0]);this.reset()}
  reset(){const S=this.S;for(const a of S.A){a.st=0;a.bloom=a.glow=0;a.q=0}this.t=S.start;this.p=S.at(S.start);const z=-this.p,x=cx(z);this.B=[x,height(x,z),z];this.V=[0,0,-34];this.H=[...this.B];this.HV=[0,0,0];this.st='run';this.alt=0;this.L=0;this.m=0;this.ts=1;this.k=0;this.pw=0;this.P=0;this.a=null;this.ev=[];this.off=0;this.errs=[];this.streak=0;this.best=0;this.top=0;this.stats={p:0,g:0,o:0,w:0,miss:0};this.air=0;this.landT=9;this.o=[0,0];this.air0=0;this.airMax=0;this.relT=9;this.ni=0}
  get light(){return this.st==='hold'}
  next(t=this.t){const A=this.S.A;for(let i=this.ni;i<A.length;i++){const a=A[i];if(a.st===0&&t<a.R+.12&&this.p<a.s-1.5)return a}return null}
  can(a){return!!a&&this.st!=='hold'&&a.s-this.p<REACH}
  // t is when the finger came down
  grab(t){const a=this.next(t);if(!this.can(a)){this.ev.push({type:'fizz'});return false}const c=[this.B[0],this.B[1]+.8,this.B[2]];for(const p of this.pts){p[0]=c[0];p[1]=c[1];p[2]=c[2]}
    this.a=a;a.st=1;this.tg=t;this.hold=0;this.H=c;this.HV=[0,0,0];this.L=0;this.turn=0;this.o=[0,0];this.far=0;this.P=0;this.st='hold';const g=height(this.B[0],this.B[2]);
    if(a.kind==='arch'){this.an=this.an0=archMeet(a,this.B)}
    else{this.hy=clamp(this.B[1]+4.5,a.y+3,a.top-7);this.an=Math.atan2(this.B[2]-a.z,this.B[0]-a.x);this.an0=this.an}this.rad=0;this.ev.push({type:'grab',a});return true}
  // the finger moved, in heights of the screen. Right and up are positive
  drag(dx,dy){if(this.st!=='hold')return;const o=this.o,a=this.a;if(a.kind==='arch'){const e=this.an<0?1:this.an>Math.PI?-1:0,s=e?0:-Math.sin(this.an),c=e||Math.cos(this.an),lo=(3-a.leg)/a.rad,d=clamp((dx*s+dy*c)*7.5+(e?-dx*e*2.5:0),-.6,.6),n=clamp(this.an+d,lo,Math.PI-lo);this.turn+=Math.abs(n-this.an)*1.45;this.an=n;this.dir=[Math.sign(dx)*Math.min(1,Math.abs(dx)*60)||0,dy];return}
    o[0]+=dx;o[1]+=dy;let l=hyp(...o);const M=.17;if(l>M){o[0]*=M/l;o[1]*=M/l;l=M}this.far=Math.max(this.far,l/M);this.dir=[dx,dy]}
  target(h){const a=this.a;if(a.kind==='arch'){const p=archAt(a,this.an,(a.r+.5)*.6);p[2]+=(a.r+.5)*.8;return p}
    const o=this.o,l=hyp(...o);if(l>.022){const f=Math.atan2(-o[1],o[0]),d=wrap(f-this.an),s=clamp(d,-15*h,15*h);this.an+=s;if(l>.035)this.turn+=Math.abs(s)}this.rad+=(smooth(.03,.17,l)*3.4-this.rad)*(1-Math.exp(-h*14));const r=postR(a,this.hy)+.5+this.rad;return[a.x+Math.cos(this.an)*r,this.hy,a.z+Math.sin(this.an)*r]}
  release(t){if(this.st!=='hold')return;const a=this.a,S=this.S,held=t-this.tg;let e=t-this.off-a.R;const raw=t-a.R,ae=Math.abs(e),q=ae<.075?1:ae<.15?.84:ae<.27?.58:.2,str=clamp(.26*Math.min(1,held/(a.H*.75))+.62*Math.min(1,this.turn/a.need)+.26*this.far+(a.kind==='arch'?.16:0),0,1)*smooth(.12,.45,held);
    if(Math.abs(raw)<.2){this.errs.push(raw);if(this.errs.length>7)this.errs.shift();if(this.errs.length>2){const m=[...this.errs].sort((x,y)=>x-y)[this.errs.length>>1];this.off=clamp(m*.8,-.09,.12)}}
    const pw=q*lerp(.30,1,str);a.q=q;a.st=2;this.stats[q===1?'p':q>.8?'g':q>.5?'o':'w']++;const good=pw>.5;if(good)this.streak++;else this.streak=0;this.best=Math.max(this.best,this.streak);
    this.pw=pw;this.str=str;let alt=this.alt;const cap=a.R<S.drop-.1?23:38;if(a.long&&pw>.5&&a.i<S.A.length-1)alt=Math.max(alt,lerp(24,35,smooth(.5,.95,pw)));alt=pw>.8?Math.max(alt+lerp(3.5,7.5,smooth(.8,1,pw)),10):pw>.55?Math.max(alt+1.5,7):pw>.36?Math.max(alt-7,4):0;this.fly(t,Math.min(cap,alt),a,pw);this.ev.push({type:'throw',a,q,pw,e,str,alt:this.alt})}
  fly(t,alt,a,pw){const S=this.S;this.alt=alt;const n=S.A[a.i+1],H=this.H;let T,p1,x1,y1;if(n){T=clamp(n.tc-t,.75,2.3);p1=S.at(t+T);const z=-p1;x1=cx(z)+n.side*-1.5+(this.dir?Math.sign(this.dir[0])*Math.min(3.5,Math.abs(this.dir[0])*160):0);if(alt<=0){T=Math.min(T*.6,.8);p1=lerp(-H[2],S.at(t+T),.8);x1=cx(-p1);y1=height(x1,-p1)}else y1=Math.min(height(x1,z)+alt,n.top-9)}
    else{T=4.6;p1=S.at(t+T)+40;x1=cx(-p1);y1=62;}
    const p0=-H[2];let v0=(p1-p0)/T*lerp(1.05,1.75,pw),v1=n?S.V(t+T):30;if(!n)v0=(p1-p0)/T*2;const rise=y1-H[1],A=n?(alt<=0?1.6:3.2+3.6*pw+Math.max(0,-rise)*.12):0;const vx0=((this.HV[0]||0)*.35);this.F={t0:t,T,p0,p1,v0,v1,x0:H[0],x1,vx0:clamp(vx0,-16,16),y0:H[1]-.6,y1,A,end:!n,alt};this.st='fly';this.air=0;this.relT=0;this.wh=0;this.L0=Math.max(this.L,2);this.k=0;this.ni=a.i+1}
  flyAt(t){const f=this.F,x=clamp((t-f.t0)/f.T,0,1),h=(a,b,m0,m1)=>{const x2=x*x,x3=x2*x;return(2*x3-3*x2+1)*a+(x3-2*x2+x)*m0*f.T+(-2*x3+3*x2)*b+(x3-x2)*m1*f.T};return[h(f.x0,f.x1,f.vx0,0),f.end?lerp(f.y0,f.y1,Math.pow(x,.8)):lerp(f.y0,f.y1,smooth(0,1,x)*.6+x*.4)+4*f.A*x*(1-x),-h(f.p0,f.p1,f.v0,f.v1)]}
  update(t,dt){const S=this.S;this.t=t;this.relT+=dt;this.landT+=dt;this.air+=dt;
    if(this.st==='hold'){const n=Math.max(1,Math.ceil(dt*240)),h=dt/n;this.hold+=dt;for(let i=0;i<n;i++)this.pull(h);this.p=-this.B[2];const a=this.a;a.glow=Math.min(1,a.glow+dt*1.6);this.P=clamp(.26*Math.min(1,this.hold/(a.H*.75))+.62*Math.min(1,this.turn/a.need)+.26*this.far,0,1);if(t-this.off>a.R+.42)this.burn(t)}
    else if(this.st==='fly'){const q=this.flyAt(t),b=this.flyAt(t+.012);this.V=[(b[0]-q[0])/.012,(b[1]-q[1])/.012,(b[2]-q[2])/.012];if(t+.012>=this.F.t0+this.F.T){const f=this.F,b0=this.flyAt(t-.02),q0=this.flyAt(t-.032);this.V=[(b0[0]-q0[0])/.012,(b0[1]-q0[1])/.012,-f.v1]}this.B=q;const g=height(q[0],q[2]);if(q[1]<g){this.B[1]=g;if(this.air>.25)this.land()}this.p=-this.B[2];if(this.st==='fly'&&t>=this.F.t0+this.F.T&&!this.F.end)this.st='fall';this.crack(dt)}
    else{const e=S.at(t)-this.p,v=S.V(t)*(1+clamp(e/18,-.35,.85));this.p+=v*dt;const z=-this.p,x0=cx(z),n=this.next(),av=n&&n.kind!=='arch'?-n.side*1.5:0;let x=this.B[0]+(x0+av-this.B[0])*(1-Math.exp(-dt*2.2));this.V[0]=(x-this.B[0])/Math.max(dt,1e-4);this.V[2]=-v;this.B[0]=x;this.B[2]=z;const g=height(x,z);
      if(this.st==='fall'){this.V[1]-=30*dt;this.B[1]+=this.V[1]*dt;if(this.B[1]<=g){this.B[1]=g;this.land()}}else{this.V[1]=(g-this.B[1])/Math.max(dt,1e-4);this.B[1]=g;this.alt=0}}
    for(const a of S.A){if(a.st===0&&(t>a.R+.12||this.p>a.s-1.5)&&a.i>=this.ni){a.st=3;this.stats.miss++;this.streak=0;this.ni=a.i+1;this.ev.push({type:'pass',a})}a.bloom+=((a.st===2&&a.q>.3?1:a.st===1?this.P*.75:0)-a.bloom)*(1-Math.exp(-dt*2.2));if(a.st!==1)a.glow*=Math.exp(-dt*.7)}
    const up=this.B[1]-height(this.B[0],this.B[2]);this.top=Math.max(this.top,this.F?.end?0:up);this.m+=((this.st==='hold'?1:0)-this.m)*(1-Math.exp(-dt*(this.st==='hold'?24:7)))}
  land(){const k=clamp((-this.V[1])/30,.15,1);this.st='run';this.alt=0;this.landT=0;this.ev.push({type:'land',k,p:[...this.B]})}
  burn(t){const a=this.a;a.st=3;a.q=0;this.streak=0;this.stats.w++;this.ev.push({type:'burn',a,pts:this.pts.map(p=>[...p])});this.pw=0;this.st='fall';this.V=[0,6,-30];this.p=-this.B[2];this.alt=0;this.L=0;this.ni=a.i+1;this.F=null}
  resample(){const P=this.pts,T=this.tmp;let L=0;const s=this.cum||(this.cum=new Float64Array(N));s[0]=0;for(let i=1;i<N;i++){L+=hyp(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]);s[i]=L}this.L=L;if(L<.02)return;let j=0;for(let i=0;i<N;i++){const u=L*i/(N-1);while(j<N-2&&s[j+1]<u)j++;const f=clamp((u-s[j])/((s[j+1]-s[j])||1e-9),0,1);for(let k=0;k<3;k++)T[i][k]=lerp(P[j][k],P[j+1][k],f)}this.pts=T;this.tmp=P}
  pull(h){const H=this.H,B=this.B,V=this.V,P=this.pts,a=this.a,tg=this.target(h),o=[...H],e=1-Math.exp(-h*38);let d=[(tg[0]-o[0])*e,(tg[1]-o[1])*e,(tg[2]-o[2])*e];const m=hyp(...d),mx=330*h;if(m>mx)d=d.map(q=>q*mx/m);for(let k=0;k<3;k++)H[k]+=d[k];push(a,H,.42);const v=1-Math.exp(-h/.05);for(let k=0;k<3;k++)this.HV[k]+=((H[k]-o[k])/h-this.HV[k])*v;
    P[0][0]=H[0];P[0][1]=H[1];P[0][2]=H[2];const b=P[N-1];b[0]=B[0];b[1]=B[1]+.7;b[2]=B[2];this.resample();const Q=this.pts,ks=1-Math.exp(-h*70);for(let i=1;i<N-1;i++){const x=Q[i-1],c=Q[i+1],q=Q[i];for(let k=0;k<3;k++)q[k]+=((x[k]+c[k])*.5-q[k])*ks}for(let i=1;i<N-1;i++){push(a,Q[i],.3);const g=height(Q[i][0],Q[i][2])+.3;if(Q[i][1]<g)Q[i][1]=g}
    const L=this.L,c=Q[N-4],tx=c[0]-B[0],ty=c[1]-B[1]-.7,tz=c[2]-B[2],tl=hyp(tx,ty,tz)||1,T=Math.min(260,17*Math.max(0,L-1.2)+1.1*Math.max(0,L-12)**1.4);V[0]+=tx/tl*T*h;V[1]+=(ty/tl*T-17)*h;V[2]+=tz/tl*T*h;const dr=Math.exp(-h*3.1);for(let k=0;k<3;k++){V[k]*=dr;B[k]+=V[k]*h}const q=[B[0],B[1]+.8,B[2]],n=push(a,q,.8);if(n){B[0]=q[0];B[1]=q[1]-.8;B[2]=q[2];const w=V[0]*n[0]+V[1]*n[1]+V[2]*n[2];if(w<0)for(let k=0;k<3;k++)V[k]-=n[k]*w}const g=height(B[0],B[2]);if(B[1]<g){B[1]=g;if(V[1]<0)V[1]=0}}
  // what is still wound round the tree runs after the rabbit, and cracks
  crack(dt){this.wh+=dt;const D=.34,x=clamp(this.wh/D,0,1),P=this.pts;if(x>=1){this.L=0;return}P[0][0]=this.B[0];P[0][1]=this.B[1]+.7;P[0][2]=this.B[2];this.resample();const want=Math.max(.6,(this.L0+24*Math.sin(Math.min(1,x*1.6)*Math.PI*.5))*Math.pow(1-x,1.25));if(this.L>want){const keep=want/this.L,T=this.tmp;for(let i=0;i<N;i++){const f=i*keep,j=Math.min(N-2,Math.floor(f)),q=f-j;for(let k=0;k<3;k++)T[i][k]=lerp(this.pts[j][k],this.pts[j+1][k],q)}this.tmp=this.pts;this.pts=T;this.L=want}}
}
// ---- hands for trying it without a person
export class Hand{constructor(r,o={}){this.r=r;this.o={jit:.03,bias:0,turn:1,early:.1,slip:0,...o};this.a=null}
  step(t,dt){const r=this.r,o=this.o;if(o.idle)return;if(o.mash){const k=Math.floor(t/.12);if(k!==this.k){this.k=k;if(r.st==='hold')r.release(t);else r.grab(t)}return}
    if(r.st!=='hold'){const n=r.next();if(n&&this.a!==n&&r.can(n)&&t>n.tc-o.early){this.a=n;if(Math.random()>=o.slip){r.grab(t);this.rel=n.R+o.bias+(Math.random()+Math.random()-1)*o.jit*2;this.ph=Math.random()*.4;this.sg=n.i%2?1:-1}}return}
    const n=r.a,k=(t-r.tg);const w=n.need*o.turn/Math.max(.5,n.H*.9),f=u=>[.10*Math.cos(-1.4+this.sg*u*w),.10*Math.sin(-1.4+this.sg*u*w)];if(n.kind==='arch')r.drag((r.an0>1.57?1:-1)*.30*dt*o.turn/n.H,.2*dt);else{const a=f(k),b=f(k-dt);if(k>.06)r.drag(a[0]-(k-dt>.06?b[0]:0),a[1]-(k-dt>.06?b[1]:0))}if(t>=this.rel)r.release(t)}}
