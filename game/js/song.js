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

// ---- the chart: what comes toward you, and when.
// A figure is a handful of orbs that fly in from the record and stop around the rabbit at different heights, to be drawn through in one stroke.
// Beads are small lights lying on the ground; pipes are long tunnels of light with beads of their own inside.
export function makeChart(song,moves,o={}){
  const X=o.X??6.8,Y=o.Y??9.2,B=song.beat,r=rng(77),pos=t=>Math.round((t-song.t0)/B*8),grid=p=>song.t0+p*B/8;
  const C=song.onsets.map(q=>{const p=pos(q.t),k=((p%32)+32)%32;return{p,t:grid(p),pitch:q.pitch,w:(q.str||1)+(k%8===0?.5:k%4===0?.3:0)+Math.min(1,q.dur/B)*.4}});
  // the n strongest notes of the tune between a and b, not too close together; where the tune is silent, the beat fills in
  const pick=(a,b,n,gap)=>{const P=[],ok=t=>P.every(q=>Math.abs(q.t-t)>=gap-.012);for(const c of C.filter(c=>c.t>=a-.02&&c.t<=b+.02).sort((p,q)=>q.w-p.w))if(P.length<n&&ok(c.t))P.push(c);
    for(const st of[4,2])for(let p=Math.ceil((a-song.t0)/B*8/st-.01)*st;P.length<n&&grid(p)<=b+.02;p+=st)if(ok(grid(p)))P.push({t:grid(p),pitch:74});return P.sort((p,q)=>p.t-q.t)};
  // shapes to draw, each from a low corner to a high one. x: -1..1, y: 0..1
  const SH={
    rise:u=>[-.85+1.7*u,.10+.90*u],
    arc:u=>[-.95*Math.cos(Math.PI*u*.92),.08+.92*Math.sin(Math.PI*.5*Math.min(1,u*1.12))],
    zig:(u,i)=>[(i%2?.78:-.78)*(1-.25*u),.10+.90*u],
    swoop:u=>[-.95+1.8*u,.62-1.5*u+2.0*u*u-.12*Math.sin(Math.PI*u)],
    ring:u=>{const a=2.7+5.15*u;return[.9*Math.cos(a),.54+.48*Math.sin(a)]},
    peak:u=>[-.9+1.75*u,.12+.88*(u<.55?u/.55*.86:.86-.55*Math.sin((u-.55)/.45*Math.PI)*.7+.14*(u-.55)/.45)],
    bolt:(u,i)=>[[-.75,.55,-.15,.85,.2,-.6][i%6],.08+.92*Math.pow(u,.85)]};
  const order={2:['rise'],3:['rise','arc','swoop','bolt'],4:['arc','zig','rise','peak','bolt'],5:['ring','zig','arc','peak','bolt'],6:['ring','zig','peak','arc']};
  const notes=[],figs=[],beads=[],tubes=[];let side=1,nf=0,ne={};
  for(const m of moves){
    if(m.type==='fig'){const span=m.e-m.t,gap=Math.max(.25,.44*B),n=clamp(Math.min(m.n,Math.floor(span/gap+.05)+1),2,6),T=pick(m.t,m.e,n,gap);if(T.length<2)continue;const k=T.length,L=order[Math.min(6,k)],q=m.shape||L[(ne[k]=(ne[k]??-1)+1)%L.length];side=-side;
      const top=Y*lerp(.62,1,m.s??.8),lo=2.7,P=T.map((c,i)=>{const[x,y]=SH[q](i/(k-1),i);return{x:x*X*side*lerp(.8,1,m.s??.8),y:lo+(top-lo)*clamp(y,0,1.04)}});
      for(let z=0;z<6;z++)for(let i=1;i<k;i++){const a=P[i-1],b=P[i],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),e=(3.3-d)*.5;if(e>0){const g=Math.abs(dx)<.05?side:dx/d;b.x=clamp(b.x+(g||side)*e*1.4,-X,X);a.x=clamp(a.x-(g||side)*e*1.4,-X,X);b.y+=e*.4}}
      const f={i:nf++,t:T[0].t,last:T[k-1].t,end:T[k-1].t+(m.dwell??1.0),n:k,got:0,left:k,shape:q,N:[],lo:Math.min(...P.map(p=>p.y)),hi:Math.max(...P.map(p=>p.y)),cx:(Math.min(...P.map(p=>p.x))+Math.max(...P.map(p=>p.x)))/2,big:!!m.big};
      T.forEach((c,i)=>{const o={i:notes.length,k:'orb',t:c.t,x:P[i].x,y:P[i].y,pitch:c.pitch,f,j:i,st:0,w:1};f.N.push(o);notes.push(o)});figs.push(f)}
    else if(m.type==='beads'){const d=B/4,n=Math.round((m.e-m.t)/d);for(let i=0;i<=n;i++){const u=i/Math.max(1,n),t=m.t+i*d;beads.push({k:'bead',t,x:clamp(m.x0+m.amp*Math.sin(Math.PI*2*(m.turns*u+m.ph)),-m.lim,m.lim),st:0,w:.2})}}
    else if(m.type==='tube'){const f=r()*6.28,wx=Math.min(X*.9,5.5),L=m.e-m.t,sd=side;const tb={i:tubes.length,t0:m.t,t1:m.e,B:[],
        // the pipe swings from side to side and rolls up and down around the arc of the leap it was laid on
        off:t=>{const u=clamp((t-m.t)/L,0,1),k=smooth(0,.16,u);return[sd*wx*Math.sin(Math.PI*2*(L/(4.2*B))*u*.5)*k*(1-.35*u),4.4+2.6*Math.sin(Math.PI*2*(L/(4*B))*u*.75+.0)*k+3.6*smooth(.62,1,u)]}};
      let a=f;for(let q=Math.ceil((m.t+.45*B-song.t0)/B*2);song.t0+q*B/2<m.e-.25*B;q++){a+=(q%4<2?1:-1)*(.7+r()*.5);tb.B.push({k:'glint',t:song.t0+q*B/2,ox:1.35*Math.cos(a),oy:1.35*Math.sin(a),st:0,w:.4})}tubes.push(tb)}}
  return{notes,figs,beads,tubes,total:notes.length+beads.reduce((a,b)=>a+b.w,0)+tubes.reduce((a,t)=>a+t.B.reduce((p,q)=>p+q.w,0),0)}}

// the latest event before t in a sorted list of [time, strength]
export const since=(A,t)=>{let a=0,b=A.length;while(a<b){const m=(a+b)>>1;if(A[m][0]<=t)a=m+1;else b=m}return a-1};
