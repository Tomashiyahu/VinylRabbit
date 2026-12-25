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
  const extra={events:{kick,snare,hat},chords,leadEnv:le,loud:be.map(v=>v*10)};
  // onsets on the quarter-beat grid; pitch = the strongest melodic band around the hit
  const F=[];for(let m=57;m<=88;m++)F.push(440*2**((m-69)/12));
  const pitchAt=t=>{const n=Math.round(sr*0.09),i0=Math.round((t+0.02)*sr);let b=0,bm=72;for(let k=0;k<F.length;k++){let s=0;for(const h of[1,2]){const w=2*Math.PI*F[k]*h/sr,c=2*Math.cos(w);let s1=0,s2=0;for(let i=0;i<n;i+=2){const v=(x[i0+i]||0)+c*s1-s2;s2=s1;s1=v}s+=Math.sqrt(Math.max(0,s1*s1+s2*s2-c*s1*s2))/h}s*=1-Math.abs(k-16)*0.012;if(s>b){b=s;bm=57+k}}return bm};
  const vals=[];for(let i=0;i<N;i+=3)vals.push(env[i]);vals.sort((a,b)=>a-b);const thr=vals[Math.floor(vals.length*0.86)];
  const onsets=[],step=beat/4;for(let k=0;k*step+t0<dur-2;k++){const t=t0+k*step,pos=k%16;const s=near(env,t)*(pos%4===0?1.25:pos%2===0?1:0.62);
    if(s>thr)onsets.push({t,dur:step,str:s/thr+(pos===0?1.2:pos%8===0?0.7:pos%4===0?0.45:pos%2===0?0.2:0),pitch:0,pos});if(k%160===0)await pause()}
  for(let i=0;i<onsets.length;i++){onsets[i].dur=(onsets[i+1]?.t??dur)-onsets[i].t;onsets[i].pitch=pitchAt(onsets[i].t);if(i%60===0){tick(0.8+0.2*i/onsets.length);await pause()}}
  tick(1);if(60/beat>132){const h=x=>Math.round(x/2);sections.forEach(q=>{q.from=h(q.from);q.to=h(q.to)});const L2=[];for(let i=0;i+1<be.length;i+=2)L2.push((be[i]+be[i+1])*5);return{bpm:30/beat,beat:beat*2,t0,bars:h(bars),dur,sections:sections.filter(q=>q.to>q.from),onsets,...extra,loud:L2}}
  return{bpm:60/beat,beat,t0,bars,dur,sections,onsets,...extra};
}
// loudness curves for the picture (bass thump, overall level) at 60 per second
export function envelopes(x,sr){const n=Math.floor(x.length/sr*60),h=sr/60,b=new Float32Array(n),a=new Float32Array(n);let l1=0,l2=0;const k=1-Math.exp(-2*Math.PI*120/sr);let mb=1e-6,ma=1e-6;
  for(let i=0;i<n;i++){let s=0,q=0;const j0=Math.floor(i*h),j1=Math.floor((i+1)*h);for(let j=j0;j<j1;j++){const v=x[j];l1+=(v-l1)*k;l2+=(l1-l2)*k;s+=l2*l2;q+=v*v}b[i]=Math.sqrt(s/(j1-j0));a[i]=Math.sqrt(q/(j1-j0));mb=Math.max(mb,b[i]);ma=Math.max(ma,a[i])}
  for(let i=0;i<n;i++){b[i]/=mb;a[i]/=ma}return{bass:b,all:a}}

