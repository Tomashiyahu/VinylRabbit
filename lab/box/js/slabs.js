// Boxes of light. Where the song says something that matters, boxes of light hang in the air, one for every note that counts, with air between them: a little to one side, a little higher, or simply level.
// A rabbit that dives into one is swallowed by it and becomes the light inside; a flick up throws it out again as a rabbit, toward the next.
import*as THREE from'three';
import{clamp,lerp,smooth,shapeOf,tuneOf}from'./song.js';
const LVS=[{name:'33',P:2,gap:.50,w:6.0,m:1.6,up:18},{name:'45',P:1,gap:.42,w:5.2,m:1.0,up:16},{name:'78',P:1,gap:.36,w:4.6,m:.7,up:13}];
// which bars of a phrase carry boxes, by the part of the song: [from, to] in bars
const PLAN={intro:{every:2,win:[[0,.9]]},verse:{every:2,win:[[0,1],[0,1.25]]},build:{every:2,win:[[0,1.25],[0,1.5]]},drop:{every:4,win:[[0,2.9],[0,3.2]]},break:{every:4,win:[[0,1.75]]},outro:{every:2,win:[[0,.9]]}};
export const TH=1.9;
export function makeChart(song,course,o={}){const B=song.beat,bar=4*B,lvl=o.level??1,LV={...LVS[lvl]},V=tuneOf(song),S=song.sections,T=b=>song.t0+b*bar,kd=s=>s.kind.replace(/\d/,''),EN=song.dur-(song.tail||3.2),lastB=(EN-song.t0)/bar-1.2;
  const floor0=(t,x)=>course.flightAt(t)?course.base(t):course.ground(course.s(t),x),line=t=>course.line(course.s(t)),seqs=[],notes=[],gems=[];let side=1,lastX=0;
  for(const sec of S){const k=kd(sec),P=PLAN[k]||PLAN.verse;let nth=0;for(let b=Math.max(sec.from,2);b<sec.to-.4&&b<lastB;b+=P.every,nth++){const r=P.win[nth%P.win.length],room=Math.min(sec.to,lastB)-b;if(r[1]>room+.01)continue;
    const q={i:seqs.length,k,boxes:[],notes:[],st:0,got:0},a=T(b+r[0]),e=T(b+r[1]),fast=k==='drop'||k==='build';
    // a box for each note that matters: from the tune where it sings, from the beat where it does not; never closer than a jump and a dive can follow
    const per=Math.max(.72,B*(fast?LV.P:Math.max(LV.P,B<.55?2:1.5))),C=[];for(const v of V)if(v.t>a+.05&&v.t<e-.25)C.push({t:v.t,p:v.p,d:v.d});for(let g=a+B;g<e-.25;g+=B)if(!C.some(c=>Math.abs(c.t-g)<per*.6))C.push({t:g,p:null,d:B*.5,grid:1});C.sort((p,q)=>p.t-q.t);
    const f0=V.find(v=>Math.abs(v.t-a)<.10),M=[{t:a,p:f0?f0.p:null,d:f0?f0.d:B*.5}];for(const c of C)if(c.t-M[M.length-1].t>=per)M.push(c);
    const ps=M.map(m=>m.p).filter(p=>p!==null),pmin=ps.length?Math.min(...ps):0;let x=clamp(lastX*.4+side*3,-6,6),dir=side,h=0,lp=null;side=-side;
    M.forEach((m,i)=>{const nx=M[i+1],len=clamp(Math.min(m.d||B*.5,nx?nx.t-m.t-LV.gap:9,e-m.t),.24,.38),t1=m.t+len;
      // the tune leads it to a side, and lifts it: a higher note is a higher box. Often the next one is simply level with this one
      if(i){let st=0;if(m.p!==null&&lp!==null&&m.p!==lp)st=Math.sign(m.p-lp)*(Math.abs(m.p-lp)>=4?5.4:3.6);else if(i%2===0)st=dir*3.6;if(Math.abs(x+st)>7){st=-st;dir=-dir}x+=st}if(m.p!==null)lp=m.p;
      const g0=floor0(m.t,x),g1=floor0(t1,x);let lift=0;for(let tt=m.t;tt<=t1+.001;tt+=.04)for(const dx of[-LV.w/2,0,LV.w/2])lift=Math.max(lift,floor0(tt,x+dx)-lerp(g0,g1,(tt-m.t)/len));
      const want=4.0+(m.p!==null?Math.min(fast?14:7,(m.p-pmin)*(fast?1.2:.7)):i?h-3.9:0),gp=i?m.t-M[i-1].t-(q.boxes[i-1].t1-q.boxes[i-1].t0):9,q25=Math.round(want/2.4)*2.4;
      h=i?clamp(q25,h-4.8,h+(gp>1.0?0:4.6)):4.0;if(i&&gp>1.2)h=Math.max(4.0,Math.min(h,q.boxes[i-1].h-2.4*Math.ceil((gp-1.2)/.2)));
      const note={t:m.t,st:0,q,i:notes.length};notes.push(note);q.notes.push(note);q.boxes.push({t0:m.t,t1,x,h,g0,g1,lift,th:TH,w:LV.w,n:note,q,k:i,st:0})});
    q.t0=q.boxes[0].t0;q.t1=q.boxes[q.boxes.length-1].t1;q.x0=q.boxes[0].x;q.n=q.notes.length;lastX=q.boxes[q.boxes.length-1].x;
    // diamonds in the grass lead to where it begins
    const pq=seqs[seqs.length-1],from=pq?pq.t1+.6:song.t0;for(let j=2;j<=6;j++){const t=q.t0-j*B*.5;if(t<from)break;const gx=lerp(q.x0,(pq?pq.boxes[pq.boxes.length-1].x:0)*.5,j/7);gems.push({t,x:gx,h:floor0(t,gx),st:0,tier:0})}
    seqs.push(q)}}
  gems.sort((a,b)=>a.t-b.t).forEach((g,i)=>g.i=i);
  return{level:lvl,LV,seqs,notes,gems,total:notes.length,roads:course.roads||[],checks:[],floor0,top:(b,t)=>lerp(b.g0,b.g1,clamp((t-b.t0)/(b.t1-b.t0),0,1))+b.lift+b.h}}

