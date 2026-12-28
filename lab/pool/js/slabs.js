// What hangs over the land: short islands, a stair of them above some phrases, on changing sides, each a beat and a quarter long; their whole top is burned. And the diamonds.
import*as THREE from'three';
import{clamp,lerp,smooth}from'./song.js';
import{noise}from'./relief.js';
import{U,RAIL,NOISE,LIGHT,PEARL,POOL}from'./world.js';
const LVS=[{name:'33',cut:-1.5},{name:'45',cut:0},{name:'78',cut:3}];
export function addPlatforms(song,course){const B=song.beat,add=[];let side=1;
  for(const p of course.phrases){if(p.dead||p.i<1||!['ridge','steps','mounds','hill'].includes(p.n)||p.i%2===0&&p.n!=='steps')continue;side=p.n==='hill'||p.n==='steps'?-p.sd:-side;const n=p.k==='drop'?4:3,r=j=>noise(p.i*1.37+j,23);let pr=null;
    for(let i=0;i<n;i++){const t0=p.t0+(2.25+1.75*i)*B,q={tier:1,isle:1,ta:t0,tb:t0+1.25*B,t0,t1:t0+1.25*B,x:side*(i%2?4+8*r(i):15+10*r(i)),w:6+2.2*r(i+4),H:(p.n==='ridge'?20:16)+6*i,step:i};if(pr)pr.next=q;pr=q;add.push(q)}}
  for(const r of add){r.s0=course.s(r.t0)-2;r.s1=course.s(r.t1)+2;r.h=s=>course.line(s)+r.H;course.roads.push(r)}course.roads.sort((a,b)=>a.t0-b.t0);return add}
export function makeChart(song,course,o={}){const B=song.beat,LV=LVS[o.level??1],gems=[],EN=course.end0-2*B;
  for(const r of course.roads)for(let j=0;j<3;j++)gems.push({t:lerp(r.t0,r.t1,(j+.7)/3.4),x:r.x,h:0,r,st:0,tier:1});
  // in the grass, a line of them that leads to where the next light begins; and an arc in the air behind the end of every burn
  for(const q of course.pools){for(let j=0;j<4;j++){const t=q.t1+(.45+.3*j)*B;if(t<EN&&t>0){const x=q.p.sd*(6+4*j)*(q.i%2?1:-1),up=9+6*Math.sin((j+1)/5*Math.PI);gems.push({t,x,h:course.ground(course.s(t),x)+up,up,st:0,tier:0})}}}
  gems.sort((a,b)=>a.t-b.t).forEach((g,i)=>g.i=i);let tot=0;for(const q of course.pools)tot+=q.t1-q.t0;
  return{level:o.level??1,LV,pools:course.pools,zones:[],pulses:[],seqs:[],notes:[],gems,total:tot,roads:course.roads,checks:[],floor0:(t,x)=>course.ground(course.s(t),x)}}
// the light on top of the islands: the same matter as the light in the land
export class SlabView{
  constructor(){this.g=new THREE.Group();this.mesh=this.g;this.rock=new THREE.Group();this.uPulse=U.uPulse;this.L=[];
    this.mat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:RAIL+/*glsl*/`attribute float aD;varying vec3 vP,vT,vR,vN;varying vec3 vK;void main(){float s=position.x,x=position.y;vec4 q=normalize(fx(tQuat,s));vT=qr(q,vec3(0,0,-1));vR=qr(q,vec3(1,0,0));vN=qr(q,vec3(0,1,0));float w=.25+smoothstep(0.,2.5,aD)*(.5+waves(s,x));vP=place(s,x,position.z+w);vK=vec3(s,x,aD);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);if(grown(s,x)<.9)gl_Position=vec4(2.);}`,
      fragmentShader:NOISE+PEARL+LIGHT+POOL+/*glsl*/`varying vec3 vP,vT,vR,vN;varying vec3 vK;void main(){vec3 V=normalize(cameraPosition-vP);vec4 p=poolAt(vK.xy,vK.z,V,vT,vR,normalize(vN),length(vP-cameraPosition));if(p.a<.003)discard;gl_FragColor=vec4(aerial(p.rgb,vP-cameraPosition,.0008)*p.a,p.a);}`})}
  build(course){for(const q of this.L){this.g.remove(q.m);q.m.geometry.dispose()}this.L=course.roads.map(r=>{const nS=Math.max(6,Math.ceil((r.s1-r.s0)/3)),nT=12,P=[],D=[],I=[];for(let j=0;j<=nS;j++)for(let k=0;k<=nT;k++){const s=lerp(r.s0,r.s1,j/nS),u=k/nT*2-1,e=Math.min(s-r.s0,r.s1-s),w=r.w*Math.sqrt(clamp(e/(r.w*1.7)+.05,0,1))*1.02;P.push(s,r.x+u*w,r.h(s)-.5*Math.pow(Math.abs(u),4));D.push(Math.min(w*(1-Math.abs(u)),e))}
      for(let j=0;j<nS;j++)for(let k=0;k<nT;k++){const a=j*(nT+1)+k;I.push(a,a+1,a+nT+1,a+1,a+nT+2,a+nT+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('aD',new THREE.BufferAttribute(new Float32Array(D),1));g.setIndex(I);const m=new THREE.Mesh(g,this.mat);m.frustumCulled=false;m.renderOrder=5;m.visible=false;this.g.add(m);return{r,m}})}
  update(run,s,dt){for(const q of this.L)q.m.visible=s>q.r.s0-700&&s<q.r.s1+30;U.uPulse.value*=Math.exp(-dt*3.2);this.sp=(this.sp||0)+((run.sear?1:0)-(this.sp||0))*(1-Math.exp(-dt*(run.sear?20:6)));U.uSpot.value.set(run.x,s,this.sp,run.S);
    // the sun's light runs out over the land ahead
    const to=run.front??-99;if(this.fr===undefined||to<this.fr-50)this.fr=Math.max(to-1,s-50);if(this.fr<to){this.fr=Math.max(this.fr,s);this.fr+=Math.max(240,(to-this.fr)*3.2)*dt;if(this.fr>to)this.fr=to}U.uFront.value=this.fr}}