// ---- what the level is made of: how loud every bar is, where the song holds its breath, where it strikes
export function shapeOf(song){
  if(song.shape)return song.shape;const B=song.beat,bar=4*B,n=song.bars,E=song.events||{kick:[],snare:[],hat:[]};let L=song.loud;
  if(!L||L.length<n){const lv={intro:.25,verse:.55,build:.66,drop:1,drop2:1,break:.30,outro:.35};L=[];for(let b=0;b<n;b++)L.push(lv[(song.sections.find(s=>b>=s.from&&b<s.to)||{}).kind]??.5)}
  else{const so=[...L].sort((a,b)=>a-b),lo=so[Math.floor(n*.06)],hi=so[Math.floor(n*.93)];L=L.map(v=>clamp((v-lo)/(hi-lo||1),0,1))}
  const cnt=(A,b)=>{let c=0;for(const q of A)if(q[0]>=song.t0+b*bar-.05&&q[0]<song.t0+(b+1)*bar-.05)c+=q[1];return c};
  const bars=[];for(let b=0;b<n;b++){const s=song.sections.find(q=>b>=q.from&&b<q.to)||song.sections[song.sections.length-1],k=s.kind.replace(/\d/,''),pv=b?L[b-1]:0,nx=b<n-1?L[b+1]:0;
    bars.push({b,e:L[b],k,sec:s,i:b-s.from,n:s.to-s.from,kick:cnt(E.kick,b),snare:cnt(E.snare,b),hush:k!=='break'&&k!=='intro'&&b>0&&b<n-1&&(L[b]<Math.min(pv,nx)-.22),hit:b>0&&L[b]-pv>.22})}
  return song.shape={bars,at:t=>bars[clamp(Math.floor((t-song.t0)/bar),0,n-1)]}}

// the line you sing: one octave jump of the listener's ear is not a jump of the melody, and every syllable sits on the grid it was meant for
export function tuneOf(song){
  if(song.tune)return song.tune;const B=song.beat,V=(song.voice&&song.voice.length>12?song.voice:song.onsets.map(q=>({t:q.t,d:q.dur*.9,p:q.pitch,g:.7}))).map(n=>({...n}));
  const K=[-24,-12,0,12,24];let D=K.map(k=>Math.abs(k)*.22),bk=[];for(let i=1;i<V.length;i++){const E=[],w=[];const far=V[i].t-V[i-1].t-V[i-1].d>1.6?.35:1;K.forEach((k,a)=>{let m=1e9,mi=0;K.forEach((q,b)=>{const c=D[b]+Math.min(14,Math.max(0,Math.abs(V[i].p+k-V[i-1].p-q)-3.5))*far+Math.abs(k)*.22;if(c<m){m=c;mi=b}});E.push(m);w.push(mi)});D=E;bk.push(w)}
  let q=D.indexOf(Math.min(...D));for(let i=V.length-1;i>=0;i--){V[i].p+=K[q];if(i)q=bk[i-1][q]}
  for(const n of V){let b=n.t,d=.052;for(const st of[B/4,B/3]){const g=song.t0+Math.round((n.t-song.t0)/st)*st,e=Math.abs(g-n.t)*(st===B/3?1.35:1);if(e<d){d=e;b=g}}n.t=lerp(n.t,b,.85)}
  // how high each syllable is within its own surroundings: -1 low … 1 high
  for(let i=0;i<V.length;i++){const W=[];for(let j=i;j>=0&&V[i].t-V[j].t<6;j--)W.push(V[j].p);for(let j=i+1;j<V.length&&V[j].t-V[i].t<6;j++)W.push(V[j].p);W.sort((a,b)=>a-b);const m=(W[Math.floor(W.length*.12)]+W[Math.floor(W.length*.88)])/2,r=Math.max(3.2,(W[Math.floor(W.length*.88)]-W[Math.floor(W.length*.12)])/2);V[i].m=m;V[i].r=r;V[i].u=clamp((V[i].p-m)/r,-1.15,1.15)}
  return song.tune=V}

