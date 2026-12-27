// The song, cut into figures. A figure is one breath of music: lights arrive on the notes of the tune, a hand draws through them, and the rabbit flies what was drawn and comes down on new land.
// c0: the landing before it (its lights gather around that moment) · d: the edge of the land, the last moment to fly · c1: the landing it leads to. All three are on the beat, landings always on the first of a bar.
// top: how many storeys of land the music has raised by then.
import{clamp,lerp,smooth,rng,shapeOf,tuneOf}from'./song.js';
export const Hk=[0,26,54,88],WID=[0,7.2,8,9];
// how long each figure of a four-bar phrase is, in bars: the quiet parts breathe, the loud ones do not
const PAT={intro:[2,2],verse:[2,1,1],build:[2,1,1],drop:[1,1,2],break:[2,2],outro:[2,2]};
export function figuresOf(song){if(song._fig)return song._fig;const B=song.beat,bar=4*B,q=Math.max(1,Math.round(2.6/bar)),T=b=>song.t0+b*bar,{bars}=shapeOf(song),EN=song.dur-(song.tail||3.2),end0=T(Math.round((EN-song.t0)/B)/4),F=[],S=song.sections;let vN=0,dN=0;
  const kd=s=>s.kind.replace(/\d/,''),lastB=Math.floor((end0-song.t0)/bar-1.2*q);
  let b=Math.max(q,1);const secAt=x=>S.find(s=>x>=s.from&&x<s.to)||S[S.length-1];const seen={};
  while(b<lastB){const s=secAt(b),k=kd(s),i=S.indexOf(s),nx=S[i+1],P=PAT[k]||PAT.verse;let n,strike=false;
    // the breath before a strike is for drawing; the flight begins at the strike itself
    if(nx&&kd(nx)==='drop'&&b>=nx.from-q&&b<nx.from){n=nx.from-b+q;strike=true}
    else{const r=Math.floor((b-s.from)/q);let a=0,j=0;const L=P.reduce((x,y)=>x+y,0);const m=((r%L)+L)%L;while(a+P[j]<=m){a+=P[j];j++}n=(a+P[j]-m)*q;
      if(nx&&b+n>nx.from){const to=kd(nx)==='drop'?nx.from-q:nx.from;if(to>b)n=to-b;else n=nx.from-b}if(k==='build'&&b-s.from>=(s.to-s.from)/2)n=Math.min(n,q)}
    n=Math.max(1,n);if(b+n>lastB)n=lastB-b;if(n<q)break;
    const c0=T(b),c1=T(b+n),e=bars[clamp(b+n-1,0,bars.length-1)].e,d=strike?T(nx.from):c0+(c1-c0)*.5,dr=kd(secAt(b+n-.01)),nth=k==='drop'||strike?dN:vN,key=dr+((b-s.from)%(4*q))+'/'+n;seen[key]=(seen[key]||0)+1;
    let top=dr==='intro'?1:dr==='verse'?(b-s.from<(s.to-s.from)/2?1:2):dr==='build'?2:dr==='drop'?3:dr==='break'?2:1;if(b+n>=lastB)top=1;
    F.push({i:F.length,b,n,c0,d,c1,k:dr,top,e,strike,slow:c1-c0>1.45*q*bar,lap:(strike||c1-c0<=1.45*q*bar?1:2)*B*Math.max(1,Math.round(.6/B)),pos:Math.floor((b-s.from)/q)%4,rep:seen[key],nth});b+=n}
  // what is flown toward from the edge: every storey of land for this landing, each to its own side of the way
  let z=1;F.forEach((f,i)=>{z=-z;const g=F[i+1],t1=(g?g.d:f.c1+2.2)+.30;f.X=[0,z*8.5,-z*13.5,z*5];f.roads=[null];for(let j=1;j<=f.top;j++)f.roads.push({tier:j,fig:i,ta:f.c1-f.lap,tb:t1,t0:f.c1-f.lap-.34,t1,x:f.X[j],w:WID[j],H:Hk[j]})});
  F.end0=end0;F.roads=F.flatMap(f=>f.roads.slice(1));
  // wide open sky with land in it, for the clouds and the far islands
  F.sky=[];for(let i=0;i<F.length;i+=5){const a=F[i],b=F[Math.min(F.length-1,i+4)];F.sky.push({t0:a.c0,te:b.c1,Y:Hk,top:Math.max(...F.slice(i,i+5).map(f=>f.top))})}
  return song._fig=F}

