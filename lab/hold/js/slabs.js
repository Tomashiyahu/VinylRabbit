// Boxes of light. Where the song says something that matters, boxes of light hang in the air, one for every note that counts, with air between them: a little to one side, a little higher, or simply level.
// A hand that presses while the rabbit is near one sends it in: it becomes the light inside and drinks the box as it goes. The hand lets go, leads it to a side, and presses again at the next.
import*as THREE from'three';
import{clamp,lerp,smooth,shapeOf,tuneOf}from'./song.js';
const LVS=[{name:'33',sp:[.70,.56],w:5.0,m:1.8},{name:'45',sp:[.52,.42],w:4.4,m:1.1},{name:'78',sp:[.36,.30],w:4.0,m:.6}];
// which bars of a phrase carry boxes, by the part of the song: [from, to] in bars
const PLAN={intro:{every:2,win:[[0,1]]},verse:{every:2,win:[[0,1.5]]},build:{every:2,win:[[0,1.6]]},drop:{every:4,win:[[0,3.4]]},break:{every:4,win:[[0,2.5]]},outro:{every:2,win:[[0,1]]}};
export const TH=2.2,LANES=[-6.6,-3.3,0,3.3,6.6];
export function makeChart(song,course,o={}){const B=song.beat,bar=4*B,lvl=o.level??1,LV={...LVS[lvl]},V=tuneOf(song),S=song.sections,T=b=>song.t0+b*bar,kd=s=>s.kind.replace(/\d/,''),EN=song.dur-(song.tail||3.2),lastB=(EN-song.t0)/bar-1.2;
  const floor0=(t,x)=>course.flightAt(t)?course.base(t):course.ground(course.s(t),x),seqs=[],notes=[],gems=[];let lane=2;
  for(const sec of S){const k=kd(sec),P=PLAN[k]||PLAN.verse;let nth=0;for(let b=Math.max(sec.from,2);b<sec.to-.4&&b<lastB;b+=P.every,nth++){const r=P.win[nth%P.win.length],room=Math.min(sec.to,lastB)-b;if(r[1]>room+.01)continue;
    const q={i:seqs.length,k,boxes:[],notes:[],st:0,got:0},a=T(b+r[0]),e=T(b+r[1]),fast=k==='drop'||k==='build',per=LV.sp[fast?1:0],u=B*.5>=per?B*.5:B;
    // a box for each note: from the tune where it sings, from the beat where it does not; close together, but never closer than a hand can let go and press again
    const C=[];for(const v of V)if(v.t>a+.05&&v.t<e-.15)C.push({t:v.t,p:v.p,d:v.d});for(let g=a+u;g<e-.15;g+=u)if(!C.some(c=>Math.abs(c.t-g)<per*.7))C.push({t:g,p:null,d:u*.5,grid:1});C.sort((p,q)=>p.t-q.t);
    const f0=V.find(v=>Math.abs(v.t-a)<.10),M=[{t:a,p:f0?f0.p:null,d:f0?f0.d:u*.5}];for(const c of C)if(c.t-M[M.length-1].t>=per)M.push(c);
    const ps=M.map(m=>m.p).filter(p=>p!==null),pmin=ps.length?Math.min(...ps):0,pmax=ps.length?Math.max(...ps):1;let h=0,lp=null;
    M.forEach((m,i)=>{const nx=M[i+1],len=clamp(Math.min(Math.max(m.d||0,.2),nx?nx.t-m.t-.15:9,e-m.t),.17,.40),t1=m.t+len;
      // across the width like the frets of a guitar: the pitch of the note chooses the place, never the same place twice running, never more than two places away
      let want=m.p===null?lane+(i%2?1:-1):Math.round((m.p-pmin)/Math.max(1,pmax-pmin)*4);if(i||seqs.length){if(want===lane)want+=m.p!==null&&lp!==null&&m.p<lp?-1:1;const far=m.t-M[Math.max(0,i-1)].t>=.45||!i?2:1;want=clamp(want,lane-far,lane+far);if(want<0)want=lane+1;if(want>4)want=lane-1}lane=clamp(want,0,4);const x=LANES[lane];
      const g0=floor0(m.t,x),g1=floor0(t1,x);let lift=0;for(let tt=m.t;tt<=t1+.001;tt+=.04)for(const dx of[-LV.w/2,0,LV.w/2])lift=Math.max(lift,floor0(tt,x+dx)-lerp(g0,g1,(tt-m.t)/len));
      const tgt=3.3+(m.p!==null?Math.round(Math.min(fast?4:2,(m.p-pmin)*.45))*1.8:i?h-3.3:0);h=i?clamp(tgt,h-1.8,h+1.8):3.3;if(m.p!==null)lp=m.p;
      const note={t:m.t,st:0,q,i:notes.length};notes.push(note);q.notes.push(note);q.boxes.push({t0:m.t,t1,x,h,g0,g1,lift,th:TH,w:LV.w,n:note,q,k:i,st:0})});
    q.t0=q.boxes[0].t0;q.t1=q.boxes[q.boxes.length-1].t1;q.x0=q.boxes[0].x;q.n=q.notes.length;
    // diamonds in the grass lead to where it begins
    const pq=seqs[seqs.length-1],from=pq?pq.t1+.6:song.t0;for(let j=2;j<=6;j++){const t=q.t0-j*B*.5;if(t<from)break;const gx=lerp(q.x0,(pq?pq.boxes[pq.boxes.length-1].x:0)*.5,j/7);gems.push({t,x:gx,h:floor0(t,gx),st:0,tier:0})}
    seqs.push(q)}}
  gems.sort((a,b)=>a.t-b.t).forEach((g,i)=>g.i=i);
  return{level:lvl,LV,seqs,notes,gems,total:notes.length,roads:course.roads||[],checks:[],floor0,top:(b,t)=>lerp(b.g0,b.g1,clamp((t-b.t0)/(b.t1-b.t0),0,1))+b.lift+b.h}}

