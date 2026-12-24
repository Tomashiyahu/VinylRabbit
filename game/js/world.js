// The cloud world: ground, puffs, towers, sky with the record for a sun. All of it is placed in rail coordinates on the GPU.
import*as THREE from'three';
import{TW}from'./course.js';
import{clamp,lerp,rng,smooth}from'./song.js';

export const U={uTime:{value:0},uK:{value:1},uSr:{value:0},uN:{value:2},tPos:{value:null},tQuat:{value:null},tShape:{value:null},tKick:{value:null},uCr:{value:new THREE.Vector3()},
  tG:{value:null},tAO:{value:null},tCloud:{value:null},tCloudA:{value:null},
  uSun:{value:new THREE.Vector3(0,.2,-1).normalize()},uZen:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uSunC:{value:new THREE.Color()},uShade:{value:new THREE.Color()},uSky:{value:new THREE.Color()},
  uBass:{value:0},uAll:{value:0},uBeat:{value:0},uFlow:{value:0},uRab:{value:new THREE.Vector3()},uRabI:{value:1},uRip:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,-9,0))},uWorld:{value:new THREE.Vector3()},uStars:{value:1},uSpin:{value:0},uDisc:{value:.17},uSpeed:{value:0},uDim:{value:0},uOrb:{value:[0,1,2,3].map(()=>new THREE.Vector4(0,0,0,0))},uKicks:{value:[0,1,2].map(()=>new THREE.Vector2(9,0))},uSnare:{value:0},uSnareN:{value:0},uHat:{value:0},uLevel:{value:0},uBuild:{value:0},uDropW:{value:new THREE.Vector2(0,0)},tSpec:{value:null},uSurf:{value:0}};