// ---------- the drawings. u: 0..1 along them; x -1..1, y 0..1
const PI=Math.PI,D={
  hill:u=>[2*u-1,Math.sin(PI*u)*.9+.05],bowl:u=>[2*u-1,1-Math.sin(PI*u)*.9],wave:u=>[2*u-1,.5+.48*Math.sin(2*PI*u)],
  rise:u=>[1.7*u-.85,Math.pow(u,1.25)],hook:u=>{const a=-PI*.75+PI*1.45*u;return[.86*Math.cos(a),.5+.5*Math.sin(a)]},
  loop:u=>{const a=-PI/2+2*PI*.86*u;return[.9*Math.sin(-a-PI/2)*-1,.5-.5*Math.cos(a+PI/2)]},
  zig:(u,k,m)=>[(k%2?1:-1)*(.62+.34*u),k/(m-1)],eight:u=>{const a=2*PI*u*.93+.2;return[.95*Math.sin(a),.5+.5*Math.sin(2*a)]},
  star:(u,k,m)=>{const n=m%2?m:m-1,a=-PI/2+PI*2*(k%n)*Math.floor(n/2)/n;return k>=n?[0,.5]:[.92*Math.cos(a),.5+.5*Math.sin(a)]},
  spiral:u=>{const a=-PI/2+PI*2.2*u,r=1-.62*u;return[r*Math.cos(a),.5+.5*r*Math.sin(a)]}};
