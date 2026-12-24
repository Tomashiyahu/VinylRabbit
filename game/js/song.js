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

// ---- the chart. One rule: be where the light is when it arrives. Every light is a syllable of the song; low notes lie to the left, high notes to the right,
// in the air high notes are also higher. A long note is a stream to stay in. Waves ask for a leap, exactly on their beat; the biggest leaps end in a slam.
// level: 0 = 33 (the main notes), 1 = 45, 2 = 78 turns a minute (every syllable, and scratches in the record)
export const LEVELS=[{name:'33',gap:.46,long:.85,v:8.5,R:1.95,win:.20,miss:.030,scr:0},{name:'45',gap:.29,long:.64,v:12,R:1.75,win:.15,miss:.046,scr:8},{name:'78',gap:.165,long:.52,v:21,R:1.45,win:.115,miss:.052,scr:3.2}];
export function makeChart(song,course,o={}){
  const X=o.X??6.4,LV=LEVELS[o.level??1],B=song.beat,bar=4*B,r=rng(77),sh=shapeOf(song),V=tuneOf(song),fl=course.flights,E0=song.t0-.02,E1=course.end0-.35;
  const air=t=>fl.find(f=>t>f.t+.10&&t<f.e-.08),wall=t=>course.walls.find(w=>t>w.t-.2&&t<w.e+.1);
  // which syllables: the strong ones first, never closer together than this level allows
  const C=[];for(const n of V){if(n.t<E0||n.t>E1)continue;const p=(n.t-song.t0)/B,on=Math.abs(p-Math.round(p))<.06,h2=Math.abs(p*2-Math.round(p*2))<.12,dn=Math.abs(p/4-Math.round(p/4))<.02;C.push({n,w:n.g*.55+Math.min(1,n.d/B)*.55+(dn?.5:on?.34:h2?.14:0)})}
  const P=[];const free=(t,g)=>{for(const c of P)if(Math.abs(c.n.t-t)<g||c.L&&t>c.n.t&&t<c.n.t+c.L+g*.8)return false;return true};
  for(const c of [...C].sort((a,b)=>b.w-a.w)){if(!free(c.n.t,LV.gap))continue;let L=0;if(c.n.d>=LV.long){L=c.n.d-.10;for(const q of P)if(q.n.t>c.n.t&&q.n.t<c.n.t+L+LV.gap*.8)L=q.n.t-c.n.t-LV.gap*.8;for(const f of fl)for(const q of[f.t,f.e])if(q>c.n.t+.05&&q<c.n.t+L+.12)L=Math.min(L,q-c.n.t-.16);L=Math.min(L,bar*1.5);if(L<LV.long*.62)L=0}P.push({n:c.n,L})}
  P.sort((a,b)=>a.n.t-b.n.t);
  // where the song has no voice for more than a bar, the beat itself is laid out as lights
  {const add=[];let a=song.t0;const l=o.level??1;const fill=(a,b)=>{const hot=l===2&&sh.at((a+b)/2).k==='drop';if(b-a<(hot?1.7*B:l?bar*.85:bar*1.05))return;const st=hot?.5:l?1:2;for(let q=Math.ceil(((a-song.t0)/B+(hot?.35:.9))/st)*st;song.t0+q*B<b-(hot?.35:.7)*B;q+=st){const t=song.t0+q*B;add.push({n:{t,d:B*.5,p:72,g:.5,u:Math.sin((t-a)/(2*bar)*Math.PI*2)*.9},L:0,beat:1})}};for(const c of P){fill(a,c.n.t);a=c.n.t+c.L}fill(a,E1);P.push(...add);P.sort((a,b)=>a.n.t-b.n.t)}
  const notes=[];let px=0,pt=-9,pu=0,pp=0,pl=0;
  for(const c of P){const n=c.n,t=n.t,f=air(t),w=wall(t),e=sh.at(t).e;let x=X*Math.sign(n.u)*Math.pow(Math.abs(n.u),.75)*lerp(.80,1,e);const gap=Math.max(.05,t-pt);
    if(notes.length&&gap<2.2){const dp=n.p-pp;if(Math.abs(dp)<.75&&!c.beat)x=px;else{const d=Math.sign(c.beat?n.u-pu:dp)||1;const m0=Math.min(3.2,X*.62);if((x-px)*d<m0)x=px+d*m0;if(Math.abs(x)>X)x=clamp(px-d*m0,-X,X)}const m=LV.v*Math.max(.05,gap-(pl?.06:0));x=clamp(x,px-m,px+m)}
    if(w)x=clamp(x*.8+w.side*1.6,-X,X);x=clamp(x,-X,X);const k={i:notes.length,t,x,L:c.L,p:n.p,st:0,w:1+(c.L?c.L/B*.8:0),y:f?clamp(n.u,-1,1)*2.3+.5:0,air:!!f,beat:!!c.beat};
    if(c.L){const N=14,a=n.c,cv=new Float32Array(N+1);if(a&&a.length>3){for(let i=0;i<=N;i++){const q=i/N*(a.length-1),j=Math.floor(q),v=a[j]+((a[j+1]??a[j])-a[j])*(q-j);cv[i]=clamp((v-n.p+Math.round((n.p-v)/12)*12)*.55,-2.6,2.6)}for(let z=0;z<3;z++)for(let i=1;i<N;i++)cv[i]=(cv[i-1]+2*cv[i]+cv[i+1])/4}
      const sw=(k.x>0?-1:1)*Math.min(3.4,.9+1.5*c.L)*((o.level??1)?1:.6),c0=cv[0];k.off=q=>{const u=clamp((q-t)/c.L,0,1),z=u*N,i=Math.min(N-1,Math.floor(z));return clamp(k.x+(cv[i]+(cv[i+1]-cv[i])*(z-i)-c0)*smooth(0,.15,u)+sw*Math.sin(Math.PI*Math.min(1,c.L/bar*1.2)*u)*smooth(0,.3,u),-X*1.08,X*1.08)};px=k.off(t+c.L)}else px=k.x;
    pt=t+c.L;pl=c.L;pp=n.p;pu=n.u;notes.push(k)}
  // waves and slams
  const cues=[];for(const f of fl){cues.push({k:'up',t:f.t,f,st:0});if(f.slam)cues.push({k:'down',t:f.e,f,st:0})}cues.sort((a,b)=>a.t-b.t);
  // scratches: where the voice rests, the record under the grass is cut. They lie where you just were
  const cuts=[];if(LV.scr){let last=song.t0+bar*3;for(let i=0;i<notes.length-1;i++){const a=notes[i],b=notes[i+1],t0=a.t+a.L+.36,t1=b.t-.30;if(t1-t0<.10||a.t-last<LV.scr*B)continue;const t=(t0+t1)/2,q=Math.round((t-song.t0)/B*2)/2*B+song.t0,tc=q>t0&&q<t1?q:t;if(air(tc)||wall(tc)||cues.some(c=>Math.abs(c.t-tc)<.62)||course.gapAt(course.s(tc))>.5)continue;const x0=a.off?a.off(a.t+a.L):a.x,w=(o.level===2?2.7:2.1);if(Math.abs(b.x-x0)<w+1.2&&t1-t0<.5)continue;cuts.push({t:tc,x:clamp(x0,-X*.8,X*.8),w,st:0,seed:r()});last=tc}}
  // and cracks that run right across: there the only way is over. They open on the snare, in bars that have no wave of their own
  if(LV.scr){const sn=song.events?.snare||[];let lb=-9;for(let b=2;b<song.bars-1;b++){const q=sh.bars[b],ev=o.level===2?(q.k==='drop'?1:2):(q.k==='drop'?2:4);if(q.k==='intro'||q.k==='break'||q.hush||b-lb<ev)continue;const a=song.t0+b*bar;for(const k of[3,1,2]){const g=a+k*B;let t=g,bd=.09;for(const z of sn)if(Math.abs(z[0]-g)<bd){bd=Math.abs(z[0]-g);t=z[0]}if(air(t+.1)||air(t-.45)||wall(t-.4)||wall(t+.5)||cues.some(c=>t-c.t<.95&&c.t-t<1.0*Math.max(1,B/.6))||cuts.some(c=>Math.abs(c.t-t)<.8)||course.gapAt(course.s(t))>.5||t>E1-1)continue;cuts.push({t,x:0,w:99,full:true,st:0,seed:r()});lb=b;break}}cuts.sort((p,q)=>p.t-q.t)}
  // where a lost run begins again: the start of each phrase, on the ground
  const checks=[];for(let b=0;b<song.bars;b+=2){const t=song.t0+b*bar-.9*B;if(!air(t)&&!wall(t)&&!fl.some(f=>f.t>t&&f.t<t+.5))checks.push(t)}
  return{notes,cues,cuts,checks,level:o.level??1,LV,X,total:notes.reduce((a,n)=>a+n.w,0)}}

// the latest event before t in a sorted list of [time, strength]
export const since=(A,t)=>{let a=0,b=A.length;while(a<b){const m=(a+b)>>1;if(A[m][0]<=t)a=m+1;else b=m}return a-1};
