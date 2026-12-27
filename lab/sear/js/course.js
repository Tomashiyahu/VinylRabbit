// The course: the song, turned into land. Everything is measured along a rail:
// s = metres along it, x = metres to the right, h = metres above it.
import{lerp,clamp,smooth,rng,shapeOf}from'./song.js';
export const DS=1,TW=1024,G=34,LANES=[-12,-4,4,12];
const D=Math.PI/180;

// What happens where, and why: loud is fast and steep, quiet is slow and level. A build is a climb that narrows to a ridge. Where the song holds its breath the land
// goes still, and where it strikes the land drops away. Verses swing between leaps, canyons and walls; every chorus runs over the same shapes as the one before it, bigger.
export function planMoves(song){
  const B=song.beat,bar=4*B,T=(b,q=0)=>song.t0+b*bar+q*B,M=[],F=[],W=[],{bars}=shapeOf(song);let side=1;const E=b=>bars[clamp(b,0,bars.length-1)].e;
  const set=(type,b,q,v)=>M.push({type,t:T(b,q),v}),turn=(b,q,n,a)=>M.push({type:'turn',t:T(b,q),e:T(b,q+n),a});
  // how high a flight of a given length goes: long ones hang
  const leap=(b,q,air,o={})=>{const H=(o.k||1)*4.1*Math.pow(air*B,1.28);F.push({t:T(b,q),e:T(b,q+air),air,H,h:clamp(1.4+air*B*1.9,1.8,6.5),gap:!!o.gap,slam:!!o.slam,big:!!o.big});if(o.gap){set('pitch',b,q+.4,(o.dive??-22)-6*E(b));set('pitch',b,q+air-.9,-9)}};
  const wall=(b,n,a=64)=>{side=-side;W.push({t:T(b,.1),e:T(b,n*4-.35),side,a:a*D});M.push({type:'turn',t:T(b,0),e:T(b,n*4-.3),a:side*(34+20*n)});set('pipe',b,0,1.2);set('wall',b,0,[17,.6]);set('pitch',b,0,-5-5*E(b));set('pipe',b+n,0,2.8)};
  const roll=(b,f=1)=>{const e=E(b);set('pitch',b,0,-6-8*e-2.2*f*(.5+e));set('pitch',b,2,-6-8*e+2.4*f*(.5+e))};      // one long wave to a bar: down into its first beat, up out of its third
  const S={
    flow(b){set('wall',b,0,[15,.9]);set('pipe',b,0,3.0);roll(b);side=-side;turn(b,0,4,side*(14+16*E(b)))},
    canyon(b){set('wall',b,0,[11,1.75]);set('pipe',b,0,6.4);roll(b,.6);side=-side;turn(b,0,2,side*40);turn(b,2,2,-side*38)},
    hop(b){S.flow(b);leap(b,0,2)},
    bound(b){S.flow(b);leap(b,2,1.5)},
    hops(b){S.flow(b);leap(b,0,1.5);leap(b,2.5,1.5,{k:.9})},
    leap(b,air=3,o={}){set('wall',b,0,[16,.9]);set('pipe',b,0,2.4);set('pitch',b,-1,-2);side=-side;turn(b,.5,air,side*22);leap(b,0,air,{gap:true,slam:E(b)>.6&&bars[b]?.k==='drop',...o})},
    wall2(b){wall(b,2,64)},wall1(b){wall(b,1,66)}};
  // four bars at a time
  const PH={intro:[['flow'],['hop'],['flow'],['leap',3]],
    verse:[[['leap',2],['bound'],['wall2'],0],[['leap',3],['canyon'],['hop'],['bound']],[['hop'],['canyon'],['wall2'],0],[['leap',3],['bound'],['hop'],['canyon']]],
    drop:[[['leap',3],['bound'],['hops'],['wall1']],[['leap',3],['bound'],['leap',4,{slam:true,big:true,k:1.05}],['bound']],[['hops'],['leap',3],['wall2'],0],[['leap',4,{slam:true,big:true}],['bound'],['leap',3],['hops']]]};
  let nv=0;
  song.sections.forEach((s,si)=>{const a=s.from,n=s.to-s.from,k=s.kind.replace(/\d/,'');const run=(L,b0)=>{for(let i=b0;i<n;){const b=a+i,q=bars[b];if(!q)return;
        if(q.hush){still(b);i++;continue}
        if(q.hit&&i&&bars[b-1].hush){S.leap(b,4,{slam:true,big:true,k:1.1,dive:-28});i++;continue}
        const ph=L[Math.floor(i/4)%L.length],c=ph[i%4];if(!c){i++;continue}if(c[0]==='wall2'&&(i+2>n||bars[b+1]?.hush)){S.canyon(b);i++;continue}
        S[c[0]](b,...c.slice(1));i+=c[0]==='wall2'?2:1}};
    // the breath before a strike: level, narrow, almost nothing on it
    const still=b=>{set('wall',b,0,[13,.8]);set('pipe',b,0,.9);set('ridge',b,0,.2);set('ridge',b+1,-.2,1);set('pitch',b,0,3);set('pitch',b,3,1)};
    if(k==='intro')run([PH.intro],0);
    else if(k==='verse'){const j=nv++;run([0,1,2,3].map(i=>PH.verse[(i+j*2)%4]),0)}
    else if(k==='build'){for(let i=0;i<n;i++){const b=a+i,u=i/Math.max(1,n-1);if(bars[b].hush||i===n-1&&n>1){still(b);set('pitch',b,0,9);continue}set('wall',b,0,[14,1]);set('pipe',b,0,lerp(3,1.2,u));set('pitch',b,0,lerp(2,15,u));side=-side;turn(b,0,4,side*18);if(i%2===0)leap(b,0,lerp(2,1.5,u),{k:.85});else if(i)leap(b,2,1.5,{k:.8})}}
    else if(k==='drop'){const air=Math.min(6,Math.max(4,Math.round(4.4/B)));set('wall',a,0,[17,1]);set('pipe',a,0,2.4);leap(a,0,air,{gap:true,slam:true,big:true,k:1.12,dive:-36});set('pitch',a,air+1,-12);run(PH.drop.map(p=>p),Math.ceil(air/4+.01))}
    else if(k==='break'){for(let i=0;i<n;i+=2){const b=a+i,air=Math.min(6,Math.round(4.6/B));if(i+1<n&&!bars[b+1].hush&&i%4===0){set('wall',b,0,[17,.7]);set('pipe',b,0,2);set('pitch',b,-.5,0);side=-side;turn(b,0,7,side*36);leap(b,0,air,{gap:true,big:true,k:.95,dive:-9});set('pitch',b,air-1,-4)}else for(let j=0;j<2&&i+j<n;j++)bars[b+j].hush?still(b+j):S.flow(b+j)}}
    else run([[['hop'],['flow'],['leap',3],['flow']]],0)});
  // no two leaps on top of each other, none out of a wall; the very last one flies into the record
  const EN=song.dur-(song.tail||3.2),end0=T(Math.round(EN-song.t0>0?(EN-song.t0)/B:0)/4);let e=song.t0+.8*B;
  // the great leaps are placed first; small ones find room between them, so that no loud bar is without its jump
  for(const q of bars)if((q.k==='drop'||q.k==='verse'&&q.i%2===1)&&!q.hush){leap(q.b,2,1.5,{k:.9});leap(q.b,0,1.5,{k:.9})}
  // ascents: stairs of light that leave the ground and go up through three storeys of land, 24, 52 and 88 metres above the way. U = one step of it: about as long as a breath.
  // Lights climb during the even steps; land hangs beside the way from the end of its climb until the whole ascent is over
  const U=Math.max(1,Math.round(2.7/bar))*bar,RD=[],AS=[];{let z=1,last=-9,k=0;for(let b=4;b<bars.length;b++){const q=bars[b],t0=T(b);if(q.k==='intro'||q.k==='outro'||q.i%2)continue;if(t0<last+1.8*U)continue;let top=q.k==='drop'||k%3===2?3:2;if(t0+(2*top+2)*U>end0-bar)top=2;if(t0+6*U>end0-bar)break;
      z=-z;const A={t0,U,top,side:z,te:t0+(2*top+2)*U,X:[0,z*9,-z*15,z*3],Y:[0,24,52,88],roads:[null]};for(let j=1;j<=top;j++){const e=j===top?2*top+1:2*top,r={tier:j,A,ta:t0+(2*j-1)*U,tb:t0+e*U,x:A.X[j],w:[0,5.6,6.4,7.4][j],H:A.Y[j]};r.t0=r.ta-.12;r.t1=r.tb+.12;A.roads.push(r);RD.push(r)}
      AS.push(A);last=A.te;k++}
    for(let i=W.length-1;i>=0;i--)if(AS.some(A=>W[i].t<A.te&&W[i].e>A.t0-bar))W.splice(i,1)}
  const fl=[],rk=f=>f.air+(f.slam?3:0)+(f.gap?1:0);for(const f of F.sort((p,q)=>rk(q)-rk(p)||p.t-q.t)){if(f.t<e||f.e>end0-1.2*B||f.H>10&&AS.some(A=>f.e>A.t0-.2*bar&&f.t<A.te+.5*bar)||AS.some(A=>f.e>A.t0-.6*B&&f.t<A.t0+.8*U)||W.some(w=>f.t>w.t-.4*B&&f.t<w.e+.5*B||f.e>w.t-.6*B&&f.e<w.e)||fl.some(g=>f.t<g.e+1.3*B&&g.t<f.e+1.3*B))continue;fl.push(f)}fl.sort((p,q)=>p.t-q.t);
  fl.push({t:end0,e:end0+2*(song.dur-end0)+2,air:9,H:74,h:7,gap:true,final:true});
  M.push({type:'pitch',t:end0-1.5*B,v:4},{type:'pitch',t:end0+.3,v:2},{type:'pipe',t:end0-3*B,v:2},{type:'wall',t:end0-3*B,v:[16,.8]},{type:'ridge',t:end0-3*B,v:1});
  return{keys:M.filter(m=>m.t<end0+1).sort((p,q)=>p.t-q.t),flights:fl,walls:W.filter(w=>w.e<end0-2*B),end0,roads:RD,ascents:AS}}

