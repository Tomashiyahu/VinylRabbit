// The record in the sky is a sun, and the song is its light. Where the song has something to say the sun pulses, and its light pours forward over the land and the islands and burns there: wandering patches of light, never even.
// A rabbit that dives into the burn becomes a spot of light in it, glides there freely, and drinks light from it. Every further pulse of the sun throws it up out of the burn, on the beat.
import*as THREE from'three';
import{clamp,lerp,smooth,tuneOf}from'./song.js';
const LVS=[{name:'33',w:1.25,g:.6},{name:'45',w:1,g:.35},{name:'78',w:.78,g:.15}];
const PLAN={intro:{every:2,win:[0,1],pulse:4},verse:{every:2,win:[0,1.5],pulse:4},build:{every:2,win:[0,1.75],pulse:2},drop:{every:4,win:[0,3.5],pulse:2},break:{every:4,win:[0,2.5],pulse:4},outro:{every:2,win:[0,1],pulse:4}};
// islands in the air: a little stair of them for every phrase of the song, on alternate sides; put into the course before its land is built
export function addPlatforms(song,course){const B=song.beat,bar=4*B,T=b=>song.t0+b*bar,EN=song.dur-(song.tail||3.2),lastB=(EN-song.t0)/bar-1.5,old=course.roads.slice(),add=[];let side=1;
  for(let b=2;b<lastB;b+=2){const sec=song.sections.find(s=>b>=s.from&&b<s.to)||song.sections[0],k=sec.kind.replace(/\d/,''),n=k==='drop'?3:k==='intro'||k==='outro'?1:2,len=bar*.42,gap=bar*.16;side=-side;
    for(let i=0;i<n;i++){const t0=T(b)+bar*.25+i*(len+gap),t1=t0+len,x=side*(i%2?7.2:3.4),H=6.5+i*5.5;if(old.some(r=>t1>r.t0-1.2&&t0<r.t1+1.2&&Math.abs(r.x-x)<r.w+9)||course.flightAt(t0-.3)&&course.flightAt(t0-.3).final)continue;add.push({tier:1,isle:1,ta:t0,tb:t1,t0,t1,x,w:5.2,H,step:i})}}
  for(const r of add){r.s0=course.s(r.t0)-2;r.s1=course.s(r.t1)+2;r.h=s=>course.line(s)+r.H;course.roads.push(r)}course.roads.sort((a,b)=>a.t0-b.t0);return add}