// ---------- how they look: boxes of glass in the rabbit's own light, bright along every edge. The one that has swallowed the rabbit swells and fills with it
const MAXV=40000;
export class SlabView{
  constructor(U){this.P=new Float32Array(MAXV*3);this.C=new Float32Array(MAXV*4);this.K=new Float32Array(MAXV*4);const g=this.geo=new THREE.BufferGeometry();g.setAttribute('position',this.pa=new THREE.BufferAttribute(this.P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aC',this.ca=new THREE.BufferAttribute(this.C,4).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aK',this.ka=new THREE.BufferAttribute(this.K,4).setUsage(THREE.DynamicDrawUsage));
    this.mat=new THREE.ShaderMaterial({uniforms:{uTime:U.uTime,uBeat:U.uBeat},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:`attribute vec4 aC,aK;varying vec4 vC,vK;varying float vD;void main(){vC=aC;vK=aK;vec4 c=viewMatrix*vec4(position,1.);vD=-c.z;gl_Position=projectionMatrix*c;}`,
      fragmentShader:`precision highp float;varying vec4 vC,vK;varying float vD;uniform float uTime,uBeat;
        void main(){float a=vC.w,lit=vK.z,fl=vK.w;vec2 e2=(1.-abs(vC.xy))*vK.xy;float e=min(e2.x,e2.y),far=smoothstep(25.,170.,vD),rw=.16+.5*far;
          float rim=smoothstep(rw,rw*.25,e),glow=exp(-e*1.4)*.5,top=vC.z<.5?1.:0.,front=vC.z>2.5?1.:0.;
          float body=.030+.022*top+.03*front+.02*far,swirl=.5+.5*sin(vC.x*5.+uTime*7.)*sin(vC.y*4.-uTime*5.);
          float I=body*(1.+.5*uBeat)+rim*(.34+.5*far+.5*fl)+glow*(.06+.16*lit+.3*fl)+lit*(.035+.05*swirl)+fl*.12;
          vec3 c=mix(vec3(.40,1.0,1.10),vec3(1.0,1.18,1.20),clamp(rim+fl+lit*.6,0.,1.))*I;
          float al=clamp(body*2.4+rim*.42+lit*.08+fl*.12,0.,.9),fz=smoothstep(.5,2.4,vD);gl_FragColor=vec4(c*a*fz,al*a*fz);}`});
    this.mesh=new THREE.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=6;this.near=[];const V=()=>[0,1,2,3].map(()=>new THREE.Vector3());this.v=V();this.w=V();this.c0=new THREE.Vector3();this.c1=new THREE.Vector3()}
  // P(s,x,h,out): a place in the world
  update(ch,run,te,course,P){let n=0;const Pa=this.P,Ca=this.C,Ka=this.K,near=this.near;near.length=0;
    const put=(p,u,v,f,a,k)=>{if(n>=MAXV)return;Pa[n*3]=p.x;Pa[n*3+1]=p.y;Pa[n*3+2]=p.z;Ca[n*4]=u;Ca[n*4+1]=v;Ca[n*4+2]=f;Ca[n*4+3]=a;Ka[n*4]=k[0];Ka[n*4+1]=k[1];Ka[n*4+2]=k[2];Ka[n*4+3]=k[3];n++};
    // a face: four corners, their place on the face from -1 to 1, and half its size in metres
    const quad=(a,b,c,d,u0,u1,v0,v1,f,A,du,dv,lit,fl)=>{const k=[du,dv,lit,fl];put(a,u0,v0,f,A,k);put(b,u1,v0,f,A,k);put(c,u0,v1,f,A,k);put(b,u1,v0,f,A,k);put(d,u1,v1,f,A,k);put(c,u0,v1,f,A,k)};
    for(const q of ch.seqs){if(q.t1<te-.9)continue;if(q.t0>te+3.8)break;
      for(const b of q.boxes){if(b.t1<te-.9||b.t0>te+3.8)continue;const mine=run.in&&run.in.b===b,age=b.st?te-b.eT:0,gone=b.st===0&&te>b.t1-.1?smooth(b.t1+.5,b.t1-.1,te):1,A=smooth(3.8,2.9,b.t0-te)*gone*(b.st&&!mine?smooth(b.oT+.45,b.oT,te):1);if(A<.01)continue;
        // it swells when it swallows, and breathes with what is inside it
        const sw=mine?1+.26*(1-Math.exp(-age*12))+.05*Math.sin(age*26)*Math.exp(-age*5):b.st?1+.26*Math.exp(-(te-b.oT)*9):1,hw=b.w*.5*sw,hh=b.th*.5*sw,lit=mine?1:run.ready===b?.45+.2*Math.sin(te*30):0,fl=b.st?Math.exp(-age*6)+(mine?0:Math.exp(-(te-b.oT)*7)):0,m=Math.max(1,Math.min(6,Math.ceil((b.t1-b.t0)/.12)));
        let v=this.v,w=this.w;const cut=(t,o)=>{const s=course.s(t),mid=ch.top(b,t)-b.th*.5;P(s,b.x-hw,mid+hh,o[0]);P(s,b.x+hw,mid+hh,o[1]);P(s,b.x-hw,mid-hh,o[2]);P(s,b.x+hw,mid-hh,o[3])};
        P(course.s(b.t0),b.x,ch.top(b,b.t0),this.c0);P(course.s(b.t1),b.x,ch.top(b,b.t1),this.c1);const dl=this.c0.distanceTo(this.c1)*.5;cut(b.t0,v);quad(v[0],v[1],v[2],v[3],-1,1,1,-1,3,A,hw,hh,lit,fl);
        for(let j=1;j<=m;j++){const g0=-1+2*(j-1)/m,g1=-1+2*j/m;cut(lerp(b.t0,b.t1,j/m),w);quad(v[0],v[1],w[0],w[1],-1,1,g0,g1,0,A,hw,dl,lit,fl);quad(v[2],v[3],w[2],w[3],-1,1,g0,g1,1,A,hw,dl,lit,fl);quad(v[0],v[2],w[0],w[2],1,-1,g0,g1,2,A,hh,dl,lit,fl);quad(v[1],v[3],w[1],w[3],1,-1,g0,g1,2,A,hh,dl,lit,fl);const s=v;v=w;w=s}
        quad(v[0],v[1],v[2],v[3],-1,1,1,-1,3,A,hw,hh,lit,fl);
        if(b.t0>te-.1&&b.t0<te+1.4&&near.length<4){const o=new THREE.Vector3();P(course.s(b.t0),b.x,ch.top(b,b.t0)-b.th*.5,o);near.push({x:o.x,y:o.y,z:o.z,w:.6*gone})}}}
    this.geo.setDrawRange(0,n);this.pa.needsUpdate=this.ca.needsUpdate=this.ka.needsUpdate=true;this.mesh.visible=n>0}}
