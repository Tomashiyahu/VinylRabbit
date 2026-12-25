// Light instead of water: no skin, only a white core that comes apart into threads, and what a slow shutter would have kept of them.
import*as THREE from'three';
import{U,NOISE}from'./world.js';
export const PN=48,ROWS=8; // 0 the line, 1-5 where it was, 6 the way of the body, 7 the way of the tip
export class Light{
  constructor(depth){this.data=new Float32Array(PN*ROWS*4);const t=this.tex=new THREE.DataTexture(this.data,PN,ROWS,THREE.RGBAFormat,THREE.FloatType);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;this.al=new Float32Array(ROWS);this.len=new Float32Array(ROWS);
    const S=[],add=(row,n,w,b,sp)=>{for(let j=0;j<n;j++)S.push([row,n>1?j/n:0,w*(.7+.6*((j*.618)%1)),b*(.6+.8*((j*.37)%1)),sp])};
    add(0,1,1.6,.13,0);add(0,1,.16,.75,0);add(0,22,.075,.85,1.15);for(let g=1;g<=5;g++){add(g,1,.8,.10,0);add(g,4,.06,.5,1.25)}add(6,1,1.2,.06,0);add(6,1,.07,.20,0);add(6,18,.055,.66,1.5);add(7,1,.9,.15,0);add(7,1,.14,.9,0);add(7,4,.05,.6,.5);
    const seg=64,P=[],A=[],B=[],I=[];let o=0;S.forEach((s,k)=>{for(let i=0;i<=seg;i++)for(const e of[-1,1]){P.push(i/seg,e,0);A.push(s[0],s[1],s[2],s[3]);B.push(s[4],(k*.618)%1)}for(let i=0;i<seg;i++){const a=o+i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}o+=(seg+1)*2});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aA',new THREE.Float32BufferAttribute(A,4));g.setAttribute('aB',new THREE.Float32BufferAttribute(B,2));g.setIndex(I);
    this.u={...U,tP:{value:t},uAl:{value:this.al},uLen:{value:this.len},uO:{value:new THREE.Vector3()},uP:{value:0},uSn:{value:0},tS:{value:depth},uPx:{value:new THREE.Vector2()},uHot:{value:0}};
    this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,vertexShader:NOISE+`attribute vec4 aA;attribute vec2 aB;uniform highp sampler2D tP;uniform float uAl[8],uLen[8],uTime,uP,uSn;uniform vec3 uO;varying float vE,vU,vB,vS,vZ,vL,vF;varying vec2 vR;
     vec3 at(float x,int r){x=clamp(x,0.,1.)*47.;int i=int(min(floor(x),46.));return mix(texelFetch(tP,ivec2(i,r),0).xyz,texelFetch(tP,ivec2(i+1,r),0).xyz,x-float(i));}
     void main(){int r=int(aA.x+.5);float u=position.x,al=uAl[r],L=uLen[r];vE=position.y;vU=u;vS=aB.y;vR=vec2(aA.x,aA.y);vL=u*L;vB=aA.w*al;if(al<.004||L<.05){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec3 p=at(u,r),t=normalize(at(u+.022,r)-at(u-.022,r)+vec3(0.,0.,1e-4)),a=normalize(cross(t,vec3(.21,.93,.3))),b=cross(t,a);
      // the threads turn round each other; loose where it is slow, one line where it is pulled
      float ta=1./(1.+L*.055),end=sin(3.14159*pow(u,.8));float loose=aB.x*(.10+.95*ta*(1.-.55*uP))*(r==6?.35+1.5*u:.18+end)*(r==6?1.5:1.-.75*uSn);float ph=aA.y*6.283+u*L*(.42+.25*aB.y)-uTime*(5.+4.*aB.y),w=n2(vec2(u*L*.30-uTime*1.7+aB.y*30.,aB.y*50.))-.5;
      p+=(a*cos(ph)+b*sin(ph))*loose*(.45+.75*aB.y)+(a*w+b*(n2(vec2(u*L*.25+uTime*1.3,aB.y*70.))-.5))*loose*1.6;p+=uO;
      vec4 m=viewMatrix*vec4(p,1.),tv=viewMatrix*vec4(t,0.);vec2 sd=normalize(vec2(-tv.y,tv.x)+1e-5);float wd=aA.z*(r==6?1.-.75*u:r==7?1.-.6*u:mix(.75,1.25,pow(u,3.)));float mn=-m.z*.0011;vF=min(1.,wd/mn);wd=max(wd,mn);m.xy+=sd*position.y*wd;vZ=-m.z;gl_Position=projectionMatrix*m;}`,
     fragmentShader:NOISE+`varying float vE,vU,vB,vS,vZ,vL,vF;varying vec2 vR;uniform sampler2D tS;uniform vec2 uPx;uniform float uTime,uP,uHot;uniform vec3 uLqC;
     void main(){if(texture2D(tS,gl_FragCoord.xy*uPx).a<vZ-.7)discard;float e=vE*vE,k=exp(-e*4.5)-.011;float run=n2(vec2(vL*.55+uTime*11.,vS*40.));float fl=.45+1.5*run*run*run*1.7;
      vec3 c=mix(uLqC,vec3(1.,.62,.95),smoothstep(.62,.80,vS)*.75);c=mix(c,vec3(1.,.80,.42),max(smoothstep(.84,.95,vS)*.8,uHot*.72));c=mix(c,vec3(1.),exp(-e*9.)*.20);
      float ends=smoothstep(0.,.03,vU);if(vR.x>5.5)ends*=pow(1.-vU,1.25);else ends*=smoothstep(1.,.985,vU);gl_FragColor=vec4(min(c*max(k,0.)*vB*vF*fl*ends*(1.+.35*uP),vec3(6.))*smoothstep(1.5,7.,vZ),0.);}`}));this.m.frustumCulled=false;this.gh=[];this.gt=0;this.tr=[];this.tt=[]}
  row(r,f,al,len){const D=this.data,o=this.u.uO.value;for(let i=0;i<PN;i++){const p=f(i/(PN-1));const k=(r*PN+i)*4;D[k]=p[0]-o.x;D[k+1]=p[1]-o.y;D[k+2]=p[2]-o.z}this.al[r]=al;this.len[r]=len}
  // history: [{t,p:[x,y,z]}], newest first
  way(r,h,now,life,al){if(h.length<2){this.al[r]=0;return}let L=0;const s=[0];for(let i=1;i<h.length;i++){const a=h[i-1].p,b=h[i].p;L+=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);s.push(L)}let j=0;this.row(r,u=>{const x=u*L;while(j<h.length-2&&s[j+1]<x)j++;const f=Math.min(1,Math.max(0,(x-s[j])/((s[j+1]-s[j])||1))),a=h[j].p,b=h[j+1].p;return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]},al,L)}
  update(dt,T,R,body,holdA){const o=this.u.uO.value.set(...body),L=R.L,on=R.st==='hold'||L>.05&&R.st==='fly';const pts=R.pts,li=u=>pts[Math.round(u*(pts.length-1))];
    if(on)this.row(0,li,R.st==='hold'?1:Math.min(1,L*.3),Math.max(L,.3));else this.al[0]=0;
    this.gt-=dt;if(on&&this.gt<=0){this.gt=.05;this.gh.unshift({t:T,L,p:pts.map(p=>[...p])});if(this.gh.length>5)this.gh.pop()}for(let g=0;g<5;g++){const h=this.gh[g],a=h?Math.max(0,1-(T-h.t)/.42):0;if(a>0)this.row(g+1,u=>h.p[Math.round(u*(PN-1))],a*a*.8,Math.max(h.L,.3));else this.al[g+1]=0}
    const keep=(h,p,life)=>{h.unshift({t:T,p});while(h.length>90||h.length&&T-h[h.length-1].t>life)h.pop()};keep(this.tr,[body[0],body[1]+.1,body[2]],.85);if(R.st==='hold')keep(this.tt,[...R.H],1.0);else while(this.tt.length&&T-this.tt[this.tt.length-1].t>1.0)this.tt.pop();
    this.way(6,this.tr,T,1,holdA);this.way(7,this.tt,T,1,R.st==='hold'?1:Math.max(0,1-(this.tt[0]?T-this.tt[0].t:1)/.8));this.tex.needsUpdate=true}
  clear(){this.gh=[];this.tr=[];this.tt=[];this.al.fill(0)}
}
// round glows, sparks and rings, all of them added
export class Glows{
  constructor(depth,n=230){this.n=n;const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);this.a=new Float32Array(n*4);this.b=new Float32Array(n*4);this.c=new Float32Array(n*4);for(const[k,d]of[['aA',this.a],['aB',this.b],['aC',this.c]]){const q=new THREE.InstancedBufferAttribute(d,4);q.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,q)}g.instanceCount=n;this.g=g;
    this.u={...U,tS:{value:depth},uPx:{value:new THREE.Vector2()}};this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,depthTest:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,vertexShader:`attribute vec4 aA,aB,aC;varying vec2 vQ;varying vec4 vC;varying float vK,vZ,vS;void main(){vC=aB;vK=aC.x;vQ=position.xy;if(aA.w<=0.||aB.a<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 m=viewMatrix*vec4(aA.xyz,1.);vec4 d=viewMatrix*vec4(aC.yzw,0.);float l=length(d.xy);vec2 x=l>.001?d.xy/l:vec2(1.,0.),y=vec2(-x.y,x.x);vS=1.+l;vec2 q=vK>.5&&vK<1.5?x*position.x*aA.w*vS+y*position.y*aA.w:position.xy*aA.w;m.xy+=q;m.z+=vK>1.5?0.:.4;vZ=-m.z;gl_Position=projectionMatrix*m;}`,
      fragmentShader:`varying vec2 vQ;varying vec4 vC;varying float vK,vZ,vS;uniform sampler2D tS;uniform vec2 uPx;uniform float uTime;void main(){float r=length(vQ),a;float dz=texture2D(tS,gl_FragCoord.xy*uPx).a-vZ;
       if(vK<.5){a=exp(-r*r*9.)*.9+exp(-r*4.)*.35-.012;a+=(exp(-abs(vQ.y)*46.)*exp(-abs(vQ.x)*3.2)+exp(-abs(vQ.x)*46.)*exp(-abs(vQ.y)*4.5))*.55;a*=smoothstep(1.,.7,r)*smoothstep(-2.5,.5,dz);}
       else if(vK<1.5){a=exp(-r*r*5.)-.007;if(dz<-.5)discard;}
       else{float w=vK-2.;float e=(r-.86)/w;a=exp(-e*e)+.22*exp(-abs(r-.86)*9.)*smoothstep(1.,.95,r);a*=.75+.25*sin(atan(vQ.y,vQ.x)*3.+uTime*2.);a*=mix(.30,1.,smoothstep(-6.,-1.,dz));}
       gl_FragColor=vec4(min(vC.rgb*vC.a*max(a,0.),vec3(6.))*smoothstep(1.5,8.,vZ),0.);}`}));this.m.frustumCulled=false;this.sp=[...Array(n-14)].map(()=>({p:[0,0,0],v:[0,0,0],l:0,d:1,r:.1,c:[1,1,1]}));this.si=0;this.k=0}
  spark(p,v,r,l,c){const s=this.sp[this.si++%this.sp.length];s.p=[...p];s.v=v;s.l=s.d=l;s.r=r;s.c=c}
  begin(){this.k=0}
  put(p,r,c,a,kind=0){const k=this.k++;if(k>=14)return;this.a.set([p[0],p[1],p[2],r],k*4);this.b.set([c[0],c[1],c[2],a],k*4);this.c.set([kind,0,0,0],k*4)}
  end(dt){for(let k=this.k;k<14;k++)this.a[k*4+3]=0;this.sp.forEach((s,i)=>{const k=i+14;if(s.l>0){s.l-=dt;const d=Math.exp(-dt*1.9);s.v[0]*=d;s.v[1]=s.v[1]*d-5*dt;s.v[2]*=d;for(let j=0;j<3;j++)s.p[j]+=s.v[j]*dt;const q=Math.max(0,s.l/s.d);this.a.set([...s.p,s.r*(.4+.6*q)],k*4);this.b.set([...s.c,q*(1+.6*Math.sin(s.l*60+i))*1.6],k*4);const f=.055;this.c.set([1,s.v[0]*f,s.v[1]*f,s.v[2]*f],k*4)}else this.a[k*4+3]=0});for(const n of['aA','aB','aC'])this.g.attributes[n].needsUpdate=true}
}
