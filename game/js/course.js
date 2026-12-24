// The course: a roller coaster of cloud drawn by the song. Everything is measured along a rail:
// s = metres along it, x = metres to the right, h = metres above it.
import{lerp,clamp,smooth,rng}from'./song.js';
export const DS=1,TW=1024,G=27,LANES=[-12,-4,4,12];
const SPEED={intro:23,verse:29,build:32,drop:41,drop2:45,break:27,outro:24};

// what happens where: decided per phrase from the kind of section
export function planMoves(song,calm=false){
  const B=song.beat,bar=4*B,T=(b,q=0)=>song.t0+b*bar+q*B,M=[],r=rng(11);let side=1;
  const kick=(b,q,air,h,o={})=>M.push({type:'kick',t:T(b,q),air,h,...o});
  const turn=(b,n,a)=>M.push({type:'turn',t:T(b),e:T(b+n),a:a*side});
  const pitch=(b,a,q=0)=>M.push({type:'pitch',t:T(b,q),a});
  const pipe=(b,d)=>M.push({type:'pipe',t:T(b),d});
  let drops=0;
  song.sections.forEach((s,si)=>{const n=s.to-s.from,a=s.from,prev=song.sections[si-1]?.kind,next=song.sections[si+1]?.kind;let k=s.kind;if(k==='drop2')k='drop';
    if(k==='intro'){pitch(a,-3);pipe(a,2.2);if(n>=4){turn(a+1,3,16);pitch(a+2,-7);pitch(a+Math.floor(n/2)+1,2)}if(n>=8)kick(a+6,0,2,2.4)}
    else if(k==='verse'){pipe(a,3.4);for(let p=0;p<n;p+=4){const m=Math.min(4,n-p);pitch(a+p,p%8?-6:-3);if(m>=4){pitch(a+p+2,p%8?3:-8);side=-side;turn(a+p,3,38+r()*14);kick(a+p+3,0,2,3.2);kick(a+p+1,0,p%8===4?2:1,p%8===4?2.8:1.8)}}}
    else if(k==='build'){pipe(a,2.6);for(let b=0;b<n;b++){const u=b/Math.max(1,n-1);pitch(a+b,lerp(3,17,u));if(b<n-2)kick(a+b,b%2?0:2,1,1.7+u)}if(n>=8){side=-side;turn(a+2,4,30)}pitch(a+n-1,19);if(next==='drop'||next==='drop2')M.push({type:'crest',t:T(a+n)})}
    else if(k==='drop'){drops++;const fromBuild=prev==='build';
      if(fromBuild||drops===1){kick(a,0,4,6.4,{big:true});pitch(a,-24,0.6);pitch(a+1,-31);pitch(a+2,-4,2)}else{pitch(a,-8);kick(a,0,2,3.6)}
      pipe(a+1,5.2);
      for(let p=4;p<n;p+=4){const m=Math.min(4,n-p);pipe(a+p,p%8===4?5.6:4.2);
        if(p===8&&n>=12&&!calm&&song.beat*8*42>120){M.push({type:'loop',t:T(a+p),e:T(a+p+2)});pitch(a+p,0);pitch(a+p+2,-9,1);if(m>=4)kick(a+p+3,0,2,3.6)}
        else{side=-side;pitch(a+p,p%8?-13:-6);pitch(a+p+2,p%8?4:-10);if(m>=4)turn(a+p,3,62+r()*20);kick(a+p,0,2,3.4);if(m>=4){kick(a+p+1,2,1,2.0);kick(a+p+3,0,3,5.0)}}}
      if(fromBuild||drops===1)if(n>=4)kick(a+2,0,2,3.6)}
    else if(k==='break'){pipe(a,2.4);pitch(a,-3);for(let p=0;p<n;p+=4){const m=Math.min(4,n-p);side=-side;if(m>=3)turn(a+p,m,30);pitch(a+p+1,p%8?-5:4);if(m>=4)kick(a+p+2,0,4,4.6)}}
    else{pipe(a,3);pitch(a,6);pitch(a+Math.max(1,n-2),11)}
  });
  // no two launches on top of each other
  const ks=M.filter(m=>m.type==='kick').sort((p,q)=>p.t-q.t);let end=-9;for(const m of ks){if(m.t<end+1.1*B||m.t>song.dur-4*B)m.dead=true;else end=m.t+m.air*B}
  return M.filter(m=>!m.dead).sort((p,q)=>p.t-q.t);
}

const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qax=(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]};
export const qrot=(q,v)=>{const[x,y,z,w]=q,[a,b,c]=v,ix=w*a+y*c-z*b,iy=w*b+z*a-x*c,iz=w*c+x*b-y*a,iw=-x*a-y*b-z*c;return[ix*w-iw*x-iy*z+iz*y,iy*w-iw*y-iz*x+ix*z,iz*w-iw*z-ix*y+iy*x]};