// which country each bar of the song runs through. Verses walk through the quiet ones, every drop breaks into a bright one, a breath is always the night that glows.
// A build already leads into the land of its drop, and a long part crosses a border half way
export function landsOf(song){let v=0,d=0;const S=song.sections,VS=['lav','meadow','dune','bloom'],DR=['bloom','dune','snow','gold'],L=[];S.forEach((s,i)=>{const k=s.kind.replace(/\d/,''),n=s.to-s.from,half=n>=12?Math.round(n/8)*4:n;const at=q=>{if(k==='verse')return VS[(v+q)%4];if(k==='drop')return DR[(d+q)%4];if(k==='build')return S[i+1]&&S[i+1].kind.startsWith('drop')?DR[d%4]:VS[v%4];if(k==='break')return'glow';if(k==='outro')return'lav';return'meadow'};
    for(let b=0;b<n;b++)L[s.from+b]=at(b>=half?1:0);if(k==='verse')v+=n>half?2:1;if(k==='drop')d+=n>half?2:1});for(let b=0;b<song.bars;b++)L[b]=L[b]||L[b-1]||'meadow';return L}
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qax=(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]};
export const qrot=(q,v)=>{const[x,y,z,w]=q,[a,b,c]=v,ix=w*a+y*c-z*b,iy=w*b+z*a-x*c,iz=w*c+x*b-y*a,iw=-x*a-y*b-z*c;return[ix*w-iw*x-iy*z+iz*y,iy*w-iw*y-iz*x+ix*z,iz*w-iw*z-ix*y+iy*x]};