const noise=(x,k)=>{const h=j=>{const v=Math.sin((j+k*57.3)*127.1)*43758.5;return v-Math.floor(v)},a=Math.floor(x),f=x-a,u=f*f*(3-2*f);return h(a)*(1-u)+h(a+1)*u};
export const DT=.05;
export function makeChart(song,course,o={}){const B=song.beat,bar=4*B,lvl=o.level??1,LV={...LVS[lvl]},V=tuneOf(song),S=song.sections,T=b=>song.t0+b*bar,kd=s=>s.kind.replace(/\d/,''),EN=song.dur-(song.tail||3.2),lastB=(EN-song.t0)/bar-1.2,zones=[],pulses=[],gems=[];
  const floor0=(t,x)=>course.flightAt(t)?course.base(t):course.ground(course.s(t),x),isles=course.roads.filter(r=>r.isle),used=new Set();let side=1,qi=0;
  for(const sec of S){const k=kd(sec),P=PLAN[k]||PLAN.verse;for(let b=Math.max(sec.from,2);b<sec.to-.4&&b<lastB;b+=P.every){const room=Math.min(sec.to,lastB)-b;if(P.win[1]>room+.01)continue;const a=T(b+P.win[0]),e=T(b+P.win[1]),q=qi++;side=-side;
    // where the burn wanders: the tune leads it from side to side, slowly; where the song is loud it is wide
    const n=Math.ceil((e-a)/DT),C=new Float32Array(n+1),Wd=new Float32Array(n+1),ps=V.filter(v=>v.t>a-.5&&v.t<e+.5),lo=ps.length?Math.min(...ps.map(v=>v.p)):0,hi=ps.length?Math.max(...ps.map(v=>v.p)):1;let x=side*2.5,tx=x;
    for(let i=0;i<=n;i++){const t=a+i*DT,v=ps.filter(v=>v.t<=t).pop();if(v)tx=lerp(-5.2,5.2,hi>lo?(v.p-lo)/(hi-lo):.5);x+=(tx-x)*(1-Math.exp(-DT*2.4));C[i]=x+2.0*(noise(t*1.1,q)-.5);Wd[i]=(1.7+2.6*noise(t*1.6,q+7)+.8*noise(t*4.1,q+11)+(k==='drop'?.5:0))*LV.w*smooth(0,.35,t-a)*smooth(0,.3,e-t)}
    // on the land it stops at every chasm; and wherever an island hangs in its time, light burns up there too
    const at=t=>clamp((t-a)/DT,0,n-.001),born=a-2*B;let ta=null;const push=(t0,t1,road)=>{if(t1-t0<.25)return;zones.push({q,t0,t1,road,born,a,n,C,Wd,k,i:zones.length})};
    for(let i=0;i<=n;i++){const t=a+i*DT,gap=!!course.flightAt(t);if(!gap&&ta===null)ta=t;if((gap||i===n)&&ta!==null){push(ta,t,null);ta=null}}
    for(const r of isles)if(r.t1>a+.2&&r.t0<e+bar*.5&&!used.has(r)){used.add(r);const m=Math.ceil((r.t1-r.t0)/DT),C2=new Float32Array(m+1),W2=new Float32Array(m+1);for(let i=0;i<=m;i++){const t=r.t0+i*DT;C2[i]=r.x+.5*(noise(t*1.7,q+3)-.5);W2[i]=r.w*(.42+.26*noise(t*1.9,q+5))*smooth(0,.3,t-r.t0)*smooth(0,.3,r.t1-t)}zones.push({q,t0:r.t0,t1:r.t1,road:r,born:Math.min(born,r.t0-2*B),a:r.t0,n:m,C:C2,Wd:W2,k,i:zones.length})}
    // the pulses of the sun: the first one pours the light out, ahead of the rabbit; the others come while it is in it
    pulses.push({t:born,first:1,q});for(let t=a+P.pulse*B;t<e-.3;t+=P.pulse*B)pulses.push({t,q})}}
  zones.sort((p,q)=>p.t0-q.t0).forEach((z,i)=>z.i=i);pulses.sort((p,q)=>p.t-q.t);
  for(const z of zones){z.cx=t=>{const u=clamp((t-z.a)/DT,0,z.n-.001),i=Math.floor(u);return lerp(z.C[i],z.C[i+1],u-i)};z.hw=t=>{const u=clamp((t-z.a)/DT,0,z.n-.001),i=Math.floor(u);return lerp(z.Wd[i],z.Wd[i+1],u-i)}}
  // diamonds on the islands, and a few in the grass between the burns
  for(const r of course.roads){const n=r.isle?3:Math.min(8,Math.floor((r.t1-r.t0)/B));for(let j=0;j<n;j++){const t=lerp(r.t0,r.t1,(j+1)/(n+1));gems.push({t,x:r.x+(r.isle?0:Math.sin(j*1.3)*r.w*.4),h:0,r,st:0,tier:1})}}
  for(let t=song.t0+6*B;t<EN;t+=B*2){if(zones.some(z=>!z.road&&t>z.t0-.3&&t<z.t1+.3))continue;const x=5*Math.sin(t*.37);gems.push({t,x,h:floor0(t,x),st:0,tier:0})}gems.sort((a,b)=>a.t-b.t).forEach((g,i)=>g.i=i);
  let tot=0;for(const z of zones)tot+=z.t1-z.t0;
  return{level:lvl,LV,seqs:[],notes:[],zones,pulses,gems,total:tot,roads:course.roads||[],checks:[],floor0}}

