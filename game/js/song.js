// Turns a song into something you can play: tempo, sections, onsets, and from those a chart of orbs.
export const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>x<a?a:x>b?b:x, smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a||1e-9),0,1);return t*t*(3-2*t)};
export const rng=s=>()=>((s=Math.imul(s^(s>>>15),2246822519)^Math.imul(s^(s>>>13),3266489917)),((s^=s>>>16)>>>0)/4294967296);

// ---- analysis of any PCM (mono) → {bpm,beat,t0,bars,dur,sections,onsets}
export async function analyze(x,sr,tick=()=>{}){
  const pause=()=>new Promise(r=>setTimeout(r));
  const hop=Math.round(sr*0.01),N=Math.floor(x.length/hop),dt=hop/sr;
  // three bands: kick, body, air
  const low=new Float32Array(N),mid=new Float32Array(N),hi=new Float32Array(N);
  let l1=0,l2=0,m1=0,m2=0;const kl=1-Math.exp(-2*Math.PI*130/sr),km=1-Math.exp(-2*Math.PI*2600/sr);
  for(let i=0;i<N;i++){let a=0,b=0,c=0;for(let j=i*hop,e=j+hop;j<e;j++){const v=x[j];l1+=(v-l1)*kl;l2+=(l1-l2)*kl;m1+=(v-m1)*km;m2+=(m1-m2)*km;const h=v-m2,m=m2-l2;a+=l2*l2;b+=m*m;c+=h*h}
    low[i]=Math.sqrt(a/hop);mid[i]=Math.sqrt(b/hop);hi[i]=Math.sqrt(c/hop);if(i%4000===0){tick(0.35*i/N);await pause()}}
  const flux=(E,k=2)=>{const o=new Float32Array(N);let mx=0;for(const v of E)if(v>mx)mx=v;const e0=mx*0.01+1e-5;for(let i=k;i<N;i++)o[i]=Math.max(0,Math.log(e0+E[i])-Math.log(e0+E[i-k]));return o};
  const fl=flux(low),fm=flux(mid),fh=flux(hi),env=new Float32Array(N);for(let i=0;i<N;i++)env[i]=1.4*fl[i]+fm[i]+0.6*fh[i];
  // the drummer, heard separately: kicks, snares, hats
  const peaks=(E,q,gap)=>{const v=[];for(let i=0;i<N;i+=2)v.push(E[i]);v.sort((a,b)=>a-b);const th=v[Math.floor(v.length*q)]+1e-6,top=v[Math.floor(v.length*.985)]+1e-6,o=[];for(let i=2;i<N-2;i++)if(E[i]>th&&E[i]>=E[i-1]&&E[i]>E[i+1]&&E[i]>=E[i-2]&&E[i]>=E[i+2]){const c=E[i-1]-2*E[i]+E[i+1],f=c<0?clamp(.5*(E[i-1]-E[i+1])/c,-.5,.5):0,t=(i-.6+f)*dt,g=Math.min(1,E[i]/top),l=o[o.length-1];if(l&&t-l[0]<gap){if(g>l[1]){l[0]=t;l[1]=g}}else o.push([t,g])}return o};
  const kick=peaks(fl,.93,.16),mh=new Float32Array(N);for(let i=0;i<N;i++)mh[i]=fm[i]*.7+fh[i]*.8-fl[i]*.55;const snare=peaks(mh,.945,.2).filter(q=>!kick.some(k=>Math.abs(k[0]-q[0])<.045&&k[1]>q[1])),hat=peaks(fh,.90,.1).map(q=>[q[0],q[1]*.8]);
  tick(0.42);await pause();
  // tempo: the pulse on which the hits of the whole song line up. For every tempo, how tightly do they gather on its half-beats?
  const hits=[...kick,...snare].filter(e=>e[1]>.3),near=(E,t,r=3)=>{const i=Math.round(t/dt);let m=0;for(let j=-r;j<=r;j++)m=Math.max(m,E[i+j]||0);return m};
  const lock=f=>{let c=0,q=0,w=0;for(const[t,g]of hits){const a=2*Math.PI*((t*f)%1);c+=g*Math.cos(a);q+=g*Math.sin(a);w+=g}return[Math.hypot(c,q)/(w||1),((Math.atan2(q,c)/(2*Math.PI))%1+1)%1/f]};
  let beat=.5,ph=0,db=0;{const L=N*dt,st=.09/Math.max(30,L);let bs=-1,bf=4;const lo=66/30,hi=184/30;let c=0;for(let f=lo;f<hi;f+=st){const bpm=f*30,v=lock(f)[0]*Math.exp(-.5*Math.pow(Math.log2(bpm/112)/.95,2));if(v>bs){bs=v;bf=f}if(++c%1500===0){tick(.42+.16*(f-lo)/(hi-lo));await pause()}}
    let r=[0,0],f0=bf;for(let f=f0-st*2;f<=f0+st*2;f+=st/12){const q=lock(f);if(q[0]>r[0]){r=q;bf=f}}beat=2/bf;ph=r[1]}
  tick(0.6);await pause();
  // where the bar begins: kick on one, snares answering on two and four
  {const h=beat/2,A=new Float32Array(8),S=new Float32Array(8);for(const[t,g]of kick){const p=(t-ph)/h,k=Math.round(p);if(Math.abs(p-k)*h<.035)A[((k%8)+8)%8]+=g}for(const[t,g]of snare){const p=(t-ph)/h,k=Math.round(p);if(Math.abs(p-k)*h<.035)S[((k%8)+8)%8]+=g}
    const sum=v=>v.reduce((a,b)=>a+b,1e-6),sa=sum(A),ss=sum(S);let bs=-9;for(let o=0;o<8;o++){const a=i=>A[(o+i)%8]/sa,q=i=>S[(o+i)%8]/ss;const v=a(0)*1.4+a(4)*.5+q(2)+q(6)+q(4)*.35-q(0)*.9-a(2)*.4-a(6)*.3;if(v>bs){bs=v;db=o}}}
  let t0=ph+db*beat/2;while(t0-4*beat>-0.05)t0-=4*beat;if(t0<0)t0+=4*beat;
  const dur=x.length/sr,bars=Math.max(4,Math.floor((dur-t0)/(4*beat)));
  // level of each bar → sections in blocks of 4 bars
  const be=[];for(let b=0;b<bars;b++){const i0=Math.round((t0+b*4*beat)/dt),i1=Math.min(N,Math.round((t0+(b+1)*4*beat)/dt));let s=0,h=0,l=0;for(let i=i0;i<i1;i++){s+=mid[i]**2;h+=hi[i]**2;l+=low[i]**2}const n=Math.max(1,i1-i0);be.push(Math.log10(1e-7+(s+1.2*h+0.9*l)/n))}
  const sm=be.map((_,i)=>{let s=0,c=0;for(let j=-1;j<=1;j++)if(be[i+j]!==undefined){s+=be[i+j];c++}return s/c});
  // best grid offset for 4-bar blocks: where changes are strongest
  let go=0,gs=-1;for(let o=0;o<4;o++){let s=0;for(let b=o;b<bars;b+=4)if(b>1)s+=Math.abs((be[b]+(be[b+1]??be[b]))-(be[b-1]+be[b-2]));if(s>gs){gs=s;go=o}}
  const bl4=[];if(go>0)bl4.push([0,go]);for(let b=go;b<bars;b+=4)bl4.push([b,Math.min(bars,b+4)]);
  const lv=bl4.map(([a,b])=>{let s=0;for(let i=a;i<b;i++)s+=sm[i];return s/(b-a)}),so=[...lv].sort((a,b)=>a-b),q=f=>so[Math.floor(f*(so.length-1))];
  const hiT=lerp(q(0.35),q(0.95),0.5),loT=lerp(q(0.05),q(0.95),0.38);
  let kinds=lv.map(v=>v>=hiT?'drop':v>=loT?'verse':'break');
  kinds=kinds.map((k,i)=>i===0?(k==='drop'?'verse':'intro'):k);
  for(let i=0;i<kinds.length-1;i++)if(kinds[i+1]==='drop'&&kinds[i]!=='drop'&&i>0)kinds[i]='build';
  if(kinds[kinds.length-1]!=='drop')kinds[kinds.length-1]='outro';
  const sections=[];bl4.forEach(([a,b],i)=>{const p=sections[sections.length-1];if(p&&p.kind===kinds[i]&&!(kinds[i]==='drop'&&p.to-p.from>=16))p.to=b;else sections.push({kind:kinds[i],from:a,to:b})});
  tick(0.8);await pause();
  // the harmony of each bar (its strongest pitch class) and the loudness of the voice of the song
  const chords=[];for(let b=0;b<bars;b++){const pc=new Float32Array(12);for(const f of[.1,.55]){const i0=Math.round((t0+(b+f)*4*beat)*sr),n=Math.min(Math.round(sr*.42),x.length-i0);if(n<2000)continue;for(let k=0;k<30;k++){const w=2*Math.PI*440*2**((43+k-69)/12)*4/sr,c=2*Math.cos(w);let s1=0,s2=0;for(let i=0;i<n;i+=4){const v=x[i0+i]+c*s1-s2;s2=s1;s1=v}pc[(43+k)%12]+=Math.sqrt(Math.max(0,s1*s1+s2*s2-c*s1*s2))}}let m=0;for(let k=1;k<12;k++)if(pc[k]>pc[m])m=k;chords.push([t0+b*4*beat,m]);if(b%16===0)await pause()}
  const step30=1/30/dt,le=[];for(let i=0;i<N/step30;i++){let s=0,c=0;for(let j=Math.floor(i*step30);j<(i+1)*step30&&j<N;j++){s+=mid[j]**2;c++}le.push(Math.sqrt(s/Math.max(1,c)))}{const v=[...le].sort((a,b)=>a-b),hi9=v[Math.floor(v.length*.98)]||1;for(let i=0;i<le.length;i++)le[i]=Math.min(99,Math.round(Math.pow(le[i]/hi9,1.3)*99))}
  const extra={events:{kick,snare,hat},chords,leadEnv:le};
  // onsets on the quarter-beat grid; pitch = the strongest melodic band around the hit
  const F=[];for(let m=57;m<=88;m++)F.push(440*2**((m-69)/12));
  const pitchAt=t=>{const n=Math.round(sr*0.09),i0=Math.round((t+0.02)*sr);let b=0,bm=72;for(let k=0;k<F.length;k++){let s=0;for(const h of[1,2]){const w=2*Math.PI*F[k]*h/sr,c=2*Math.cos(w);let s1=0,s2=0;for(let i=0;i<n;i+=2){const v=(x[i0+i]||0)+c*s1-s2;s2=s1;s1=v}s+=Math.sqrt(Math.max(0,s1*s1+s2*s2-c*s1*s2))/h}s*=1-Math.abs(k-16)*0.012;if(s>b){b=s;bm=57+k}}return bm};
  const vals=[];for(let i=0;i<N;i+=3)vals.push(env[i]);vals.sort((a,b)=>a-b);const thr=vals[Math.floor(vals.length*0.86)];
  const onsets=[],step=beat/4;for(let k=0;k*step+t0<dur-2;k++){const t=t0+k*step,pos=k%16;const s=near(env,t)*(pos%4===0?1.25:pos%2===0?1:0.62);
    if(s>thr)onsets.push({t,dur:step,str:s/thr+(pos===0?1.2:pos%8===0?0.7:pos%4===0?0.45:pos%2===0?0.2:0),pitch:0,pos});if(k%160===0)await pause()}
  for(let i=0;i<onsets.length;i++){onsets[i].dur=(onsets[i+1]?.t??dur)-onsets[i].t;onsets[i].pitch=pitchAt(onsets[i].t);if(i%60===0){tick(0.8+0.2*i/onsets.length);await pause()}}
  tick(1);if(60/beat>132){const h=x=>Math.round(x/2);sections.forEach(q=>{q.from=h(q.from);q.to=h(q.to)});return{bpm:30/beat,beat:beat*2,t0,bars:h(bars),dur,sections:sections.filter(q=>q.to>q.from),onsets,...extra}}
  return{bpm:60/beat,beat,t0,bars,dur,sections,onsets,...extra};
}
// loudness curves for the picture (bass thump, overall level) at 60 per second
export function envelopes(x,sr){const n=Math.floor(x.length/sr*60),h=sr/60,b=new Float32Array(n),a=new Float32Array(n);let l1=0,l2=0;const k=1-Math.exp(-2*Math.PI*120/sr);let mb=1e-6,ma=1e-6;
  for(let i=0;i<n;i++){let s=0,q=0;const j0=Math.floor(i*h),j1=Math.floor((i+1)*h);for(let j=j0;j<j1;j++){const v=x[j];l1+=(v-l1)*k;l2+=(l1-l2)*k;s+=l2*l2;q+=v*v}b[i]=Math.sqrt(s/(j1-j0));a[i]=Math.sqrt(q/(j1-j0));mb=Math.max(mb,b[i]);ma=Math.max(ma,a[i])}
  for(let i=0;i<n;i++){b[i]/=mb;a[i]/=ma}return{bass:b,all:a}}

