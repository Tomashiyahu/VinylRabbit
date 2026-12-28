// The record in the sky is a sun, and the song is its light. Where the song has something to say the sun flares, and its light pours forward over the land and burns there: across most of the width of the way, banks included, never even.
// A burn has ways inside itself: it draws in to a narrow neck that lies somewhere to one side, or parts in two around a dark middle, and opens again. A rabbit that dives into it becomes a wide pool of light in it and slides there almost at once from edge to edge.
// Every burn ends on the beat, and its end is the place to flick up out of it: onto one of the many short islands that hang over the way, which carry light of their own.
import*as THREE from'three';
import{clamp,lerp,smooth,tuneOf}from'./song.js';
const LVS=[{name:'33',w:1.12,g:.6,neck:2.3},{name:'45',w:1,g:.35,neck:1.7},{name:'78',w:.86,g:.15,neck:1.25}];
const PLAN={intro:{every:4,win:[1,3]},verse:{every:4,win:[0,3]},build:{every:4,win:[0,3]},drop:{every:4,win:[0,3.5]},break:{every:4,win:[0,2]},outro:{every:4,win:[0,2]}};
const noise=(x,k)=>{const h=j=>{const v=Math.sin((j+k*57.3)*127.1)*43758.5;return v-Math.floor(v)},a=Math.floor(x),f=x-a,u=f*f*(3-2*f);return h(a)*(1-u)+h(a+1)*u};
// What hangs over the way, phrase by phrase (two bars): either a stair of short islands that climbs high, or a chimney: one island, then walls of rock on alternate sides, each higher than the last, and an island at the top.
// Each piece begins and ends on the beat and is a little over a beat long. Put into the course before its land is built
export function addPlatforms(song,course){const B=song.beat,bar=4*B,T=b=>song.t0+b*bar,EN=song.dur-(song.tail||3.2),lastB=(EN-song.t0)/bar-2.5,old=course.roads.slice(),add=[],walls=[];let side=1,ph=0;
  const free=(t0,t1)=>t1<EN-1&&!(course.flightAt(t0-.3)&&course.flightAt(t0-.3).final),hit=q=>old.some(r=>q.t1>r.t0-.5&&q.t0<r.t1+.5&&Math.abs(r.x-q.x)<r.w+2.5&&Math.abs(r.H-(q.wall?q.h0:q.H))<8);
  const isle=(t0,x,H,w,step)=>({tier:1,isle:1,ta:t0,tb:t0+B,t0,t1:t0+B,x,w,H,step});
  for(let b=2;b<lastB;b+=2,ph++){const sec=song.sections.find(s=>b>=s.from&&b<s.to)||song.sections[0],k=sec.kind.replace(/\d/,''),r=j=>noise(b*1.37+j,23),calm=k==='intro'||k==='outro'||k==='break',t=T(b);side=-side;if(!free(t,t+9*B))continue;
    // a piece every beat and a half: off the end of one, a moment in the air, down into the next
    const make=sd=>{const L=[];if(calm||ph%2===0){const n=calm?3:5;for(let i=0;i<n;i++)L.push(isle(t+(.5+1.5*i)*B,sd*(i%2?-1:1)*(3.2+2.6*r(i)),6.4+5.6*i,3.7+.8*r(i+5),i))}
      else{L.push(isle(t+.5*B,sd*5.2,6.4,4.2,0));let sg=sd;for(let j=0;j<3;j++){const h0=14.5+5.2*j;L.push({wall:1,side:sg,x:sg*8.4,t0:t+(2+1.5*j)*B,t1:t+(3+1.5*j)*B,h0,h1:h0+2.6,hh:3.3});sg=-sg}L.push(isle(t+6.5*B,sg*4.6,30,4.6,4))}
      const cutAt=L.findIndex(hit);return cutAt<0?L:L.slice(0,cutAt)};
    let L=make(side);const L2=make(-side);if(L2.length>L.length)L=L2;for(let i=0;i<L.length;i++){if(i)L[i-1].next=L[i];(L[i].wall?walls:add).push(L[i])}}
  for(const r of add){r.s0=course.s(r.t0)-2;r.s1=course.s(r.t1)+2;r.h=s=>course.line(s)+r.H;course.roads.push(r)}course.roads.sort((a,b)=>a.t0-b.t0);course.lightWalls=walls;return add}
