// The course: a roller coaster of cloud drawn by the song. Everything is measured along a rail:
// s = metres along it, x = metres to the right, h = metres above it.
import{lerp,clamp,smooth,rng}from'./song.js';
export const DS=1,TW=1024,G=34,LANES=[-12,-4,4,12];
const SPEED={intro:46,verse:60,build:66,drop:88,drop2:96,break:54,outro:72};

// what happens where. One long run down the sky: rollers, canyons, ridges, and leaps over nothing with a handful of stars in the middle of them.
export function planMoves(song){
  const B=song.beat,bar=4*B,T=(b,q=0)=>song.t0+b*bar+q*B,M=[],r=rng(11);let side=1,n4=0;const quick=bar<2.15;
  // how high a flight of a given length goes (metres) — long ones hang
  const apex=a=>4.0*Math.pow(a*B,1.32);
  const kick=(b,q,air,o={})=>M.push({type:'kick',t:T(b,q),air,h:o.h??clamp(1.5+air*B*2.1,1.8,7.5),apex:(o.k||1)*apex(air),...o});
  const turn=(b,q,n,a)=>M.push({type:'turn',t:T(b,q),e:T(b,q+n),a:a*side});
  const set=(type,b,q,v)=>M.push({type,t:T(b,q),v});
  const fig=(b,q0,q1,n,s,o={})=>M.push({type:'fig',t:T(b,q0),e:T(b,q1),n,s,...o});
  // small lights on the ground, laid in a curve to swing along
  const beads=(b,q0,q1,amp,turns=.5,lim=9.5)=>M.push({type:'beads',t:T(b,q0),e:T(b,q1),amp:amp*side,turns,ph:0,x0:0,lim});
  const S={
    // rollers down the hill, a line of lights to swing along, one small hop
    run(b,f){set('wall',b,0,[15,.85]);set('pipe',b,0,3.2);set('pitch',b,0,-9*f);side=-side;turn(b,0,4,16);beads(b,.25,1.75,6.5,.5);kick(b,2,1);side=-side;beads(b,3,3.75,5,.4);side=-side},
    hop(b,f){set('wall',b,0,[14,1.1]);set('pipe',b,0,3.4);set('pitch',b,0,-7*f);kick(b,0,2);fig(b,.5,1.5,3,.50);set('pitch',b,.6,-19*f);set('pitch',b,2.2,-6*f);side=-side;turn(b,1,3,20)},
    // a canyon of cloud: swing from wall to wall
    canyon(b,f){set('wall',b,0,[11.5,1.75]);set('pipe',b,0,6.4);set('pitch',b,0,-12*f);side=-side;turn(b,0,2,40);side=-side;turn(b,2,2,36);beads(b,.25,3.5,9.2,1.0,9.6);
      {const sn=(song.events?.snare||[]).filter(q=>q[0]>T(b,.2)&&q[0]<T(b,3.9)&&q[1]>.5).map(q=>q[0]);for(const t of sn.length>1&&sn.length<7?sn:[T(b,1),T(b,2),T(b,3)])M.push({type:'arch',t})}},
    // the land ends. The other side is far below, and there are stars in between
    leap(b,f,n=4,air=3){set('wall',b,0,[16,.9]);set('pipe',b,0,2.6);set('pitch',b,-1,-2);kick(b,0,air,{gap:true});fig(b,.5,2,n,.85);set('pitch',b,.4,-25*f);set('pitch',b,air-.8,-9*f);side=-side;turn(b,.5,air,22)},
    // a road along the top of a ridge, with nothing on either side
    ridge(b,f){set('wall',b,0,[14,.8]);set('pipe',b,0,.8);set('ridge',b,0,.20);set('ridge',b,4,1);set('pitch',b,0,-6*f);side=-side;turn(b,0,4,30);beads(b,.25,1,3.5,.3,6);kick(b,1.5,1.5);fig(b,2,3,3,.6)},
    // a leap into a long pipe of light, out of its far end, and down
    tube(b,f,n=2){const air=n*4-.5;set('wall',b,0,[17,.9]);set('pipe',b,0,2.4);set('pitch',b,-1,-2);kick(b,0,air,{gap:true,k:clamp(4.6/(air*B),.55,1)});M.push({type:'tube',t:T(b,1),e:T(b,air-2.0)});set('pitch',b,.6,-17*f);set('pitch',b,air-1.2,-7*f);side=-side;turn(b,1,air-2,46)}};
  const phrase={a:['leap','canyon','tube','','hop','leap','run','leap'],b:['leap','ridge','leap','canyon','tube','','leap','hop'],d:['canyon','leap','tube','','leap','hop','leap','run','leap','canyon','leap','ridge'],q:['run','leap','canyon','hop','tube','','run','leap']};
  const play=(seq,from,to,f,j=0)=>{for(let i=from;i<to;i++,j++){let k=seq[j%seq.length];if(!k)k='run';if(k==='tube'){const nb=quick?3:2;if(i+nb<=to){S.tube(i,f,nb);i+=nb-1;j++;continue}k='hop'}S[k](i,f)}};
  let drops=0;
  song.sections.forEach((s,si)=>{const n=s.to-s.from,a=s.from;const k=s.kind==='drop2'?'drop':s.kind;
    if(k==='intro'){for(let i=0;i<n;i++)i%2?S.hop(a+i,.9):S.run(a+i,.8)}
    else if(k==='verse')play(quick?phrase.q:phrase[n4++%2?'b':'a'],a,a+n,1);
    else if(k==='build'){for(let i=0;i<n;i++){set('wall',a+i,0,[14,1]);set('pipe',a+i,0,2.4);set('pitch',a+i,0,lerp(-4,9,i/Math.max(1,n-1)));if(i<n-1){if(i%2){kick(a+i,0,1.5);fig(a+i,.5,2,quick?3:4,.7)}else{side=-side;beads(a+i,.25,3.5,7,.9);kick(a+i,2,1)}}else beads(a+i,.25,2.25,5,.5)}if(n>=3)set('ridge',a+n-1,0,.24);if(n>=3)set('ridge',a+n,0,1)}
    else if(k==='drop'){drops++;const big=song.sections[si-1]?.kind==='build'||drops===1;let i=0;if(big){const air=Math.min(6,4.2/B);set('wall',a,0,[17,1.0]);set('pipe',a,0,2.4);kick(a,0,air,{gap:true,k:1.15,h:7.5});fig(a,1,Math.min(air-2,4),6,1,{big:true,shape:drops%2?'ring':'zig'});set('pitch',a,.4,-34);set('pitch',a,air-1,-12);set('pitch',a,air+1,-9);i=Math.ceil(air/4)}
      play(quick?phrase.q:phrase.d,a+i,a+n,1.15,(drops-1)*4)}
    else if(k==='break'){for(let i=0;i<n;i+=2){if(i+1<n){if(i%4===0&&!quick)S.tube(a+i,.8,2);else{const air=Math.min(6,4.4/B);set('wall',a+i,0,[17,.7]);set('pipe',a+i,0,2);set('pitch',a+i,-.5,0);kick(a+i,0,air,{gap:true,k:.95});fig(a+i,1,Math.min(air-2,4),5,1,{big:true});set('pitch',a+i,.5,-15);set('pitch',a+i,air-1,-4);side=-side;turn(a+i,0,7,40)}}else S.hop(a+i,.8)}}
    else{for(let i=0;i<n;i++)i%2?S.hop(a+i,.8):S.run(a+i,.7)}
  });
  // no two launches on top of each other; the very last one flies into the record
  const E=song.dur-(song.tail||3.2),end0=T(Math.round((E-song.t0)/B/1)/4);let end=-9;
  const ks=M.filter(m=>m.type==='kick').sort((p,q)=>p.t-q.t);for(const m of ks){if(m.t<end+.42*B||m.t+m.air*B>end0-.4*B)m.dead=true;else end=m.t+m.air*B}
  M.push({type:'kick',t:end0,air:Math.ceil((song.dur-end0+3)/B),h:7,apex:46,gap:true,final:true});M.push({type:'pitch',t:end0-1.5*B,v:4},{type:'pitch',t:end0+.3,v:2},{type:'pipe',t:end0-3*B,v:2},{type:'wall',t:end0-3*B,v:[16,.8]},{type:'ridge',t:end0-3*B,v:1});
  // the things to catch never crowd each other either
  {let e=song.t0+.6;for(const m of M.filter(m=>m.type==='fig'||m.type==='tube').sort((p,q)=>p.t-q.t)){if(m.t<e||m.e>end0-1.1)m.dead=true;else e=m.e+(m.type==='tube'?1.1:.85)}
    const F=M.filter(m=>!m.dead&&(m.type==='fig'||m.type==='tube'));for(const m of M)if(m.type==='beads'){for(const f of F){if(m.t<f.t&&m.e>f.t-.12)m.e=f.t-.12;if(m.t>=f.t&&m.t<f.e+1.0)m.t=f.e+1.0}if(m.e-m.t<.45||m.e>end0-.3||m.t<song.t0)m.dead=true}}
  return M.filter(m=>!m.dead&&(m.t<end0+1||m.final)).sort((p,q)=>p.t-q.t);
}