export class Course{
  constructor(song,moves){
    this.song=song;this.moves=moves;const B=song.beat,r=rng(5);
    // ---- progress: song time ↔ metres. Speed belongs to the section; it eases between sections.
    const LEAD=3,TAIL=9;this.tA=-LEAD;this.dtS=1/120;const n=Math.ceil((song.dur+LEAD+TAIL)*120)+2,V=new Float32Array(n),S=new Float64Array(n);
    const secT=t=>{const b=(t-song.t0)/(4*B);let s=song.sections[0];for(const q of song.sections)if(b>=q.from-0.001)s=q;return s};this.secT=secT;
    for(let i=0;i<n;i++)V[i]=SPEED[secT(i/120-LEAD+0.25*B).kind]||30;
    for(let pass=0;pass<2;pass++){let v=V[0];const k=1-Math.exp(-1/120/0.5);for(let i=0;i<n;i++){v+=(V[i]-v)*k;V[i]=v}v=V[n-1];for(let i=n-1;i>=0;i--){v+=(V[i]-v)*k;V[i]=v}}
    for(let i=1;i<n;i++)S[i]=S[i-1]+V[i]/120;this.V=V;this.S=S;this.nT=n;this.len=S[n-1];
    const N=this.N=Math.ceil(this.len/DS)+2;this.rows=Math.ceil(N/TW);const sz=TW*this.rows*4;
    this.pos=new Float32Array(sz);this.quat=new Float32Array(sz);this.shape=new Float32Array(sz);this.kick=new Float32Array(sz);
    // ---- control curves
    const pit=new Float64Array(N),yaw=new Float64Array(N),roll=new Float64Array(N),bet=new Float64Array(N),dep=new Float64Array(N),reach=new Float64Array(N).fill(1);
    const D=Math.PI/180;
    const keys=(type,f,init)=>{const K=moves.filter(m=>m.type===type).map(m=>[this.s(m.t),f(m)]).sort((a,b)=>a[0]-b[0]);const o=new Float64Array(N);let j=0,v=K.length?K[0][1]:init;for(let i=0;i<N;i++){while(j<K.length&&K[j][0]<=i*DS){v=K[j][1];j++}o[i]=v}return o};
    const soften=(a,m,pp=2)=>{for(let p=0;p<pp;p++){let v=a[0];const k=1-Math.exp(-DS/m);for(let i=0;i<N;i++){v+=(a[i]-v)*k;a[i]=v}v=a[N-1];for(let i=N-1;i>=0;i--){v+=(a[i]-v)*k;a[i]=v}}return a};
    pit.set(soften(keys('pitch',m=>m.a*D,0),13));dep.set(soften(keys('pipe',m=>m.d,2.5),16));
    // rolling ground: long swells, a few degrees, so the horizon never lies still
    for(let i=0;i<N;i++){const s=i*DS;pit[i]+=(1.7*Math.sin(s*0.021)+1.3*Math.sin(s*0.0137+1)+1.1*Math.sin(s*0.047+2))*D;yaw[i]+=(5*Math.sin(s*0.0061)+3*Math.sin(s*0.0113+2))*D}
    for(const m of moves){if(m.type==='turn'){const a=this.s(m.t),b=this.s(m.e);for(let i=Math.floor(a);i<N;i++)yaw[i]-=m.a*D*smooth(a,b,i)}
      if(m.type==='loop'){const a=this.s(m.t),b=this.s(m.e),L=b-a;let acc=0;const w=[];for(let i=0;i<=L;i++){const u=i/L;w.push(smooth(0,0.16,u)*(1-smooth(0.84,1,u))*(1+0.35*Math.exp(-(((u-0.5)/0.16)**2))));acc+=w[i]}
        let c=0;for(let i=Math.floor(a);i<N;i++){const j=i-Math.floor(a);if(j<w.length)c+=w[j]/acc;pit[i]+=Math.min(1,c)*2*Math.PI}
        for(let i=Math.max(0,Math.floor(a-90));i<Math.min(N,b+90);i++){reach[i]=Math.min(reach[i],Math.max(1-smooth(a-85,a-22,i),smooth(b+22,b+85,i)));bet[i]+=0.17*smooth(a-14,a+22,i)*(1-smooth(b-22,b+14,i))}
        m.s0=a;m.s1=b}}
    // lean into turns
    {const cur=new Float64Array(N);for(let i=1;i<N-1;i++)cur[i]=(yaw[i+1]-yaw[i-1])/(2*DS);soften(cur,9,1);for(let i=0;i<N;i++){const v=this.vAtS(i*DS);roll[i]+=clamp(cur[i]*v*v/G*0.92,-0.62,0.62)*reach[i]}}
    // ---- integrate
    let P=[0,0,0],pq=null;const T3=[];
    for(let i=0;i<N;i++){let q=qmul(qmul(qmul(qax(0,1,0,yaw[i]),qax(1,0,0,pit[i])),qax(0,1,0,-bet[i])),qax(0,0,1,roll[i]));if(pq&&q[0]*pq[0]+q[1]*pq[1]+q[2]*pq[2]+q[3]*pq[3]<0)q=q.map(v=>-v);pq=q;
      const t=qrot(q,[0,0,-1]);T3.push(t);this.pos.set([P[0],P[1],P[2],0],i*4);this.quat.set(q,i*4);P=[P[0]+t[0]*DS,P[1]+t[1]*DS,P[2]+t[2]*DS]}
    this.ku=new Float32Array(N);for(let i=1;i<N-1;i++){const u=qrot([...this.quat.subarray(i*4,i*4+4)],[0,1,0]);this.ku[i]=((T3[i+1][0]-T3[i-1][0])*u[0]+(T3[i+1][1]-T3[i-1][1])*u[1]+(T3[i+1][2]-T3[i-1][2])*u[2])/(2*DS)}
    for(let i=0;i<N;i++){const s=i*DS;this.shape.set([dep[i]*reach[i]+0.6*(1-reach[i]),14.5,reach[i],0.75+0.35*Math.sin(s*0.009)],i*4)}
    // ---- kickers: a curved ramp up to a lip that sits exactly on the beat, then a soft hump to come down on
    for(const m of moves){if(m.type!=='kick')continue;const v=this.v(m.t),sL=this.s(m.t),A=m.air*B,vy=Math.max(2.5,(G*A*A/2*0.86-m.h)/A),Lr=clamp(2*m.h*v/vy,12,46),sE=this.s(m.t+A);m.s=sL;m.vy=vy;m.Lr=Lr;
      // the lines differ: one side gets the taller lip, the other a mellower one
      const big=r()<0.5?-1:1,f=LANES.map(x=>1+0.20*big*x/12);m.big=big;
      for(let i=Math.max(0,Math.floor(sL-Lr));i<Math.min(N,sL+9);i++){const u=(i-(sL-Lr))/Lr,e=u<=1?u*u*(0.85+0.15*u):0,back=i>sL?m.h*(1-smooth(sL,sL+7,i)):0;for(let l=0;l<4;l++){const y=u<=1?m.h*e:back;this.kick[i*4+l]=Math.max(this.kick[i*4+l],y*f[l])}}
      const H=0.7+0.45*m.air;for(let i=Math.max(0,Math.floor(sE-20));i<Math.min(N,sE+26);i++){const y=H*(i<sE-3?smooth(sE-20,sE-3,i):1-smooth(sE-3,sE+26,i));for(let l=0;l<4;l++)this.kick[i*4+l]+=y*(1-reach[i]>0.5?0:1)}}
    // the crest of a drop: the hill simply ends
    this.bumps=[];
    // little rollers on the outer lines between kickers: pump track
    {let s=120;while(s<N-200){const i0=Math.floor(s),L=22+r()*10,l=r()<0.5?0:3;let free=true;for(let i=i0-10;i<i0+L*3+10;i++)if((this.kick[i*4+l]||0)>0.02||reach[clamp(i,0,N-1)]<0.98){free=false;break}
      if(free)for(let i=i0;i<i0+L*3;i++)this.kick[i*4+l]+=1.15*Math.sin(Math.PI*((i-i0)%L)/L)**2;s+=L*3+40+r()*90}}
  }
  // song time → metres / speed, and back
  s(t){const i=clamp((t-this.tA)*120,0,this.nT-1.001),j=Math.floor(i);return this.S[j]+(this.S[j+1]-this.S[j])*(i-j)}
  v(t){return this.V[clamp(Math.round((t-this.tA)*120),0,this.nT-1)]}
  t(s){let a=0,b=this.nT-1;while(b-a>1){const m=(a+b)>>1;if(this.S[m]<=s)a=m;else b=m}return this.tA+(a+(s-this.S[a])/((this.S[b]-this.S[a])||1))/120}
  vAtS(s){return this.v(this.t(s))}
  get4(A,s,o){s=clamp(s/DS,0,this.N-1.001);const i=Math.floor(s),f=s-i;for(let k=0;k<4;k++)o[k]=A[i*4+k]+(A[i*4+4+k]-A[i*4+k])*f;return o}
  frame(s,o={}){const p=this.get4(this.pos,s,[0,0,0,0]),q=this.get4(this.quat,s,[0,0,0,0]),l=Math.hypot(...q);for(let k=0;k<4;k++)q[k]/=l;o.p=p;o.q=q;o.R=qrot(q,[1,0,0]);o.U=qrot(q,[0,1,0]);o.T=qrot(q,[0,0,-1]);return o}
  kuAt(s){const i=clamp(Math.round(s),0,this.N-1);return this.ku[i]}
  // ground height in the corridor (the same formula runs in the shaders)
  ground(s,x){const sh=this.get4(this.shape,s,this._a||(this._a=[0,0,0,0])),k=this.get4(this.kick,s,this._b||(this._b=[0,0,0,0]));const a=Math.abs(x),u=Math.min(a/sh[1],1.5);
    const t=clamp((x+12)/8,0,2.999),i=Math.floor(t),f=smooth(0,1,t-i);return sh[0]*u*u+lerp(k[i],k[i+1],f)*(1-smooth(14,22,a))}
}

