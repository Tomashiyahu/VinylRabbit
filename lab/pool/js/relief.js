// The land itself, as one map: how high it is at every place, and how deep in the sun's burn that place lies. The picture and the rules read the same map, so what is seen is what is run on.
// It is a way, not a plain: a run of hills that rise and fall with the beat, in a trough that is now shallow, now as deep as a pipe, now a ridge; with a second way beside it now and then that leaves it and comes back.
// The burn takes the whole breadth of that way, up its sides to the rim, but only a short piece of its length: in, across, and out again before it ends. In the deep places it lies on the walls, left and right in turn.
import{clamp,lerp,smooth}from'./song.js';
export const RS=2,RC=128,RW=2048,EDGE=47;
const h1=(j,k)=>{const v=Math.sin((j+k*57.3)*127.1)*43758.5;return v-Math.floor(v)};
export const noise=(x,k)=>{const a=Math.floor(x),f=x-a,u=f*f*(3-2*f);return h1(a,k)*(1-u)+h1(a+1,k)*u};
const n2=(x,y,k)=>{const a=Math.floor(y),f=y-a,u=f*f*(3-2*f);return noise(x,k+a*1.31)*(1-u)+noise(x,k+(a+1)*1.31)*u};
const bump=(d,r)=>{const q=d/r;if(q<=-1||q>=1)return 0;const w=1-q*q;return w*w},win=(a,b,e,u)=>smooth(a-e,a+e,u)*smooth(b+e,b-e,u);
// Every scene gives the height of the way across its breadth at beat u (0..8), mirrored so that its second way is always at x > 0; and its rims, which are how far one can go and how far it burns
const trough=(a,d,w0,w1,k)=>{const q=clamp((a-w0)/(w1-w0),0,1);return d*q*q*(k-(k-1)*q)},off=(a,w,d)=>-d*smooth(w+3,w+30,a);
const SC={
  pipe:()=>({h:(u,x)=>trough(Math.abs(x),8.5,3,18,1.2)+off(Math.abs(x),18,20),rim:()=>[18,18]}),
  gully:()=>({h:(u,x)=>trough(Math.abs(x),18,4,18,1.45)+off(Math.abs(x),18,28),rim:()=>[18,18],walls:1}),
  // a second way on a shelf up the side: the bank is low where it leaves and where it comes back
  fork:()=>{const k=u=>smooth(.5,1.9,u)*smooth(7.5,6.1,u);return{h:(u,x)=>{const q=k(u);return x<0?trough(-x,8,3,17,1.2)+off(-x,17,20):lerp(1.6,9,q)*smooth(6,17,x)+1.8*q*bump(x-18.5,4)+3.5*smooth(29,35,x)+off(x,35,22)},rim:u=>[17,33]}},
  // along the top of a ridge, with a low way under one side of it
  ridge:()=>{const k=u=>smooth(.5,1.9,u)*smooth(7.5,6.1,u);return{h:(u,x)=>{const q=k(u);return x<0?1.6*bump(x+12,5)-14*smooth(14,40,-x):-8*q*smooth(8,18,x)+5*smooth(29,35,x)+off(x,35,20)},rim:u=>[13,33]}},
  // a dark spine parts it in two
  twin:()=>{const k=u=>smooth(1.3,2.6,u)*smooth(7,5.7,u);return{h:(u,x)=>8.5*k(u)*bump(x,9)+trough(Math.abs(x),10,10,22,1.3)+off(Math.abs(x),22,22),rim:()=>[21.5,21.5],spine:u=>8*k(u)}}};
