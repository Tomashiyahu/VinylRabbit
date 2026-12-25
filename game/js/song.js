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
export const LEVELS=[{name:'33',gap:.46,long:.85,v:12,R:2.3,win:.22,late:.20,reach:1.55,far:19,cone:.50,stun:.12,miss:.026,hi:9.5},{name:'45',gap:.29,long:.54,v:17,R:1.9,win:.16,late:.15,reach:1.35,far:18,cone:.62,stun:.22,miss:.050,hi:12.5},{name:'78',gap:.165,long:.52,v:26,R:1.6,win:.12,late:.11,reach:1.2,far:17,cone:.74,stun:.26,miss:.060,hi:14}];
export function makeChart(song,course,o={}){
  const X=o.X??9,lvl=o.level??1,LV=LEVELS[lvl],B=song.beat,bar=4*B,r=rng(77),sh=shapeOf(song),V=tuneOf(song),fl=course.flights,E0=song.t0-.02,E1=course.end0-.35,roads=course.roads,AS=course.ascents;
  const wall=t=>course.walls.find(w=>t>w.t-.2&&t<w.e+.1),asc=t=>AS.find(A=>t>=A.t0-.02&&t<A.te-.02),stepOf=t=>{const A=asc(t);return A?Math.floor((t-A.t0+.02)/A.U):-1},climb=t=>{const A=asc(t),q=stepOf(t);return A&&q%2===0&&q<2*A.top?A:null},above=t=>climb(t)?null:asc(t);
  const TAU=Math.PI*2;
  // where a light hangs for somebody who has got as far as storey k. Metres above the lie of the land
  const at=(A,k,t,j,ch)=>{const u=(t-A.t0)/A.U,q=Math.floor(u+1e-3),v=clamp(u-q,0,1),z=Math.sin(v*TAU*(A.U>3.2?1.6:1.25)+.5)*(q%4?-1:1)*A.side,r=A.roads[k];if(q%2===0&&q<2*A.top&&k<=q/2&&k<A.top&&A.roads[k+1].tb>A.t0+(q+1.5)*A.U){const up=A.roads[k+1],y0=k?r.H:0,x0=k?r.x*.7:0;// the way goes round the land it leads to: up beside its edge, and over it from above
        const e=Math.sign(x0-up.x)||-A.side,out=up.x+e*(up.w+5),v1=Math.min(1,v/.80),late=q/2>k;return{x:(v<.78||late&&v<.8?lerp(x0,out,smooth(0,.45,v))+e*1.5+z*lerp(4.8,2.2,v):lerp(out,up.x+e*1.5,smooth(.74,.98,v))),y:lerp(y0+3,up.H+4.4,Math.pow(v1,.95))-(v>.8?1.4*smooth(.85,1,v):0),up}}
    if(!k)return null;if(t<r.tb-.03){const g=ch.fig(t);return{x:r.x+g[0],y:r.H+g[1],on:1}};const w=Math.max(0,(t-r.tb)/A.U);if(w<1)return{x:lerp(r.x*.8,0,w)+z*lerp(3,6.5,w),y:Math.max(1.2,lerp(r.H-2,1,Math.pow(w,1.25))),dive:1};return null};
  // which syllables: the strong ones first, never closer together than this level allows
  const C=[];for(const n of V){if(n.t<E0||n.t>E1)continue;const p=(n.t-song.t0)/B,on=Math.abs(p-Math.round(p))<.06,h2=Math.abs(p*2-Math.round(p*2))<.12,dn=Math.abs(p/4-Math.round(p/4))<.02;C.push({n,w:n.g*.55+Math.min(1,n.d/B)*.55+(dn?.5:on?.34:h2?.14:0)})}
  const P=[];const free=(t,g)=>{for(const c of P)if(Math.abs(c.n.t-t)<g||c.L&&t>c.n.t&&t<c.n.t+c.L+g*.8)return false;return true};
  for(const c of [...C].sort((a,b)=>b.w-a.w)){if(!free(c.n.t,LV.gap))continue;let L=0;const sq=stepOf(c.n.t);if(c.n.d>=LV.long&&(sq<0||sq%2===1&&sq<2*asc(c.n.t).top)){L=c.n.d-.10;for(const q of P)if(q.n.t>c.n.t&&q.n.t<c.n.t+L+LV.gap*.8)L=q.n.t-c.n.t-LV.gap*.8;for(const A of AS)for(let i=0,q=A.t0;i<2*A.top+3;i++,q=A.t0+i*A.U)if(q>c.n.t&&q<c.n.t+L+.1)L=q-c.n.t-.12;L=Math.min(L,bar*1.5);if(L<LV.long*.62)L=0}P.push({n:c.n,L})}
  const lay=(t,u)=>P.push({n:{t,d:B*.5,p:72,g:.5,u},L:0,beat:1});
  // the way up and the way down are always there: where the voice leaves room, the beat itself is laid out
  {let st=B/2;while(st<LV.gap*.98)st*=2;for(const A of AS)for(let q=0;q<2*A.top+2;q++){if(q%2&&q<2*A.top)continue;for(let t=A.t0+q*A.U;t<A.t0+(q+1)*A.U-.05;t+=st)if(free(t,LV.gap*.9))lay(t,.2)}}
  P.sort((a,b)=>a.n.t-b.n.t);
  // where the song has no voice for more than a bar, the beat itself is laid out as lights
  {const add=[];let a=song.t0;const fill=(a,b)=>{const hot=lvl===2&&sh.at((a+b)/2).k==='drop';const Q0=sh.at((a+b)/2);if(b-a<(hot?1.7*B:lvl?bar*.85:bar*1.05))return;const st=hot?.5:lvl?1:2;for(let q=Math.ceil(((a-song.t0)/B+(hot?.35:.9))/st)*st;song.t0+q*B<b-(hot?.35:.7)*B;q+=st){const t=song.t0+q*B;if((sh.at(t).k!=='drop'||Math.floor(q/8)%2)&&!asc(t))continue;if(asc(t)&&!climb(t)&&stepOf(t)%2&&Math.floor(q/4)%2===0)continue;add.push({n:{t,d:B*.5,p:72,g:.5,u:Math.sin((t-a)/(2*bar)*Math.PI*2)*.9},L:0,beat:1})}};for(const c of P){fill(a,c.n.t);a=c.n.t+c.L}fill(a,E1);P.push(...add);P.sort((a,b)=>a.n.t-b.n.t)}
  // chains: a breath in the voice ends one, and so does the foot of a climb
  const chains=[];{let c=null,e=-9;for(const p of P){const t=p.n.t,k=climb(t),z=asc(t)||null,y=z?1+stepOf(t):0;if(!c||t-e>Math.max(.92,LV.gap*2.4)||c.length>=(lvl?10:7)&&!z||z!==c.z||y!==c.y){if(c&&c.length&&z&&c.z===z&&y===c.y);else{c=[];c.z=z;c.y=y;chains.push(c)}}c.push(p);e=t+p.L}}
  const notes=[];let px=0,py=0,pt=-9,pu=0,pp=0;
  // some phrases are sung running, from side to side along the grass; others rise into the air and come down again. Loud ones fly, quiet ones run, and never two of a kind for long
  {let run=0,fly=0;for(const ch of chains){const e=sh.at(ch[0].n.t).e;ch.hi=ch.z?false:ch.length<3?false:run>=1&&(e>.35||run>=2)&&!(fly>=(e>.75?2:1));if(ch.hi){fly++;run=0}else{run++;fly=0}}}
  // every third phrase on open ground is not drawn but run: the tune lies in the grass as a trail of diamonds, and the rabbit is led along it from side to side
  const trails=[];{let q=0;for(let i=1;i<chains.length-1;i++){const ch=chains[i],t=ch[0].n.t,e=ch[ch.length-1];if(ch.length<4||climb(t)||wall(t)||ch.hi&&!ch.z||course.flights.some(f=>f.gap&&f.t<e.n.t&&f.e>t))continue;if(ch.z&&stepOf(t)>=2*ch.z.top+1)continue;if(++q%3)continue;trails.push(ch);chains.splice(i,1);i--}}
  // the figures. Each is one stroke of the hand: where on it a light sits is a matter of its time, so the rhythm of the phrase is the spacing of the lights, and a long note is a piece of the stroke itself
  const FIG={arc:u=>[-1+2*u,Math.sin(Math.PI*u)],smile:u=>[-1+2*u,1-.95*Math.sin(Math.PI*u)],wave:u=>[-1+2*u,.5-.5*Math.cos(TAU*1.5*u)],ess:u=>[Math.sin(TAU*u)*.95,u],fall:u=>[Math.sin(TAU*u)*.95,1-u],loop:u=>[-.9*Math.sin(TAU*u*.90)+.35*(2*u-1),.5-.5*Math.cos(TAU*u*.90)],eight:u=>[.95*Math.sin(TAU*2*u*.94),.5-.5*Math.cos(TAU*u*.94)],spiral:u=>{const r=.22+.78*u,a=TAU*1.35*u-1.2;return[r*Math.cos(a),.5+.5*r*Math.sin(a)]},zig:u=>{const k=u*4,i=Math.floor(k),f=k-i;return[-1+2*u,i%2?1-f:f]},hook:u=>[u<.55?-1+2.9*u:.6-.9*Math.sin((u-.55)/.45*Math.PI),Math.min(1,u*1.25)*(u<.8?1:1-(u-.8)*1.2)]};
  const KIND={verse:['arc','ess','wave','smile','hook','loop'],drop:['loop','wave','eight','zig','spiral','ess'],build:['ess','zig','ess','wave'],break:['smile','loop','arc','eight','fall'],intro:['arc','smile'],outro:['smile','arc','fall']},NEED={arc:1,smile:3,wave:5,ess:3,fall:3,loop:5,eight:8,spiral:7,zig:5,hook:4};let fi=0,side=1,ex=0,ey=0;
  chains.forEach((ch,ci)=>{const on=!!ch.z;const t0=ch[0].n.t,l=ch[ch.length-1],t1=l.n.t+(l.L||0),Tm=Math.max(.05,t1-t0),q=sh.at(t0),L=KIND[q.k]||KIND.verse;let k;const cnt=ch.reduce((a,c)=>a+1+Math.floor(c.L/.5),0);for(let i=0;i<L.length;i++){k=L[(fi+i)%L.length];if(cnt>=NEED[k])break;k='arc'}fi++;
    const f=FIG[k],flip=[1,-1].map(z=>Math.abs(f(0)[0]*z*X*.9-(on?0:ex))),z=Math.abs(flip[0]-flip[1])<X*.25?side:flip[0]<flip[1]?1:-1;side=-side;
    let len=0;for(let i=1;i<=40;i++){const a=f((i-1)/40),b=f(i/40);len+=Math.hypot((b[0]-a[0])*X,(b[1]-a[1])*LV.hi)}
    // no faster than a hand can follow, and no smaller than an eye can read
    const g=clamp(LV.v*2.1*Tm/len,.5,1.05),Hc=LV.hi*(ch.hi?lerp(.85,1.05,q.e):.62)*g*Math.min(1.35,Math.sqrt(9.2/X)),w=(on?Math.min(X,6.8):X)*.95*lerp(.55,1,g),cx=on?0:clamp(ex*.35,-(X-w),X-w),y0=1.3+(ch.hi?1.2:0);
    ch.fig=t=>{const u=clamp((t-t0)/Tm,0,1),p=f(ch.length<2&&!l.L?.3:u);return[clamp(cx+p[0]*z*w,-X,X),y0+p[1]*Hc]};ch.kind=k;const e=ch.fig(t1);ex=e[0];ey=e[1]});
  chains.forEach((ch,ci)=>ch.forEach((c,j)=>{const n=c.n,t=n.t,w=wall(t),e=sh.at(t).e,K=climb(t),A=above(t),gap=Math.max(.05,t-pt),fg=ch.fig?ch.fig(t):[0,2];
    let x=fg[0],y=fg[1]+(ch.fig?clamp(n.u,-1,1)*.7:0);const near=notes.length&&gap<2.2;
    if(w){x=clamp(x*.75+w.side*1.4,-X,X);y*=.7}
    let lift=null;x=clamp(x,-X,X);
    if(near&&!K&&!ch.fig){const m=LV.v*1.9*gap,d=Math.hypot(x-px,y-py);if(d>m){x=px+(x-px)*m/d;y=py+(y-py)*m/d}}
    const k={i:notes.length,t,x,y,L:c.L,p:n.p,st:0,w:1+(c.L?c.L/B*.8:0),beat:!!c.beat,c:ci,ci:j,cl:ch.length,lift,fig:ch.fig||null,kind:ch.kind};
    {const Q=asc(t);if(Q){k.A=Q;k.q=stepOf(t);k.P=[];for(let z=0;z<=Q.top;z++)k.P.push(at(Q,z,t,j,ch));k.end=j===ch.length-1;if(k.P[0]){k.x=k.P[0].x;k.y=k.P[0].y}}}
    if(c.L){const N=14,a=n.c,cv=new Float32Array(N+1);if(a&&a.length>3){for(let i=0;i<=N;i++){const q=i/N*(a.length-1),z=Math.floor(q),v=a[z]+((a[z+1]??a[z])-a[z])*(q-z);cv[i]=clamp((v-n.p+Math.round((n.p-v)/12)*12)*.55,-2.6,2.6)}for(let z=0;z<3;z++)for(let i=1;i<N;i++)cv[i]=(cv[i-1]+2*cv[i]+cv[i+1])/4}
      const sw=(k.x>0?-1:1)*Math.min(8,2+3.2*c.L),up=ch.hi||j>0?Math.min(7,2+2.4*c.L):3.2,c0=cv[0],at=q=>{const u=clamp((q-t)/c.L,0,1),z=u*N,i=Math.min(N-1,Math.floor(z));return[u,cv[i]+(cv[i+1]-cv[i])*(z-i)-c0]};
      if(ch.fig&&!w){const x1=k.x-ch.fig(t)[0],y1=k.y-ch.fig(t)[1];k.off=q=>clamp(ch.fig(clamp(q,t,t+c.L))[0]+x1,-X*1.08,X*1.08);k.offY=q=>{const[u,v]=at(q);return Math.max(.5,ch.fig(clamp(q,t,t+c.L))[1]+y1+v*.45*smooth(0,.2,u))}}else{k.off=q=>{const[u,v]=at(q);return clamp(k.x+v*smooth(0,.15,u)*.7+sw*Math.sin(Math.PI*Math.min(1,c.L/bar*1.2)*u)*smooth(0,.3,u),-X*1.08,X*1.08)};k.offY=q=>{const[u,v]=at(q);return Math.max(.5,k.y+v*.45*smooth(0,.15,u)+up*Math.sin(Math.PI*.62*u))}}px=k.off(t+c.L);py=k.offY(t+c.L)}else{px=k.x;py=k.y}
    pt=t+c.L;pp=n.p;pu=n.u;notes.push(k)}));
  // diamonds: small lines of them drawn on every surface there is to run on, the way the paws would like to go
  const gems=[];{const put=(q,x,rd)=>{if(rd&&(q<rd.ta+.12||q>rd.tb-.12))return;const s=course.s(q);if(!rd&&(course.gapAt(s)>.5||course.flightAt(q)))return;gems.push({t:q,x:rd?rd.x+x:x,r:rd||null,h:rd?0:course.ground(s,x),st:0,i:gems.length,tr:1})},span=(a,b)=>trails.some(c=>c[0].n.t<b+.2&&c[c.length-1].n.t>a-.2);
    for(const ch of trails)for(const rd of[null,...roads]){const a=ch[0].n.t,b=ch[ch.length-1].n.t+(ch[ch.length-1].L||0);if(rd&&(rd.ta>b||rd.tb<a))continue;const W=rd?rd.w-1.3:X*.8,px=i=>clamp(ch[i].n.u,-1,1)*W;for(let i=0;i<ch.length;i++){const t=ch[i].n.t,t1=i<ch.length-1?ch[i+1].n.t:b;put(t,px(i),rd);const m=Math.floor((t1-t)/.11);for(let j=1;j<m;j++){const u=j/m,v=u*u*(3-2*u);put(lerp(t,t1,u),lerp(px(i),i<ch.length-1?px(i+1):px(i),v),rd)}}}
    const row=(a,b,rd)=>{let t=a;while(t<b-.5){const n=6+Math.floor(r()*8),k=Math.floor(r()*4),W=rd?rd.w-1.2:X*.95,x0=(r()*2-1)*W*.7,A=W*(.35+.5*r())*(r()<.5?-1:1),st=.085+.02*r();for(let i=0;i<n;i++){const u=i/(n-1),q=t+i*st;if(q>b)break;if(span(q,q))continue;let x=k===0?x0:k===1?x0+A*Math.sin(u*Math.PI):k===2?x0+(A-x0)*u:A*Math.sin(u*Math.PI*2);x=clamp(x,-W,W);const s=course.s(q);if(!rd&&(course.gapAt(s)>.5||course.flightAt(q)))continue;gems.push({t:q,x:rd?rd.x+x:x,r:rd||null,h:rd?0:course.ground(s,x),st:0,i:gems.length})}t+=n*st+.35+.9*r()}};
    row(song.t0+.8,E1,null);for(const q of roads)row(q.ta+.5,q.tb-.3,q);gems.sort((a,b)=>a.t-b.t)}
  // and on the figures: two or three small ones between one light and the next, for a line that keeps to the shape
  for(let i=1;i<notes.length;i++){const a=notes[i-1],b=notes[i];if(a.c!==b.c||!b.fig||b.t-a.t-a.L<.42)continue;const t0=a.t+a.L,n=b.t-t0>.8?3:2;b.jew=[];for(let j=1;j<=n;j++){const t=lerp(t0,b.t,j/(n+1)),p=b.fig(t);b.jew.push({t,x:p[0]-b.fig(b.t)[0],y:p[1]-b.fig(b.t)[1],st:0,i:i*3+j})}}
  // where a lost run begins again: the start of each phrase, on the ground
  const checks=[];for(let b=0;b<song.bars;b+=2){const t=song.t0+b*bar-.9*B;if(!fl.some(f=>f.t<t+.5&&f.e>t-.1)&&!wall(t)&&!asc(t))checks.push(t)}
  return{notes,gems,chains:chains.length,figs:chains,roads,ascents:AS,checks,level:lvl,LV,X,total:notes.reduce((a,n)=>a+n.w,0)}}

// the latest event before t in a sorted list of [time, strength]
export const since=(A,t)=>{let a=0,b=A.length;while(a<b){const m=(a+b)>>1;if(A[m][0]<=t)a=m+1;else b=m}return a-1};
