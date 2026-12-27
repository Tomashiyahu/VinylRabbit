// Steps of light. Where the song says something that matters, wide flat slabs of light stand in the world, one for every note: the first one lies in the grass like a ramp.
// A rabbit that runs onto one is drawn into it and becomes light. From there the hand stays down and slides to where the slabs go on; where they end, a flick up throws it on, far higher than paws can jump.
import*as THREE from'three';
import{clamp,lerp,smooth,shapeOf,tuneOf}from'./song.js';
const LVS=[{name:'33',gap:.42,w:6.2,m:.9},{name:'45',gap:.30,w:5.2,m:.6},{name:'78',gap:.21,w:4.4,m:.4}];
// which bars of a phrase carry slabs, by the part of the song: [from, to] in bars; more than one run means a throw between them
const PLAN={intro:{every:2,runs:[[[0,.75]]]},verse:{every:2,runs:[[[0,.75]],[[0,.5],[.75,1.25]]]},build:{every:2,runs:[[[0,1]],[[0,.75],[1,1.5]]]},
  drop:{every:4,runs:[[[0,1.25],[1.75,2.75]],[[0,.75],[1.25,2],[2.5,3.1]]]},break:{every:4,runs:[[[0,1.75]]]},outro:{every:2,runs:[[[0,.75]]]}};
export function makeChart(song,course,o={}){const B=song.beat,bar=4*B,lvl=o.level??1,LV={...LVS[lvl]},V=tuneOf(song),S=song.sections,T=b=>song.t0+b*bar,kd=s=>s.kind.replace(/\d/,''),EN=song.dur-(song.tail||3.2),lastB=(EN-song.t0)/bar-1.2;
  const floor0=(t,x)=>course.flightAt(t)?course.base(t):course.ground(course.s(t),x),line=t=>course.line(course.s(t)),seqs=[],notes=[],gems=[];let side=1,lastX=0;
  for(const sec of S){const k=kd(sec),P=PLAN[k]||PLAN.verse;let nth=0;for(let b=Math.max(sec.from,2);b<sec.to-.4&&b<lastB;b+=P.every,nth++){let R=P.runs[nth%P.runs.length];const room=Math.min(sec.to,lastB)-b;R=R.filter(r=>r[1]<=room+.01);if(!R.length)continue;
    const q={i:seqs.length,k,pieces:[],runs:[],notes:[],st:0,got:0};let x=clamp(lastX*.4+side*3.2,-6.5,6.5),h=0,dir=side;side=-side;
    R.forEach((r,ri)=>{const a=T(b+r[0]),e=T(b+r[1]),fast=k==='drop'||k==='build',u=fast&&B*.5>=LV.gap?B*.5:B;
      // the moments of this run: the notes of the tune, and the beat where the tune is silent
      const C=[];for(const v of V)if(v.t>a+.05&&v.t<e-.3)C.push({t:v.t,p:v.p,d:v.d});const n0=C.length;for(let g=a+u;g<e-.3;g+=u)if(!C.some(c=>Math.abs(c.t-g)<LV.gap))C.push({t:g,p:null,d:u*.8,grid:1});C.sort((p,q)=>p.t-q.t);
      const first=V.find(v=>Math.abs(v.t-a)<.10),M=[{t:a,p:first?first.p:null,d:first?first.d:u}];for(const c of C){const l=M[M.length-1];if(c.t-l.t>=LV.gap&&(k!=='break'||!c.grid))M.push(c)}
      // where each stands: the tune leads it to the side, and every one is a step higher
      const rise=k==='drop'?1.3:k==='build'?1.5:k==='break'?.35:.7,p0=q.pieces.length;let lp=null;if(ri){h+=r[0]-R[ri-1][1]>.4?12:5;x=clamp(x+dir*3,-6.5,6.5)}
      M.forEach((m,i)=>{const nx=M[i+1],end=nx?nx.t:Math.min(e,m.t+Math.max(.38,Math.min(m.d||u,B))),ld=nx?clamp(.42*(nx.t-m.t),.11,.22):0;
        if(i){let st=0;if(m.p!==null&&lp!==null&&m.p!==lp)st=Math.sign(m.p-lp)*(Math.abs(m.p-lp)>=4?5.6:4.0);else if(i%2===0||m.p===null){st=dir*4.0}if(Math.abs(x+st)>7){st=-st;dir=-dir}x+=st;if(m.p!==null)lp=m.p}else if(m.p!==null)lp=m.p;
        let cl=-1e9;for(let tt=m.t;tt<=end;tt+=.06)for(const dx of[-LV.w/2,0,LV.w/2])cl=Math.max(cl,floor0(tt,x+dx)-line(tt));cl+=1.7;
        const ramp=!ri&&!i,g0=floor0(m.t,x)-line(m.t)+.3;h=ramp?Math.max(cl,g0+1.6):Math.max(cl,h+rise);const note={t:m.t,st:0,q,i:notes.length};notes.push(note);q.notes.push(note);
        const pv=q.pieces[q.pieces.length-1];if(i&&pv){pv.xb=x;pv.hb=h}
        q.pieces.push({kind:0,t0:m.t,t1:end-ld,xa:x,xb:x,ha:ramp?g0:h,hb:h,w:LV.w,r:ri,n:note,ramp});if(nx)q.pieces.push({kind:1,t0:end-ld,t1:end,xa:x,xb:x,ha:h,hb:h,w:LV.w,r:ri})});
      const p1=q.pieces.length-1;q.runs.push({p0,p1,t0:q.pieces[p0].t0,t1:q.pieces[p1].t1})});
    q.t0=q.runs[0].t0;q.t1=q.runs[q.runs.length-1].t1;q.x0=q.pieces[0].xa;q.n=q.notes.length;lastX=q.pieces[q.pieces.length-1].xb;
    // diamonds in the grass lead to where it begins
    const pq=seqs[seqs.length-1],from=pq?pq.t1+.6:song.t0;for(let j=1;j<=5;j++){const t=q.t0-j*B*.5;if(t<from)break;const gx=lerp(q.x0,(pq?pq.pieces[pq.pieces.length-1].xb:0)*.5,j/6);gems.push({t,x:gx,h:floor0(t,gx),st:0,tier:0})}
    seqs.push(q)}}
  gems.sort((a,b)=>a.t-b.t).forEach((g,i)=>g.i=i);const U=(p,t)=>clamp((t-p.t0)/(p.t1-p.t0||1),0,1);
  return{level:lvl,LV,seqs,notes,gems,total:notes.length,roads:course.roads||[],checks:[],floor0,
    cx:(p,t)=>{const u=U(p,t);return lerp(p.xa,p.xb,p.kind?u*u*(3-2*u):u)},top:(p,t)=>{const u=U(p,t);return line(t)+lerp(p.ha,p.hb,p.kind?u*u*(3-2*u):u)}}}