export const DT=.05;
export function makeChart(song,course,o={}){const B=song.beat,bar=4*B,lvl=o.level??1,LV={...LVS[lvl]},V=tuneOf(song),S=song.sections,T=b=>song.t0+b*bar,kd=s=>s.kind.replace(/\d/,''),EN=song.dur-(song.tail||3.2),lastB=(EN-song.t0)/bar-1.2,zones=[],pulses=[],gems=[];
  const floor0=(t,x)=>course.flightAt(t)?course.base(t):course.ground(course.s(t),x),isles=course.roads.filter(r=>r.isle);let side=1,qi=0;
  // on the land the light burns in areas, one to a phrase, each with a depth of its own and each different: one that draws in to a single place at its end, one that parts in two around a dark middle, one that is wide, then a neck to one side, then wide again
  for(let b=2;b<lastB+1;b++){const sec=S.find(s=>b>=s.from&&b<s.to)||S[0],k=kd(sec),calm=k==='intro'||k==='outro'||k==='break';if(calm&&b%2)continue;const a=T(b),e=a+3*B,q=qi++,ty=q%3;side=-side;
    const n=Math.ceil((e-a)/DT),C=new Float32Array(n+1),Wd=new Float32Array(n+1),HX=new Float32Array(n+1),HH=new Float32Array(n+1),necks=[],fx=side*(2.5+4.5*noise(q*1.9,43)),full=8.6*LV.w,D=e-a;
    if(ty===0)necks.push({t:e-.3,x:fx});else if(ty===2)necks.push({t:a+D*.5,x:fx});
    for(let i=0;i<=n;i++){const t=a+i*DT,u=(t-a)/D;let c=1.2*(noise(t*.8,q)-.5),w=full*(.86+.2*noise(t*1.3,q+7)),hx=0,hh=0;
      if(ty===0){const g=smooth(.45,.97,u);c=lerp(c,fx,g);w=lerp(w,LV.neck,g)}
      else if(ty===1){const g=smooth(.10,.32,u)*smooth(.92,.70,u);hh=(2.6+1.2*noise(q,5))*g*(.85+.3*noise(t*2.1,q+17));hx=c+1.5*Math.sin(t*1.3+q)}
      else{const g=Math.exp(-Math.pow((t-necks[0].t)/.30,2)),gc=Math.exp(-Math.pow((t-necks[0].t)/.7,2));c=lerp(c,fx,gc);w=lerp(w,LV.neck,g)}
      C[i]=c;Wd[i]=w*smooth(0,.25,t-a)*(ty===0?1:smooth(0,.2,e-t));HX[i]=hx;HH[i]=hh}
    const born=a-2*B;let ta=null;const push=(t0,t1)=>{if(t1-t0<.4)return;zones.push({q,t0,t1,road:null,born,a,n,C,Wd,HX,HH,k,end:t1>e-.05,necks:necks.filter(m=>m.t>t0&&m.t<t1)})};
    for(let i=0;i<=n;i++){const t=a+i*DT,gap=!!course.flightAt(t);if(!gap&&ta===null)ta=t;if((gap||i===n)&&ta!==null){push(ta,t);ta=null}}
    if(q%4===0)pulses.push({t:born,first:1,q})}
  // the walls: light burned into the side of a standing rock; whoever leans into it is drawn in, glides up along it, and is thrown out across the way
  for(const w of course.lightWalls||[]){const z={q:qi++,t0:w.t0,t1:w.t1,road:w,wall:1,side:w.side,x:w.x,h0:w.h0,h1:w.h1,hgt:w.hh,born:w.t0-3*B,a:w.t0,n:1,C:[0,0],Wd:[0,0],HX:[0,0],HH:[0,0],k:'',end:true,src:w};z.hc=t=>lerp(w.h0,w.h1,clamp((t-w.t0)/(w.t1-w.t0),0,1));w.zone=z;zones.push(z)}
  // every island carries light of its own, from one end to the other
  for(const r of isles){const m=Math.ceil((r.t1-r.t0)/DT),C2=new Float32Array(m+1),W2=new Float32Array(m+1),Z0=new Float32Array(m+1),q=qi++;for(let i=0;i<=m;i++){const t=r.t0+i*DT;C2[i]=r.x+.4*(noise(t*1.7,q+3)-.5);W2[i]=r.w*(.74+.10*noise(t*1.9,q+5))*smooth(0,.14,t-r.t0)*smooth(0,.12,r.t1-t)}const z={q,t0:r.t0,t1:r.t1,road:r,born:r.t0-3*B,a:r.t0,n:m,C:C2,Wd:W2,HX:Z0,HH:Z0,k:'',end:true};r.zone=z;zones.push(z)}
  zones.sort((p,q)=>p.t0-q.t0).forEach((z,i)=>z.i=i);for(const z of zones){const o=z.wall?z.src:z.road;z.next=o&&o.next?o.next.zone:null}for(const z of zones)if(!z.road&&z.end)z.next=zones.find(q=>q.road&&!q.wall&&q.road.step===0&&q.t0>z.t1+.6*B&&q.t0<z.t1+2.2*B)||null;pulses.sort((p,q)=>p.t-q.t);
  for(const z of zones){if(z.wall)continue;const at=(A,t)=>{const u=clamp((t-z.a)/DT,0,z.n-.001),i=Math.floor(u);return lerp(A[i],A[i+1],u-i)};z.cx=t=>at(z.C,t);z.hw=t=>at(z.Wd,t);z.hx=t=>at(z.HX,t);z.hh=t=>at(z.HH,t);
    // is a place in the light; and the nearest place that is
    z.inside=(t,x,m=0)=>{const c=z.cx(t),w=z.hw(t)+m;if(Math.abs(x-c)>w)return false;const hh=z.hh(t)-m;return!(hh>.25&&Math.abs(x-z.hx(t))<hh)};
    z.snap=(t,x,m=.8)=>{const c=z.cx(t),w=Math.max(.1,z.hw(t)-m);x=clamp(x,c-w,c+w);const hh=z.hh(t);if(hh>.25){const hx=z.hx(t);if(Math.abs(x-hx)<hh+m){const L=(c-w+hx-hh)/2,R=(c+w+hx+hh)/2;x=x<hx?Math.min(x,hx-hh-m):Math.max(x,hx+hh+m);if(x<c-w||x>c+w)x=x<hx?L:R}}return x}}
  // diamonds on the islands, and a few in the grass between the burns
  for(const r of course.roads){if(r.isle)continue;const n=Math.min(8,Math.floor((r.t1-r.t0)/B));for(let j=0;j<n;j++){const t=lerp(r.t0,r.t1,(j+1)/(n+1));gems.push({t,x:r.x+Math.sin(j*1.3)*r.w*.4,h:0,r,st:0,tier:1})}}
  for(let t=song.t0+6*B;t<EN;t+=B*2){if(zones.some(z=>!z.road&&t>z.t0-.3&&t<z.t1+.3))continue;const x=5*Math.sin(t*.37);gems.push({t,x,h:floor0(t,x),st:0,tier:0})}gems.sort((a,b)=>a.t-b.t).forEach((g,i)=>g.i=i);
  let tot=0;for(const z of zones)tot+=z.t1-z.t0;
  return{level:lvl,LV,seqs:[],notes:[],zones,pulses,gems,total:tot,roads:course.roads||[],checks:[],floor0}}