// which country each part of the song runs through: green meadow, blossoming trees, golden autumn. A build already leads into the land of its drop.
export function landsOf(song){let v=0,d=0;const S=song.sections,drop=()=>['bloom','gold'][d%2],L=S.map((s,i)=>{const k=s.kind.replace(/\d/,'');if(k==='verse')return['meadow','bloom','gold','meadow'][v++%4];if(k==='drop')return[drop(),d++][0];if(k==='build')return S[i+1]&&S[i+1].kind.startsWith('drop')?drop():'meadow';if(k==='break')return'dusk';if(k==='outro')return'bloom';return'meadow'});return L}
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
    this.pos=new Float32Array(sz);this.quat=new Float32Array(sz);this.shape=new Float32Array(sz);this.bio=new Float32Array(sz);this.kick=new Float32Array(sz);
    // ---- control curves
    const pit=new Float64Array(N),yaw=new Float64Array(N),roll=new Float64Array(N),bet=new Float64Array(N),dep=new Float64Array(N),reach=new Float64Array(N).fill(1);
    const D=Math.PI/180;
    const keys=(type,f,init)=>{const K=moves.filter(m=>m.type===type).map(m=>[this.s(m.t),f(m.v)]).sort((a,b)=>a[0]-b[0]);const o=new Float64Array(N);let j=0,v=K.length?K[0][1]:init;for(let i=0;i<N;i++){while(j<K.length&&K[j][0]<=i*DS){v=K[j][1];j++}o[i]=v}return o};
    const soften=(a,m,pp=2)=>{for(let p=0;p<pp;p++){let v=a[0];const k=1-Math.exp(-DS/m);for(let i=0;i<N;i++){v+=(a[i]-v)*k;a[i]=v}v=a[N-1];for(let i=N-1;i>=0;i--){v+=(a[i]-v)*k;a[i]=v}}return a};
    pit.set(soften(keys('pitch',v=>v*D,-6*D),22));dep.set(soften(keys('pipe',v=>v,2.5),16));const wid=soften(keys('wall',v=>v[0],15),16),rou=soften(keys('wall',v=>v[1],.9),20);reach.set(soften(keys('ridge',v=>v,1),20));
    // long swells underneath, so the horizon never lies still
    for(let i=0;i<N;i++){const s=i*DS;pit[i]+=(1.6*Math.sin(s*0.0125)+1.2*Math.sin(s*0.0081+1)+.9*Math.sin(s*0.027+2))*D;yaw[i]+=(6*Math.sin(s*0.0036)+3*Math.sin(s*0.0067+2))*D}
    for(const m of moves)if(m.type==='turn'){const a=this.s(m.t),b=this.s(m.e);for(let i=Math.floor(a);i<N;i++)yaw[i]-=m.a*D*smooth(a,b,i)}
    // lean into turns
    {const cur=new Float64Array(N);for(let i=1;i<N-1;i++)cur[i]=(yaw[i+1]-yaw[i-1])/(2*DS);soften(cur,9,1);for(let i=0;i<N;i++){const v=this.vAtS(i*DS);roll[i]+=clamp(cur[i]*v*v/G*.55,-.52,.52)}soften(roll,34,2)}
    // ---- integrate
    let P=[0,0,0],pq=null;const T3=[];
    for(let i=0;i<N;i++){let q=qmul(qmul(qmul(qax(0,1,0,yaw[i]),qax(1,0,0,pit[i])),qax(0,1,0,-bet[i])),qax(0,0,1,roll[i]));if(pq&&q[0]*pq[0]+q[1]*pq[1]+q[2]*pq[2]+q[3]*pq[3]<0)q=q.map(v=>-v);pq=q;
      const t=qrot(q,[0,0,-1]);T3.push(t);this.pos.set([P[0],P[1],P[2],0],i*4);this.quat.set(q,i*4);P=[P[0]+t[0]*DS,P[1]+t[1]*DS,P[2]+t[2]*DS]}
    this.ku=new Float32Array(N);for(let i=1;i<N-1;i++){const u=qrot([...this.quat.subarray(i*4,i*4+4)],[0,1,0]);this.ku[i]=((T3[i+1][0]-T3[i-1][0])*u[0]+(T3[i+1][1]-T3[i-1][1])*u[1]+(T3[i+1][2]-T3[i-1][2])*u[2])/(2*DS)}
    for(let i=0;i<N;i++){const s=i*DS;this.shape.set([dep[i],wid[i],reach[i],rou[i]*(1+.25*Math.sin(s*.011))],i*4)}
    // ---- the country: how much blossom, how much autumn, and on each side mountains that rise or land that falls away into the clouds
    {const L=this.lands=landsOf(song),bl=new Float64Array(N),go=new Float64Array(N),mL=new Float64Array(N),mR=new Float64Array(N);const edge=song.sections.map(s=>this.s(song.t0+s.from*4*B-.6));for(let i=0,j=0;i<N;i++){while(j<edge.length-1&&edge[j+1]<=i)j++;bl[i]=L[j]==='bloom'?1:0;go[i]=L[j]==='gold'?1:0;const s=i*DS;mL[i]=.30+.85*Math.sin(s*.0041+.4)+.35*Math.sin(s*.0113);mR[i]=.30+.85*Math.sin(s*.0037+3.4)+.35*Math.sin(s*.0127+2)}
      for(const m of moves){if(m.type==='wall'&&m.v[1]>1.5){const a=this.s(m.t),b=this.s(m.t+4*B);for(let i=Math.floor(a);i<Math.min(N,b);i++){mL[i]=Math.max(mL[i],1.0);mR[i]=Math.max(mR[i],.9)}}}
      soften(bl,34);soften(go,34);soften(mL,40);soften(mR,40);for(let i=0;i<N;i++)this.bio.set([bl[i],go[i],clamp(mL[i],-1,1.2),clamp(mR[i],-1,1.2)],i*4)}
    // ---- kickers: a curved ramp up to a lip that sits exactly on the beat, then a soft hump to come down on
    this.kicks=moves.filter(m=>m.type==='kick');this.gaps=[];
    for(const m of this.kicks){const v=this.v(m.t),sL=this.s(m.t),A=m.air*B,vy=4*Math.max(1.2,m.apex-m.h*.5)/A,Lr=clamp(1.7*m.h*v/vy,20,85),sE=this.s(m.t+A);m.s=sL;m.vy=m.final?44:vy;m.Lr=Lr;m.sE=sE;
      const big=r()<.5?-1:1,f=LANES.map(x=>1+.14*big*x/12);m.big=big;
      for(let i=Math.max(0,Math.floor(sL-Lr));i<Math.min(N,sL+14);i++){const u=(i-(sL-Lr))/Lr,e=u<=1?u*u*(.8+.2*u):0,back=i>sL?m.h*(1-smooth(sL,sL+11,i)):0;for(let l=0;l<4;l++)this.kick[i*4+l]=Math.max(this.kick[i*4+l],(u<=1?m.h*e:back)*f[l])}
      if(!m.final){const H=.5+.6*A,L0=clamp(v*.28,10,30),L1=clamp(v*.5,16,48);for(let i=Math.max(0,Math.floor(sE-L0));i<Math.min(N,sE+L1);i++){const y=H*(i<sE-2?smooth(sE-L0,sE-2,i):1-smooth(sE-2,sE+L1,i));for(let l=0;l<4;l++)this.kick[i*4+l]+=y}}
      // the land falls away between the lip and the far side
      if(m.gap){const a=sL+4,b=m.final?N+99:sE-v*.10-6;if(b-a>30){this.gaps.push([a,b]);for(let i=Math.max(0,Math.floor(a));i<Math.min(N,b);i++){const q=Math.min(smooth(a,a+16,i),1-smooth(b-16,b,i));this.pos[i*4+3]=Math.max(this.pos[i*4+3],115*q)}}}}
    // the crest of a drop: the hill simply ends
    this.bumps=[];
    // little rollers on the outer lines between kickers: pump track
    {let s=120;while(s<N-200){const i0=Math.floor(s),L=22+r()*10,l=r()<0.5?0:3;let free=true;for(let i=i0-10;i<i0+L*3+10;i++)if((this.kick[i*4+l]||0)>0.02||reach[clamp(i,0,N-1)]<.9||this.pos[clamp(i,0,N-1)*4+3]>0){free=false;break}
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
    const t=clamp((x+12)/8,0,2.999),i=Math.floor(t),f=smooth(0,1,t-i);return sh[0]*u*u+lerp(k[i],k[i+1],f)*(1-smooth(14,22,a))-this.gapAt(s)}
  gapAt(s){s=clamp(s/DS,0,this.N-1.001);const i=Math.floor(s);return this.pos[i*4+3]+(this.pos[i*4+7]-this.pos[i*4+3])*(s-i)}
}