// ---------- how the burn looks: light lying on the land itself, ragged at its edges, alive inside
const MAXV=90000,NL=9;
export class SlabView{
  constructor(U){this.P=new Float32Array(MAXV*3);this.C=new Float32Array(MAXV*4);this.Mm=new Float32Array(MAXV*2);const g=this.geo=new THREE.BufferGeometry();g.setAttribute('aM',this.ma=new THREE.BufferAttribute(this.Mm,2).setUsage(THREE.DynamicDrawUsage));g.setAttribute('position',this.pa=new THREE.BufferAttribute(this.P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aC',this.ca=new THREE.BufferAttribute(this.C,4).setUsage(THREE.DynamicDrawUsage));this.uPulse={value:0};
    this.mat=new THREE.ShaderMaterial({uniforms:{uTime:U.uTime,uBeat:U.uBeat,uPulse:this.uPulse},transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:`attribute vec4 aC;attribute vec2 aM;varying vec4 vC;varying vec2 vM;varying float vD;void main(){vC=aC;vM=aM;vec4 c=viewMatrix*vec4(position,1.);vD=-c.z;gl_Position=projectionMatrix*c;}`,
      fragmentShader:`precision highp float;varying vec4 vC;varying vec2 vM;varying float vD;uniform float uTime,uBeat,uPulse;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        void main(){float u=vC.x,a=vC.z,lit=vC.w;vec2 p=vM;float big=n(p*.16),mid=n(p*.45+7.),fine=n(p*1.5+3.),rag=big*.5+mid*.35+fine*.15,e=1.-abs(u);
          // burned in: a ragged edge, darker and brighter blotches inside, embers where it is hottest
          float d=e+(rag-.5)*.75,m=smoothstep(.02,.26,d),rim=m*(1.-smoothstep(.10,.42,d)),hot=smoothstep(.45,.8,mid*.6+fine*.4),far=smoothstep(30.,190.,vD);
          float flow=n(p*.5+vec2(0.,-uTime*1.5)),ember=pow(n(p*2.6+vec2(uTime*.7,-uTime*2.)),7.);
          float I=m*(.07+.10*hot+.06*flow+.10*far+.10*uBeat+.34*uPulse+.08*lit)+rim*(.30+.22*far)+ember*m*.7;
          vec3 c=mix(vec3(.58,1.03,1.05),vec3(1.12,1.15,1.06),clamp(rim*.8+ember+hot*.4+uPulse*.6,0.,1.))*I;float al=clamp(m*(.14+.12*hot+.15*uPulse)+rim*.26,0.,.8),fz=smoothstep(.5,2.4,vD);gl_FragColor=vec4(c*a*fz,al*a*fz);}`});
    this.mesh=new THREE.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=5;this.near=[];this.A=[];this.B=[];for(let i=0;i<=NL;i++){this.A.push(new THREE.Vector3());this.B.push(new THREE.Vector3())}}
  // P(s,x,h,out): a place in the world
  update(ch,run,te,course,P,dt){let n=0;const Pa=this.P,Ca=this.C,Ma=this.Mm,XS=new Float32Array((NL+1)*2),XT=new Float32Array((NL+1)*2);this.uPulse.value*=Math.exp(-dt*4.5);
    const put=(p,u,v,a,l,xm,sm)=>{if(n>=MAXV)return;Pa[n*3]=p.x;Pa[n*3+1]=p.y;Pa[n*3+2]=p.z;Ca[n*4]=u;Ca[n*4+1]=v;Ca[n*4+2]=a;Ca[n*4+3]=l;Ma[n*2]=xm;Ma[n*2+1]=sm;n++};
    for(const z of ch.zones){if(z.t1<te-.5)continue;if(z.t0>te+3.8)break;if(te<z.born)continue;const t0=Math.max(z.t0,te-.5),t1=Math.min(z.t1,te+3.8);if(t1-t0<.02)continue;const m=Math.max(1,Math.ceil((t1-t0)/.07)),lit=run.sear===z?1:0,r=z.road;
      // the light pours forward from the sun: the far end of the burn comes last
      const A=t=>smooth(3.8,3.0,t-te)*smooth(0,.45,te-z.born-.5*(t-z.t0)/(z.t1-z.t0+.01))*smooth(-.5,-.2,t-te);let Ra=this.A,Rb=this.B;
      let Xa=XS,Xb=XT;const row=(t,R,X)=>{const s=course.s(t),c=z.cx(t),w=z.hw(t)+1.3;for(let i=0;i<=NL;i++){const x=c+w*(i/NL*2-1);X[i*2]=x;X[i*2+1]=s;P(s,x,(r?r.h(s):course.ground(s,x))+.24,R[i])}};row(t0,Ra,Xa);
      for(let j=1;j<=m;j++){const ta=lerp(t0,t1,(j-1)/m),tb=lerp(t0,t1,j/m),A0=A(ta),A1=A(tb);row(tb,Rb,Xb);for(let i=0;i<NL;i++){const u0=i/NL*2-1,u1=(i+1)/NL*2-1,j0=i*2,j1=i*2+2;put(Ra[i],u0,ta,A0,lit,Xa[j0],Xa[j0+1]);put(Ra[i+1],u1,ta,A0,lit,Xa[j1],Xa[j1+1]);put(Rb[i],u0,tb,A1,lit,Xb[j0],Xb[j0+1]);put(Ra[i+1],u1,ta,A0,lit,Xa[j1],Xa[j1+1]);put(Rb[i+1],u1,tb,A1,lit,Xb[j1],Xb[j1+1]);put(Rb[i],u0,tb,A1,lit,Xb[j0],Xb[j0+1])}const q=Ra;Ra=Rb;Rb=q;const q2=Xa;Xa=Xb;Xb=q2}}
    this.geo.setDrawRange(0,n);this.pa.needsUpdate=this.ca.needsUpdate=this.ma.needsUpdate=true;this.mesh.visible=n>0}}