// ---------- how they look: smooth, rounded, full of the rabbit's own light. The rabbit that enters one becomes its light and drinks it: what has been travelled is gone, and what is left is the time that is left
const MAXV=60000,NR=12,RING=[];for(let i=0;i<NR;i++){const a=(i+.5)/NR*Math.PI*2,c=Math.cos(a),s=Math.sin(a);RING.push([Math.sign(c)*Math.pow(Math.abs(c),.42),Math.sign(s)*Math.pow(Math.abs(s),.42)])}
export class SlabView{
  constructor(U){this.P=new Float32Array(MAXV*3);this.Nn=new Float32Array(MAXV*3);this.C=new Float32Array(MAXV*4);const g=this.geo=new THREE.BufferGeometry();g.setAttribute('position',this.pa=new THREE.BufferAttribute(this.P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aN',this.na=new THREE.BufferAttribute(this.Nn,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aC',this.ca=new THREE.BufferAttribute(this.C,4).setUsage(THREE.DynamicDrawUsage));
    this.mat=new THREE.ShaderMaterial({uniforms:{uTime:U.uTime,uBeat:U.uBeat},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:`attribute vec4 aC;attribute vec3 aN;varying vec4 vC;varying vec3 vN,vP;varying float vD;void main(){vC=aC;vN=aN;vP=position;vec4 c=viewMatrix*vec4(position,1.);vD=-c.z;gl_Position=projectionMatrix*c;}`,
      fragmentShader:`precision highp float;varying vec4 vC;varying vec3 vN,vP;varying float vD;uniform float uTime,uBeat;
        void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);float f=dot(N,V);if(f<0.)discard;float lit=vC.x,fl=vC.y,a=vC.z,head=vC.w,fr=pow(1.-f,2.2),far=smoothstep(25.,170.,vD);
          float up=.5+.5*N.y,I=.085+.05*up+.30*fr+.10*far+.05*uBeat+head*(.10+.12*lit)+fl*.10+lit*.03;
          vec3 c=mix(vec3(.46,1.0,1.08),vec3(1.0,1.17,1.20),clamp(fr*.8+head+fl,0.,1.))*I;
          float al=clamp(.50+.32*fr+.12*head+.15*far,0.,.94),fz=smoothstep(.5,2.4,vD);gl_FragColor=vec4(c*a*fz,al*a*fz);}`});
    this.mesh=new THREE.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=6;this.near=[];this.A=[];this.B=[];for(let i=0;i<NR;i++){this.A.push(new THREE.Vector3());this.B.push(new THREE.Vector3())}this.ca_=new THREE.Vector3();this.cb_=new THREE.Vector3();this.t0=new THREE.Vector3();this.t1=new THREE.Vector3();this.ax=new THREE.Vector3()}
  // P(s,x,h,out): a place in the world
  update(ch,run,te,course,P){let n=0;const Pa=this.P,Na=this.Nn,Ca=this.C,near=this.near;near.length=0;const nv=new THREE.Vector3();
    const put=(p,c,tip,k)=>{if(n>=MAXV)return;Pa[n*3]=p.x;Pa[n*3+1]=p.y;Pa[n*3+2]=p.z;nv.subVectors(p,c);if(nv.lengthSq()<1e-4)nv.copy(this.ax).multiplyScalar(tip);else nv.normalize().addScaledVector(this.ax,tip*.9).normalize();Na[n*3]=nv.x;Na[n*3+1]=nv.y;Na[n*3+2]=nv.z;Ca[n*4]=k[0];Ca[n*4+1]=k[1];Ca[n*4+2]=k[2];Ca[n*4+3]=k[3];n++};
    const Q=ch.seqs;for(let qi=Q.length-1;qi>=0;qi--){const q=Q[qi];if(q.t1<te-.6)break;if(q.t0>te+3.8)continue;
      for(let bi=q.boxes.length-1;bi>=0;bi--){const b=q.boxes[bi];if(b.t1<te-.6||b.t0>te+3.8)continue;const mine=run.in&&run.in.b===b,left=b.st&&!mine;
        // what has been travelled is gone
        const front=mine?clamp(te,b.t0,b.t1):left?Math.min(b.t1,Math.max(b.t0,b.oT)):b.t0,gone=b.st===0&&te>b.t1-.08?smooth(b.t1+.45,b.t1-.08,te):1,A=smooth(3.8,2.9,b.t0-te)*gone*(left?smooth(b.oT+.30,b.oT,te):1);if(A<.01||b.t1-front<.012)continue;
        const sw=mine?1.07+.03*Math.sin(te*24):1,hw=b.w*.5*sw,hh=b.th*.5*sw,lit=mine?1:run.ready===b?.5+.3*Math.sin(te*28):0,fl=mine?Math.exp(-(te-b.eT)*6):0;
        P(course.s(front),b.x,ch.top(b,front)-b.th*.5,this.t0);P(course.s(b.t1),b.x,ch.top(b,b.t1)-b.th*.5,this.t1);const L=this.t0.distanceTo(this.t1)||1e-3;this.ax.subVectors(this.t1,this.t0).divideScalar(L);const r=Math.min(.95,L*.45),dt=b.t1-front;
        // stations along it: rounded at both ends
        const ST=[[0,.08,-1],[.3*r,.72,-.55],[.65*r,.94,-.2],[r,1,0],[L-r,1,0],[L-.65*r,.94,.2],[L-.3*r,.72,.55],[L,.08,1]];let Ra=this.A,Rb=this.B,ca=this.ca_,cb=this.cb_;
        const ring=(st,R,c)=>{const t=front+dt*st[0]/L,s=course.s(t),mid=ch.top(b,t)-b.th*.5;P(s,b.x,mid,c);for(let i=0;i<NR;i++)P(s,b.x+RING[i][0]*hw*st[1],mid+RING[i][1]*hh*st[1],R[i])};ring(ST[0],Ra,ca);
        for(let j=1;j<ST.length;j++){ring(ST[j],Rb,cb);const h0=mine?Math.exp(-ST[j-1][0]*.5):0,h1=mine?Math.exp(-ST[j][0]*.5):0,k0=[lit,fl,A,h0],k1=[lit,fl,A,h1],ta=ST[j-1][2],tb=ST[j][2];
          for(let i=0;i<NR;i++){const i2=(i+1)%NR;put(Ra[i],ca,ta,k0);put(Ra[i2],ca,ta,k0);put(Rb[i],cb,tb,k1);put(Ra[i2],ca,ta,k0);put(Rb[i2],cb,tb,k1);put(Rb[i],cb,tb,k1)}const s=Ra;Ra=Rb;Rb=s;const c=ca;ca=cb;cb=c}
        if(b.t0>te-.1&&b.t0<te+1.2&&near.length<4)near.push({x:this.t0.x,y:this.t0.y,z:this.t0.z,w:.6*gone})}}
    this.geo.setDrawRange(0,n);this.pa.needsUpdate=this.na.needsUpdate=this.ca.needsUpdate=true;this.mesh.visible=n>0}}
