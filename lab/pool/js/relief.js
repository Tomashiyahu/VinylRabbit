// The land itself, as one map: how high it is at every place, and how deep in the sun's burn that place lies. The picture and the rules read the same map, so what is seen is what is run on.
// The song is cut into phrases of eight beats and every phrase is a landscape of its own: a wide bowl, a hillside, a ridge with a way on either hand, terraces, a field of mounds, a canyon that closes and opens.
// The burn takes whole pieces of that land, from lip to lip and up over the hills: never a stain on the floor. Every burn ends on a beat, on a rise.
import{clamp,lerp,smooth}from'./song.js';
export const RS=2,RC=128,RW=2048,EDGE=47;
const h1=(j,k)=>{const v=Math.sin((j+k*57.3)*127.1)*43758.5;return v-Math.floor(v)};
export const noise=(x,k)=>{const a=Math.floor(x),f=x-a,u=f*f*(3-2*f);return h1(a,k)*(1-u)+h1(a+1,k)*u};
const n2=(x,y,k)=>{const a=Math.floor(y),f=y-a,u=f*f*(3-2*f);return noise(x,k+a*1.31)*(1-u)+noise(x,k+(a+1)*1.31)*u};
const bump=(d,r)=>{const q=d/r;if(q<=-1||q>=1)return 0;const w=1-q*q;return w*w},win=(a,b,e,u)=>smooth(a-e,a+e,u)*smooth(b+e,b-e,u);
// Every scene gives the height at beat u (0..8) and place x (mirrored, so that its great side is always x > 0), and the burns in it: [first beat, last beat, field], field = metres inside its sides
const SC={
  // lip to lip, thirty metres and more: slide up one side, come back, go up the other
  bowl:(p)=>({h:(u,x)=>{const a=Math.abs(x),k=x>0?1:.72+.2*p.r(1),q=clamp((a-7)/(29+3*noise(u*.7,p.i)),0,1);return k*17*q*q*(1.5-.5*q)-1.5},
    b:[[.4,6.5,(u,x)=>38+2*noise(u*.8,p.i+3)-Math.abs(x)]]}),
  // the whole land leans: one great hill beside the way, burned from its foot to its crest
  hill:(p)=>({h:(u,x)=>26*smooth(-6,42,x)*(.82+.3*noise(u*.6,p.i))-6*smooth(-12,-34,x)+5*bump(x+40,13),
    b:[[.4,6.5,(u,x)=>{const lo=lerp(-30,-6,smooth(1,5,u)),hi=43;return Math.min(x-lo,hi-x)}]]}),
  // a dark ridge rises in the middle: to its left or to its right
  ridge:(p)=>({h:(u,x)=>{const c=5*Math.sin(u*.7+p.i),g=win(1.7,5.4,.8,u);return 11*g*bump(x-c,14)+11*smooth(22,42,Math.abs(x))*(x>0?1:.75)},
    b:[[.3,6.5,(u,x)=>{const c=5*Math.sin(u*.7+p.i),g=win(1.7,5.4,.8,u);return Math.min(39-Math.abs(x),Math.abs(x-c)-9*g+12*(1-g))}]]}),
  // three floors: a high shelf on one side, the way, and a low way on the other. First the high one burns, then the low one
  steps:(p)=>({h:(u,x)=>11*smooth(9,19,x)+3*smooth(30,44,x)-8*smooth(-10,-22,x)+9*smooth(-38,-47,x),
    b:[[.3,3.4,(u,x)=>Math.min(x+8,45-x)],[4.1,7,(u,x)=>Math.min(x+42,9-x)]]}),
  // round hills, one to a beat, on changing sides; each burns whole, and the light runs from one to the next
  mounds:(p)=>{const M=[];for(let j=0;j<6;j++)M.push([j+1,(j%2?-1:1)*(9+15*p.r(j)),13+4*p.r(j+9),7+4.5*p.r(j+5)]);const path=u=>{const j=clamp(u-1,0,4.999),i=Math.floor(j);return lerp(M[i][1],M[i+1][1],smooth(0,1,j-i))};
    return{h:(u,x)=>{let y=5*smooth(34,46,Math.abs(x));for(const m of M){const d=Math.hypot((x-m[1])/m[2],(u-m[0])/.62);y+=m[3]*bump(d,1.15)}return y},
      b:[[.4,6.6,(u,x)=>{let g=8-Math.abs(x-path(u));for(const m of M)g=Math.max(g,(1.1-Math.hypot((x-m[1])/m[2],(u-m[0])/.62))*m[2]);return g}]]}},
  // walls of land on both sides that close in to a narrow place and open out again; the walls burn too
  canyon:(p)=>{const Wc=u=>lerp(29,8.5,Math.exp(-Math.pow((u-3.6)/1.25,2))),c=u=>7*Math.sin(u*.8+p.i*2)*Math.exp(-Math.pow((u-3.6)/2,2));return{h:(u,x)=>{const a=Math.abs(x-c(u)),w=Wc(u);return 21*smooth(w-3,w+13,a)*(x>0?1:.85)},
      b:[[.4,6.6,(u,x)=>Wc(u)+6.5-Math.abs(x-c(u))]]}},
  // a quiet meadow, with one low hill
  calm:(p)=>({h:(u,x)=>8*smooth(16,40,x)+7*bump(Math.hypot((x+15)/16,(u-4)/1.4),1.1),b:[[1,5,(u,x)=>Math.min(x+34,30-x)]]})};
