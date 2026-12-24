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
  // tempo: autocorrelation, softly preferring ~118
  let best=0,bl=50;const L0=Math.round(60/175/dt),L1=Math.round(60/72/dt);
  for(let lag=L0;lag<=L1;lag++){let s=0;for(let i=lag*2;i<N;i+=2)s+=env[i]*(env[i-lag]+0.5*env[i-2*lag]);const b=60/(lag*dt);s*=Math.exp(-0.5*Math.pow(Math.log2(b/118)/0.55,2));if(s>best){best=s;bl=lag}}
  tick(0.45);await pause();
  // exact period and phase together: slide a comb over the whole song
  const at=t=>{const i=Math.floor(t),f=t-i;return i>=0&&i+1<N?env[i]*(1-f)+env[i+1]*f:0};
  let per=bl,ph=0,bs=-1;const scan=(p0,p1,ps,qs)=>{for(let p=p0;p<=p1;p+=ps)for(let o=0;o<p;o+=qs){let s=0;for(let t=o;t<N;t+=p)s+=at(t);s/=N/p;if(s>bs){bs=s;per=p;ph=o}}};
  // refine in growing windows so that a long song cannot slip a beat
  {let p=bl,o=0;for(const[span,w,st]of[[2500,1.2,0.1],[8000,0.25,0.02],[N,0.05,0.004]]){let b=-1,bp=p,bo=o;const M=Math.min(N,span);for(let q=p-w;q<=p+w;q+=st)for(let k=0;k<q;k+=1){let s=0,c=0;for(let t=k;t<M;t+=q){s+=at(t);c++}s/=c;if(s>b){b=s;bp=q;bo=k}}p=bp;o=bo;await pause()}per=p;ph=o}
  tick(0.6);await pause();
  const beat=per*dt,nb=Math.floor((N-ph)/per);
  const near=(E,t,r=3)=>{const i=Math.round(t/dt);let m=0;for(let j=-r;j<=r;j++)m=Math.max(m,E[i+j]||0);return m};
  // downbeat: low-end attacks plus where the harmony/level changes
  let db=0,dbs=-1;for(let o=0;o<4;o++){let s=0;for(let k=o;k<nb;k++){const t=ph*dt+k*beat;const w=(k-o)%4===0?1:(k-o)%4===2?0.1:-0.35;s+=w*(near(fl,t)+0.4*near(fm,t))}if(s>dbs){dbs=s;db=o}}
  let t0=ph*dt+db*beat-.01;while(t0-4*beat>-0.05)t0-=4*beat;if(t0<0)t0+=4*beat;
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
  // onsets on the quarter-beat grid; pitch = the strongest melodic band around the hit
  const F=[];for(let m=57;m<=88;m++)F.push(440*2**((m-69)/12));
  const pitchAt=t=>{const n=Math.round(sr*0.09),i0=Math.round((t+0.02)*sr);let b=0,bm=72;for(let k=0;k<F.length;k++){let s=0;for(const h of[1,2]){const w=2*Math.PI*F[k]*h/sr,c=2*Math.cos(w);let s1=0,s2=0;for(let i=0;i<n;i+=2){const v=(x[i0+i]||0)+c*s1-s2;s2=s1;s1=v}s+=Math.sqrt(Math.max(0,s1*s1+s2*s2-c*s1*s2))/h}s*=1-Math.abs(k-16)*0.012;if(s>b){b=s;bm=57+k}}return bm};
  const vals=[];for(let i=0;i<N;i+=3)vals.push(env[i]);vals.sort((a,b)=>a-b);const thr=vals[Math.floor(vals.length*0.86)];
  const onsets=[],step=beat/4;for(let k=0;k*step+t0<dur-2;k++){const t=t0+k*step,pos=k%16;const s=near(env,t)*(pos%4===0?1.25:pos%2===0?1:0.62);
    if(s>thr)onsets.push({t,dur:step,str:s/thr+(pos===0?1.2:pos%8===0?0.7:pos%4===0?0.45:pos%2===0?0.2:0),pitch:0,pos});if(k%160===0)await pause()}
  for(let i=0;i<onsets.length;i++){onsets[i].dur=(onsets[i+1]?.t??dur)-onsets[i].t;onsets[i].pitch=pitchAt(onsets[i].t);if(i%60===0){tick(0.8+0.2*i/onsets.length);await pause()}}
  tick(1);return{bpm:60/beat,beat,t0,bars,dur,sections,onsets};
}
// loudness curves for the picture (bass thump, overall level) at 60 per second
export function envelopes(x,sr){const n=Math.floor(x.length/sr*60),h=sr/60,b=new Float32Array(n),a=new Float32Array(n);let l1=0,l2=0;const k=1-Math.exp(-2*Math.PI*120/sr);let mb=1e-6,ma=1e-6;
  for(let i=0;i<n;i++){let s=0,q=0;const j0=Math.floor(i*h),j1=Math.floor((i+1)*h);for(let j=j0;j<j1;j++){const v=x[j];l1+=(v-l1)*k;l2+=(l1-l2)*k;s+=l2*l2;q+=v*v}b[i]=Math.sqrt(s/(j1-j0));a[i]=Math.sqrt(q/(j1-j0));mb=Math.max(mb,b[i]);ma=Math.max(ma,a[i])}
  for(let i=0;i<n;i++){b[i]/=mb;a[i]/=ma}return{bass:b,all:a}}