// ---- vertical motion: gravity, the rail's own curve, and landings that fall on the beat
export class Body{
  constructor(c){this.c=c;this.h=0;this.vh=0;this.air=false;this.gk=1;this.airT=0;this.landIn=0;this.ev=null;this.prevG=null}
  kickNear(t){const M=this.c.kicks||(this.c.kicks=this.c.moves.filter(m=>m.type==='kick'));for(const m of M)if(t>m.t-0.22&&t<m.t+0.05)return m;return null}
  acc(t,s,v){const f=this.c.frame(s,this._f||(this._f={}));return-(G*f.U[1]+v*v*this.c.kuAt(s))}
  launch(t,x,vy,beats){ // choose how strongly gravity pulls so the paws touch down exactly on a beat
    const c=this.c,B=c.song.beat,g=G;const fly=(k,max=5)=>{let h=this.h,v=vy,q=t;const d=1/120;while(q<t+max){const s=c.s(q),V=c.v(q);v+=this.eff(q,s,V)*k*d;h+=v*d;q+=d;if(v<0&&h<=c.ground(c.s(q),x))return q-t}return max};
    const t1=fly(1);let tgt;if(beats)tgt=t+beats*B;else{const u=(t+t1-c.song.t0)/B;tgt=c.song.t0+Math.max(Math.ceil((t+0.12-c.song.t0)/B*2)/2,Math.round(u*(t1<1.2*B?2:1))/(t1<1.2*B?2:1))*B}
    let a=0.35,b=3;const want=tgt-t;for(let i=0;i<16;i++){const m=(a+b)/2;if(fly(m)>want)a=m;else b=m}
    this.gk=(a+b)/2;this.vh=vy;this.air=true;this.airT=0;this.tL=tgt;this.t0=t;this.ev='launch'}
  // a well-timed leap: thrown higher, still landing on the same beat
  boost(t,x,f){const left=this.tL-t;if(left<.15)return;this.vh=this.vh*f+1.5;const c=this.c;const fly=k=>{let h=this.h,v=this.vh,q=t;const d=1/120;while(q<t+5){const s=c.s(q),V=c.v(q);v+=this.eff(q,s,V)*k*d;h+=v*d;q+=d;if(v<0&&h<=c.ground(c.s(q),x))return q-t}return 5};let a=.35,b=4;for(let i=0;i<14;i++){const m=(a+b)/2;if(fly(m)>left)a=m;else b=m}this.gk=(a+b)/2}
  eff(t,s,v){return Math.min(-7,this.acc(t,s,v))}      // the pull relative to the rail; never lets the rabbit drift away from a loop
  step(t,dt,x){const c=this.c,s=c.s(t),v=c.v(t),g=c.ground(s,x);this.ev=null;
    if(this.air){const a=this.eff(t,s,v)*this.gk;this.vh+=a*dt;this.h+=this.vh*dt;this.airT+=dt;if(this.airT<=.25&&this.h<g)this.h=g;
      if(this.h<=g&&(this.vh<0||this.airT>0.25)){this.impact=clamp(-this.vh/16+this.airT*0.25,0.2,1.6);this.h=g;this.air=false;this.ev='land';this.vh=0;this.prevG=g}
      return}
    const vg=this.prevG===null?0:(g-this.prevG)/dt;
    // does the ground fall away faster than the rabbit would?
    const la=0.14,hg=c.ground(c.s(t+la),x),hf=this.h+this.vh*la+0.5*this.eff(t,s,v)*la*la;
    const m=this.kickNear(t);
    if(this.prevG!==null&&((m&&m!==this.used&&t>=m.t-0.02)||(!m&&hf-hg>0.55&&this.vh>1))){if(m){this.used=m;this.launch(t,x,Math.max(this.vh,m.vy),m.air+(m.t-t)/c.song.beat)}else this.launch(t,x,this.vh);return}
    this.vh=lerp(this.vh,clamp(vg,-30,40),1-Math.exp(-dt/0.02));this.h=g;this.prevG=g}
}
