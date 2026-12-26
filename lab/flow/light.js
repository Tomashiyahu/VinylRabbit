// Rivers: many threads that flow round one line, gather where the magnet is, and come apart where they end.
import*as THREE from'three';
import{U,NOISE}from'./world.js';
export const PN=96,ROWS=8; // 0-3 rivers of the song, 4 the river the finger draws, 5 what the rabbit leaves, 6 the pull across to the next one, 7 what is torn off
// light that keeps its colour in daylight: it adds, and also covers a little of what is behind it
const BL={blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor};
export class Rivers{
  constructor(depth,lo){this.data=new Float32Array(PN*ROWS*4);const t=this.tex=new THREE.DataTexture(this.data,PN,ROWS,THREE.RGBAFormat,THREE.FloatType);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;this.al=new Float32Array(ROWS);this.rad=new Float32Array(ROWS).fill(1);
    const S=[],add=(row,n,w,b,loose)=>{for(let j=0;j<n;j++)S.push([row,n>1?j/n:0,w*(.7+.6*((j*.618)%1)),b*(.55+.9*((j*.37)%1)),loose])},m=lo?18:26;
    for(let r=0;r<4;r++){add(r,1,3.1,.30,0);add(r,1,1.5,.26,0);add(r,m,.085,.95,1)}add(4,1,2.8,.30,0);add(4,1,1.0,.42,0);add(4,m,.075,.95,1);add(5,1,1.2,.06,0);add(5,16,.055,.62,1);add(6,14,.05,.75,1);add(7,12,.05,.7,1);
    const seg=PN-1,P=[],A=[],B=[],I=[];let o=0;S.forEach((s,k)=>{for(let i=0;i<=seg;i++)for(const e of[-1,1]){P.push(i/seg,e,0);A.push(s[0],s[1],s[2],s[3]);B.push(s[4],(k*.618)%1)}for(let i=0;i<seg;i++){const a=o+i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}o+=(seg+1)*2});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aA',new THREE.Float32BufferAttribute(A,4));g.setAttribute('aB',new THREE.Float32BufferAttribute(B,2));g.setIndex(I);
    this.u={...U,tR:{value:t},uAl:{value:this.al},uRad:{value:this.rad},uO:{value:new THREE.Vector3()},uP:{value:0},uW:{value:new THREE.Vector3()},tS:{value:depth},uPx:{value:new THREE.Vector2()},uHot:{value:0},uNow:{value:0},uCur:{value:-1},uPin:{value:0}};
    this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,...BL,vertexShader:NOISE+`attribute vec4 aA;attribute vec2 aB;uniform highp sampler2D tR;uniform float uAl[8],uRad[8],uTime,uP,uCur,uPin;uniform vec3 uO,uW;uniform float uNow;varying float vE,vB,vS,vZ,vL,vF,vT,vC;varying float vR;
     vec4 at(float x,int r){x=clamp(x,0.,1.)*95.;int i=int(min(floor(x),94.));return mix(texelFetch(tR,ivec2(i,r),0),texelFetch(tR,ivec2(i+1,r),0),x-float(i));}
     void main(){int r=int(aA.x+.5);float u=position.x,al=uAl[r];vE=position.y;vS=aB.y;vR=aA.x;vec4 q=at(u,r);vB=aA.w*al*q.w;vC=float(r)==uCur?1.:0.;if(al<.004){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec3 p=q.xyz,t=normalize(at(u+.011,r).xyz-at(u-.011,r).xyz+vec3(0.,0.,1e-4)),a=normalize(cross(t,vec3(.21,.93,.3))),b=cross(t,a);
      // the magnet: threads crowd together round the rabbit, and are loose where the river thins out
      float dz=p.z,pin=exp(-dz*dz/160.)*uPin*(vC+(r==4?1.:0.)),rad=uRad[r]*(1.+2.2*(1.-q.w))*mix(1.,.85,pin)*(r==5?.25+1.1*u:1.);vT=uW.x+u*uW.y;vB*=mix(1.,smoothstep(uNow-.12,uNow+.10,vT)*.85+.15,(vC>.5||r==4)?1.:0.);vB*=1.-pin*(aB.x<.5?.80:.62);float L=(r<5)?vT*22.:u*30.;
      float ph=aA.y*6.283+L*(.055+.05*aB.y)+(r==5?-uTime*3.:uTime*(.7+aB.y)),w=n2(vec2(L*.09-uTime*.9+aB.y*30.,aB.y*50.))-.5,w2=n2(vec2(L*.075+uTime*.7,aB.y*70.))-.5,s=sqrt(fract(aB.y*7.31+.13))*aB.x*rad;
      p+=(a*cos(ph)+b*sin(ph))*s+(a*w+b*w2)*s*1.7;p+=uO;
      vec4 m=viewMatrix*vec4(p,1.),tv=viewMatrix*vec4(t,0.);vec4 m2=viewMatrix*vec4(p+t*.5,1.);vec2 sd=m2.xy/max(-m2.z,.1)-m.xy/max(-m.z,.1);sd=normalize(vec2(-sd.y,sd.x)+1e-6);float wd=aA.z*(aB.x<.5?mix(1.,.45,pin)*(.6+.4*uRad[r]):1.);float mn=-m.z*.00115;vF=min(1.,wd/mn);wd=max(wd,mn);m.xy+=sd*position.y*wd;vZ=-m.z;vL=L;gl_Position=projectionMatrix*m;}`,
     fragmentShader:NOISE+`varying float vE,vB,vS,vZ,vL,vF,vT,vC;varying float vR;uniform sampler2D tS;uniform vec2 uPx;uniform vec3 uW;uniform float uTime,uP,uHot,uKick;uniform vec3 uLqC;
     void main(){float dz=texture2D(tS,gl_FragCoord.xy*uPx).a-vZ;if(dz<-.7)discard;float e=vE*vE,k=exp(-e*4.5)-.011;float run=n2(vec2(vL*.42-uTime*(vR<4.5?7.:0.)+(vR>4.5?uTime*9.:0.),vS*40.));float fl=.42+2.7*run*run*run;
      vec3 aq=vec3(.12,.80,1.02);vec3 c=mix(aq,vec3(1.,.60,.92),smoothstep(.60,.80,vS)*.8);c=mix(c,vec3(1.,.80,.42),max(smoothstep(.84,.95,vS)*.8,uHot*.75*max(vC,vR>3.5?1.:0.)));c=mix(c,vec3(1.),exp(-e*9.)*.22);
      // the beat lies along the river, and comes to the rabbit on time
      if(vR<4.5){float b=abs(fract(vT/uW.z+.5)-.5)*uW.z;fl*=.80+1.1*exp(-b*b*700.);}
      float A=max(k,0.)*vB*vF*fl*smoothstep(2.,11.,vZ);gl_FragColor=vec4(min(c*A*(1.+.45*uP*vC),vec3(6.)),clamp(A*.95,0.,.85));}`}));this.m.frustumCulled=false;this.tr=[];this.torn=null}
  row(r,f,al,rad){const D=this.data,o=this.u.uO.value;for(let i=0;i<PN;i++){const p=f(i/(PN-1)),k=(r*PN+i)*4;D[k]=p[0]-o.x;D[k+1]=p[1]-o.y;D[k+2]=p[2]-o.z;D[k+3]=p[3]??1}this.al[r]=al;if(rad)this.rad[r]=rad}
  trail(now,p,life,al,rad){const h=this.tr;h.unshift({t:now,p});while(h.length>120||h.length&&now-h[h.length-1].t>life)h.pop();if(h.length<3){this.al[5]=0;return}let j=0;const T=h[h.length-1].t;this.row(5,u=>{const t=now-(now-T)*u;while(j<h.length-2&&h[j+1].t>t)j++;const a=h[j],b=h[j+1],f=Math.min(1,Math.max(0,(a.t-t)/((a.t-b.t)||1)));return[a.p[0]+(b.p[0]-a.p[0])*f,a.p[1]+(b.p[1]-a.p[1])*f,a.p[2]+(b.p[2]-a.p[2])*f,Math.pow(1-u,1.2)]},al,rad)}
  clear(){this.tr=[];this.al.fill(0)}
}
export class Glows{
  constructor(depth,n=250,put=54){this.n=n;this.pm=put;const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);this.a=new Float32Array(n*4);this.b=new Float32Array(n*4);this.c=new Float32Array(n*4);for(const[k,d]of[['aA',this.a],['aB',this.b],['aC',this.c]]){const q=new THREE.InstancedBufferAttribute(d,4);q.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,q)}g.instanceCount=n;this.g=g;
    this.u={...U,tS:{value:depth},uPx:{value:new THREE.Vector2()}};this.m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,depthTest:false,...BL,vertexShader:`attribute vec4 aA,aB,aC;varying vec2 vQ;varying vec4 vC;varying float vK,vZ;void main(){vC=aB;vK=aC.x;vQ=position.xy;if(aA.w<=0.||aB.a<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}vec4 m=viewMatrix*vec4(aA.xyz,1.);vec4 d=viewMatrix*vec4(aC.yzw,0.);float l=length(d.xy);vec2 x=l>.001?d.xy/l:vec2(1.,0.),y=vec2(-x.y,x.x);vec2 q=vK>.5&&vK<1.5?x*position.x*aA.w*(1.+l)+y*position.y*aA.w:position.xy*aA.w;m.xy+=q;vZ=-m.z;gl_Position=projectionMatrix*m;}`,
      fragmentShader:`varying vec2 vQ;varying vec4 vC;varying float vK,vZ;uniform sampler2D tS;uniform vec2 uPx;uniform float uTime;void main(){float r=length(vQ),a;float dz=texture2D(tS,gl_FragCoord.xy*uPx).a-vZ;
       if(vK<.5){a=exp(-r*r*16.)*1.3+exp(-r*4.5)*.30-.012;a+=(exp(-abs(vQ.y)*46.)*exp(-abs(vQ.x)*3.2)+exp(-abs(vQ.x)*46.)*exp(-abs(vQ.y)*4.5))*.45;a*=smoothstep(1.,.7,r)*smoothstep(-2.5,.5,dz);}
       else if(vK<1.5){a=exp(-r*r*5.)-.007;if(dz<-.5)discard;}
       else{float w=vK-2.;float e=(r-.86)/w;a=exp(-e*e)+.22*exp(-abs(r-.86)*9.)*smoothstep(1.,.95,r);a*=.75+.25*sin(atan(vQ.y,vQ.x)*3.+uTime*2.);a*=mix(.30,1.,smoothstep(-6.,-1.,dz));}
       float A=vC.a*max(a,0.)*smoothstep(1.5,8.,vZ);gl_FragColor=vec4(min(vC.rgb*A,vec3(6.)),clamp(A*.5,0.,.7));}`}));this.m.frustumCulled=false;this.sp=[...Array(n-put)].map(()=>({p:[0,0,0],v:[0,0,0],l:0,d:1,r:.1,c:[1,1,1]}));this.si=0;this.k=0}
  spark(p,v,r,l,c){const s=this.sp[this.si++%this.sp.length];s.p=[...p];s.v=v;s.l=s.d=l;s.r=r;s.c=c}
  begin(){this.k=0}
  put(p,r,c,a,kind=0){const k=this.k++;if(k>=this.pm)return;this.a.set([p[0],p[1],p[2],r],k*4);this.b.set([c[0],c[1],c[2],a],k*4);this.c.set([kind,0,0,0],k*4)}
  end(dt){for(let k=this.k;k<this.pm;k++)this.a[k*4+3]=0;this.sp.forEach((s,i)=>{const k=i+this.pm;if(s.l>0){s.l-=dt;const d=Math.exp(-dt*1.9);s.v[0]*=d;s.v[1]=s.v[1]*d-4*dt;s.v[2]*=d;for(let j=0;j<3;j++)s.p[j]+=s.v[j]*dt;const q=Math.max(0,s.l/s.d);this.a.set([...s.p,s.r*(.4+.6*q)],k*4);this.b.set([...s.c,q*(1+.6*Math.sin(s.l*60+i))*1.6],k*4);const f=.030;this.c.set([1,s.v[0]*f,s.v[1]*f,s.v[2]*f],k*4)}else this.a[k*4+3]=0});for(const n of['aA','aB','aC'])this.g.attributes[n].needsUpdate=true}
}
