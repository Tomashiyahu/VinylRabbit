// The clearing and the liquid, without a picture: what the finger pulls, what follows it, and what happens when it lets go.
export const clamp=(x,a,b)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const hyp=Math.hypot;
export const CLOUD=-15,RIM=60;
// ---- the land. meadow() is the grass as if there were no chasm: the liquid can be drawn straight across
export const meadow=(x,z)=>1.5*Math.sin(x*.062+.6)*Math.cos(z*.055)+.7*Math.sin(x*.13-z*.09)+.9*Math.sin(z*.041+x*.02);
export const chasmAt=(x,z)=>{const c=-29+4.5*Math.sin(x*.055)+1.6*Math.sin(x*.17+1),w=6.6+1.3*Math.sin(x*.09+2);return Math.abs(z-c)-w}; // below 0: over the drop
export const height=(x,z)=>{const r=hyp(x,z),d=chasmAt(x,z);return meadow(x,z)-30*smooth(1.1,-1.7,d)-46*smooth(RIM,RIM+7,r)};
// ---- things to pour round. Upright ones are posts; the arch is half a ring on two legs
export const POSTS=[{x:-13,z:-11,r:1.55,h:13,k:'tree'},{x:15,z:-49,r:1.2,h:11,k:'tree'},{x:-30,z:9,r:.85,h:7,k:'stone'},{x:-23,z:16,r:.75,h:5.6,k:'stone'},{x:-14.5,z:20,r:.9,h:8,k:'stone'},{x:30,z:16,r:1.35,h:12,k:'tree'}];
const A={x:17,z:-13,a:.30,R:8.2,r:1.15,leg:4.2};A.ux=Math.cos(A.a);A.uz=Math.sin(A.a);export const ARCH=A;
for(const e of[-1,1])POSTS.push({x:A.x+A.ux*A.R*e,z:A.z+A.uz*A.R*e,r:A.r,h:A.leg,k:'leg'});
for(const p of POSTS)p.y=meadow(p.x,p.z);A.y=meadow(A.x,A.z)+A.leg;for(const p of POSTS)if(p.k==='leg')p.h=A.y-p.y;
export const postR=(p,y)=>p.k==='tree'?p.r*(1+.85*Math.exp(-Math.max(0,y-p.y)*.95)):p.k==='stone'?p.r*(1.12-.35*clamp((y-p.y)/p.h,0,1)):p.r*(1+.35*Math.exp(-Math.max(0,y-p.y)*.8));
const o3={d:0,x:0,y:0,z:0,id:-1};
export function post(p,x,y,z,o){const dx=x-p.x,dz=z-p.z,l=hyp(dx,dz)||1e-4,top=p.y+p.h;if(y<=top||p.k==='leg'&&y<top+.01){o.d=l-postR(p,y);o.x=dx/l;o.y=0;o.z=dz/l}else{const r=postR(p,top)*.6,dy=y-top,q=Math.max(0,l-r),e=hyp(q,dy)||1e-4;o.d=e-.3;o.x=dx/l*q/e;o.y=dy/e;o.z=dz/l*q/e;if(p.k==='tree')o.d=9}return o}
export function arch(x,y,z,o){const dx=x-A.x,dz=z-A.z,u=dx*A.ux+dz*A.uz,w=-dx*A.uz+dz*A.ux,v=y-A.y;if(v<0){o.d=99;return o}const q=hyp(u,v)||1e-4,e=q-A.R,l=hyp(e,w)||1e-4;o.d=l-A.r;const nu=u/q*e/l,nw=w/l;o.y=v/q*e/l;o.x=nu*A.ux-nw*A.uz;o.z=nu*A.uz+nw*A.ux;o.t=Math.atan2(v,u);return o}
const tO={};export function solid(x,y,z){o3.d=99;o3.id=-1;for(let i=0;i<POSTS.length;i++){post(POSTS[i],x,y,z,tO);if(tO.d<o3.d){o3.d=tO.d;o3.x=tO.x;o3.y=tO.y;o3.z=tO.z;o3.id=i}}arch(x,y,z,tO);if(tO.d<o3.d){o3.d=tO.d;o3.x=tO.x;o3.y=tO.y;o3.z=tO.z;o3.id=99;o3.t=tO.t}return o3}