const SHAPES={intro:['hill','wave'],verse:['hill','hook','rise','wave'],build:['rise','zig','bowl','zig'],drop:['zig','hook','loop','star'],break:['wave','loop','bowl','eight'],outro:['bowl','hill']};
const LVS=[{name:'33',add:-1,R:1.35,ink:3.2,late:.0},{name:'45',add:0,R:1,ink:2.35,late:0},{name:'78',add:1,R:.80,ink:1.75,late:.10}];
// a: width to height of the picture
export function makeChart(song,course,o={}){const F=figuresOf(song),B=song.beat,lvl=o.level??1,LV={...LVS[lvl]},V=tuneOf(song),r=rng(41),A=o.aspect??1.78,hw=Math.min(.74*A,.80),y0=-.06,y1=lerp(.60,.66,clamp((A-.6)/.8,0,1)),notes=[],gems=[];
  const u=[.25,.5,1].map(k=>B*k).reduce((a,b)=>Math.abs(b-.30)<Math.abs(a-.30)?b:a);let was='';
  // moments of music between a and b: notes of the tune where there are any, the beat's own subdivisions where there are not
  const moments=(a,b,n,g)=>{const C=[];for(const v of V)if(v.t>=a-.02&&v.t<=b)C.push(v.t);const grid=[];for(let k=Math.ceil((a-song.t0)/u-.01);song.t0+k*u<=b+.01;k++)grid.push(song.t0+k*u);const out=[];for(let i=0;i<n;i++){const w=lerp(a,b,n>1?i/(n-1):0),lo=out.length?out[out.length-1]+g:a-.02;let best=null,bc=9;for(const t of C)if(t>=lo&&Math.abs(t-w)<bc){bc=Math.abs(t-w);best=t}for(const t of grid)if(t>=lo&&Math.abs(t-w)+.09<bc){bc=Math.abs(t-w)+.09;best=t}out.push(best!==null&&bc<.34?best:Math.max(lo,w))}return out};
  const figs=F.map((f,i)=>{const len=f.c1-f.c0,base={intro:3,verse:f.slow?4:3,build:f.slow?4:4,drop:f.slow?6:4,break:5,outro:4}[f.k]||4;let m=clamp(base+(i<1?0:LV.add)+(f.nth&&f.k==='drop'?0:0),i<2?2:3,8);if(i===0)m=2;if(f.strike)m=clamp(5+LV.add,4,7);
    let L=SHAPES[f.k]||SHAPES.verse,nm=f.strike?'spiral':f.k==='drop'?(f.slow?['star','loop','spiral','eight'][(f.rep+3)%4]:['zig','hook','rise','wave','bowl'][(f.pos+Math.floor(f.rep/2)*2)%5]):L[(f.pos+(f.rep>1&&f.k!=='drop'?1:0))%L.length];if(nm===was)nm=L[(L.indexOf(nm)+1)%L.length];was=nm;const mir=(i>>1)%2?-1:1;
    // they come on the notes; the tune's own height bends the figure
    const a0=f.c0-(f.slow?1.0:.95)-(i===0?.6:0),a1=f.strike?f.d-.62:f.slow?f.c0+Math.min(1.55,(f.d-f.c0)*.56):f.c0+.02+LV.late,at=moments(a0,a1,m,.10),hs=at.map(t=>{const v=V.find(v=>Math.abs(v.t-t)<.06);return v?v.u:0});
    const P=at.map((t,k)=>{const[x,y]=D[nm](m>1?k/(m-1):.5,k,m),free=nm==='zig'||nm==='star'||nm==='loop'?.10:.26;return[x*mir*hw,lerp(y0,y1,clamp(lerp(y,.5+.5*hs[k],free),0,1))]});
    if(m===2){P[0]=[-.45*hw*mir,.10];P[1]=[.45*hw*mir,.40]}
    const G=Math.min(.27,hw*.62);for(let q=0;q<60;q++){for(let a=0;a<m;a++)for(let b=a+1;b<m;b++){let dx=P[b][0]-P[a][0],dy=P[b][1]-P[a][1],l=Math.hypot(dx,dy)||1e-3;if(l<G){const e=(G-l)/2/l;P[a][0]-=dx*e;P[a][1]-=dy*e;P[b][0]+=dx*e;P[b][1]+=dy*e}}for(const p of P){p[0]=clamp(p[0],-hw,hw);p[1]=clamp(p[1],y0,y1)}}
    const orbs=P.map((p,k)=>({f:i,k,t:f.c1,a:at[k],ax:p[0],ay:p[1],ph:r()*6.28,gold:0,st:0,w:1,i:notes.length+k}));
    // a golden one stands apart: a way round that is worth a whole storey
    if(f.slow&&f.top>=2&&f.k!=='intro'&&f.k!=='outro'){let best=null,bd=0;for(let y=y0;y<=y1+.12;y+=.06)for(let x=-hw;x<=hw+.001;x+=hw/6){let d=9;for(const p of P)d=Math.min(d,Math.hypot(p[0]-x,p[1]-y));d-=.10*Math.abs(y-.4);if(d>bd){bd=d;best=[x,y]}}if(bd>.16)orbs.push({f:i,k:m,t:f.c1,a:lerp(a0,a1,.45),ax:best[0],ay:best[1],ph:r()*6.28,gold:1,st:0,w:.5,i:notes.length+m})}
    // the shortest thread through them, in the order they came
    let ink=0;for(let k=1;k<m;k++)ink+=Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]);const go=orbs[m];if(go)ink+=.5*Math.hypot(go.ax-P[m-1][0],go.ay-P[m-1][1])+.15;
    notes.push(...orbs);return{...f,m,orbs,ink:Math.max(.5,ink),nm,sway:f.k==='drop'&&f.nth||f.k==='break'?1:.35}});
  // on every land a few diamonds, on the beat, where the paws go anyway
  for(const f of F){const g=F[f.i+1];if(!g)continue;for(let k=0;k<f.roads.length;k++){const R=f.roads[k],n=Math.min(6,Math.floor((g.d-f.c1-.35)/(B*.5)));for(let j=1;j<=n;j++){const t=f.c1+j*B*.5;gems.push({t,x:(R?R.x:0)+(R?R.w:7)*.42*Math.sin(j*1.1+f.i),h:0,r:R,tier:k,st:0})}}}gems.sort((a,b)=>a.t-b.t).forEach((g,i)=>g.i=i);
  return{level:lvl,LV,figs,notes,gems,hw,y0,y1,A,u,HS:lerp(15,12.5,clamp((A-.5)/1.2,0,1)),total:notes.reduce((s,n)=>s+n.w,0),roads:course.roads,moments}}