// ---- the chart. Lanes are 4.2 m apart; every orb sits one lane to the left or right of the one before it, or above it.
export const STEP=4.2,HITW=0.16,EARLY=0.36;
const GAP={easy:1.45,normal:0.72,hard:0.47};
export function makeChart(song,moves,diff='normal',step=STEP){
  const B=song.beat,r=rng(77),notes=[];const secAt=t=>{const b=(t-song.t0)/(4*B);return song.sections.find(s=>b>=s.from-1e-3&&b<s.to-1e-3)||song.sections[song.sections.length-1]};
  const pos=t=>Math.round((t-song.t0)/B*4);           // sixteenth index
  const cand=song.onsets.map(o=>{const p=pos(o.t),q=((p%16)+16)%16,s=secAt(o.t);return{t:song.t0+p*B/4,dur:o.dur,pitch:o.pitch,k:s.kind,w:(o.str||1)+(q===0?1:q===8?0.7:q%4===0?0.5:q%2===0?0.25:0)+Math.min(1,o.dur/B)*0.5}}).filter(o=>o.t>song.t0+(diff==='easy'?3:2)*B&&o.t<song.dur-2.2);
  // launches: the lip of every kicker asks for a leap
  const ups=moves.filter(m=>m.type==='kick'&&!m.free).map(m=>({t:m.t,up:true,air:m.air,w:99,dur:B,pitch:0,k:secAt(m.t).kind}));
  const min={intro:1.2,break:1.3,outro:1.6,verse:1.0,build:0.95,drop:1,drop2:0.95};
  const picked=[...ups];const ok=(t,g)=>picked.every(p=>Math.abs(p.t-t)>=(p.up?Math.max(g,0.74*B):g)-1e-3);
  for(const c of[...cand].sort((a,b)=>b.w-a.w)){const g=GAP[diff]*B*(min[c.k]||1);if(ok(c.t,g*0.999))picked.push(c)}
  picked.sort((a,b)=>a.t-b.t);
  let lane=0,lastP=74,dir=1,run=0;
  for(let i=0;i<picked.length;i++){const c=picked[i],nx=picked[i+1]?picked[i+1].t:c.t+9;
    if(c.up){notes.push({t:c.t,d:0,lane,x:lane*step,hold:0,air:c.air});continue}
    let d=c.pitch>lastP?1:c.pitch<lastP?-1:(run>=1?-dir:dir);if(run>=(diff==='hard'?3:2)&&r()<0.8)d=-dir;
    if(lane+d>2||lane+d<-2)d=-d;run=d===dir?run+1:0;dir=d;lane+=d;lastP=c.pitch;
    let hold=0;const room=nx-c.t-0.34*B-(picked[i+1]?.up?0.4*B:0),want=Math.min(c.dur,room);
    if(want>=1.35*B&&c.dur>=1.4*B)hold=Math.min(want,4*B);
    notes.push({t:c.t,d,lane,x:lane*step,hold,amp:hold?(lane>0?-1:lane<0?1:-d)*(hold>1.9*B?4.6:3.4)*step/STEP:0,wave:hold>1.9*B?1:0.5})}
  notes.forEach((n,i)=>{n.i=i;const p=notes[i-1];n.step=step;n.link=p&&n.t-(p.t+p.hold)<1.6*B});
  return notes;
}
// lateral path of a long note, u = 0…1 along it
export const holdX=(n,u)=>n.x+n.amp*Math.sin(Math.PI*2*n.wave*u)*(n.wave===1?0.8:1);