export const SPEC=new Uint8Array(64);{const t=new THREE.DataTexture(SPEC,64,1,THREE.RedFormat,THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=THREE.ClampToEdgeWrapping;t.needsUpdate=true;U.tSpec.value=t}

export const RAIL=/*glsl*/`
uniform highp sampler2D tPos,tQuat,tShape,tKick;uniform sampler2D tG;uniform float uK,uSr,uN,uTime,uBass,uBeat;uniform vec3 uCr;uniform vec2 uKicks[3];
vec4 fx(highp sampler2D t,float s){s=clamp(s,0.,uN-1.01);float i=floor(s),f=s-i;int a=int(i),b=a+1;return mix(texelFetch(t,ivec2(a&${TW-1},a>>10),0),texelFetch(t,ivec2(b&${TW-1},b>>10),0),f);}
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
float pipe(vec4 sh,vec4 k,float x){float a=abs(x),u=min(a/sh.y,1.5);float t=clamp((x+12.)/8.,0.,2.999),i=floor(t),f=t-i;f=f*f*(3.-2.*f);float k0=i<.5?k.x:i<1.5?k.y:k.z,k1=i<.5?k.y:i<1.5?k.z:k.w;return sh.x*u*u+mix(k0,k1,f)*(1.-smoothstep(14.,22.,a));}
float hills(vec4 sh,float s,float x){float a=abs(x),w=smoothstep(sh.y*1.10,sh.y+23.,a)*sh.z;if(w<=0.)return 0.;
  float h1=textureLod(tG,vec2(s,x)/188.,3.4).b,h2=textureLod(tG,vec2(x-s*.31,s+x*.31)/71.+.37,3.).b,h3=textureLod(tG,vec2(s,x)/21.,2.6).b;
  return w*sh.w*((h1-.38)*25.+(h2-.45)*11.+(h3-.5)*3.4+smoothstep(24.,70.,a)*6.)-sh.z*pow(smoothstep(58.,112.,a),1.6)*(46.+60.*h1);}
float swell(float s,float a,float W){float w=smoothstep(W*1.12,W+17.,a);if(w<=0.)return 0.;float d=abs(s-uSr)+a*.35,r=0.;for(int i=0;i<3;i++){float q=(uKicks[i].x-d/290.)/.060;r+=uKicks[i].y*exp(-q*q);}return w*(r*2.7*exp(-d*.0042)+sin(s*.10-uTime*6.5+a*.07)*uBass*.8);}
float land(vec4 sh,vec4 k,float s,float x){return pipe(sh,k,x)+hills(sh,s,x)+swell(s,abs(x),sh.y)-(1.-sh.z)*(smoothstep(10.,15.,abs(x))*5.+smoothstep(12.,50.,abs(x))*66.);}
float chasm(float s,float x){float a=abs(x);float w=smoothstep(11.,40.,a);return fx(tPos,s+w*((textureLod(tG,vec2(x/118.,.37+s*.000425),5.).b-.5)*62.+(textureLod(tG,vec2(x/61.,.81),4.5).b-.5)*9.)).w;}
vec3 place(float s,float x,float h){vec4 p=fx(tPos,s),q=normalize(fx(tQuat,s));return uK*(p.xyz-uCr)+qr(q,vec3(x,h,0.));}
`;
export const LIGHT=/*glsl*/`
uniform vec3 uSun,uZen,uMid,uHor,uSunC,uShade,uSky,uRab;uniform float uRabI,uAll,uDim,uSnare,uSnareN;uniform vec2 uDropW;
vec3 dropGlow(float d){float q=(d-uDropW.x)/(16.+uDropW.x*.16);return (uSunC*.8+vec3(.10,.28,.5))*exp(-q*q)*uDropW.y*smoothstep(8.,90.,uDropW.x);}
float zap(float id){return step(.60,fract(id*7.31+uSnareN*.618))*uSnare;}
vec3 haze(vec3 rd){float u=rd.y;float s=max(dot(rd,uSun),0.);vec3 c=mix(uHor,uMid,smoothstep(-.02,.22,u));c=mix(c,uZen,smoothstep(.12,.75,u));c=mix(c,uMid*.62,smoothstep(0.,-.4,u));return c+uSunC*(pow(s,6.)*.10+pow(s,28.)*.16);}
vec3 aerial(vec3 c,vec3 p,float k){float d=length(p);vec3 rd=p/d;float f=1.-exp(-d*k);return mix(c,haze(vec3(rd.x,max(rd.y,-.06),rd.z)),f*f);}
`;
const NOISE=/*glsl*/`
float h11(float p){return fract(sin(p*127.1)*43758.5453);}float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
export{NOISE};

const dataTex=(a,rows)=>{const t=new THREE.DataTexture(a,TW,rows,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return t};
export async function loadImage(url){ // through a blob, so the picture is always readable by the graphics card whatever the host
  const b=await(await fetch(url)).blob(),u=URL.createObjectURL(b);return await new Promise((res,rej)=>{const i=new Image();i.onload=()=>{res(i);setTimeout(()=>URL.revokeObjectURL(u),4000)};i.onerror=rej;i.src=u})}
export function tex(img,o={}){const t=new THREE.Texture(img);t.wrapS=t.wrapT=o.wrap?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=o.an||1;t.flipY=!!o.flip;t.needsUpdate=true;return t}

export class World{
  constructor(scene){this.scene=scene;this.g=new THREE.Group();scene.add(this.g);this.sky();this.ground();this.puffMesh();this.farMesh();this.streaks()}
  setCourse(c){this.c=c;for(const k of['tPos','tQuat','tShape','tKick'])U[k].value?.dispose();U.tPos.value=dataTex(c.pos,c.rows);U.tQuat.value=dataTex(c.quat,c.rows);U.tShape.value=dataTex(c.shape,c.rows);U.tKick.value=dataTex(c.kick,c.rows);U.uN.value=c.N;this.scatter(c)}

  sky(){const m=new THREE.ShaderMaterial({uniforms:U,depthWrite:false,depthTest:false,vertexShader:`varying vec3 vD;void main(){vec4 p=vec4(position.xy,1.,1.);vec4 v=inverse(projectionMatrix)*p;vD=(inverse(viewMatrix)*vec4(v.xyz/v.w,0.)).xyz;gl_Position=p;}`,
    fragmentShader:NOISE+LIGHT+/*glsl*/`varying vec3 vD;uniform sampler2D tG,tAO;uniform float uTime,uBass,uBeat,uStars,uSpin,uDisc,uFlow,uHat,uBuild;uniform vec3 uWorld;uniform sampler2D tSpec;
    void main(){vec3 rd=normalize(vD);vec3 c=haze(rd);
      // stars, thinning toward the glow
      if(uStars>.01&&rd.y>0.){vec3 a=abs(rd);vec2 q=a.y>a.x&&a.y>a.z?rd.xz/a.y:a.x>a.z?rd.zy/a.x+7.:rd.xy/a.z+13.;float st=0.;for(int i=0;i<2;i++){float k=i==0?46.:91.;vec2 g=q*k,id=floor(g),f=fract(g)-.5;float r=h21(id+float(i)*17.);vec2 o=vec2(h21(id+3.),h21(id+9.))-.5;float d=length(f-o*.7);float tw=.65+.35*sin(uTime*(1.+3.*r)+r*40.);st+=smoothstep(.055+.05*r*r,0.,d)*step(.80,r)*tw*(i==0?1.:.45);}
        c+=vec3(.75,.88,1.)*st*uStars*smoothstep(.03,.4,rd.y)*(1.1+1.7*uHat);}
      // the sea of cloud below
      if(rd.y<-.004){float d=330./-rd.y;vec2 p=uWorld.xz+rd.xz*d;float f=exp(-d*.00023);vec4 t=texture2D(tG,p/2300.),t2=texture2D(tG,p.yx/780.+.3);vec3 n=normalize(vec3((t.x-.5)*2.2+(t2.x-.5)*1.3,1.,(t.y-.5)*2.2+(t2.y-.5)*1.3));
        float l=clamp(dot(n,normalize(uSun+vec3(0,.25,0)))*.9+.05,0.,1.);float hh=t.z*.65+t2.z*.35;vec3 s=mix(uShade*.8,uSky*.8,hh)+uSunC*l*l*.62*smoothstep(.25,.8,hh);c=mix(c,s,f*smoothstep(-.004,-.05,rd.y));}
      // the record: an eclipse with grooves
      vec3 r=normalize(cross(uSun,vec3(0,1,0))),u=cross(r,uSun);float cz=dot(rd,uSun);
      if(cz>.2){vec2 q=vec2(dot(rd,r),dot(rd,u))/cz/uDisc;q.y*=1.06;float R=length(q),an=atan(q.y,q.x);
        float ab=abs(atan(q.x,-q.y))/3.14159;float sp=texture2D(tSpec,vec2(.02+ab*.94,.5)).r;float fine=.72+.28*sin(an*96.+sin(an*7.)*2.)*smoothstep(1.7,1.,R);
        float rr=max(R-1.,0.);float cor=exp(-rr*3.2)*.70+exp(-rr*11.)*1.2;float ray=exp(-rr*mix(9.,1.55,sp))*sp*fine*1.9;float rays=.85+.15*n2(vec2(an*5.,uTime*.25));
        c+=uSunC*(cor*rays*(.50+.30*uBeat+.35*uFlow)+ray*(.55+.6*uFlow))*step(1.,R)*smoothstep(3.6,1.,R);
        float in1=smoothstep(1.006,.994,R);
        if(in1>0.){float wob=.012*sin(an*2.+uSpin)+.008*sin(an*3.-uSpin*1.);float gr=R+wob*.3;float g=.5+.5*sin(gr*260.);float g2=n2(vec2(gr*46.,1.));
          // light lies on the grooves in two wedges, as on a real record; dust and warps turn with it
          float wd=pow(abs(cos(an-.9)),26.)+.55*pow(abs(cos(an+.62)),44.);float turn=.75+.25*sin(an*3.+uSpin)*sin(an+uSpin);
          float loud=texture2D(tSpec,vec2(clamp((gr-.36)/.62,0.,1.),.5)).r;
          vec3 d=mix(vec3(.008,.018,.05),uMid*.22,.35+.3*g2)+uSunC*wd*(.10+.17*g*g2)*turn*(1.+uBass*1.3)+uMid*g*.035+uSunC*vec3(.30,.55,1.)*loud*loud*(.05+.10*g)*(.4+uFlow);
          float lab=smoothstep(.345,.335,R);vec3 L=mix(uSunC,vec3(1.),.35)*(.62+.35*uBass)*(1.-.35*smoothstep(.0,.33,R));L*=1.-.35*smoothstep(.004,.0,abs(R-.27))-.6*smoothstep(.016,.0,abs(q.y*cos(uSpin)-q.x*sin(uSpin)+.17))*step(R,.26)*step(abs(q.x*cos(uSpin)+q.y*sin(uSpin)),.12);
          d=mix(d,L,lab);d=mix(d,vec3(.0),smoothstep(.034,.028,R));d+=uSunC*smoothstep(.955,1.,R)*(1.1+uBeat);
          c=mix(c,d,in1);}}
      gl_FragColor=vec4(c*(1.-uDim*.45),1.);}`});
    const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);q.frustumCulled=false;q.renderOrder=-10;this.g.add(q);this.skyMesh=q}

  ground(){const xs=[];{let x=0,d=.9;while(x<112){xs.push(x);x+=d;if(x>15)d=Math.min(6,d*1.075)}xs.push(112)}const cols=[...xs.slice(1).reverse().map(v=>-v),...xs];
    const ss=[];{let s=-30;while(s<54){ss.push(s);s+=.75}while(s<150){ss.push(s);s+=1.5}while(s<330){ss.push(s);s+=3}while(s<900){ss.push(s);s+=6}}
    const nC=cols.length,nR=ss.length,P=new Float32Array(nC*nR*3),I=new Uint32Array((nC-1)*(nR-1)*6);let k=0;for(let j=0;j<nR;j++)for(let i=0;i<nC;i++){P[k++]=ss[j];P[k++]=cols[i];P[k++]=0}
    k=0;for(let j=0;j<nR-1;j++)for(let i=0;i<nC-1;i++){const a=j*nC+i,b=a+1,c=a+nC,d=c+1;I[k++]=a;I[k++]=b;I[k++]=c;I[k++]=b;I[k++]=d;I[k++]=c}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(new THREE.BufferAttribute(I,1));
    this.uBase={value:0};
    const m=new THREE.ShaderMaterial({uniforms:{...U,uBase:this.uBase},side:THREE.DoubleSide,vertexShader:RAIL+/*glsl*/`uniform float uBase;varying vec3 vP,vN,vT,vR;varying vec4 vC;varying float vH,vG;
      void main(){float s=clamp(uBase+position.x,0.,uN-3.),xc=position.y;vec4 sh=fx(tShape,s),k=fx(tKick,s),q=normalize(fx(tQuat,s));float a=abs(xc);float x=a<11.?xc:sign(xc)*(11.+(a-11.)*mix(.05,1.,smoothstep(0.,.45,sh.z)));
        float g0=chasm(s,x);vG=g0;float h=land(sh,k,s,x)-g0;float e=1.2;float sink=smoothstep(560.,900.,s-uSr);h-=sink*sink*70.;vec4 sh2=fx(tShape,s+e),k2=fx(tKick,s+e);float hs=(land(sh2,k2,s+e,x)-chasm(s+e,x)-h-sink*sink*70.)/(e*uK),hx=(land(sh,k,s,x+e*.7)-land(sh,k,s,x-e*.7))/(1.4*e);
        vec3 T=qr(q,vec3(0,0,-1)),R=qr(q,vec3(1,0,0)),Up=qr(q,vec3(0,1,0));vN=normalize(Up-T*hs-R*hx);vT=normalize(T+Up*hs);vR=normalize(R+Up*hx);
        vP=uK*(fx(tPos,s).xyz-uCr)+R*x+Up*h;vC=vec4(s,x,sh.y,sh.z);vH=h;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      fragmentShader:NOISE+LIGHT+/*glsl*/`uniform sampler2D tG,tAO;uniform float uTime,uBass,uBeat,uSr,uK,uFlow;uniform vec4 uRip[4],uOrb[4];uniform vec2 uKicks[3];uniform float uLevel;varying vec3 vP,vN,vT,vR;varying vec4 vC;varying float vH,vG;
      void main(){if(vG>104.)discard;float s=vC.x+vG*.8,x=vC.y,a=abs(x);vec3 V=-vP+cameraPosition;float d=length(V);V/=d;
        vec2 u=vec2(s,x+sign(x)*max(vH-1.5,0.)*.85*smoothstep(9.,20.,a));vec2 ub=vec2(u.x*.8-u.y*.6,u.x*.6+u.y*.8);
        vec3 t1=texture2D(tG,u/47.,2.2).rgb,t2=texture2D(tG,ub/15.+.21,1.8).rgb,t3=texture2D(tG,u/4.6+.63,1.2).rgb;float f3=smoothstep(60.,8.,d),f2=smoothstep(260.,40.,d);
        float o1=texture2D(tAO,u/47.,2.2).r,o2=texture2D(tAO,ub/15.+.21,1.8).r;
        float lane=1.-smoothstep(vC.z*.45,vC.z*1.2,a);float soft=mix(.92,.55,lane);
        vec2 n1=(t1.xy-.5)*1.7,n2_=(t2.xy-.5);n2_=vec2(n2_.x*.8+n2_.y*.6,-n2_.x*.6+n2_.y*.8)*1.25*f2;vec2 n3=(t3.xy-.5)*.5*f3;vec2 nn=(n1+n2_+n3)*soft;
        vec3 G=normalize(vN);if(!gl_FrontFacing)G=-G;vec3 N=normalize(G+vT*nn.x+vR*nn.y);
        float hh=t1.z*.6+t2.z*.4*mix(.5,1.,f2);float crease=clamp((o1-.5)*2.2+(o2-.5)*1.6*f2+.5,0.,1.);
        // light: the sun is low and ahead, so the cloud is lit from behind — bright rims, glowing thin tops, blue bodies
        float nl=dot(N,uSun),wrap=clamp((nl+.32)/1.32,0.,1.);wrap*=wrap;float occ=smoothstep(.12,.78,hh)*(.55+.45*crease);
        vec3 amb=mix(uShade,uSky,clamp(N.y*.5+.42,0.,1.)*(.35+.65*occ));
        vec3 c=amb*(.55+.6*crease)+uSunC*mix(vec3(.50,.72,1.),vec3(1.),wrap)*wrap*occ*.62;
        float fr=1.-clamp(dot(N,V),0.,1.),fs=pow(max(dot(-V,uSun),0.),3.);
        c+=uSunC*pow(fr,3.)*(.12+.75*fs)*occ;                                         // silver lining
        c+=uSunC*pow(hh,5.)*(.12+.4*fs)*.7*(1.-lane*.7);                                             // light leaking through the thin tops
        // the run itself: a deeper, calmer blue with a path of light lying on it toward the record
        vec3 H=normalize(V+uSun);float sp=pow(max(dot(normalize(G+vT*nn.x*1.3+vR*nn.y*1.3),H),0.),46.);
        c*=mix(vec3(1.),vec3(.26,.35,.54),lane);c+=uSunC*sp*lane*(.08+.12*uFlow);
        // the bass breathes light out of the folds
        float fold=smoothstep(.55,.12,hh)*(1.-crease*.5);c+=vec3(.16,.5,1.)*fold*uBass*uBass*(.75+.7*uFlow)*exp(-d*.006)*(1.-lane*.75);
        // the rabbit's own light, and rings that run out from every catch and landing
        vec3 L=uRab-vP;float ld=dot(L,L);float rl=uRabI*.40/(1.+ld*.085);c+=vec3(.13,.42,1.)*rl*(.35+.65*clamp(dot(N,normalize(L)),0.,1.))*(.5+.7*crease);
        for(int i=0;i<4;i++){vec4 o=uOrb[i];vec3 q=o.xyz-vP;float e=dot(q,q);c+=vec3(.20,.52,1.)*o.w/(1.+e*.16)*(.35+.65*crease);}
        // every kick runs ahead through the clouds as light, too
        {float dd=abs(vC.x-uSr)+a*.35,r=0.;for(int i=0;i<3;i++){float q=(uKicks[i].x-dd/290.)/.055;r+=uKicks[i].y*exp(-q*q);}c+=mix(vec3(.10,.34,.95),uSunC,.30)*r*exp(-dd*.0035)*smoothstep(8.,70.,dd)*(.25+hh*hh*1.3)*mix(1.,.30,lane)*.85;}
        c+=dropGlow(length(vP-cameraPosition))*(.25+.9*hh)*(1.-lane*.5);
        s=vC.x;for(int i=0;i<4;i++){vec4 r=uRip[i];if(r.z<1.6&&r.z>=0.){float q=length(vec2((s-r.x)*uK,x-r.y)),w=.8+r.z*3.2,rr=r.z*30.*(1.-r.z*.22);float g=exp(-pow((q-rr)/w,2.))*exp(-r.z*2.6)*r.w;c+=vec3(.45,.8,1.)*g*(.25+.9*hh)*.62;}}
        c*=mix(vec3(.62,.70,.86),vec3(.52,.62,.80),lane);c=aerial(c,vP-cameraPosition,.0017);{vec3 rd=normalize(vP-cameraPosition);c=mix(c,haze(vec3(rd.x,max(rd.y,-.03),rd.z)),smoothstep(480.,860.,vC.x-uSr));c=mix(c,haze(rd)*.8,smoothstep(45.,103.,vG));}
        float al=1.-smoothstep(48.,102.,vG);gl_FragColor=vec4(c*(1.-uDim*.45)*al,al);}`,transparent:true,depthWrite:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
    const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=0;this.g.add(mesh);this.groundMesh=mesh}

  // items live in small textures; each frame draws only the slice around the rabbit, far to near
  itemMesh(max,order,vs,fs){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=0;
    const u={tIA:{value:null},tIB:{value:null},uEnd:{value:0}};const m=new THREE.ShaderMaterial({uniforms:{...U,...u},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,side:THREE.DoubleSide,
      vertexShader:RAIL+`uniform highp sampler2D tIA,tIB;uniform int uEnd;uniform float uLevel;vec4 it(highp sampler2D t,int i){return texelFetch(t,ivec2(i&255,i>>8),0);}
      vec2 atlasUV(float k,vec2 q,float fl){q.x*=fl;vec2 u=q*.5+.5;u.y=1.-u.y;u=clamp(u,.004,.996);if(k<1.5)return vec2((k+u.x)*.5,u.y*.5);if(k<3.5)return vec2((k-2.+u.x)*.5,.5+u.y*.25);return vec2((k-4.+u.x)*.25,.75+u.y*.25);}`+vs,fragmentShader:NOISE+LIGHT+fs});
    const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=order;this.g.add(mesh);mesh.u=u;return mesh}
  static pack(mesh,A){A.sort((p,q)=>p.s-q.s);const rows=Math.max(1,Math.ceil(A.length/256)),a=new Float32Array(256*rows*4),b=new Float32Array(256*rows*4);A.forEach((o,i)=>{a.set(o.a,i*4);b.set(o.b,i*4)});
    const mk=d=>{const t=new THREE.DataTexture(d,256,rows,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return t};mesh.u.tIA.value?.dispose();mesh.u.tIB.value?.dispose();mesh.u.tIA.value=mk(a);mesh.u.tIB.value=mk(b);mesh.S=Float32Array.from(A,o=>o.s)}
  static slice(mesh,s0,s1){const S=mesh.S;const f=v=>{let a=0,b=S.length;while(a<b){const m=(a+b)>>1;if(S[m]<v)a=m+1;else b=m}return a};const i0=f(s0),i1=f(s1);mesh.u.uEnd.value=i1-1;mesh.geometry.instanceCount=i1-i0;mesh.visible=i1>i0}

  puffMesh(){this.puffs=this.itemMesh(0,5,/*glsl*/`varying vec2 vU;varying vec4 vI;varying vec3 vP;varying float vHt,vId;
    void main(){int i=uEnd-gl_InstanceID;vec4 a=it(tIA,i),b=it(tIB,i);float s=a.x,x=a.y,z=a.w;vec4 q=normalize(fx(tQuat,s)),sh=fx(tShape,s),k=fx(tKick,s);float ch=chasm(s,x),g=land(sh,k,s,x)-ch;float dr=b.z*sin(uTime*.25+b.y*20.)*.6;
      float hop=0.,dk=abs(s-uSr)+abs(x)*.35;for(int j=0;j<3;j++){float u=(uKicks[j].x-dk/290.)/.40;if(u>0.&&u<1.)hop=max(hop,sin(3.14159*u)*(1.-u*.4)*uKicks[j].y);}hop*=uLevel*smoothstep(9.,13.,abs(x));vId=fract(a.x*.1373+b.y);
      vec3 c=uK*(fx(tPos,s).xyz-uCr)+qr(q,vec3(x+dr,g+a.z+hop*z*.62,0.));vec3 vc=(viewMatrix*vec4(c,1.)).xyz;vec3 Up=(viewMatrix*vec4(qr(q,vec3(0,1,0)),0.)).xyz,Rt=(viewMatrix*vec4(qr(q,vec3(1,0,0)),0.)).xyz;
      vec2 uy=normalize(Up.xy+vec2(0.,1e-4));float rot=b.w;mat2 M=mat2(uy.y,-uy.x,uy.x,uy.y);vec2 o=M*(position.xy*vec2(1.-hop*.10,1.+hop*.16)*z*(1.+uBass*.05));vc.xy+=o;
      vHt=a.z+dot(vec3(o,0.),Up)-(land(sh,k,s,x+dot(vec3(o,0.),Rt)*.7)-ch-g);vU=atlasUV(b.x,position.xy,b.y>.5?1.:-1.);vP=(inverse(viewMatrix)*vec4(vc,1.)).xyz;vI=vec4(z,s,length(vc),b.z);gl_Position=projectionMatrix*vec4(vc,1.);}`,/*glsl*/`
    uniform sampler2D tCloud,tCloudA;varying vec2 vU;varying vec4 vI;varying vec3 vP;varying float vHt,vId;uniform float uBass;
    void main(){float al=texture2D(tCloudA,vU).r;al*=smoothstep(-.12*vI.x,.42*vI.x,vHt)*smoothstep(6.,17.,vI.z)*smoothstep(430.,330.,vI.z);if(al<.004)discard;vec3 t=texture2D(tCloud,vU).rgb;t=pow(t,vec3(1.25));
      vec3 rd=normalize(vP-cameraPosition);float fs=pow(max(dot(rd,uSun),0.),3.);
      vec3 c=mix(uShade*.9,uSky*1.05,t.b)*(.45+.75*t.b)+uSunC*t.r*.13+uSunC*t.g*(.20+.95*fs);
      c+=uSunC*pow(1.-al,2.)*al*(.25+1.6*fs);                                     // thin edges take the light
      vec3 L=uRab-vP;c+=vec3(.36,.72,1.)*uRabI/(1.+dot(L,L)*.03)*(.35+.5*t.r)*.8;c+=mix(vec3(.25,.55,1.),uSunC,.35)*zap(vId)*t.b*al*.85+dropGlow(length(vP-cameraPosition))*(.3+.7*t.r);
      c=aerial(c,vP-cameraPosition,.0021)*(1.-uDim*.45);gl_FragColor=vec4(c*al,al);}`)}

  farMesh(){this.far=this.itemMesh(0,-5,/*glsl*/`varying vec2 vU,vQ;varying float vD,vY,vId;varying vec3 vP;
    void main(){int i=uEnd-gl_InstanceID;vec4 a=it(tIA,i),b=it(tIB,i);vec3 c=uK*(a.xyz-uCr);vec3 f=c-cameraPosition;vec3 r=normalize(cross(vec3(f.x,0.,f.z),vec3(0,1,0)));vec2 sz=vec2(a.w,a.w*(b.x>1.5?.5:1.))*uK;
      vec3 p=c+r*position.x*sz.x+vec3(0,1,0)*(position.y*.5+.5)*2.*sz.y;vU=atlasUV(b.x,position.xy,b.y>.5?1.:-1.);vP=p;vD=length(f);vY=position.y*.5+.5;vQ=position.xy;vId=fract(a.x*.0713+a.z*.0371+b.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,/*glsl*/`
    uniform sampler2D tCloud,tCloudA;varying vec2 vU,vQ;varying float vD,vY,vId;varying vec3 vP;uniform float uBass,uBuild;
    void main(){float al=texture2D(tCloudA,vU).r*smoothstep(0.,.16,vY);al*=smoothstep(3000.,2400.,vD)*smoothstep(90.,190.,vD);if(al<.004)discard;vec3 t=pow(texture2D(tCloud,vU).rgb,vec3(1.3));vec3 rd=normalize(vP-cameraPosition);float mu=max(dot(rd,uSun),0.);float fs=pow(mu,4.);
      vec3 c=mix(uShade*.8,uSky*.95,t.b)*(.4+.75*t.b)+uSunC*t.r*.26+uSunC*t.g*(.16+.95*fs);c+=uSunC*pow(1.-al,1.5)*al*(.3+1.9*fs);
      c=mix(c,uSky*.75,(1.-vY)*(1.-vY)*.5);
      // lightning without thunder: the snare flashes deep inside some of the towers
      {vec2 o=vec2(fract(vId*13.7)-.5,fract(vId*5.3)*.7-.55);float g=exp(-dot(vQ-o,vQ-o)*3.2);c+=mix(vec3(.22,.52,1.),uSunC,.45)*zap(vId)*g*(.35+1.1*t.b)*1.9;}
      c+=dropGlow(length(vP-cameraPosition))*(.25+t.r+t.g);
      float d=length(vP-cameraPosition);vec3 hz=haze(vec3(rd.x,max(rd.y,-.02),rd.z));c=mix(c,hz,1.-exp(-d*.00062));gl_FragColor=vec4(c*al*(1.-uDim*.45),al);}`);this.far.material.depthTest=true}

  scatter(c){const r=rng(21),P=[],F=[],a=[0,0,0,0];
    const inGap=s=>c.pos[clamp(Math.floor(s),0,c.N-1)*4+3]>2,pf=()=>4+Math.floor(r()*4);
    for(let s=20;s<c.N-20;s+=2.3){const sh=c.get4(c.shape,s,a),z=sh[2],W=sh[1];const side=r()<.5?-1:1,u=r();
      if(inGap(s)){if(u<.34){const q=7+r()*11;P.push({s,a:[s,(r()*2-1)*70,115-18-r()*48,q],b:[pf(),r(),1.2,0]})}continue}      // islands of cloud drifting in the chasms
      if(z<.55){if(u<.55)P.push({s,a:[s,side*(12.4+r()*2.4),-.5-r()*2,2.4+r()*2.6],b:[pf(),r(),.3,0]});else if(u<.75)P.push({s,a:[s,side*(18+r()*26),8+r()*22,5+r()*8],b:[pf(),r(),1,0]});continue}
      if(u<.60){P.push({s,a:[s,side*(W*(1.0+r()*.42)),.5+r()*1.7,2.6+r()*3.4],b:[pf(),r(),.4,0]})}
      else if(u<.90){const q=5+r()*10;P.push({s,a:[s,side*(22+r()*60),q*.2+r()*q*.35,q],b:[pf(),r(),.8,0]})}
      else P.push({s,a:[s,side*(15+r()*34),10+r()*18,3+r()*7],b:[pf(),r(),2,0]})}
    // the broken edges of the land are soft
    for(const[g0,g1]of c.gaps)for(const e of[g0+3,Math.min(c.N-9,g1)-3])for(let i=0;i<22;i++){const q=4+r()*6,s1=clamp(e+(r()*2-1)*5,1,c.N-4);P.push({s:s1,a:[s1,(r()*2-1)*48,c.gapAt(s1)-q*(.25+r()*1.1),q],b:[pf(),r(),.3,0]})}
    // arches of cloud over the canyons, one to a beat
    for(const m of c.moves)if(m.type==='arch'){const s0=c.s(m.t);if(inGap(s0)||s0<30||s0>c.N-40)continue;const R0=17+r()*3;for(let i=0;i<=13;i++){const an=Math.PI*(i/13),q=5.6+r()*3.4,s1=s0+(r()*2-1)*2.2;const x=Math.cos(an)*R0,h=Math.sin(an)*R0*.88+2.2;P.push({s:s1,a:[s1,x,Math.max(1,h-c.ground(s1,clamp(x,-14,14))*1),q],b:[pf(),r(),.25,0]})}}
    // towers and banks, kept clear of every other part of the run
    const pts=[];for(let i=0;i<c.N;i+=24)pts.push([c.pos[i*4],c.pos[i*4+1],c.pos[i*4+2]]);
    const clear=(x,y,z,R,top)=>pts.every(p=>{const d=Math.hypot(p[0]-x,p[2]-z);return d>R||p[1]>y+top*1.05});
    const f={};const put=(s,lat,dy,sz,kind)=>{c.frame(Math.min(s,c.N-3),f);const l=Math.hypot(f.R[0],f.R[2])||1,x=f.p[0]+f.R[0]/l*lat,z=f.p[2]+f.R[2]/l*lat,y=f.p[1]+dy;const w=sz*(kind<2?.86:.92),h=sz*(kind<2?1.8:.85);if(clear(x,y,z,w+70,h))F.push({s,a:[x,y,z,sz],b:[kind,r(),0,0]})};
    const L=c.len+2400;const last={};
    for(let s=0;s<c.len;s+=62){const sd=r()<.5?-1:1;put(s,sd*(170+r()*420),-90-r()*70,60+r()*90,2+Math.floor(r()*2));if(r()<.5)put(s,-sd*(150+r()*260),-60-r()*40,40+r()*50,2+Math.floor(r()*2));if(r()<.6)put(s,sd*(300+r()*900),-150-r()*90,150+r()*230,Math.floor(r()*2));if(r()<.22)put(s,-sd*(190+r()*200),-110,90+r()*70,Math.floor(r()*2))}
    // beyond the finish the world goes on
    c.frame(c.N-3,f);for(let i=0;i<46;i++){const d=200+r()*2300,l=(r()*2-1)*1500;const x=f.p[0]+f.T[0]*d+f.R[0]*l,z=f.p[2]+f.T[2]*d+f.R[2]*l,k=r()<.5?Math.floor(r()*2):2+Math.floor(r()*2),sz=k<2?140+r()*260:80+r()*120;if(clear(x,f.p[1]-140,z,sz+70,sz*1.8))F.push({s:c.len+d,a:[x,f.p[1]-130-r()*90,z,sz],b:[k,r(),0,0]})}
    World.pack(this.puffs,P);World.pack(this.far,F)}

  // light dust that hangs in the air and turns into streaks with speed
  streaks(){const N=520,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,0,1,0,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(N*4),r=rng(3);for(let i=0;i<N;i++){const an=r()*Math.PI,R=5+r()*r()*34;a.set([r()*150,Math.cos(an)*R,1+Math.sin(an)*R*.75,r()],i*4)}g.setAttribute('aI',new THREE.InstancedBufferAttribute(a,4));g.instanceCount=N;
    const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,vertexShader:RAIL+`attribute vec4 aI;uniform float uSpeed;varying vec2 vQ;varying float vA;
      void main(){float s=uSr-12.+mod(aI.x-uSr*(.96+.0*aI.w),150.);float x=aI.y+sin(uTime*.5+aI.w*30.)*.7,h=aI.z+sin(uTime*.7+aI.w*50.)*.5;float len=.05+uSpeed*uSpeed*1.7;vec4 sh=fx(tShape,s);h+=pipe(sh,vec4(0.),min(abs(x),14.));
        vec3 A=place(s,x,h),B=place(s+len,x,h);vec4 a=viewMatrix*vec4(A,1.),b=viewMatrix*vec4(B,1.);vec4 c=mix(a,b,position.y);vec2 d=b.xy/-b.z-a.xy/-a.z;vec2 n=normalize(vec2(-d.y,d.x)+1e-5);float w=.034+.016*aI.w;c.xy+=n*position.x*w;c.xy+=normalize(d+1e-5)*(position.y-.5)*w*2.;
        vQ=vec2(position.x,position.y*2.-1.);vA=smoothstep(140.,70.,-c.z)*smoothstep(3.,16.,-c.z)*(.35+.65*aI.w)*(.5+.5*uSpeed);gl_Position=c.z>-.4?vec4(2.):projectionMatrix*c;}`,
      fragmentShader:`varying vec2 vQ;varying float vA;void main(){float r=max(0.,1.-vQ.x*vQ.x)*smoothstep(1.,.2,abs(vQ.y));gl_FragColor=vec4(vec3(.62,.84,1.)*r*r*vA*.5,1.);}`});
    const mesh=new THREE.Mesh(g,m);mesh.frustumCulled=false;mesh.renderOrder=8;this.g.add(mesh);this.streakMesh=mesh}

  update(s){this.uBase.value=Math.floor(s/6)*6;World.slice(this.puffs,s-9,s+420);World.slice(this.far,s-160,s+2900)}
}

// ---- the light of each part of the song
const C=(...v)=>v;
export const MOODS={
  night:{zen:C(.004,.010,.042),mid:C(.014,.042,.145),hor:C(.075,.165,.36),sun:C(.46,.62,.88),shade:C(.006,.020,.078),sky:C(.026,.070,.215),stars:1,disc:0.210},
  blue:{zen:C(.006,.020,.080),mid:C(.024,.080,.25),hor:C(.17,.31,.55),sun:C(.78,.76,.78),shade:C(.009,.034,.125),sky:C(.046,.115,.32),stars:.8,disc:0.231},
  rise:{zen:C(.009,.030,.115),mid:C(.040,.120,.33),hor:C(.30,.36,.52),sun:C(1.02,.80,.62),shade:C(.013,.046,.165),sky:C(.066,.155,.39),stars:.5,disc:0.252},
  dawn:{zen:C(.008,.048,.20),mid:C(.036,.165,.48),hor:C(.25,.43,.74),sun:C(1.28,1.05,.80),shade:C(.015,.058,.205),sky:C(.080,.200,.47),stars:.25,disc:0.280},
  deep:{zen:C(.003,.012,.036),mid:C(.008,.050,.115),hor:C(.062,.225,.32),sun:C(.44,.76,.86),shade:C(.004,.026,.066),sky:C(.020,.090,.185),stars:1.3,disc:0.266},
  gold:{zen:C(.013,.050,.175),mid:C(.080,.180,.42),hor:C(.60,.47,.42),sun:C(1.50,1.04,.66),shade:C(.018,.056,.195),sky:C(.110,.200,.44),stars:.3,disc:0.315}};
// pitch class → air: around the circle of fifths from sea-green through blue to a warmer blue
export const tintOf=pc=>{const a=((pc*7)%12)/12*6.28318,w=Math.cos(a-1.9),g=Math.sin(a-1.9);return[1+.20*w,1+.05*w+.11*g,1-.09*w+.07*g]};
export const moodOf=(kind,n)=>({intro:'night',verse:n>1?'rise':'blue',build:'rise',drop:n>1?'gold':'dawn',drop2:'gold',break:'deep',outro:'blue'}[kind]||'blue');
export class Mood{constructor(){this.tint=[1,1,1];this.v=JSON.parse(JSON.stringify(MOODS.night))}
  go(name,k){const m=MOODS[name],v=this.v;for(const q of['zen','mid','hor','sun','shade','sky'])for(let i=0;i<3;i++)v[q][i]=lerp(v[q][i],m[q][i],k);v.stars=lerp(v.stars,m.stars,k);v.disc=lerp(v.disc,m.disc,k);this.apply()}
  harmony(t,k){for(let i=0;i<3;i++)this.tint[i]+=(t[i]-this.tint[i])*k}
  apply(){const v=this.v,q=this.tint,m=c=>[c[0]*q[0],c[1]*q[1],c[2]*q[2]];U.uZen.value.setRGB(...m(v.zen));U.uMid.value.setRGB(...m(v.mid));U.uHor.value.setRGB(...m(v.hor));U.uSunC.value.setRGB(...v.sun);U.uShade.value.setRGB(...m(v.shade));U.uSky.value.setRGB(...m(v.sky));U.uStars.value=v.stars;U.uDisc.value=v.disc}}