// ---- what is under the finger. A picture is flat, so the depth is decided by where the liquid already is: it goes on along the thing it is on, or behind the thing it is behind
export class Finger{
  constructor(){this.on=false;this.p=[0,0,0];this.mode='';this.id=-1}
  down(o,d,body){this.on=true;this.mode='';this.pick(o,d,body,true)}
  ground(o,d){let t=0,lo=0;for(let i=0;i<90;i++){const x=o[0]+d[0]*t,y=o[1]+d[1]*t,z=o[2]+d[2]*t,g=y-meadow(x,z)-.4;if(g<0){let a=lo,b=t;for(let j=0;j<9;j++){const m=(a+b)/2;if(o[1]+d[1]*m-meadow(o[0]+d[0]*m,o[2]+d[2]*m)-.4<0)b=m;else a=m}return b}lo=t;t+=Math.max(.35,g*.55);if(t>110)return 0}return 0}
  thing(o,d){let t=2;for(let i=0;i<110;i++){const s=solid(o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t),m=s.d-.42-t*.007;if(m<.02)return{t,id:s.id};t+=Math.max(.05,Math.min(m*.85,2));if(t>95)return null}return null}
  // sliding along the arch the finger need not be exact: it stays on the stone
  rail(o,d,lim=3.2){const q={};let m=9,b=0;const c=[ARCH.x,ARCH.y+4,ARCH.z],t0=(c[0]-o[0])*d[0]+(c[1]-o[1])*d[1]+(c[2]-o[2])*d[2];for(let t=Math.max(2,t0-13);t<t0+13;t+=.22){arch(o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t,q);if(q.d<m-.001){m=q.d;b=t;if(m<.45)break}}if(m>lim)return null;const x=o[0]+d[0]*b,y=o[1]+d[1]*b,z=o[2]+d[2]*b;arch(x,y,z,q);const k=Math.max(0,q.d-.45);return[x-q.x*k,y-q.y*k,z-q.z*k]}
  pick(o,d,body,first){const at=t=>[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t],P=this.p,far=q=>hyp(q[0]-P[0],q[1]-P[1],q[2]-P[2]),tg=this.ground(o,d),th=this.thing(o,d);
    const set=(q,m,id=-1)=>{P[0]=q[0];P[1]=q[1];P[2]=q[2];this.mode=m;this.id=id};
    if(first){const ra=this.rail(o,d,1.4);if(ra&&(!th||th.id===99||th.t>hyp(ra[0]-o[0],ra[1]-o[1],ra[2]-o[2])))return set(ra,'thing',99);if(th&&(!tg||th.t<tg+1))return set(at(th.t),'thing',th.id);if(tg&&tg<80)return set(at(tg),'ground');const t=hyp(body[0]-o[0],body[1]-o[1],body[2]-o[2])+7;return set(at(t),'air')}
    if(this.id!==99){const q=this.rail(o,d,.5);if(q&&far(q)<20&&(!th||th.id===99))return set(q,'thing',99)}
    // how close does this ray pass to the post we are at?
    const near=(i)=>{const p=POSTS[i],a=d[0]*d[0]+d[2]*d[2],t=((p.x-o[0])*d[0]+(p.z-o[2])*d[2])/a;return hyp(o[0]+d[0]*t-p.x,o[2]+d[2]*t-p.z)};
    let pi=-1,pd=7;for(let i=0;i<POSTS.length;i++){const l=hyp(P[0]-POSTS[i].x,P[2]-POSTS[i].z);if(l<pd&&P[1]<POSTS[i].y+POSTS[i].h+1.5){pd=l;pi=i}}
    if(this.mode==='orbit'){const p=POSTS[this.id],n=near(this.id);if(n<6.2){const t=(this.oy-o[1])/(d[1]||-1e-4);let q;if(t>0&&t<120)q=at(t);else{const s=1e3;q=[p.x+d[0]*s,this.oy,p.z+d[2]*s]}
        let dx=q[0]-p.x,dz=q[2]-p.z,l=hyp(dx,dz)||1e-3;const r=postR(p,this.oy)+.5,L=clamp(r+(l-r)*.35,r,r+2.2);
        // never jump across: turn round the post the short way
        const a0=Math.atan2(P[2]-p.z,P[0]-p.x);let a1=Math.atan2(dz,dx),da=a1-a0;da-=Math.round(da/6.28318)*6.28318;a1=a0+clamp(da,-1.1,1.1);
        return set([p.x+Math.cos(a1)*L,this.oy,p.z+Math.sin(a1)*L],'orbit',this.id)}this.mode='air'}
    if(this.mode==='thing'){if(this.id===99){const q=this.rail(o,d);if(q&&far(q)<9)return set(q,'thing',99)}if(th&&th.id===this.id)return set(at(th.t),'thing',th.id);
      if(th&&far(at(th.t))<4)return set(at(th.t),'thing',th.id);
      if(this.id<99&&P[1]>POSTS[this.id].y+1.6&&P[1]<POSTS[this.id].y+POSTS[this.id].h-.3&&near(this.id)<5){this.oy=P[1];this.mode='orbit';return this.pick(o,d,body,false)}}
    const c=[];if(tg&&tg<85)c.push([at(tg),'ground',-1]);if(th&&!(this.mode==='ground'&&th.id<99&&pi===th.id))c.push([at(th.t),'thing',th.id]);let b=null,bd=15;for(const k of c){const f=far(k[0]);if(f<bd){bd=f;b=k}}if(b)return set(...b);
    // open air: stay as deep as we are
    const F=this.fwd||d,dep=(P[0]-o[0])*F[0]+(P[1]-o[1])*F[1]+(P[2]-o[2])*F[2],t=clamp(dep/(d[0]*F[0]+d[1]*F[1]+d[2]*F[2]),6,70);set(at(t),'air')}
}
// ---- the liquid
export const N=48;const REACH=30,G=22;
export class Liquid{
  constructor(){this.pts=[...Array(N)].map(()=>[0,0,0]);this.tmp=[...Array(N)].map(()=>[0,0,0]);this.B=[0,0,8];this.V=[0,0,-7];this.B[1]=height(0,8);this.H=[...this.B];this.HV=[0,0,0];this.st='run';this.P=0;this.strain=0;this.L=0;this.m=0;this.ts=1;this.ev=[];this.t=0;this.tt=0;this.spin=0;this.wild=0;this.air=0;this.last=0;this.touchT=9;this.relT=9}
  get liquid(){return this.st==='hold'||this.st==='whip'}
  grab(){for(const p of this.pts){p[0]=this.B[0];p[1]=this.B[1]+.7;p[2]=this.B[2]}if(this.st==='whip'){for(let k=0;k<3;k++)this.V[k]=this.HV[k]}this.H=[this.B[0],this.B[1]+.7,this.B[2]];this.HV=[0,0,0];this.st='hold';this.P=0;this.strain=0;this.L=0;this.spin=0;this.hold=0;this.turn={id:-1,a:0,sum:0};this.touchT=0;this.ev.push({type:'grab'})}
  // t: the finger's place in the world
  update(dt,F,beat){const n=Math.max(1,Math.ceil(dt*240)),h=dt/n;this.touchT+=dt;this.relT+=dt;const up=this.B[1]-Math.max(CLOUD,height(this.B[0],this.B[2]));
    const want=this.st==='hold'?(up>1.6?.42:.86):1;this.ts+=(want-this.ts)*(1-Math.exp(-dt*(want<this.ts?14:9)));if(this.st==='hold'&&F?.on&&!this.F0)this.F0=[...F.p];const a=this.F0||F?.p,b=F?.p;
    for(let i=0;i<n;i++){const k=(i+1)/n;if(this.st==='hold')this.pull(h,b?[lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k)]:this.H,F);else if(this.st==='whip')this.whip(h);else this.free(h)}this.F0=b&&F.on?[...b]:null;this.t+=dt;
    this.m+=((this.liquid?1:0)-this.m)*(1-Math.exp(-dt*(this.liquid?26:11)))}
  solidPush(p,r,ground=true){let hit=null;const s=solid(p[0],p[1],p[2]);if(s.d<r){const k=r-s.d;p[0]+=s.x*k;p[1]+=s.y*k;p[2]+=s.z*k;hit={x:s.x,y:s.y,z:s.z,id:s.id,t:s.t}}if(ground){const g=height(p[0],p[2])+r;if(p[1]<g){if(g-p[1]<3.2)p[1]=g;}}return hit}
  resample(){const P=this.pts,T=this.tmp;let L=0;const s=this.cum||(this.cum=new Float64Array(N));s[0]=0;for(let i=1;i<N;i++){L+=hyp(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1],P[i][2]-P[i-1][2]);s[i]=L}this.L=L;if(L<.02)return;let j=0;for(let i=0;i<N;i++){const u=L*i/(N-1);while(j<N-2&&s[j+1]<u)j++;const f=clamp((u-s[j])/((s[j+1]-s[j])||1e-9),0,1);for(let k=0;k<3;k++)T[i][k]=lerp(P[j][k],P[j+1][k],f)}this.pts=T;this.tmp=P}
  // pts[0] is the tip, pts[N-1] the heavy end
  pull(h,tg,F){const H=this.H,B=this.B,V=this.V,P=this.pts;this.hold+=h;
    // the tip answers at once, but only so much liquid can follow it
    const ox=H[0],oy=H[1],oz=H[2],e=1-Math.exp(-h*(this.hold<.12?34:46));let dx=(tg[0]-ox)*e,dy=(tg[1]-oy)*e,dz=(tg[2]-oz)*e;{const r=hyp(tg[0],tg[2]);if(r>RIM+4){tg=[tg[0]*(RIM+4)/r,tg[1],tg[2]*(RIM+4)/r];dx=(tg[0]-ox)*e;dz=(tg[2]-oz)*e}}const over=smooth(REACH*.62,REACH,this.L);{const q=P[2],ax=ox-q[0],ay=oy-q[1],az=oz-q[2],l=hyp(ax,ay,az)||1,o=(dx*ax+dy*ay+dz*az)/l;if(o>0){const c=o*over;dx-=ax/l*c;dy-=ay/l*c;dz-=az/l*c}}
    const m=hyp(dx,dy,dz),mx=170*h;if(m>mx){dx*=mx/m;dy*=mx/m;dz*=mx/m}H[0]+=dx;H[1]+=dy;H[2]+=dz;
    this.solidPush(H,.42,false);{const g=meadow(H[0],H[2])+.35;if(H[1]<g)H[1]=g}const v=1-Math.exp(-h/.055);for(let k=0;k<3;k++)this.HV[k]+=((H[k]-[ox,oy,oz][k])/h-this.HV[k])*v;
    // the line keeps the way it was drawn, and slowly pulls itself straight round whatever it touches
    P[0][0]=H[0];P[0][1]=H[1];P[0][2]=H[2];const b=P[N-1];b[0]=B[0];b[1]=B[1]+.7;b[2]=B[2];this.resample();const Q=this.pts,ks=1-Math.exp(-h*60);for(let i=1;i<N-1;i++){const a=Q[i-1],c=Q[i+1],q=Q[i];for(let k=0;k<3;k++)q[k]+=((a[k]+c[k])*.5-q[k])*ks}for(let i=1;i<N-1;i++)this.pushPt(Q[i]);
    // the heavy end is dragged along the line, through its own weight
    const L=this.L,c=Q[N-4],tx=c[0]-B[0],ty=c[1]-B[1]-.7,tz=c[2]-B[2],tl=hyp(tx,ty,tz)||1,T=Math.min(190,15*Math.max(0,L-1.2)+1.1*Math.max(0,L-12)**1.5),w=h*this.ts;V[0]+=tx/tl*T*w;V[1]+=(ty/tl*T-G*.8)*w;V[2]+=tz/tl*T*w;const dr=Math.exp(-w*2.7);V[0]*=dr;V[1]*=dr;V[2]*=dr;for(let k=0;k<3;k++)B[k]+=V[k]*w;this.stand(true);
    // power is stretch and speed, held for a while. Round a post it winds up like a spring
    const hs=hyp(...this.HV),ten=clamp(L/15,0,1)*clamp(hs/13,.25,1);let add=ten*.62;let near=null,nd=6;for(let i=0;i<POSTS.length;i++){const p=POSTS[i],l=hyp(H[0]-p.x,H[2]-p.z);if(l<nd&&H[1]<p.y+p.h+2){nd=l;near=i}}
    if(near!==null){const p=POSTS[near],an=Math.atan2(H[2]-p.z,H[0]-p.x),t=this.turn;if(t.id!==near){t.id=near;t.a=an;t.sum=0;t.done=0}let d=an-t.a;d-=Math.round(d/6.28318)*6.28318;t.a=an;t.sum+=d;this.spin=t.sum;add+=clamp(Math.abs(d)/h*.052,0,.75);const r=Math.floor(Math.abs(t.sum)/5.8);if(r>t.done){t.done=r;this.ev.push({type:'round',id:near,n:r})}}else{this.turn.id=-1;this.spin*=Math.exp(-h*3)}
    {const q=solid(H[0],H[1],H[2]);if(q.id===99&&q.d<1.5&&hs>5){add+=.55;this.ev.push({type:'arch',t:q.t})}}
    this.P=clamp(this.P+(add-(ten<.12&&add<.3?.55:.05))*h,0,1);
    const pull=hyp(tg[0]-H[0],tg[1]-H[1],tg[2]-H[2]);this.strain=clamp(this.strain+((this.P>=.995?.62:0)+(pull>5&&over>.5?1.1:0)-(this.P<.99&&pull<4?1.6:0))*h,0,1);if(this.strain>=1)this.tear()}
  pushPt(p){const s=solid(p[0],p[1],p[2]);if(s.d<.36){const k=.36-s.d;p[0]+=s.x*k;p[1]+=s.y*k;p[2]+=s.z*k}const g=meadow(p[0],p[2]),r=hyp(p[0],p[2]);if(p[1]<g+.28&&r<RIM+2)p[1]=g+.28}
  stand(held){const B=this.B,V=this.V,q=[B[0],B[1]+.8,B[2]],s=this.solidPush(q,.8,false);if(s){B[0]=q[0];B[1]=q[1]-.8;B[2]=q[2];const d=V[0]*s.x+V[1]*s.y+V[2]*s.z;if(d<0){const e=held?1:1.35;V[0]-=s.x*d*e;V[1]-=s.y*d*e;V[2]-=s.z*d*e}this.bump=s}
    const g=height(B[0],B[2]);let on=false;if(B[1]<g&&(V[1]<=0||g-B[1]>.6)){if(g-B[1]>2.6){/* the wall of the chasm */const n=[B[0]-V[0]*.01,B[2]-V[2]*.01];B[0]=n[0];B[2]=n[1];const e=.6,gx=height(B[0]+e,B[2])-height(B[0]-e,B[2]),gz=height(B[0],B[2]+e)-height(B[0],B[2]-e),l=hyp(gx,gz)||1;B[0]-=gx/l*.12;B[2]-=gz/l*.12;const d=(V[0]*gx+V[2]*gz)/l;if(d>0){V[0]-=gx/l*d;V[2]-=gz/l*d}}else{B[1]=g;on=true}}
    if(on&&V[1]<0){this.vy=V[1];V[1]=0}
    if(B[1]<CLOUD){B[1]=CLOUD;if(!held)this.cloud();else V[1]=Math.max(V[1],12)}this.on=on;return on}
  // a cloud throws you back up to the grass
  cloud(){const B=this.B,V=this.V;this.ev.push({type:'cloud',p:[...B]});let x=B[0],z=B[2];const r=hyp(x,z);if(r>RIM-6){x*=(RIM-22)/r;z*=(RIM-22)/r}for(let i=0;i<40&&chasmAt(x,z)<4;i++)z+=(V[2]<-1&&r<RIM-10?-1:1);const T=1.75,y=height(x,z);this.V=[(x-B[0])/T,(y-CLOUD)/T+.5*G*T,(z-B[2])/T];this.st='air';this.air=0;this.soft=true}
  release(beat){if(this.st!=='hold')return;const H=this.H,Q=this.pts,v=this.HV,hs=hyp(...v);let tx=H[0]-Q[5][0],ty=H[1]-Q[5][1],tz=H[2]-Q[5][2];const tl=hyp(tx,ty,tz)||1,w=smooth(3,12,hs);if(this.L<.8){tx=this.V[0];ty=0;tz=this.V[2]}
    let d=[v[0]/(hs||1)*w+tx/tl*(1-w),v[1]/(hs||1)*w+ty/tl*(1-w),v[2]/(hs||1)*w+tz/tl*(1-w)];const s=solid(H[0],H[1],H[2]);const high=H[1]-meadow(H[0],H[2])>1.4;
    const pw=clamp(.34*clamp(this.L/13,0,1)*clamp(.35+hs/20,0,1)+.80*this.P,.05,1),b=beat?1:0;let fl=hyp(d[0],d[2])||1e-3;const el=high?clamp(Math.atan2(d[1],fl),.12,1.25):lerp(.52,.92,pw);const S=lerp(12.5,31,Math.pow(pw,.8))*(1+.17*b);if(fl<.02){d[0]=0;d[2]=-1;fl=1}
    this.HV=[d[0]/fl*Math.cos(el)*S,Math.sin(el)*S,d[2]/fl*Math.cos(el)*S];this.st='whip';this.wt=0;this.L0=Math.max(this.L,.5);this.pw=pw;this.beat=b;this.relT=0;this.soft=false;this.ev.push({type:'throw',pw,beat:b,p:[...H],v:[...this.HV],round:Math.abs(this.spin)>5})}
  // the tip is already flying; the rest runs after it along the whole line, and cracks
  whip(h){this.wt+=h;const H=this.H,v=this.HV;v[1]-=G*h;this.bend(h,H,v);for(let k=0;k<3;k++)H[k]+=v[k]*h;const s=this.solidPush(H,.42,false);if(s){const d=v[0]*s.x+v[1]*s.y+v[2]*s.z;if(d<0){v[0]-=s.x*d*1.2;v[1]-=s.y*d*1.2;v[2]-=s.z*d*1.2}}const g=height(H[0],H[2])+.4;if(H[1]<g&&g-H[1]<3){H[1]=g;v[1]=Math.max(v[1],3)}
    const P=this.pts;P[0][0]=H[0];P[0][1]=H[1];P[0][2]=H[2];this.resample();const D=.20+.012*Math.min(this.L0,24),left=1-this.wt/D,sp=hyp(...v);const wantL=Math.max(1.2,this.L0*Math.pow(Math.max(left,0),1.35)+sp*.03);if(this.L>wantL){const keep=wantL/this.L,T=this.tmp;for(let i=0;i<N;i++){const f=i*keep,j=Math.min(N-2,Math.floor(f)),q=f-j;for(let k=0;k<3;k++)T[i][k]=lerp(this.pts[j][k],this.pts[j+1][k],q)}this.tmp=this.pts;this.pts=T;this.L=wantL}
    const e=this.pts[N-1];this.B[0]=e[0];this.B[1]=e[1]-.6;this.B[2]=e[2];if(left<=0){this.B=[H[0],H[1]-.5,H[2]];this.V=[...v];this.st='air';this.air=0;this.ev.push({type:'form'})}}
  tear(){const H=this.H;this.ev.push({type:'tear',pts:this.pts.map(p=>[...p])});this.st='torn';this.tt=0;this.V=[this.V[0]*.3,0,this.V[2]*.3];this.P=0;this.strain=0;this.L=0}
  bend(h,B=this.B,V=this.V){ // near the edge the wind turns you home
    const r=hyp(B[0],B[2]);if(r>RIM-20){const o=(V[0]*B[0]+V[2]*B[2])/r;if(o>0){const k=(1-Math.exp(-h*2.6*smooth(RIM-20,RIM,r)));V[0]-=B[0]/r*o*k*1.35;V[2]-=B[2]/r*o*k*1.35}}}
  free(h){const B=this.B,V=this.V;this.air+=h;if(this.st==='air'){V[1]-=G*h;this.bend(h);for(let k=0;k<3;k++)B[k]+=V[k]*h;const vy=V[1];const bx=this.bump;this.bump=null;if(this.stand(false)&&this.st==='air'){this.st='run';this.landT=0;this.ev.push({type:'land',k:clamp(-vy/24,0,1),p:[...B]});this.runT=0}else if(this.bump&&this.bump.y>.45&&V[1]<5)V[1]=8;return}
    if(this.st==='torn'){this.tt+=h;if(this.tt>1.15){this.st='run';this.runT=0;this.ev.push({type:'gather'})}V[0]*=Math.exp(-h*4);V[2]*=Math.exp(-h*4)}
    // on its own it lopes about, keeps clear of the drop, and comes round to the middle
    this.runT=(this.runT||0)+h;this.landT=(this.landT??9)+h;let s=hyp(V[0],V[2])||.01,a=Math.atan2(V[2],V[0]);if(this.st==='run'){const w=this.t*.23,gx=11*Math.cos(w),gz=4+9*Math.sin(w);let wx=gx-B[0],wz=gz-B[2];const wl=hyp(wx,wz)||1;wx/=wl;wz/=wl;if(B[2]<-24&&chasmAt(B[0],B[2])<9){}
      const dc=chasmAt(B[0],B[2]);const side=B[2]<-29?-1:1;if(side<0){/* on the far side it stays there */const fx=12*Math.sin(w),fz=-46;wx=fx-B[0];wz=fz-B[2];const l=hyp(wx,wz)||1;wx/=l;wz/=l}if(dc<7){wz+=side*(7-dc)*.5}for(const p of POSTS){const dx=B[0]-p.x,dz=B[2]-p.z,l=hyp(dx,dz);if(l<p.r+4.5){const k=(p.r+4.5-l)*.5;wx+=dx/l*k;wz+=dz/l*k}}
      let d=Math.atan2(wz,wx)-a;d-=Math.round(d/6.28318)*6.28318;const fast=smooth(8,20,s);a+=clamp(d,-1,1)*h*lerp(2.6,.7,fast)*(dc<4?2.4:1);s+=(6-s)*(1-Math.exp(-h*(s>6?1.5:3)));V[0]=Math.cos(a)*s;V[2]=Math.sin(a)*s;
      // too fast for the drop ahead: then over it
      if(s>10&&chasmAt(B[0]+V[0]*.10,B[2]+V[2]*.10)<1){V[1]=9.5;this.st='air';this.air=0;this.ev.push({type:'hop'});B[1]+=.25;return}}
    B[0]+=V[0]*h;B[2]+=V[2]*h;const g=height(B[0],B[2]);if(g<B[1]-1.2){this.st='air';this.air=0;return}V[1]=0;B[1]=g+Math.max(0,B[1]-g)*Math.exp(-h*30);this.stand(false);if(this.st==='run'&&hyp(B[0],B[2])>RIM-9){const r=hyp(B[0],B[2]);B[0]*=(RIM-9)/r;B[2]*=(RIM-9)/r}}
}
