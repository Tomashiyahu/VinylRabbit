// What hangs over the land: short islands, a stair of them above some phrases, on changing sides, each a beat and a quarter long; their whole top is burned. And the diamonds.
import*as THREE from'three';
import{clamp,lerp,smooth}from'./song.js';
import{noise}from'./relief.js';
import{U,RAIL,NOISE,LIGHT,PEARL,POOL}from'./world.js';
const LVS=[{name:'33',cut:-1.5},{name:'45',cut:0},{name:'78',cut:3}];
export function addPlatforms(song,course){const B=song.beat,add=[],per=course.per,L=Math.max(1.25,Math.ceil(.85/B*4)/4);let side=1,n=0;
  // three storeys of them over the way, to its left and its right: each falls away under the feet and kicks up at its end, and from its end the next one can be reached, or one a storey higher
  const put=(p,b,x,H,w,step,lit)=>{const t0=p.t0+b*B,q={tier:1,isle:1,ta:t0,tb:t0+L*B,t0,t1:t0+L*B,x,w,H,step,lit,i:n++};add.push(q)};
  for(const p of course.phrases){if(p.dead||p.i<1)continue;side=-side;const calm=p.k==='intro'||p.k==='outro'||p.k==='break',r=j=>noise(p.i*1.37+j*.83,23),st=per===2?2:4;
    for(let i=0,b=1.25;b+L<9.2;b+=st,i++){const sd=i%2?-side:side,one=p.n==='fork'||p.n==='ridge',up=p.walls?9:0;put(p,b,p.walls?sd*(3+3*r(i)):one?-p.sd*(i%2?1:11+3*r(i)):sd*(11+4*r(i)),12.5+2*r(i+3)+up,4.3+1.2*r(i+6),i,i%2===1);
      if(!calm||i%2)put(p,b+st*.5,-sd*(8+6*r(i+9)),21.5+2.5*r(i+12)+up*.9,4.2+1.2*r(i+15),i,i%2===0);
      if(p.k==='drop'||p.i%3===0&&i%2)put(p,b+st*.25,sd*(3+5*r(i+18))*(i%2?1:-1),31+3*r(i+21)+up*.7,4.4+1.2*r(i+24),i,1)}}
  for(const r of add){r.s0=course.s(r.t0)-2;r.s1=course.s(r.t1)+2;const D=r.s1-r.s0;r.h=s=>{const u=clamp((s-r.s0)/D,0,1);return course.line(s)+r.H+2.6*Math.cos(Math.PI*Math.min(1,u/.68))+3.4*smooth(.62,1,u)*(u>.62?1:0)};course.roads.push(r)}course.roads.sort((a,b)=>a.t0-b.t0);return add}
export function makeChart(song,course,o={}){const B=song.beat,LV=LVS[o.level??1],gems=[],EN=course.end0-2*B;
  for(const r of course.roads)if(!r.lit)for(let j=0;j<3;j++)gems.push({t:lerp(r.t0,r.t1,(j+.7)/3.4),x:r.x,h:0,r,st:0,tier:1});
  // along the second way beside the first; and an arc in the air behind the end of every burn
  for(const p of course.phrases)if(!p.dead&&(p.n==='fork'||p.n==='ridge'))for(let b=2;b<6.2;b+=.5){const t=p.t0+b*B,x=p.sd*25;if(course.burn(course.s(t),x)<-1)gems.push({t,x,h:course.ground(course.s(t),x),st:0,tier:0})}
  for(const q of course.pools){if(q.sd)continue;for(let j=0;j<3;j++){const t=q.t1+(.4+.3*j)*B;if(t<EN){const x=0,up=9+4*Math.sin((j+1)/4*Math.PI);gems.push({t,x,h:course.ground(course.s(t),x)+up,up,st:0,tier:0})}}}
  gems.sort((a,b)=>a.t-b.t).forEach((g,i)=>g.i=i);let tot=0;for(const q of course.pools)tot+=q.t1-q.t0;
  return{level:o.level??1,LV,pools:course.pools,zones:[],pulses:[],seqs:[],notes:[],gems,total:tot,roads:course.roads,checks:[],floor0:(t,x)=>course.ground(course.s(t),x)}}
// the light on top of the islands: the same matter as the light in the land
export class SlabView{
  constructor(){this.g=new THREE.Group();this.mesh=this.g;this.rock=new THREE.Group();this.uPulse=U.uPulse;this.L=[];
    this.mat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:RAIL+/*glsl*/`attribute float aD;varying vec3 vP,vT,vR,vN;varying vec3 vK;void main(){float s=position.x,x=position.y;vec4 q=normalize(fx(tQuat,s));vT=qr(q,vec3(0,0,-1));vR=qr(q,vec3(1,0,0));vN=qr(q,vec3(0,1,0));float w=.25+smoothstep(0.,2.5,aD)*(.5+waves(s,x));vP=place(s,x,position.z+w);vK=vec3(s,x,aD);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);if(grown(s,x)<.9)gl_Position=vec4(2.);}`,
      fragmentShader:NOISE+PEARL+LIGHT+POOL+/*glsl*/`varying vec3 vP,vT,vR,vN;varying vec3 vK;void main(){float dn=length(vP-cameraPosition);vec3 V=normalize(cameraPosition-vP);vec4 p=poolAt(vK.xy,vK.z,V,vT,vR,normalize(vN),length(vP-cameraPosition));if(vP.y-uRab.y>.8)p.a*=smoothstep(8.,22.,dn);if(p.a<.003)discard;gl_FragColor=vec4(aerial(p.rgb,vP-cameraPosition,.0008)*p.a,p.a);}`})}
  build(course){for(const q of this.L){this.g.remove(q.m);q.m.geometry.dispose()}this.L=course.roads.filter(r=>r.lit).map(r=>{const nS=Math.max(6,Math.ceil((r.s1-r.s0)/3)),nT=12,P=[],D=[],I=[];for(let j=0;j<=nS;j++)for(let k=0;k<=nT;k++){const s=lerp(r.s0,r.s1,j/nS),u=k/nT*2-1,e=Math.min(s-r.s0,r.s1-s),w=r.w*Math.sqrt(clamp(e/(r.w*1.7)+.05,0,1))*1.02;P.push(s,r.x+u*w,r.h(s)-.5*Math.pow(Math.abs(u),4));D.push(Math.min(w*(1-Math.abs(u)),e))}
      for(let j=0;j<nS;j++)for(let k=0;k<nT;k++){const a=j*(nT+1)+k;I.push(a,a+1,a+nT+1,a+1,a+nT+2,a+nT+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setAttribute('aD',new THREE.BufferAttribute(new Float32Array(D),1));g.setIndex(I);const m=new THREE.Mesh(g,this.mat);m.frustumCulled=false;m.renderOrder=5;m.visible=false;this.g.add(m);return{r,m}})}
  update(run,s,dt){for(const q of this.L)q.m.visible=s>q.r.s0-700&&s<q.r.s1+30;U.uPulse.value*=Math.exp(-dt*3.2);this.sp=(this.sp||0)+((run.sear?1:0)-(this.sp||0))*(1-Math.exp(-dt*(run.sear?20:6)));U.uSpot.value.set(run.x,s,this.sp,run.S);
    // the sun's light runs out over the land ahead
    const to=run.front??-99;if(this.fr===undefined||to<this.fr-50)this.fr=Math.max(to-1,s-50);if(this.fr<to){this.fr=Math.max(this.fr,s);this.fr+=Math.max(240,(to-this.fr)*3.2)*dt;if(this.fr>to)this.fr=to}U.uFront.value=this.fr}}