// ---- vertical motion: gravity, the rail's own curve, and landings that fall on the beat
export class Body{
  constructor(c){this.c=c;this.h=0;this.vh=0;this.air=false;this.gk=1;this.airT=0;this.landIn=0;this.ev=null;this.prevG=null}
  kickNear(t){for(const m of this.c.kicks)if(t>m.t-.10&&t<m.t+.06)return m;return null}
  acc(t,s,v){const f=this.c.frame(s,this._f||(this._f={}));return-(G*f.U[1]+v*v*this.c.kuAt(s))}
  launch(t,x,vy,beats){ // choose how strongly gravity pulls so the paws touch down exactly on a beat
    const c=this.c,B=c.song.beat,g=G;const fly=(k,max=9)=>{let h=this.h,v=vy,q=t;const d=1/120;while(q<t+max){const s=c.s(q),V=c.v(q);v+=this.eff(q,s,V)*k*d;h+=v*d;q+=d;if(v<0&&h<=c.ground(c.s(q),x))return q-t}return max};
    const t1=beats?0:fly(1);let tgt;if(beats)tgt=t+beats*B;else{const u=(t+t1-c.song.t0)/B;tgt=c.song.t0+Math.max(Math.ceil((t+0.12-c.song.t0)/B*2)/2,Math.round(u*(t1<1.2*B?2:1))/(t1<1.2*B?2:1))*B}
    let a=0.06,b=5;const want=tgt-t;for(let i=0;i<16;i++){const m=(a+b)/2;if(fly(m)>want)a=m;else b=m}
    this.gk=(a+b)/2;this.vh=vy;this.air=true;this.airT=0;this.tL=tgt;this.t0=t;this.ev='launch'}
  eff(t,s,v){return Math.min(-7,this.acc(t,s,v))}      // the pull relative to the rail; never lets the rabbit drift away from a loop
  step(t,dt,x){const c=this.c,s=c.s(t),v=c.v(t),g=c.ground(s,x);this.ev=null;
    if(this.air){const a=this.eff(t,s,v)*this.gk;this.vh+=a*dt;this.h+=this.vh*dt;this.airT+=dt;if(this.airT<=.25&&this.h<g)this.h=g;
      if(this.h<=g&&(this.vh<0||this.airT>0.25)){this.impact=clamp(-this.vh/16+this.airT*0.25,0.2,1.6);this.h=g;this.air=false;this.ev='land';this.vh=0;this.prevG=g}
      return}
    const vg=this.prevG===null?0:(g-this.prevG)/dt;
    // does the ground fall away faster than the rabbit would?
    const la=.2,hg=c.ground(c.s(t+la),x),hf=this.h+this.vh*la+0.5*this.eff(t,s,v)*la*la;
    const m=this.kickNear(t);
    if(this.prevG!==null&&((m&&m!==this.used&&t>=m.t-0.02)||(!m&&hf-hg>1.0&&this.vh>1&&!c.kicks.some(k=>k.t>t&&k.t<t+.45)))){if(m){this.used=m;this.kick=m;this.launch(t,x,m.vy,m.air+(m.t-t)/c.song.beat);if(m.final)this.gk=.42}else{this.kick=null;this.launch(t,x,this.vh)}return}
    this.vh=lerp(this.vh,clamp(vg,-30,40),1-Math.exp(-dt/0.02));this.h=g;this.prevG=g}
}