const PL={intro:['pipe','ridge'],verse:['pipe','fork','gully','ridge','twin'],build:['gully','fork'],drop:['gully','pipe','twin','gully','fork'],break:['ridge','pipe'],outro:['pipe','ridge']};
export function buildRelief(c,song){const B=song.beat,N=Math.ceil(c.N/RS)+1,A=new Float32Array(N*RC*2),end=c.end0,ph=[],cnt={};let last='';
  for(let i=0;;i++){const t0=song.t0+i*8*B;if(t0>end)break;const sec=song.sections.find(s=>i*2>=s.from&&i*2<s.to)||song.sections[song.sections.length-1],k=sec.kind.replace(/\d/,''),L=PL[k]||PL.verse;let j=cnt[k]=(cnt[k]??-1)+1,n=L[j%L.length];if(n===last)n=L[(cnt[k]=j+1)%L.length];last=n;
    const p={i,k,n,t0,sd:h1(i,3)<.5?-1:1,r:j=>h1(i*3.7+j,11)};if(i&&ph[i-1].sd===p.sd&&h1(i,7)<.7)p.sd=-p.sd;Object.assign(p,SC[n](p));p.dead=t0+7*B>end-1.5*B;ph.push(p)}
  // one hill to every two beats (to every four, where the song is quick): the crests are where one leaves the ground, and they are on the beat
  const per=c.per=B*2>=1.05?2:4,CR=per/2,amp=p=>({intro:2.6,outro:2.8,break:2.8,verse:4.2,build:4.6,drop:5.6}[p.k]||4)*(per===4?1.25:1);for(const p of ph)p.A=p.i?amp(p):1.6;
  const len=Math.max(1.5,Math.ceil(1.05/B*2)/2),wl=Math.max(1,Math.ceil(.72/B*2)/2);
  // the burns: short, over the whole breadth, each ending on a crest. In a gully: on one wall, then on the other
  const pools=[];for(const p of ph){p.B=[];if(p.i===0||p.dead)continue;const add=(a,e,sd)=>{const q={p,sd,t0:p.t0+a*B,t1:p.t0+e*B,a,e,i:pools.length};q.s0=c.s(q.t0);q.s1=c.s(q.t1);p.B.push(q);pools.push(q)};
    if(p.walls){let sd=p.sd;for(let a=.5;a+wl<=7.05;a+=wl+.5){add(a,a+wl,sd);sd=-sd}}else{const L=[];for(let e=CR;e<=7;e+=per)if(e-len>=.2)L.push(e);const take=p.k==='drop'?2:p.i%2?1:2;(take===1?[L[Math.floor(L.length/2)]]:[L[0],L[L.length-1]]).filter((e,i,M)=>e&&M.indexOf(e)===i).forEach(e=>add(e-len,e,0))}}
  pools.sort((a,b)=>a.t0-b.t0).forEach((q,i)=>q.i=i);
  const E0=c.s(end-3*B),E1=c.s(end-B),BL=c.BL=new Float32Array(N),BR=c.BR=new Float32Array(N);
  for(let i=0;i<N;i++){const s=i*RS,t=c.t(s),b=(t-song.t0)/B,pi=clamp(Math.floor(b/8),0,ph.length-1),u=b-pi*8,P=ph[pi],Q=u<.7&&pi?ph[pi-1]:u>7.3&&pi<ph.length-1?ph[pi+1]:null,wq=Q?(u<.7?.5*(1-u/.7):.5*((u-7.3)/.7)):0,wQ=Q?smooth(0,1,wq):0,uq=Q?(u<.7?u+8:u-8):0,fl=smooth(E0,E1,s),st=smooth(song.t0-1,song.t0+3*B,t);
    const A_=Q?lerp(P.A,Q.A,wQ):P.A,big=1+.35*bump(u-7,1.6),wave=-A_*big*Math.cos(Math.PI*2*b/per)*(1-fl);
    const rims=(p,u)=>{const[l,r]=p.rim(u);return p.sd>0?[l,r]:[r,l]};let[rl,rr]=rims(P,u);if(Q){const[ql,qr]=rims(Q,uq);rl=lerp(rl,ql,wQ);rr=lerp(rr,qr,wQ)}BL[i]=rl+2.5;BR[i]=rr+2.5;c.shape[Math.min(c.N-1,Math.round(s))*4+1]=Math.max(rl,rr)+5;
    for(let j=0;j<RC;j++){const x=(j-64)*2,a=Math.abs(x),o=(i*RC+j)*2;if(a>84){A[o+1]=-20;continue}const xe=clamp(x,-52,52);
      let y=P.h(u,xe*P.sd);if(Q)y=lerp(y,Q.h(uq,xe*Q.sd),wQ);
      const out=smooth(0,16,Math.max(x-rr,-x-rl));y+=wave*(1-.8*out)+(n2(s*.021,x*.06,3)-.5)*lerp(1.2,8,out)+(n2(s*.03,x*.14,5)-.5)*.7;
      let g=-20;for(const pj of[pi-1,pi,pi+1])for(const q of(ph[pj]?.B||[])){if(s<q.s0-50||s>q.s1+50)continue;const org=(n2(s*.03,x*.08,19)-.5)*3;
        let side=Math.min(x+rl+1.2,rr+1.2-x);if(q.sd)side=Math.min(side,q.sd*x-4.5);else if(P.spine){const sp=P.spine(u);if(sp>.4)side=Math.min(side,a-sp)}
        const d=Math.min(side+org,(s-q.s0)*.42+(n2(3.1+q.i,x*.13,23)-.5)*9,(q.s1-s)*.55+1-n2(3.3+q.i,x*.12,31)*3);g=Math.max(g,Math.min(d,14))}
      y=lerp(y,12*smooth(8,40,a)*.8,fl)*st;y*=1-smooth(54,82,a);A[o]=y;A[o+1]=Math.max(-20,g)}}
  for(let i=1;i<c.N-1;i++){const k=i*4+1;if(i%RS)c.shape[k]=c.shape[(i-1)*4+1]}
  c.rel={A,N};c.pools=pools;c.phrases=ph}
// height and burn at any place
export function relAt(R,s,x,k){const u=clamp(s/RS,0,R.N-1.001),v=clamp(x/2+64,0,RC-1.001),i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,o=(i*RC+j)*2+k,A=R.A;return(A[o]*(1-g)+A[o+2]*g)*(1-f)+(A[o+RC*2]*(1-g)+A[o+RC*2+2]*g)*f}