// ---- the chart. Every orb lies one slide to the left or right of the one before it. That is all there is to read.
export const STEP=5.0,REACH=.42,LATE=.20;
export function makeChart(song,moves){
  const B=song.beat,r=rng(77),pos=t=>Math.round((t-song.t0)/B*8),secAt=t=>{const b=(t-song.t0)/(4*B);return song.sections.find(s=>b>=s.from-1e-3&&b<s.to-1e-3)||song.sections[song.sections.length-1]};
  const kicks=moves.filter(m=>m.type==='kick'),flight=t=>kicks.find(m=>t>m.t+.05&&t<m.t+m.air*B-.12);
  const C=song.onsets.map(o=>{const p=pos(o.t),q=((p%32)+32)%32,t=song.t0+p*B/8;return{t,dur:o.dur,pitch:o.pitch,k:secAt(t).kind,fl:flight(t),w:(o.str||1)+(q===0?1:q%16===0?.7:q%8===0?.5:q%4===0?.25:0)+Math.min(1,o.dur/B)*.5}}).filter(o=>o.t>song.t0+1.6&&o.t<song.dur-(song.tail||3.2));
  // three layers of density: the first is always there, the others appear while you are flying high
  const lay=[[1.30,.70],[.86,.52],[.60,.42]],slow={intro:1.35,break:1.25,outro:1.5},P=[];
  lay.forEach(([g,f],i)=>{for(const c of[...C].sort((a,b)=>b.w-a.w)){if(c.tier)continue;const G=(c.fl?f:g)*(slow[c.k]||1);if(P.every(p=>Math.abs(p.t-c.t)>=G-.012)){c.tier=i+1;P.push(c)}}});
  P.sort((a,b)=>a.t-b.t);let last=74,dir=1,run=0;
  return P.map((c,i)=>{const jump=Math.abs(c.pitch-last);let d=c.pitch>last?1:c.pitch<last?-1:-dir;if(c.fl)d=-dir;else if(run>=1&&d===dir&&r()<.7)d=-d;run=d===dir?run+1:0;dir=d;last=c.pitch;
    return{i,t:c.t,d,wd:clamp(.72+jump*.085,.74,1.45),pitch:c.pitch,tier:c.tier,air:!!c.fl,dur:c.dur,hy:c.fl?clamp((c.pitch-74)*.34,-2.2,3):clamp((c.pitch-72)*.12,0,1.1),st:0,x:null}})}

// the latest event before t in a sorted list of [time, strength]
export const since=(A,t)=>{let a=0,b=A.length;while(a<b){const m=(a+b)>>1;if(A[m][0]<=t)a=m+1;else b=m}return a-1};
