// The land itself, as one map: how high it is at every place, and how deep in the sun's burn that place lies. The picture and the rules read the same map, so what is seen is what is run on.
// It is built from the moments of the song. Each moment is the crest of a hill; between two of them the land rolls in smaller hills on the beat. The way is one wide clean trough;
// between two moments it may grow deep as a pipe, or let a second way run beside it for a while, but where the light is, it is always the whole breadth again.
// The light takes everything there is between two lines that cross the way: the ground from side to side, and whatever hangs above it.
import{clamp,lerp,smooth}from'./song.js';
import{momentsOf}from'./moments.js';
export const RS=2,RC=128,RW=2048;
const h1=(j,k)=>{const v=Math.sin((j+k*57.3)*127.1)*43758.5;return v-Math.floor(v)};
export const noise=(x,k)=>{const a=Math.floor(x),f=x-a,u=f*f*(3-2*f);return h1(a,k)*(1-u)+h1(a+1,k)*u};
const n2=(x,y,k)=>{const a=Math.floor(y),f=y-a,u=f*f*(3-2*f);return noise(x,k+a*1.31)*(1-u)+noise(x,k+(a+1)*1.31)*u};
const bump=(d,r)=>{const q=d/r;if(q<=-1||q>=1)return 0;const w=1-q*q;return w*w};
const trough=(a,d,w0,w1,k)=>{const q=clamp((a-w0)/(w1-w0),0,1);return d*q*q*(k-(k-1)*q)},off=(a,w,d)=>-d*smooth(w+3,w+30,a);
// what the way is like in each part of the song: half its breadth, how high its sides are; what may happen between two moments; how high its hills are
const LAND={intro:{W:18,D:6,A:.62,f:['','low']},verse:{W:19,D:8,A:.9,f:['','shelf','','pipe']},build:{W:16,D:11,A:1,f:['pipe','']},drop:{W:22,D:10,A:1.25,f:['','pipe','','shelf']},break:{W:20,D:6,A:.7,f:['low','']},outro:{W:18,D:6,A:.65,f:['']}};
export function buildRelief(c,song){const B=song.beat,N=Math.ceil(c.N/RS)+1,A=new Float32Array(N*RC*2),end=c.end0,Mo=c.moments=momentsOf(song,end),cnt={};
  const kd=t=>c.secT(t).kind.replace(/\d/,'');
  // ---- the spans between the moments, and what each of them has to offer
  const sp=[];for(let i=0;i<=Mo.length;i++){const a=i?Mo[i-1].t:song.t0-2,b=i<Mo.length?Mo[i].t:end,b0=i<Mo.length?Mo[i].t0:end-2*B,k=kd(a+.3),L=LAND[k]||LAND.verse,j=cnt[k]=(cnt[k]??-1)+1;let f=L.f[j%L.f.length];if(b0-a<2.5||!i)f='';sp.push({i,a,b,b0,k,f,sd:h1(Math.floor(j/2)*2.7+i*.13,3)<.5?-1:1,q:i?Mo[i-1].q:0})}c.spans=sp;
  // ---- the crests: every moment is one, and as many smaller ones between them as the pace allows, each on a beat
  const cr=[{t:song.t0-6,h:0,A:.3},{t:song.t0-2,h:0,A:.3}];for(const s of sp){const a=Math.max(s.a,cr[cr.length-1].t),D=s.b-a,n=Math.max(1,Math.round(D/1.75)),L=LAND[s.k]||LAND.verse;for(let j=1;j<n;j++){let t=a+D*j/n;t=song.t0+Math.round((t-song.t0)/(B/2))*B/2;if(t-cr[cr.length-1].t>.8&&s.b-t>.8)cr.push({t,h:1.2,A:L.A})}if(s.i<Mo.length)cr.push({t:s.b,h:2+3.6*Mo[s.i].q,A:L.A*(1+.25*Mo[s.i].q),m:1})}cr.push({t:end,h:0,A:.4},{t:end+60,h:0,A:0});c.crests=cr;
  c.pools=Mo.map(m=>({i:m.i,t0:m.t0,t1:m.t,s0:c.s(m.t0),s1:c.s(m.t),q:m.q,k:m.k,sd:0}));
  // ---- breadth and height of its sides, drifting slowly from one part of the song to the next
  const W=new Float32Array(N),D=new Float32Array(N);for(let i=0;i<N;i++){const L=LAND[kd(c.t(i*RS)+.6)]||LAND.verse;W[i]=L.W;D[i]=L.D}for(const a of[W,D])for(let p=0;p<2;p++){let v=a[0];for(let i=0;i<N;i++){v+=(a[i]-v)*.035;a[i]=v}v=a[N-1];for(let i=N-1;i>=0;i--){v+=(a[i]-v)*.035;a[i]=v}}
  const E0=c.s(end-3*B),E1=c.s(end-B),BL=c.BL=new Float32Array(N),BR=c.BR=new Float32Array(N);let ci=0,si=0,pi=0;
  for(let i=0;i<N;i++){const s=i*RS,t=c.t(s);while(ci<cr.length-2&&cr[ci+1].t<=t)ci++;while(si<sp.length-1&&sp[si].b<=t)si++;while(pi<Mo.length-1&&c.pools[pi].s1+70<s)pi++;
    const p=cr[ci],q=cr[ci+1],u=clamp((t-p.t)/(q.t-p.t),0,1),fl=smooth(E0,E1,s),st=smooth(song.t0-1,song.t0+3*B,t),deep=Math.min(2.3,q.t-p.t)*6.2*lerp(p.A,q.A,u)*(p.m?1.18:1);
    const wave=(lerp(p.h,q.h,smooth(0,1,u))-deep*(.5-.5*Math.cos(2*Math.PI*u))+3.4)*(1-fl);
    const S=sp[si],k=S.f?smooth(S.a+.55,S.a+1.25,t)*smooth(S.b0-.25,S.b0-.95,t):0,w=W[i],d=D[i]*(S.f==='pipe'?lerp(1,1.9,k):1),w1=S.f==='pipe'?lerp(w,w-2.5,k):w,side=(S.f==='shelf'||S.f==='low')?S.sd:0;
    const wide=w+17,rl=side<0?lerp(w1,wide,k):w1,rr=side>0?lerp(w1,wide,k):w1;BL[i]=rl+1.5;BR[i]=rr+1.5;c.shape[Math.min(c.N-1,s)*4+1]=Math.max(rl,rr)+5;
    const P=c.pools[pi];
    for(let j=0;j<RC;j++){const x=(j-64)*2,a=Math.abs(x),o=(i*RC+j)*2;
      let g=-20;if(P&&s>P.s0-50&&s<P.s1+50)g=Math.min((s-P.s0)*.55+(noise(x*.21+P.i*7,23)-.5)*2.4,(P.s1-s)*.7+.8,14);A[o+1]=Math.max(-20,g);if(a>84)continue;
      const xe=clamp(x,-54,54),ae=Math.abs(xe),y0=trough(ae,d,3.5,w1,1.25)+off(ae,w1,20);let y=y0;
      if(side&&xe*side>0){const y1=S.f==='shelf'?9.5*smooth(8,w1-1,ae)+1.6*bump(ae-w1,4)+3.4*smooth(wide-5,wide,ae)+off(ae,wide,22):2.2*bump(ae-w1+4,5)-7*smooth(w1-4,w1+5,ae)+5*smooth(wide-5,wide,ae)+off(ae,wide,20);y=lerp(y0,y1,k)}
      const out=smooth(0,16,Math.max(x-rr,-x-rl));y+=wave*(1-.75*out)+(n2(s*.017,x*.05,3)-.5)*lerp(.9,8,out);
      y=lerp(y,12*smooth(8,40,a)*.8,fl)*st;A[o]=y*(1-smooth(54,82,a))}}
  for(let i=1;i<c.N-1;i++)if(i%RS)c.shape[i*4+1]=c.shape[(i-1)*4+1];
  c.rel={A,N}}
// height and burn at any place
export function relAt(R,s,x,k){const u=clamp(s/RS,0,R.N-1.001),v=clamp(x/2+64,0,RC-1.001),i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,o=(i*RC+j)*2+k,A=R.A;return(A[o]*(1-g)+A[o+2]*g)*(1-f)+(A[o+RC*2]*(1-g)+A[o+RC*2+2]*g)*f}