const PL={intro:['calm','mounds'],verse:['hill','ridge','bowl','steps','mounds','canyon'],build:['canyon','bowl'],drop:['bowl','mounds','hill','canyon','ridge','bowl'],break:['calm','steps'],outro:['mounds','calm']};
export function buildRelief(c,song){const B=song.beat,N=Math.ceil(c.N/RS)+1,A=new Float32Array(N*RC*2),end=c.end0,ph=[],cnt={};let last='';
  for(let i=0;;i++){const t0=song.t0+i*8*B;if(t0>end)break;const sec=song.sections.find(s=>i*2>=s.from&&i*2<s.to)||song.sections[song.sections.length-1],k=sec.kind.replace(/\d/,''),L=PL[k]||PL.verse;let j=cnt[k]=(cnt[k]??-1)+1,n=L[j%L.length];if(n===last)n=L[(cnt[k]=j+1)%L.length];last=n;
    const p={i,k,n,t0,sd:h1(i,3)<.5?-1:1,r:j=>h1(i*3.7+j,11)};if(i&&ph[i-1].sd===p.sd&&h1(i,7)<.7)p.sd=-p.sd;p.g=k==='intro'||k==='outro'||k==='break'?.75:1;Object.assign(p,SC[n](p));p.dead=t0+7*B>end-1.5*B;ph.push(p)}
  // the burns, each with its beats and its place in the song
  const pools=[];for(const p of ph){if(p.i===0||p.dead)continue;p.B=p.b.map(([a,e,f])=>{const q={p,f,t0:p.t0+a*B,t1:p.t0+Math.round(e*2)/2*B,i:pools.length};q.s0=c.s(q.t0);q.s1=c.s(q.t1);pools.push(q);return q})}
  const E0=c.s(end-3*B),E1=c.s(end-B);
  for(let i=0;i<N;i++){const s=i*RS,t=c.t(s),b=(t-song.t0)/B,pi=clamp(Math.floor(b/8),0,ph.length-1),u=b-pi*8,P=ph[pi],Q=u<.8&&pi?ph[pi-1]:u>7.2&&pi<ph.length-1?ph[pi+1]:null,wq=Q?(u<.8?.5*(1-u/.8):.5*((u-7.2)/.8)):0,wQ=Q?smooth(0,1,wq):0,uq=Q?(u<.8?u+8:u-8):0,fl=smooth(E0,E1,s),st=smooth(song.t0-1,song.t0+3*B,t),B2=P.B||[];
    for(let j=0;j<RC;j++){const x=(j-64)*2,a=Math.abs(x),o=(i*RC+j)*2;if(a>84){A[o+1]=-20;continue}const xe=clamp(x,-52,52);
      let y=P.h(u,xe*P.sd)*P.g;if(Q)y=lerp(y,Q.h(uq,xe*Q.sd)*Q.g,wQ);
      y+=(n2(s*.021,x*.045,3)-.5)*3.2+(n2(s*.03,x*.12,5)-.5)*1.1;
      let g=-20;for(const q of B2){if(s<q.s0-60||s>q.s1+60)continue;const uu=(t-P.t0)/B,org=(n2(s*.016,x*.05,19)-.5)*15+(n2(s*.05,x*.11,29)-.5)*6,side=q.f(uu,x*P.sd)+org-1,d=Math.min(side,(s-q.s0)*.30+(n2(s*.013,x*.10,23)-.62)*34,(q.s1-s)*.5+3-(n2(3.3+q.i,x*.10,31)*20*smooth(4,16,14-side)));g=Math.max(g,Math.min(d,14));
        // it ends on a rise
        const e=s-q.s1,rs=e<0?smooth(-34,-2,e):1-smooth(-2,15,e);if(rs>0)y+=5.2*rs*smooth(-6,4,side)}
      y=lerp(y,lerp(0,12*smooth(12,40,a),.8),fl)*st;y*=1-smooth(54,82,a);A[o]=y;A[o+1]=Math.max(-20,g)}}
  c.rel={A,N};c.pools=pools;c.phrases=ph}
// height and burn at any place
export function relAt(R,s,x,k){const u=clamp(s/RS,0,R.N-1.001),v=clamp(x/2+64,0,RC-1.001),i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,o=(i*RC+j)*2+k,A=R.A;return(A[o]*(1-g)+A[o+2]*g)*(1-f)+(A[o+RC*2]*(1-g)+A[o+RC*2+2]*g)*f}