// ---------- how they look: glass of the rabbit's own light, bright at the rims, with a bar of light where each note begins
const MAXV=60000,TH=.42;
export class SlabView{
  constructor(U){this.P=new Float32Array(MAXV*3);this.C=new Float32Array(MAXV*4);this.K=new Float32Array(MAXV*4);const g=this.geo=new THREE.BufferGeometry();g.setAttribute('position',this.pa=new THREE.BufferAttribute(this.P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aC',this.ca=new THREE.BufferAttribute(this.C,4).setUsage(THREE.DynamicDrawUsage));g.setAttribute('aK',this.ka=new THREE.BufferAttribute(this.K,4).setUsage(THREE.DynamicDrawUsage));
    this.mat=new THREE.ShaderMaterial({uniforms:{uTime:U.uTime,uBeat:U.uBeat},transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:`attribute vec4 aC,aK;varying vec4 vC,vK;varying float vD;void main(){vC=aC;vK=aK;vec4 c=viewMatrix*vec4(position,1.);vD=-c.z;gl_Position=projectionMatrix*c;}`,
      fragmentShader:`precision highp float;varying vec4 vC,vK;varying float vD;uniform float uTime,uBeat;
        void main(){float u=vC.x,v=vC.y,face=vC.z,a=vC.w,len=vK.x,kind=vK.y,lit=vK.z,fl=vK.w;
          float rim=smoothstep(.86,.985,abs(u)),head=kind<.5?exp(-v*11.)+.6*exp(-max(len-v,0.)*26.):0.,flowl=pow(.5+.5*sin(u*9.42+1.57),6.)*(.5+.5*sin((v*5.-uTime*2.2)*6.283));
          float body=face<.5?(kind<.5?.040:.018)+.022*flowl:face<1.5?.012:.10;
          float far=1.+1.6*smoothstep(25.,170.,vD);body*=mix(1.,1.7,smoothstep(25.,170.,vD));float I=body*(1.+.35*lit+.6*uBeat)+far*rim*(face<.5?.30:0.)+head*(face<.5?.50:.22)+fl*(.26-.14*abs(u));
          vec3 c=mix(vec3(.42,1.0,1.10),vec3(1.0,1.18,1.20),clamp(rim+head+fl+lit*.3,0.,1.))*I;
          float al=clamp(body*2.2+rim*.34+head*.42+fl*.2+lit*.05,0.,.9),fz=smoothstep(.5,2.4,vD);gl_FragColor=vec4(c*a*fz,al*a*fz);}`});
    this.mesh=new THREE.Mesh(g,this.mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=6;this.near=[];this.v=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];this.w=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()]}
  // P(s,x,h,out): a place in the world
  update(ch,run,te,course,P){let n=0;const Pa=this.P,Ca=this.C,Ka=this.K,near=this.near;near.length=0;
    const put=(p,u,v,f,a,k)=>{if(n>=MAXV)return;Pa[n*3]=p.x;Pa[n*3+1]=p.y;Pa[n*3+2]=p.z;Ca[n*4]=u;Ca[n*4+1]=v;Ca[n*4+2]=f;Ca[n*4+3]=a;Ka[n*4]=k[0];Ka[n*4+1]=k[1];Ka[n*4+2]=k[2];Ka[n*4+3]=k[3];n++};
    const quad=(a,b,c,d,ua,ub,va,vb,f,A0,A1,k)=>{put(a,ua,va,f,A0,k);put(b,ub,va,f,A0,k);put(c,ua,vb,f,A1,k);put(b,ub,va,f,A0,k);put(d,ub,vb,f,A1,k);put(c,ua,vb,f,A1,k)};
    for(const q of ch.seqs){if(q.t1<te-.7)continue;if(q.t0>te+3.6)break;const gone=q.st===0&&te>q.t0+.5?smooth(q.t0+1.4,q.t0+.5,te):1;
      for(let pi=0;pi<q.pieces.length;pi++){const p=q.pieces[pi],a0=Math.max(p.t0,te-.7),a1=Math.min(p.t1,te+3.6);if(a1<=a0)continue;const m=Math.max(1,Math.min(14,Math.ceil((a1-a0)/.07))),hw=p.w*.5*(p.kind?.78:1),lit=run.in&&run.in.q===q&&run.in.k===pi?1:0,fl=p.n&&p.n.st===1?Math.exp(-(te-p.n.t)*5):0,k=[p.t1-p.t0,p.kind,lit,fl];
        const A=t=>smooth(3.6,2.7,t-te)*smooth(-.7,-.25,t-te)*gone*(t<te-.02&&!lit?.55:1);let v=this.v,w=this.w;
        const cut=(t,o)=>{const s=course.s(t),x=ch.cx(p,t),h=ch.top(p,t);P(s,x-hw,h,o[0]);P(s,x+hw,h,o[1]);P(s,x-hw,h-TH,o[2]);P(s,x+hw,h-TH,o[3])};cut(a0,v);
        if(!p.kind&&a0===p.t0)quad(v[0],v[1],v[2],v[3],-1,1,0,0,3,A(a0),A(a0),k);
        for(let j=1;j<=m;j++){const t0=lerp(a0,a1,(j-1)/m),t1=lerp(a0,a1,j/m),A0=A(t0),A1=A(t1),v0=t0-p.t0,v1=t1-p.t0;cut(t1,w);
          quad(v[0],v[1],w[0],w[1],-1,1,v0,v1,0,A0,A1,k);quad(v[2],v[3],w[2],w[3],-1,1,v0,v1,1,A0,A1,k);quad(v[0],v[2],w[0],w[2],-1,-1,v0,v1,2,A0,A1,k);quad(v[1],v[3],w[1],w[3],1,1,v0,v1,2,A0,A1,k);const s=v;v=w;w=s}
        if(!p.kind&&a1===p.t1)quad(v[0],v[1],v[2],v[3],-1,1,p.t1-p.t0,p.t1-p.t0,3,A(a1),A(a1),k);
        if(!p.kind&&p.t0>te-.1&&p.t0<te+1.3&&near.length<4){const o=new THREE.Vector3();P(course.s(p.t0),p.xa,ch.top(p,p.t0)+.4,o);near.push({x:o.x,y:o.y,z:o.z,w:.55*gone})}}}
    this.geo.setDrawRange(0,n);this.pa.needsUpdate=this.ca.needsUpdate=this.ka.needsUpdate=true;this.mesh.visible=n>0}}