// ---------- how the burn looks: light burned into the land itself, ragged at its edges, blotched inside; and the rabbit in it, a wide pool of light that reaches from edge to edge
const MAXV=150000,NL=14;
export class SlabView{
  constructor(U){this.P=new Float32Array(MAXV*3);this.C=new Float32Array(MAXV*4);this.Mm=new Float32Array(MAXV*2);this.Zz=new Float32Array(MAXV*4);const g=this.geo=new THREE.BufferGeometry();const at=(n,A,k)=>{const b=new THREE.BufferAttribute(A,k).setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,b);return b};this.ma=at('aM',this.Mm,2);this.pa=at('position',this.P,3);this.ca=at('aC',this.C,4);this.za=at('aZ',this.Zz,4);this.uPulse={value:0};this.uSpot={value:new THREE.Vector4(0,0,0,0)};this.sp=0;
    this.mat=new THREE.ShaderMaterial({uniforms:{uTime:U.uTime,uBeat:U.uBeat,uPulse:this.uPulse,uSpot:this.uSpot},transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:`attribute vec4 aC,aZ;attribute vec2 aM;varying vec4 vC,vZ;varying vec2 vM;varying float vD;void main(){vC=aC;vM=aM;vZ=aZ;vec4 c=viewMatrix*vec4(position,1.);vD=-c.z;gl_Position=projectionMatrix*c;}`,
      fragmentShader:`precision highp float;varying vec4 vC,vZ;varying vec2 vM;varying float vD;uniform float uTime,uBeat,uPulse;uniform vec4 uSpot;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        void main(){float a=vC.z;vec2 p=vM;float big=n(p*.11),mid=n(p*.33+7.),fine=n(p*1.3+3.),rag=big*.45+mid*.35+fine*.2;
          // how deep in the burn this place is, in metres: from its outer edge, and from the dark middle where there is one
          float sx=mix(uSpot.x,uSpot.w,vC.x);float d=vZ.y-abs(p.x-vZ.x);if(vZ.w>.05)d=min(d,abs(p.x-vZ.z)-vZ.w);d+=(rag-.5)*1.9;
          float m=smoothstep(0.,.9,d),rim=m*(1.-smoothstep(.3,2.0,d)),blot=smoothstep(.30,.72,n(p*.07+11.)*.6+mid*.4),hot=smoothstep(.5,.85,mid*.6+fine*.4),far=smoothstep(30.,190.,vD);
          float flow=n(p*.4+vec2(0.,-uTime*1.5)),ember=pow(n(p*2.2+vec2(uTime*.7,-uTime*2.)),7.);
          float I=m*(.040+.045*blot+.05*hot*blot+.03*flow+.07*far+.05*uBeat+.22*uPulse)+rim*(.26+.20*far)+ember*m*.35;
          // the rabbit in it: a pool of light that fills the burn from edge to edge where it is, with its heart where the rabbit is and a wake behind
          float ds=p.y-uSpot.y,dx=p.x-sx,along=exp(-pow(ds/(ds>0.?4.5:10.),2.)),core=exp(-(dx*dx)/14.-(ds*ds)/(ds>0.?22.:70.)),sw=.5+.5*n(vec2(p.x*.5+uTime*1.3,p.y*.25-uTime*4.)),ring=exp(-pow((sqrt(dx*dx*.55+ds*ds*(ds>0.?.9:.25))-4.2)/1.3,2.)),pool=uSpot.z*vC.w*m*(along*(.085+.05*sw)+core*.26+ring*.06*sw+rim*along*.40);
          vec3 c=mix(vec3(.80,1.04,1.04),vec3(1.14,1.15,1.10),clamp(rim*.8+ember+hot*.4+uPulse*.6+pool,0.,1.))*(I+pool);float al=clamp(m*(.16+.12*blot+.15*uPulse)+rim*.26+pool*.9,0.,.88),fz=smoothstep(.5,2.4,vD);gl_FragColor=vec4(c*a*fz,al*a*fz);}`});
    this.mesh=new THREE.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=5;
    {const RN=6000;this.RP=new Float32Array(RN*3);this.RC=new Float32Array(RN*3);this.RN=RN;const rg=this.rgeo=new THREE.BufferGeometry();this.rpa=new THREE.BufferAttribute(this.RP,3).setUsage(THREE.DynamicDrawUsage);this.rca=new THREE.BufferAttribute(this.RC,3).setUsage(THREE.DynamicDrawUsage);rg.setAttribute('position',this.rpa);rg.setAttribute('aR',this.rca);
      this.rock=new THREE.Mesh(rg,new THREE.ShaderMaterial({side:THREE.DoubleSide,vertexShader:`attribute vec3 aR;varying vec3 vR;varying float vD;void main(){vR=aR;vec4 c=viewMatrix*vec4(position,1.);vD=-c.z;gl_Position=projectionMatrix*c;}`,
        fragmentShader:`precision highp float;varying vec3 vR;varying float vD;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
          void main(){float k=n(vR.xy*vec2(.9,.35))*.55+n(vR.xy*vec2(3.1,1.2))*.3+n(vR.xy*7.)*.15;vec3 c=mix(vec3(.13,.12,.17),vec3(.36,.33,.40),k)*vR.z;c=mix(c,vec3(.34,.50,.30),smoothstep(.75,1.,vR.z)*.5);c=mix(c,vec3(.80,.78,.88),smoothstep(60.,420.,vD)*.65);gl_FragColor=vec4(c,1.);}`}));this.rock.frustumCulled=false;this.rock.renderOrder=1}this.A=[];this.B=[];for(let i=0;i<=NL;i++){this.A.push(new THREE.Vector3());this.B.push(new THREE.Vector3())}this.XS=new Float32Array((NL+1)*2);this.XT=new Float32Array((NL+1)*2)}
  // P(s,x,h,out): a place in the world
  update(ch,run,te,course,P,dt){let n=0;const Pa=this.P,Ca=this.C,Ma=this.Mm,Za=this.Zz;this.uPulse.value*=Math.exp(-dt*4.5);this.sp+=((run.sear?1:0)-this.sp)*(1-Math.exp(-dt*(run.sear?18:7)));const sS=course.s(te);this.uSpot.value.set(run.x,sS,this.sp,run.H+1-course.line(sS));let rn=0;const RP=this.RP,RC=this.RC,rput=(p,u,v,sh)=>{if(rn>=this.RN)return;RP[rn*3]=p.x;RP[rn*3+1]=p.y;RP[rn*3+2]=p.z;RC[rn*3]=u;RC[rn*3+1]=v;RC[rn*3+2]=sh;rn++},v4=this.v4||(this.v4=[0,1,2,3,4,5,6,7].map(()=>new THREE.Vector3()));
    let zc=0,zw=0,zx=0,zh=0,fw=0,fl=0;const put=(p,a,xm,sm)=>{if(n>=MAXV)return;Pa[n*3]=p.x;Pa[n*3+1]=p.y;Pa[n*3+2]=p.z;Ca[n*4]=fw;Ca[n*4+3]=fl;Ca[n*4+2]=a;Ma[n*2]=xm;Ma[n*2+1]=sm;Za[n*4]=zc;Za[n*4+1]=zw;Za[n*4+2]=zx;Za[n*4+3]=zh;n++};
    for(const z of ch.zones){if(z.t1<te-.5)continue;if(z.t0>te+3.8)break;if(te<z.born)continue;const t0=Math.max(z.t0,te-.5),t1=Math.min(z.t1,te+3.8);if(t1-t0<.02)continue;const m=Math.max(1,Math.ceil((t1-t0)/.07)),r=z.road;fw=z.wall?1:0;fl=run.sear===z||run.wall===z?1:0;
      // the light pours forward from the sun: the far end of the burn comes last
      const A=t=>smooth(3.8,3.0,t-te)*smooth(0,.45,te-z.born-.5*(t-z.t0)/(z.t1-z.t0+.01))*smooth(-.5,-.2,t-te);let Ra=this.A,Rb=this.B,Xa=this.XS,Xb=this.XT;const Q=[[0,0,0,0],[0,0,0,0]];let qa=0;
      const row=(t,R,X,k)=>{const s=course.s(t);if(z.wall){const hc=z.hc(t),ln=course.line(s);Q[k][0]=hc;Q[k][1]=z.hgt;Q[k][2]=0;Q[k][3]=0;for(let i=0;i<=NL;i++){const g=hc+(z.hgt+1.4)*(i/NL*2-1);X[i*2]=g;X[i*2+1]=s;P(s,z.x-z.side*.62,ln+g,R[i])}return}const c=z.cx(t),hw=z.hw(t),w=hw+1.6;Q[k][0]=c;Q[k][1]=hw;Q[k][2]=z.hx(t);Q[k][3]=z.hh(t);for(let i=0;i<=NL;i++){const x=c+w*(i/NL*2-1);X[i*2]=x;X[i*2+1]=s;P(s,x,(r?r.h(s):course.ground(s,x))+.24,R[i])}};row(t0,Ra,Xa,0);
      for(let j=1;j<=m;j++){const ta=lerp(t0,t1,(j-1)/m),tb=lerp(t0,t1,j/m),A0=A(ta),A1=A(tb),qb=1-qa;row(tb,Rb,Xb,qb);const sa=()=>{[zc,zw,zx,zh]=Q[qa]},sb=()=>{[zc,zw,zx,zh]=Q[qb]};
        for(let i=0;i<NL;i++){const j0=i*2,j1=i*2+2;sa();put(Ra[i],A0,Xa[j0],Xa[j0+1]);put(Ra[i+1],A0,Xa[j1],Xa[j1+1]);sb();put(Rb[i],A1,Xb[j0],Xb[j0+1]);sa();put(Ra[i+1],A0,Xa[j1],Xa[j1+1]);sb();put(Rb[i+1],A1,Xb[j1],Xb[j1+1]);put(Rb[i],A1,Xb[j0],Xb[j0+1])}
        const q=Ra;Ra=Rb;Rb=q;const q2=Xa;Xa=Xb;Xb=q2;qa=qb}}
    for(const z of ch.zones){if(!z.wall||z.t1<te-.6)continue;if(z.t0>te+4.2)break;const a=z.t0-.12,b=z.t1+.12,m=8;for(let j=0;j<m;j++){const ta=lerp(a,b,j/m),tb=lerp(a,b,(j+1)/m);let k=0;for(const t of[ta,tb]){const s=course.s(t),ln=course.line(s),hc=z.hc(t),e=Math.min(t-a,b-t)/(b-a),tp=Math.sqrt(clamp(e*5,0.04,1)),lo=ln+hc-(z.hgt+2.6)*tp,hi=ln+hc+(z.hgt+2.2)*tp,xi=z.x-z.side*.5,xo=z.x+z.side*1.7;P(s,xi,lo,v4[k]);P(s,xi,hi,v4[k+1]);P(s,xo,hi-.8,v4[k+2]);P(s,xo,lo+1.2,v4[k+3]);k+=4}
        const s0=course.s(ta),s1=course.s(tb),F=(i0,i1,sh,u0,u1)=>{rput(v4[i0],u0,s0,sh);rput(v4[i1],u1,s0,sh);rput(v4[i0+4],u0,s1,sh);rput(v4[i1],u1,s0,sh);rput(v4[i1+4],u1,s1,sh);rput(v4[i0+4],u0,s1,sh)};F(0,1,.62,0,8);F(1,2,1.0,8,10);F(2,3,.8,10,18);F(3,0,.4,18,20)}}
    this.rgeo.setDrawRange(0,rn);this.rpa.needsUpdate=this.rca.needsUpdate=true;this.rock.visible=rn>0;
    this.geo.setDrawRange(0,n);this.pa.needsUpdate=this.ca.needsUpdate=this.ma.needsUpdate=this.za.needsUpdate=true;this.mesh.visible=n>0}}