// ---- the chart. Every light is a syllable of the song. The lights of a phrase make a chain that leaves the ground: low notes to the left, high notes to the right and higher up.
// A long note is a stream to hold on to. Some chains climb, and at their top a second path hangs in the air.
// level: 0 = 33 (the main notes), 1 = 45, 2 = 78 turns a minute (every syllable). reach = how early a light can be asked for, cone = how straight the swipe has to be (cosine)
// win: how long before its moment a light can be drawn into; far: how near the flight must have come; u: how many beats lie between lights in the quiet and in the loud parts
export const LEVELS=[{name:'33',long:.75,R:3.0,win:.95,late:.24,far:15,miss:.060,verse:[8,8],drop:[6,6,4],hi:13},{name:'45',long:.62,R:2.5,win:.72,late:.17,far:13,miss:.105,verse:[6,6,4],drop:[4,4,8],hi:17},{name:'78',long:.55,R:2.1,win:.56,late:.13,far:11,miss:.13,verse:[4,4,4,4],drop:[4,4,4,2,2],hi:20}];
// ---- weight. One law for the level that is laid out and for the rabbit that flies through it. At the top of a flight it hangs a little longer than a stone would
export const PH={G:23,S:19.5};
export const fly=(p,dt)=>{const g=PH.G*lerp(.58,1,smooth(1,8,Math.abs(p.vz)));p.vz=Math.max(-34,p.vz-g*dt);p.vx*=Math.exp(-.30*dt);p.x+=p.vx*dt;p.z+=p.vz*dt;return p};
export function makeChart(song,course,o={}){
  const X=o.X??9,lvl=o.level??1,LV=LEVELS[lvl],B=song.beat,bar=4*B,r=rng(77),sh=shapeOf(song),V=tuneOf(song),fl=course.flights,E1=course.end0-.35,roads=course.roads,AS=course.ascents,HOLD=clamp(B*.5,.13,.21);
  const wall=t=>course.walls.find(w=>t>w.t-.2&&t<w.e+.1),asc=t=>AS.find(A=>t>=A.t0-.02&&t<A.te-.02);
  // the lowest it can be at a moment, above the lie of the land
  const floor=(t,x,z=0)=>{const s=course.s(t),ln=course.line(s);let g=(course.flightAt(t)?course.base(t):course.ground(s,clamp(x,-X*1.2,X*1.2)))-ln;for(const q of roads)if(t>q.t0&&t<q.t1&&Math.abs(x-q.x)<q.w+.5){const h=q.h(s)-ln;if(z>h-2&&h>g)g=h}return g};
  // ---- when. A slow, even pulse that the hand can learn: every few beats, wider in the quiet parts, tighter in the loud ones; each light then sits on the note of the tune that is nearest, so it is always sung
  const u=[.5,1,2].map(k=>B*k).reduce((a,b)=>Math.abs(Math.log(b/.345))<Math.abs(Math.log(a/.345))?b:a),T=[];
  {let b=0;const secT=t=>course.secT?course.secT(t):null;let t=song.t0;while(t<E1-1.2){const q=sh.at(t+.1),loud=q.k==='drop'||q.k==='build',P=loud?LV.drop:LV.verse;let left=16;for(const n of P){if(left<=0)break;T.push(t);t+=n*u;left-=n}if(left>0)t+=left*u}}
  const pick=[];for(const t of T){if(t<song.t0+.6||t>E1)continue;let best=null,bw=0;for(const n of V){const d=Math.abs(n.t-t);if(d>u*.56)continue;const w=(1-d/(u*.8))*(.6+.5*n.g+.5*Math.min(1,n.d/B));if(w>bw){bw=w;best=n}}const q=best||{t,d:B*.5,p:69,g:.5,u:0};if(pick.length&&q.t-pick[pick.length-1].t<u*1.55)continue;pick.push(q)}
  // ---- where. The level is flown through once by a rabbit that throws itself well; every light hangs a little beyond where that flight has brought it, so each one is the answer to the throw before it
  const notes=[],gems=[],Hk=[0,24,52,88];let p={x:0,z:floor(song.t0,0),vx:0,vz:0},free=song.t0-1,prev=null,sinceL=9;
  const want=(t,i,px)=>{const A=asc(t),q=sh.at(t),side=i%2?1:-1;if(A){const k=Math.max(0,(t-A.t0)/A.U),s=Math.floor(k),v=k-s;if(s<2*A.top){const n=Math.floor(s/2);if(s%2===0)return{z:lerp(Hk[n]+5,Hk[n+1]+8,smooth(.05,.72,v)),x:lerp(px,A.roads[n+1].x,.7),lift:1};const R=A.roads[n+1];return{z:Hk[n+1]+(i%2?6:11),x:R.x+side*R.w*.6,on:1}}const R=A.roads[A.top];if(t<R.tb-.3)return{z:Hk[A.top]+(i%2?6:12),x:R.x+side*R.w*.6,on:1};return{z:lerp(Hk[A.top],9,smooth(R.tb-.3,A.te,t)),x:side*X*.5}}
    // on open land: low and wide, then high, by the force of the music
    const f=floor(t,0),hi=i%3===2||q.k==='drop'&&i%2===0;return{z:f+(hi?lerp(.62,1,q.e)*LV.hi:lerp(5.5,8.5,q.e)),x:side*X*(hi?.45:.82),lift:0}};
  // from p, thrown with S (or, S = 0, simply falling on), from the moment t0: which throw brings it best to where light i ought to be, and where that light then hangs
  const throwLaw=(i,z)=>{const nx=pick[i+1];if(!nx)return 1;const w=want(nx.t,i+1,0);return w.lift||w.z-z>9?1.34:nx.t-pick[i].t>2.4?1.12:1};
  const answer=(i,p,S,t0)=>{const t=pick[i].t,W=want(t,i,p.x),t1=t-.40,D0=clamp(6.5+(W.lift?2.2:0),5,LV.far*.72),XX=Math.max(X,asc(t)?20:0);let best=null;
    for(let a=S?.35:0;a<=(S?2.8:.01);a+=.08){const v=S?{x:p.x,z:p.z,vx:Math.cos(a)*S,vz:Math.sin(a)*S}:{x:p.x,z:p.z,vx:p.vx||0,vz:p.vz||0},G=[];let bad=0,gr=!S&&!v.vz&&p.z<=floor(t0,p.x,p.z)+.5,q=t0;
      while(q<t1-1e-4){const h=Math.min(.03,t1-q);q+=h;if(gr)v.z=floor(q,v.x,v.z);else{fly(v,h);const g=floor(q,v.x,v.z);if(v.vz<0&&v.z<=g){v.z=g;gr=true}else for(const R of roads)if(q>R.t0&&q<R.t1){const s=course.s(q),hR=R.h(s)-course.line(s);if(Math.abs(v.x-R.x)<R.w+1.2&&v.z<hR-1.8&&v.z>hR-R.w*1.4-2)bad++}}G.push([q,v.x,v.z,gr])}
      const dx=clamp(W.x-v.x,-D0,D0),dz=W.z-v.z,l=Math.hypot(dx,dz)||1,k=D0/Math.max(l,D0*.75),x=clamp(v.x+dx*k,-XX,XX);let z=v.z+dz*k;z=Math.max(z,floor(t,x,z)+(gr?4.2:3.2));const d=Math.hypot(x-v.x,z-v.z),cost=Math.abs(z-W.z)+Math.abs(x-W.x)*.55+bad*2+Math.max(0,d-LV.far*.8)*4+Math.max(0,4-d)*1.5+(gr&&t-t0<2.2?2.5:0);if(!best||cost<best.cost)best={cost,x,z,a,G}}
    best.aim=[Math.cos(best.a),Math.sin(best.a)];best.pw=throwLaw(i,best.z);return best};
  for(let i=0;i<pick.length;i++){const c=pick[i],t=c.t,W=want(t,i,p.x),best=answer(i,p,prev?PH.S*prev.pw:0,free);
    if(prev){prev.aim=prev.aim0=best.aim;
      // five diamonds on that flight
      const G=best.G.filter(g=>!g[3]);if(G.length>12){const n=G.length>34?5:4;for(let j=0;j<n;j++){const g=G[Math.floor((.20+.72*j/(n-1))*(G.length-1))];gems.push({t:g[0],x:g[1],h:g[2],fl:1,st:0,r:null})}}}
    // a long note is a stream to be carried along by; never two of them in a row
    let L=0;const nx=pick[i+1];if(c.d>=LV.long&&sinceL>0&&!(asc(t)&&W.lift)){L=Math.min(c.d-.08,bar*1.1,nx?nx.t-t-HOLD-LV.win*.55-.42:9);if(L<LV.long*.8)L=0}sinceL=L?0:sinceL+1;
    const k={i:notes.length,t,x:best.x,z:best.z,L,p:c.p,st:0,w:1+(L?L/B*.5:0),c:0,ci:0,cl:1,alt:null,A:asc(t)||null,pw:best.pw,pw0:best.pw};
    p={x:best.x,z:best.z,vx:0,vz:0};
    if(L){const N=14,a=c.c,cv=new Float32Array(N+1);if(a&&a.length>3){for(let q=0;q<=N;q++){const w=q/N*(a.length-1),z=Math.floor(w),v=a[z]+((a[z+1]??a[z])-a[z])*(w-z);cv[q]=clamp((v-c.p+Math.round((c.p-v)/12)*12)*.55,-2.6,2.6)}for(let z=0;z<3;z++)for(let q=1;q<N;q++)cv[q]=(cv[q-1]+2*cv[q]+cv[q+1])/4}
      const sw=(k.x>0?-1:1)*Math.min(11,3+5*L),up=Math.min(8,2+3*L),c0=cv[0],at=q=>{const w=clamp((q-t)/L,0,1),z=w*N,g=Math.min(N-1,Math.floor(z));return[w,cv[g]+(cv[g+1]-cv[g])*(z-g)-c0]};
      k.off=q=>{const[w,v]=at(q);return k.x+v*smooth(0,.15,w)*.6+sw*(1-Math.cos(Math.PI*w))/2};k.offY=q=>{const[w,v]=at(q);return k.z+v*.45*smooth(0,.15,w)+up*Math.sin(Math.PI*.60*w)};p={x:k.off(t+L),z:k.offY(t+L),vx:0,vz:0};for(let q=0;q<=6;q++){const T_=t+L*q/6,m=floor(T_,k.off(T_),k.offY(T_))+2.5-k.offY(T_);if(m>0){const o=k.offY;k.offY=z=>o(z)+m*smooth(t,t+L*.4,z);p.z=k.offY(t+L)}}}
    notes.push(k);prev=k;free=t+L+HOLD}
  // where the way is run and not flown, a line of them lies in the grass now and then
  {const put=(q,x,rd)=>{const s=course.s(q);if(!rd&&(course.gapAt(s)>.5||course.flightAt(q)))return;gems.push({t:q,x:rd?rd.x+x:x,r:rd||null,h:rd?0:course.ground(s,x),st:0})};
    const row=(a,b,rd)=>{let t=a;while(t<b-.7){const n=7,W=rd?rd.w-1.4:X*.8,x0=(r()*2-1)*W*.6,A=(r()*2-1)*W;for(let i=0;i<n;i++){const v=i/(n-1);if(t+i*.10<b)put(t+i*.10,lerp(x0,A,v*v*(3-2*v)),rd)}t+=.7+1.8+1.6*r()}};row(song.t0+.9,E1,null);for(const q of roads)row(q.ta+.5,q.tb-.3,q)}
  gems.sort((a,b)=>a.t-b.t);gems.forEach((g,i)=>g.i=i);
  // where a lost run begins again: the start of each phrase, on the ground
  const checks=[];for(let b=0;b<song.bars;b+=2){const t=song.t0+b*bar-.9*B;if(!fl.some(f=>f.t<t+.5&&f.e>t-.1)&&!wall(t)&&!asc(t))checks.push(t)}
  return{notes,gems,floor,answer,chains:notes.length,figs:[],roads,ascents:AS,checks,level:lvl,LV,X,total:notes.reduce((a,n)=>a+n.w,0)}}

// the latest event before t in a sorted list of [time, strength]
export const since=(A,t)=>{let a=0,b=A.length;while(a<b){const m=(a+b)>>1;if(A[m][0]<=t)a=m+1;else b=m}return a-1};
