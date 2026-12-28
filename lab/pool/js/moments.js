// Which moments of a song matter. Every one of them is a place where the rabbit has to leave the light: the end of a pool lies exactly on it. Everything else in the level is laid out around them.
// A moment is strong where the drums strike, where a sung note begins and is held, where the harmony turns over at the start of a bar, where the music swells or comes back after a breath, and where a section opens.
// Out of all that could be, those are taken that are strongest and at the same time well spaced: close together where the song is loud, far apart where it is quiet.
import{clamp,lerp,shapeOf,tuneOf}from'./song.js';
export function momentsOf(song,end){if(song.moments)return song.moments;const B=song.beat,h=B/2,n=Math.floor((end-song.t0)/h),E=song.events||{kick:[],snare:[]},V=tuneOf(song),sh=shapeOf(song),bars=sh.bars;
  const at=(A,t,w=.06)=>{let a=0,b=A.length;while(b-a>1){const m=(a+b)>>1;if(A[m][0]<=t-w)a=m;else b=m}let g=0;for(let i=a;i<A.length&&A[i][0]<=t+w;i++)if(A[i][0]>=t-w)g=Math.max(g,A[i][1]);return g};
  const Vn=V.map(v=>[v.t,(v.g||.6)*(.35+.65*Math.min(1,v.d/(1.5*B))),v.d]),On=song.onsets.map(o=>[o.t,Math.min(1,o.str/4)]);const F=[];
  for(let i=0;i<=n;i++){const t=song.t0+i*h,b=Math.floor(i/8),q=bars[clamp(b,0,bars.length-1)],p=bars[clamp(b-1,0,bars.length-1)],one=i%8===0,k=at(E.kick,t),s=at(E.snare,t),v=at(Vn,t),o=at(On,t);
    let busy=0;for(const j of[1,2])busy+=Math.max(at(E.kick,t-j*h),at(E.snare,t-j*h),at(Vn,t-j*h));const hitS=.9*k+.55*s+.85*v+.35*o;
    let m=one?.55:i%4===0?.28:i%2===0?.12:-.25;if(one&&b%4===0)m+=.25;let c=0;if(one&&b>0){c+=1.6*Math.max(0,q.e-p.e);if(q.i===0)c+=.9;if(p.hush)c+=.9;if(q.hit)c+=.5}
    F.push({i,t,hit:hitS,v,sc:hitS+m+c+.35*Math.max(0,hitS-.5*busy),e:q.e,k:q.k})}
  // the best chain: each moment brings its strength, each gap costs as much as it is off the pace of the music around it
  // what counts as strong is judged by the song itself: a bar that is no stronger than most bars of it brings nothing
  const ones=F.filter(f=>f.i%8===0).map(f=>f.sc).sort((a,b)=>a-b),mid=ones[Math.floor(ones.length*.55)]||0,sprd=Math.max(.35,(ones[Math.floor(ones.length*.95)]||1)-mid);for(const f of F)f.w=clamp((f.sc-mid)/sprd,-2.2,1.6);
  const pace=f=>lerp(6.6,4.4,Math.pow(f.e,.8))*(f.k==='break'?1.15:1),i0=Math.ceil(3.4/h),bst=new Float64Array(n+1).fill(-1e9),fr=new Int32Array(n+1).fill(-1);
  for(let i=0;i<=n;i++){const f=F[i];if(f.i%2&&f.hit<.9||f.t>end-2.2*B)continue;if(f.t>3.2&&i>=i0&&f.t<song.t0+4*B+7)bst[i]=f.w;for(let j=i-Math.floor(9.5/h);j<=i-Math.ceil(3.3/h);j++){if(j<0||bst[j]<-1e8)continue;const d=f.t-F[j].t,g=pace(f),c=(d-g)/g,v=bst[j]+f.w-4.2*c*c*(c<0?1.6:1);if(v>bst[i]){bst[i]=v;fr[i]=j}}}
  let e=-1;for(let i=0;i<=n;i++)if(bst[i]>-1e8&&F[i].t>end-9.5&&(e<0||bst[i]>bst[e]))e=i;if(e<0)for(let i=0;i<=n;i++)if(e<0||bst[i]>bst[e])e=i;const L=[];for(;e>=0;e=fr[e])L.unshift(F[e]);
  const so=L.map(f=>f.sc).sort((a,b)=>a-b);
  // how long the light before it is: it starts on a note of its own, about as long before the moment as the phrase that leads there
  song.moments=L.map((f,j)=>{const pv=j?L[j-1].t:-9,q=so.length>1?so.indexOf(f.sc)/(so.length-1):.5;let best=null;const held=V.find(v=>v.t<f.t-.3&&v.t+v.d>f.t-.5&&v.d>.9),aim=1.05+.75*q+(held?.25:0);
    for(let k=1;k*h<2.7;k++){const g=F[f.i-k];if(!g)break;const d=k*h;if(d<.95||g.t<pv+1.5)continue;const v=g.hit*.5+(g.i%2?0:.25)-Math.pow((d-aim)/.42,2);if(!best||v>best.v)best={v,d}}
    const d=best?best.d:Math.max(.95,Math.min(1.3,(f.t-pv)*.45));return{i:j,t:f.t,t0:f.t-d,len:d,q,e:f.e,k:f.k,beat:f.i/2,v:f.v}});
  return song.moments}