export class Course{
  constructor(song,plan){
    const moves=plan.keys;this.song=song;this.plan=plan;this.flights=plan.flights;this.walls=plan.walls;this.end0=plan.end0;this.roads=plan.roads;this.ascents=plan.ascents;const B=song.beat,r=rng(5),{bars}=shapeOf(song);
    // ---- progress: song time ↔ metres. Speed belongs to the section; it eases between sections.
    const LEAD=6,TAIL=9;this.tA=-LEAD;this.dtS=1/120;const n=Math.ceil((song.dur+LEAD+TAIL)*120)+2,V=new Float32Array(n),S=new Float64Array(n);
    const secT=t=>{const b=(t-song.t0)/(4*B);let s=song.sections[0];for(const q of song.sections)if(b>=q.from-0.001)s=q;return s};this.secT=secT;
    for(let i=0;i<n;i++){const b=(i/120-LEAD+.2*B-song.t0)/(4*B),q=bars[clamp(Math.floor(b),0,bars.length-1)];let v=lerp(58,116,Math.pow(q.e,1.1));if(q.k==='drop')v=Math.max(v,108)*(q.i<2?1.12:1);if(q.k==='build')v*=lerp(1,.80,q.i/Math.max(1,q.n-1));if(q.k==='break')v=Math.min(v,70);if(q.hush)v=56;V[i]=b<0?46:v}
    for(let pass=0;pass<2;pass++){let v=V[0];const k=1-Math.exp(-1/120/0.5);for(let i=0;i<n;i++){v+=(V[i]-v)*k;V[i]=v}v=V[n-1];for(let i=n-1;i>=0;i--){v+=(V[i]-v)*k;V[i]=v}}
    for(let i=1;i<n;i++)S[i]=S[i-1]+V[i]/120;this.V=V;this.S=S;this.nT=n;this.len=S[n-1];
    const N=this.N=Math.ceil(this.len/DS)+2;this.rows=Math.ceil(N/TW);const sz=TW*this.rows*4;
    this.pos=new Float32Array(sz);this.quat=new Float32Array(sz);this.shape=new Float32Array(sz);this.bio=new Float32Array(sz);this.bi2=new Float32Array(sz);this.kick=new Float32Array(sz);
    // ---- control curves
    const pit=new Float64Array(N),yaw=new Float64Array(N),roll=new Float64Array(N),bet=new Float64Array(N),dep=new Float64Array(N),reach=new Float64Array(N).fill(1);
    const keys=(type,f,init)=>{const K=moves.filter(m=>m.type===type).map(m=>[this.s(m.t),f(m.v)]).sort((a,b)=>a[0]-b[0]);const o=new Float64Array(N);let j=0,v=K.length?K[0][1]:init;for(let i=0;i<N;i++){while(j<K.length&&K[j][0]<=i*DS){v=K[j][1];j++}o[i]=v}return o};
    const soften=(a,m,pp=2)=>{for(let p=0;p<pp;p++){let v=a[0];const k=1-Math.exp(-DS/m);for(let i=0;i<N;i++){v+=(a[i]-v)*k;a[i]=v}v=a[N-1];for(let i=N-1;i>=0;i--){v+=(a[i]-v)*k;a[i]=v}}return a};
    pit.set(soften(keys('pitch',v=>v*D,-6*D),22));dep.set(soften(keys('pipe',v=>v,2.5),16));const wid=soften(keys('wall',v=>v[0],15),16),rou=soften(keys('wall',v=>v[1],.9),20);reach.set(soften(keys('ridge',v=>v,1),20));
    // long swells underneath, so the horizon never lies still
    for(let i=0;i<N;i++){const s=i*DS;pit[i]+=(1.6*Math.sin(s*0.0125)+1.2*Math.sin(s*0.0081+1)+.9*Math.sin(s*0.027+2))*D;yaw[i]+=(6*Math.sin(s*0.0036)+3*Math.sin(s*0.0067+2))*D}
    for(const m of moves)if(m.type==='turn'){const a=this.s(m.t),b=this.s(m.e);for(let i=Math.floor(a);i<N;i++)yaw[i]-=m.a*D*smooth(a,b,i)}
    // lean into turns, and stand the whole road on its side where the song asks for a wall
    {const cur=new Float64Array(N);for(let i=1;i<N-1;i++)cur[i]=(yaw[i+1]-yaw[i-1])/(2*DS);soften(cur,9,1);for(let i=0;i<N;i++){const v=this.vAtS(i*DS);roll[i]+=clamp(cur[i]*v*v/G*.55,-.52,.52)}soften(roll,34,2)}
    this.stand=new Float32Array(N);for(const w of this.walls){const a=this.s(w.t-.1*B),b=this.s(w.t+.95*B),c=this.s(w.e-.75*B),d=this.s(w.e+.25*B);for(let i=Math.max(0,Math.floor(a));i<Math.min(N,d);i++){const u=Math.min(smooth(a,b,i),1-smooth(c,d,i));roll[i]=lerp(roll[i],w.side*w.a,u);this.stand[i]=Math.max(this.stand[i],u)*1}}
    // ---- integrate
    let P=[0,0,0],pq=null;const T3=[];
    for(let i=0;i<N;i++){let q=qmul(qmul(qmul(qax(0,1,0,yaw[i]),qax(1,0,0,pit[i])),qax(0,1,0,-bet[i])),qax(0,0,1,roll[i]));if(pq&&q[0]*pq[0]+q[1]*pq[1]+q[2]*pq[2]+q[3]*pq[3]<0)q=q.map(v=>-v);pq=q;
      const t=qrot(q,[0,0,-1]);T3.push(t);this.pos.set([P[0],P[1],P[2],0],i*4);this.quat.set(q,i*4);P=[P[0]+t[0]*DS,P[1]+t[1]*DS,P[2]+t[2]*DS]}
    this.ku=new Float32Array(N);for(let i=1;i<N-1;i++){const u=qrot([...this.quat.subarray(i*4,i*4+4)],[0,1,0]);this.ku[i]=((T3[i+1][0]-T3[i-1][0])*u[0]+(T3[i+1][1]-T3[i-1][1])*u[1]+(T3[i+1][2]-T3[i-1][2])*u[2])/(2*DS)}
    for(let i=0;i<N;i++){const s=i*DS;this.shape.set([dep[i],wid[i],reach[i],rou[i]*(1+.25*Math.sin(s*.011))],i*4)}
    // ---- the country: how much blossom, how much autumn, and on each side mountains that rise or land that falls away into the clouds
    {const L=this.lands=landsOf(song),bl=new Float64Array(N),go=new Float64Array(N),mL=new Float64Array(N),mR=new Float64Array(N);const edge=L.map((_,b)=>this.s(song.t0+b*4*B-.6)),W4=['snow','lav','glow','dune'].map(()=>new Float64Array(N));for(let i=0,j=0;i<N;i++){while(j<edge.length-1&&edge[j+1]<=i)j++;['snow','lav','glow','dune'].forEach((k,q)=>W4[q][i]=L[j]===k?1:0);bl[i]=L[j]==='bloom'?1:0;go[i]=L[j]==='gold'?1:0;const s=i*DS;mL[i]=.30+.85*Math.sin(s*.0041+.4)+.35*Math.sin(s*.0113);mR[i]=.30+.85*Math.sin(s*.0037+3.4)+.35*Math.sin(s*.0127+2)}
      for(const m of moves){if(m.type==='wall'&&m.v[1]>1.5){const a=this.s(m.t),b=this.s(m.t+4*B);for(let i=Math.floor(a);i<Math.min(N,b);i++){mL[i]=Math.max(mL[i],1.0);mR[i]=Math.max(mR[i],.9)}}}
      for(const w of W4)soften(w,34);for(let i=0;i<N;i++)this.bi2.set([W4[0][i],W4[1][i],W4[2][i],W4[3][i]],i*4);
      soften(bl,34);soften(go,34);soften(mL,40);soften(mR,40);for(let i=0;i<N;i++)this.bio.set([bl[i],go[i],clamp(mL[i],-1,1.2),clamp(mR[i],-1,1.2)],i*4)}
    // ---- a curved ramp up to a lip that sits exactly on the beat, then a soft hump to come down on
    this.gaps=[];const add=(i,y)=>{for(let l=0;l<4;l++)this.kick[i*4+l]+=y};
    for(const m of this.flights){const v=this.v(m.t),sL=this.s(m.t),A=m.e-m.t,vy=4*m.H/A,Lr=clamp(1.7*m.h*v/vy,20,85),sE=this.s(m.e);m.s=sL;m.sE=sE;m.Lr=Lr;
      for(let i=Math.max(0,Math.floor(sL-Lr));i<Math.min(N,sL+14);i++){const u=(i-(sL-Lr))/Lr,e=u<=1?u*u*(.8+.2*u):0,back=i>sL?m.h*(1-smooth(sL,sL+11,i)):0;add(i,u<=1?m.h*e:back)}
      if(!m.final){const H=.5+.6*A,L0=clamp(v*.28,10,30),L1=clamp(v*.5,16,48);for(let i=Math.max(0,Math.floor(sE-L0));i<Math.min(N,sE+L1);i++)add(i,H*(i<sE-2?smooth(sE-L0,sE-2,i):1-smooth(sE-2,sE+L1,i)))}
      if(m.gap){const a=sL+4,b=m.final?N+99:sE-v*.10-6;if(b-a>30){this.gaps.push([a,b]);for(let i=Math.max(0,Math.floor(a));i<Math.min(N,b);i++){const q=Math.min(smooth(a,a+16,i),1-smooth(b-16,b,i));this.pos[i*4+3]=Math.max(this.pos[i*4+3],115*q)}}}}
    // ---- the drummer walks ahead of us: every kick of the song is a dip in the ground, and between two of them it swells
    {const K=(song.events?.kick||[]).filter(k=>k[1]>.3);this.dips=[];for(let j=0;j<K.length-1;j++){const[t0,g]=K[j],t1=K[j+1][0],d=t1-t0;if(d<.26||d>1.5*B+.3||t1>this.end0-B)continue;const q=shapeOf(song).at((t0+t1)/2);if(q.k==='break'||q.k==='intro'||q.hush)continue;
        const sa=this.s(t0),sb=this.s(t1);if(this.flights.some(m=>sb>m.s-m.Lr-2&&sa<m.sE+this.v(m.e)*.42)||this.walls.some(w=>t1>w.t-.2*B&&t0<w.e+.2*B))continue;const A=clamp((sb-sa)*.030,.45,1.25)*(.5+.65*q.e)*Math.min(1,g+.25);this.dips.push(t0);for(let i=Math.ceil(sa);i<sb;i++)add(i,A*Math.sin(Math.PI*(i-sa)/(sb-sa))**2)}}
    this.layRoads()}
  // the lie of the land, smoothed over: what everything high above is measured from
  layRoads(){const n=Math.ceil(this.N/3)+1,Y=new Float32Array(n);for(let i=0;i<n;i++)Y[i]=this.ground(i*3,0)+this.gapAt(i*3);for(let p=0;p<40;p++){let l=Y[0];for(let i=1;i<n-1;i++){const v=Y[i];Y[i]=(l+2*v+Y[i+1])/4;l=v}}this.lie=Y;
    for(const r of this.roads){r.s0=this.s(r.t0)-2;r.s1=this.s(r.t1)+2;r.h=s=>this.line(s)+r.H}}
  landAt(b){return this.lands[clamp(Math.floor(b),0,this.lands.length-1)]}
  line(s){const q=clamp(s/3,0,this.lie.length-1.001),i=Math.floor(q);return this.lie[i]+(this.lie[i+1]-this.lie[i])*(q-i)}
  // the way the paws go: along the ground, and in a leap along an arc that ends exactly on its beat
  flightAt(t){for(const f of this.flights)if(t>=f.t&&t<f.e)return f;return null}
  base(t){const f=this.flightAt(t);if(!f)return this.ground(this.s(t),0);if(f.g0===undefined){f.g0=this.ground(f.s,0);f.g1=f.final?f.g0:this.ground(f.sE,0)}const u=(t-f.t)/(f.e-f.t);return lerp(f.g0,f.g1,u)+4*f.H*u*(1-u)}
  standAt(s){const i=clamp(s,0,this.N-1.001),j=Math.floor(i);return this.stand[j]+(this.stand[j+1]-this.stand[j])*(i-j)}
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
    const t=clamp((x+12)/8,0,2.999),i=Math.floor(t),f=smooth(0,1,t-i);const st=this.stand?this.stand[clamp(Math.floor(s/DS),0,this.N-1)]||0:0,sd=x<0?0:1,n1=(q,k)=>{const h=j=>{const v=Math.sin((j+k*57.3)*127.1)*43758.5;return v-Math.floor(v)},b=Math.floor(q),g=q-b,w=g*g*(3-2*g);return h(b)*(1-w)+h(b+1)*w};
    // the shoulders of the ridge: each side rises into a bank or falls away by itself, slowly, and the land between is hummocky
    const open=1-st,sh0=sh[0]*lerp(1,.42,open),side=(n1(s*.011,sd*5+1)-.58)*6.5*smooth(4.5,15,a)*open,hum=(n1(s*.045+x*.11,3)+n1(s*.021-x*.07,9)-1)*1.5*smooth(2.2,7,a)*open;
    return sh0*u*u+side+hum+lerp(k[i],k[i+1],f)*(1-smooth(14,22,a))-this.gapAt(s)}
  gapAt(s){s=clamp(s/DS,0,this.N-1.001);const i=Math.floor(s);return this.pos[i*4+3]+(this.pos[i*4+7]-this.pos[i*4+3])*(s-i)}
}

